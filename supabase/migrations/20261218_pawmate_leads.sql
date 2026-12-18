-- PAW-LEADS-1: pay-per-lead engine (2026-12-18)
--
-- Business rule (owner decision 2026-12-18): a provider pays 60 NIS per lead. A lead
-- is a dog owner revealing a provider's phone OR clicking WhatsApp from a match /
-- provider page. No payment gateway yet — admins add credits manually.
--
-- LOCAL FILE ONLY. Not applied to any remote database by the builder. Apply it to the
-- live project only after review (owner action).
--
-- WHAT THIS ADDS
--   1. marketplace_leads                      one row per (provider, visitor) per 7 days
--   2. marketplace_provider_lead_balance      credits_nis per provider (sum of admin top-ups)
--   3. marketplace_lead_credit_adjustments    append-only admin log of every top-up / correction
--   4. record_lead(...)                       SECURITY DEFINER, callable by anon — the ONLY
--                                             write path for leads
--   5. admin_adjust_lead_credits(...)         SECURITY DEFINER, admin-checked — the ONLY write
--                                             path for balances (log + balance in one txn)
--   6. admin_set_provider_owner(...)          SECURITY DEFINER, admin-checked — links a provider
--                                             to a user account (sets claimed_by). Nothing in
--                                             the app sets claimed_by today, so without this the
--                                             provider dashboard could never resolve an owner.
--   7. my_lead_providers()                    SECURITY DEFINER — the providers the caller owns
--   8. is_lead_provider_owner(provider_id)    SECURITY DEFINER helper used inside RLS
--   9. lead_totals(month, provider)           SECURITY DEFINER — per-provider counts, billable
--                                             NIS and balance computed in the DB (owner: own,
--                                             admin: all) so the UI never sums a capped row set
--
-- ABUSE CONTROLS in record_lead (review FIX 2026-12-18)
--   - dedupe provider+visitor 7 days; 10 new leads / visitor / hour; 30 / IP / hour
--     (IP = RIGHTMOST x-forwarded-for entry — see the assumption note in record_lead)
--   - per-provider BILLABLE cap: 5 / hour and 20 / day. Above it the lead is stored as
--     status 'free', needs_review = true, review_reason = 'over_cap'.
--   - owners and admins clicking a listing never create a lead.
--
-- OWNERSHIP MODEL (from 20260818_pawmate_provider_claims.sql)
--   A user owns a provider when marketplace_providers.claimed_by = auth.uid()::text AND
--   claim_status = 'claimed'. claimed_by is text (profile/user id). The helper is
--   SECURITY DEFINER because the caller's own RLS on marketplace_providers only shows
--   PUBLISHED rows (20260822) — an owner of an unpublished provider must still see the
--   leads already recorded for it.
--
-- BALANCE MODEL
--   balance = credits_nis (sum of admin adjustments) − Σ price_nis of leads whose status
--   is 'billable'. Derived, never decremented in place, so a refund (status → 'refunded')
--   or 'free' automatically restores the balance with no second write to keep in sync.
--   A lead is still recorded when the balance is 0 or negative (it is then owed).
--
-- RLS / PRIVILEGE DESIGN
--   anon            : no table privileges at all. EXECUTE on record_lead only.
--   authenticated   : SELECT on the three tables, filtered by RLS:
--                       - provider owner → own provider's leads / balance / adjustments
--                       - admin (profiles.role = 'admin') → everything
--                       - anyone else → zero rows
--                     visitor_id and ip_hash are NOT in the authenticated column grant
--                     (an owner never sees the raw visitor identifiers).
--                     UPDATE on marketplace_leads (status, refund_reason only) — admin RLS.
--                     No INSERT / DELETE on any of the three tables for anyone.
--   service_role    : bypasses RLS (Supabase default) — owner/SQL console path.

set search_path = public;

-- ── 1. leads ────────────────────────────────────────────────────────────────
create table if not exists public.marketplace_leads (
  id uuid primary key default gen_random_uuid(),
  provider_id text not null references public.marketplace_providers (id) on delete cascade,
  source text not null check (source in ('phone_reveal', 'whatsapp_click')),
  -- Dog traits from the questionnaire ONLY (size, age, breed, energy, behaviour…).
  -- record_lead() whitelists keys server-side; no owner name / phone / email / city.
  dog_summary jsonb not null default '{}'::jsonb,
  visitor_id text not null,
  -- md5 of the caller's forwarded IP, for the per-IP rate limit only. Never shown in UI.
  ip_hash text,
  status text not null default 'billable' check (status in ('billable', 'free', 'refunded')),
  price_nis integer not null default 60 check (price_nis >= 0),
  refund_reason text,
  -- Set by record_lead when a lead is over the per-provider billable cap (recorded as
  -- 'free' instead of 'billable'); an admin reviews it and may make it billable.
  needs_review boolean not null default false,
  review_reason text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint marketplace_leads_refund_reason_required
    check (status <> 'refunded' or length(btrim(coalesce(refund_reason, ''))) > 0)
);

-- Re-run safety: if an earlier draft of this file created the table without these.
alter table public.marketplace_leads add column if not exists needs_review boolean not null default false;
alter table public.marketplace_leads add column if not exists review_reason text;

create index if not exists marketplace_leads_provider_status_created_idx
  on public.marketplace_leads (provider_id, status, created_at desc);

create index if not exists marketplace_leads_provider_created_idx
  on public.marketplace_leads (provider_id, created_at desc);
create index if not exists marketplace_leads_dedupe_idx
  on public.marketplace_leads (provider_id, visitor_id, created_at desc);
create index if not exists marketplace_leads_visitor_created_idx
  on public.marketplace_leads (visitor_id, created_at desc);
create index if not exists marketplace_leads_ip_created_idx
  on public.marketplace_leads (ip_hash, created_at desc);

drop trigger if exists marketplace_leads_set_updated_at on public.marketplace_leads;
create trigger marketplace_leads_set_updated_at
before update on public.marketplace_leads
for each row execute function public.handle_updated_at();

-- ── 2. balance ──────────────────────────────────────────────────────────────
create table if not exists public.marketplace_provider_lead_balance (
  provider_id text primary key references public.marketplace_providers (id) on delete cascade,
  -- Total NIS credited by admins (sum of marketplace_lead_credit_adjustments.delta_nis).
  credits_nis integer not null default 0,
  updated_at timestamptz not null default timezone('utc', now())
);

-- ── 3. admin adjustment log (append-only) ───────────────────────────────────
create table if not exists public.marketplace_lead_credit_adjustments (
  id uuid primary key default gen_random_uuid(),
  provider_id text not null references public.marketplace_providers (id) on delete cascade,
  delta_nis integer not null check (delta_nis <> 0),
  reason text not null check (length(btrim(reason)) > 0),
  created_by uuid,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists marketplace_lead_credit_adjustments_provider_idx
  on public.marketplace_lead_credit_adjustments (provider_id, created_at desc);

-- ── 4. ownership helper (used in RLS) ───────────────────────────────────────
create or replace function public.is_lead_provider_owner(p_provider_id text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select auth.uid() is not null
    and exists (
      select 1
      from public.marketplace_providers mp
      where mp.id = p_provider_id
        and mp.claim_status = 'claimed'
        and mp.claimed_by = auth.uid()::text
    );
$$;

revoke all on function public.is_lead_provider_owner(text) from public, anon;
grant execute on function public.is_lead_provider_owner(text) to authenticated;

-- ── 5. privileges ───────────────────────────────────────────────────────────
-- Supabase's bootstrap grants ALL on new public tables to anon/authenticated.
-- Strip everything, then grant back exactly what is needed.
revoke all on public.marketplace_leads from public, anon, authenticated;
revoke all on public.marketplace_provider_lead_balance from public, anon, authenticated;
revoke all on public.marketplace_lead_credit_adjustments from public, anon, authenticated;

grant select (id, provider_id, source, dog_summary, status, price_nis, refund_reason,
              needs_review, review_reason, created_at, updated_at)
  on public.marketplace_leads to authenticated;
grant update (status, refund_reason, needs_review)
  on public.marketplace_leads to authenticated;
grant select on public.marketplace_provider_lead_balance to authenticated;
grant select on public.marketplace_lead_credit_adjustments to authenticated;

-- ── 6. RLS ──────────────────────────────────────────────────────────────────
alter table public.marketplace_leads enable row level security;
alter table public.marketplace_provider_lead_balance enable row level security;
alter table public.marketplace_lead_credit_adjustments enable row level security;

-- leads: owner reads own
drop policy if exists "marketplace_leads_owner_read" on public.marketplace_leads;
create policy "marketplace_leads_owner_read"
on public.marketplace_leads
for select
to authenticated
using (public.is_lead_provider_owner(provider_id));

-- leads: admin reads all
drop policy if exists "marketplace_leads_admin_read" on public.marketplace_leads;
create policy "marketplace_leads_admin_read"
on public.marketplace_leads
for select
to authenticated
using (
  exists (
    select 1
    from public.profiles
    where profiles.id = auth.uid()
      and profiles.role = 'admin'
  )
);

-- leads: admin updates status / refund_reason (column grant limits the columns)
drop policy if exists "marketplace_leads_admin_update" on public.marketplace_leads;
create policy "marketplace_leads_admin_update"
on public.marketplace_leads
for update
to authenticated
using (
  exists (
    select 1
    from public.profiles
    where profiles.id = auth.uid()
      and profiles.role = 'admin'
  )
)
with check (
  exists (
    select 1
    from public.profiles
    where profiles.id = auth.uid()
      and profiles.role = 'admin'
  )
);

-- balance: owner reads own
drop policy if exists "marketplace_provider_lead_balance_owner_read" on public.marketplace_provider_lead_balance;
create policy "marketplace_provider_lead_balance_owner_read"
on public.marketplace_provider_lead_balance
for select
to authenticated
using (public.is_lead_provider_owner(provider_id));

-- balance: admin reads all (writes go through admin_adjust_lead_credits only)
drop policy if exists "marketplace_provider_lead_balance_admin_read" on public.marketplace_provider_lead_balance;
create policy "marketplace_provider_lead_balance_admin_read"
on public.marketplace_provider_lead_balance
for select
to authenticated
using (
  exists (
    select 1
    from public.profiles
    where profiles.id = auth.uid()
      and profiles.role = 'admin'
  )
);

-- adjustments: owner reads own
drop policy if exists "marketplace_lead_credit_adjustments_owner_read" on public.marketplace_lead_credit_adjustments;
create policy "marketplace_lead_credit_adjustments_owner_read"
on public.marketplace_lead_credit_adjustments
for select
to authenticated
using (public.is_lead_provider_owner(provider_id));

-- adjustments: admin reads all
drop policy if exists "marketplace_lead_credit_adjustments_admin_read" on public.marketplace_lead_credit_adjustments;
create policy "marketplace_lead_credit_adjustments_admin_read"
on public.marketplace_lead_credit_adjustments
for select
to authenticated
using (
  exists (
    select 1
    from public.profiles
    where profiles.id = auth.uid()
      and profiles.role = 'admin'
  )
);

-- ── 7. record_lead (anon-callable, the only lead write path) ────────────────
-- Returns the lead id (new, or the existing one when deduped), or NULL when rate-limited.
-- Raises 22023 on invalid input / unpublished provider. Callers must treat any error
-- as non-fatal: recording a lead must never block a dog owner from contacting a provider.
create or replace function public.record_lead(
  p_provider_id text,
  p_source text,
  p_dog_summary jsonb,
  p_visitor_id text
)
returns uuid
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_existing uuid;
  v_new uuid;
  v_summary jsonb := '{}'::jsonb;
  v_ip text;
  v_ip_hash text;
  v_visitor_recent integer;
  v_ip_recent integer;
  v_billable_hour integer;
  v_billable_day integer;
  v_status text := 'billable';
  v_needs_review boolean := false;
  v_review_reason text;
  -- Keys a dog summary may carry. Anything else (owner name, phone, email, city,
  -- free-text notes) is dropped before it is stored.
  c_allowed_keys constant text[] := array[
    'category', 'size', 'age', 'breed', 'mixed', 'weight', 'energy', 'reactivity',
    'main_problem', 'neutered', 'dog_behavior', 'stranger_behavior', 'sensitivities'
  ];
  c_window constant interval := interval '7 days';
  c_visitor_per_hour constant integer := 10;
  c_ip_per_hour constant integer := 30;
  -- Per-provider cap on BILLABLE leads. visitor_id is client-chosen and the IP header
  -- may be spoofable, so this is the backstop against draining one provider's balance:
  -- beyond the cap, leads are still recorded but as 'free' + needs_review.
  c_provider_billable_per_hour constant integer := 5;
  c_provider_billable_per_day constant integer := 20;
begin
  -- Input validation
  if p_source is null or p_source not in ('phone_reveal', 'whatsapp_click') then
    raise exception 'record_lead: invalid source' using errcode = '22023';
  end if;
  if p_visitor_id is null or length(p_visitor_id) < 8 or length(p_visitor_id) > 100
     or p_visitor_id !~ '^[A-Za-z0-9_-]+$' then
    raise exception 'record_lead: invalid visitor_id' using errcode = '22023';
  end if;
  if p_provider_id is null or not exists (
    select 1 from public.marketplace_providers mp
    where mp.id = p_provider_id and mp.is_published = true
  ) then
    raise exception 'record_lead: provider not found or not published' using errcode = '22023';
  end if;

  -- A signed-in owner clicking their own listing is not a lead.
  if public.is_lead_provider_owner(p_provider_id) then
    return null;
  end if;

  -- Admins testing the site are not leads either.
  if auth.uid() is not null and exists (
    select 1 from public.profiles
    where profiles.id = auth.uid() and profiles.role = 'admin'
  ) then
    return null;
  end if;

  -- Sanitise the dog summary: object only, whitelisted keys; strings ≤ 100 chars;
  -- arrays keep only string items, ≤ 10 items of ≤ 100 chars; overall ≤ 2000 chars.
  if p_dog_summary is not null and jsonb_typeof(p_dog_summary) = 'object' then
    select coalesce(jsonb_object_agg(s.key, s.v), '{}'::jsonb)
      into v_summary
    from (
      select e.key,
        case jsonb_typeof(e.value)
          when 'string' then to_jsonb(left(e.value #>> '{}', 100))
          when 'array' then (
            select coalesce(jsonb_agg(to_jsonb(left(a.item #>> '{}', 100)) order by a.ord), '[]'::jsonb)
            from (
              select x.item, x.ord
              from jsonb_array_elements(e.value) with ordinality as x(item, ord)
              where jsonb_typeof(x.item) = 'string'
              order by x.ord
              limit 10
            ) a
          )
          else e.value  -- number / boolean
        end as v
      from jsonb_each(p_dog_summary) e
      where e.key = any (c_allowed_keys)
        and jsonb_typeof(e.value) in ('string', 'number', 'boolean', 'array')
    ) s;
    if length(v_summary::text) > 2000 then
      v_summary := '{}'::jsonb;
    end if;
  end if;

  -- Serialise concurrent calls for the same provider (double click, reveal + WhatsApp
  -- back-to-back, or many visitors at once) so neither the dedupe check nor the
  -- per-provider billable cap below can race.
  perform pg_advisory_xact_lock(hashtext('record_lead:' || p_provider_id));

  -- Dedupe: same provider + visitor within 7 days → the existing lead. This also makes
  -- "reveal followed by WhatsApp" one lead.
  select l.id into v_existing
  from public.marketplace_leads l
  where l.provider_id = p_provider_id
    and l.visitor_id = p_visitor_id
    and l.created_at > now() - c_window
  order by l.created_at desc
  limit 1;

  if v_existing is not null then
    return v_existing;
  end if;

  -- Rate limit per visitor (client-chosen id, so also limit per forwarded IP).
  select count(*) into v_visitor_recent
  from public.marketplace_leads l
  where l.visitor_id = p_visitor_id
    and l.created_at > now() - interval '1 hour';
  if v_visitor_recent >= c_visitor_per_hour then
    return null;
  end if;

  -- Client IP for the per-IP limit. ASSUMPTION (not verifiable from the build machine):
  -- Supabase's edge proxy APPENDS the real client address as the RIGHTMOST
  -- x-forwarded-for entry, while anything to its left may be supplied by the client and
  -- is therefore spoofable. We take the rightmost entry. If Supabase's proxy chain adds
  -- further hops, this degrades to a per-proxy bucket (stricter, not looser) — the
  -- per-provider billable cap below is the real backstop either way.
  begin
    select nullif(btrim(parts[array_length(parts, 1)]), '')
      into v_ip
    from (
      select string_to_array(
        coalesce((current_setting('request.headers', true))::json ->> 'x-forwarded-for', ''),
        ',') as parts
    ) h;
  exception when others then
    v_ip := null;
  end;
  v_ip_hash := case when v_ip is null then null else md5(v_ip) end;

  if v_ip_hash is not null then
    select count(*) into v_ip_recent
    from public.marketplace_leads l
    where l.ip_hash = v_ip_hash
      and l.created_at > now() - interval '1 hour';
    if v_ip_recent >= c_ip_per_hour then
      return null;
    end if;
  end if;

  -- Per-provider billable cap (see constants). Over the cap → still a lead, but 'free'
  -- and flagged for admin review, so a flood cannot drain the provider's balance.
  select
    count(*) filter (where l.created_at > now() - interval '1 hour'),
    count(*)
    into v_billable_hour, v_billable_day
  from public.marketplace_leads l
  where l.provider_id = p_provider_id
    and l.status = 'billable'
    and l.created_at > now() - interval '1 day';
  if v_billable_hour >= c_provider_billable_per_hour or v_billable_day >= c_provider_billable_per_day then
    v_status := 'free';
    v_needs_review := true;
    v_review_reason := 'over_cap';
  end if;

  insert into public.marketplace_leads
    (provider_id, source, dog_summary, visitor_id, ip_hash, status, needs_review, review_reason)
  values
    (p_provider_id, p_source, v_summary, p_visitor_id, v_ip_hash, v_status, v_needs_review, v_review_reason)
  returning id into v_new;

  return v_new;
end;
$$;

revoke all on function public.record_lead(text, text, jsonb, text) from public;
grant execute on function public.record_lead(text, text, jsonb, text) to anon, authenticated;

-- ── 8. admin_adjust_lead_credits (the only balance write path) ──────────────
create or replace function public.admin_adjust_lead_credits(
  p_provider_id text,
  p_delta_nis integer,
  p_reason text
)
returns integer
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_total integer;
begin
  if not exists (
    select 1 from public.profiles
    where profiles.id = auth.uid() and profiles.role = 'admin'
  ) then
    raise exception 'admin_adjust_lead_credits: admin only' using errcode = '42501';
  end if;
  if p_delta_nis is null or p_delta_nis = 0 then
    raise exception 'admin_adjust_lead_credits: delta must be non-zero' using errcode = '22023';
  end if;
  if p_reason is null or length(btrim(p_reason)) = 0 then
    raise exception 'admin_adjust_lead_credits: reason required' using errcode = '22023';
  end if;
  if not exists (select 1 from public.marketplace_providers where id = p_provider_id) then
    raise exception 'admin_adjust_lead_credits: unknown provider' using errcode = '22023';
  end if;

  insert into public.marketplace_lead_credit_adjustments (provider_id, delta_nis, reason, created_by)
  values (p_provider_id, p_delta_nis, btrim(p_reason), auth.uid());

  insert into public.marketplace_provider_lead_balance (provider_id, credits_nis, updated_at)
  values (p_provider_id, p_delta_nis, timezone('utc', now()))
  on conflict (provider_id) do update
    set credits_nis = public.marketplace_provider_lead_balance.credits_nis + excluded.credits_nis,
        updated_at = excluded.updated_at
  returning credits_nis into v_total;

  return v_total;
end;
$$;

revoke all on function public.admin_adjust_lead_credits(text, integer, text) from public, anon;
grant execute on function public.admin_adjust_lead_credits(text, integer, text) to authenticated;

-- ── 9. admin_set_provider_owner ─────────────────────────────────────────────
-- Links a provider to the account with this email (claimed_by + claim_status='claimed').
-- p_owner_email NULL/empty → unlink (claimed_by := NULL; claim_status untouched).
create or replace function public.admin_set_provider_owner(
  p_provider_id text,
  p_owner_email text
)
returns uuid
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_user uuid;
  v_matches integer;
begin
  if not exists (
    select 1 from public.profiles
    where profiles.id = auth.uid() and profiles.role = 'admin'
  ) then
    raise exception 'admin_set_provider_owner: admin only' using errcode = '42501';
  end if;
  if not exists (select 1 from public.marketplace_providers where id = p_provider_id) then
    raise exception 'admin_set_provider_owner: unknown provider' using errcode = '22023';
  end if;

  if p_owner_email is null or length(btrim(p_owner_email)) = 0 then
    update public.marketplace_providers
      set claimed_by = null
      where id = p_provider_id;
    return null;
  end if;

  -- Look the account up in auth.users, NOT public.profiles: profiles.email is user-
  -- editable (profiles_update_own + the AuthContext upsert), so a user could set their
  -- profile email to a provider's address and be linked to that provider. auth.users.email
  -- is owned by Supabase Auth, and requiring email_confirmed_at proves the inbox.
  -- Exactly one confirmed match, or refuse.
  select count(*), min(u.id::text)::uuid
    into v_matches, v_user
  from auth.users u
  where lower(u.email) = lower(btrim(p_owner_email))
    and u.email_confirmed_at is not null;

  if v_matches = 0 then
    raise exception 'admin_set_provider_owner: no confirmed account with that email' using errcode = '22023';
  elsif v_matches > 1 then
    raise exception 'admin_set_provider_owner: more than one account with that email' using errcode = '22023';
  end if;

  update public.marketplace_providers
    set claimed_by = v_user::text,
        claim_status = 'claimed',
        claimed_at = coalesce(claimed_at, timezone('utc', now()))
    where id = p_provider_id;

  return v_user;
end;
$$;

revoke all on function public.admin_set_provider_owner(text, text) from public, anon;
grant execute on function public.admin_set_provider_owner(text, text) to authenticated;

-- ── 10. my_lead_providers ───────────────────────────────────────────────────
-- The providers the signed-in user owns (published or not). Empty for anyone else.
create or replace function public.my_lead_providers()
returns table (id text, name text, slug text)
language sql
stable
security definer
set search_path = public
as $$
  select mp.id, mp.name, mp.slug
  from public.marketplace_providers mp
  where auth.uid() is not null
    and mp.claim_status = 'claimed'
    and mp.claimed_by = auth.uid()::text
  order by mp.name;
$$;

revoke all on function public.my_lead_providers() from public, anon;
grant execute on function public.my_lead_providers() to authenticated;

-- ── 11. lead_totals ─────────────────────────────────────────────────────────
-- Per-provider totals computed in the DB (no client row limit). Same visibility as the
-- table RLS: an admin gets every provider that has leads or credit; an owner gets only
-- the providers they own; anyone else gets zero rows.
--   p_month       'YYYY-MM' (Asia/Jerusalem calendar month) filters the COUNT columns;
--                 NULL = all time. The balance columns are always lifetime.
--   p_provider_id optional single-provider filter.
create or replace function public.lead_totals(
  p_month text default null,
  p_provider_id text default null
)
returns table (
  provider_id text,
  total_leads integer,
  billable_leads integer,
  free_leads integer,
  refunded_leads integer,
  needs_review_leads integer,
  billable_nis integer,
  credits_nis integer,
  lifetime_billable_nis integer,
  balance_nis integer
)
language plpgsql
stable
security definer
set search_path = public
as $$
#variable_conflict use_column
declare
  v_is_admin boolean;
begin
  if auth.uid() is null then
    return;
  end if;
  if p_month is not null and p_month !~ '^\d{4}-(0[1-9]|1[0-2])$' then
    raise exception 'lead_totals: month must be YYYY-MM' using errcode = '22023';
  end if;

  select exists (
    select 1 from public.profiles
    where profiles.id = auth.uid() and profiles.role = 'admin'
  ) into v_is_admin;

  return query
  with visible as (
    select mp.id
    from public.marketplace_providers mp
    where (p_provider_id is null or mp.id = p_provider_id)
      and (
        v_is_admin
        or (mp.claim_status = 'claimed' and mp.claimed_by = auth.uid()::text)
      )
  ),
  period as (
    select l.provider_id,
      count(*)::integer as total_leads,
      (count(*) filter (where l.status = 'billable'))::integer as billable_leads,
      (count(*) filter (where l.status = 'free'))::integer as free_leads,
      (count(*) filter (where l.status = 'refunded'))::integer as refunded_leads,
      (count(*) filter (where l.needs_review))::integer as needs_review_leads,
      coalesce(sum(l.price_nis) filter (where l.status = 'billable'), 0)::integer as billable_nis
    from public.marketplace_leads l
    join visible v on v.id = l.provider_id
    where p_month is null
       or to_char(l.created_at at time zone 'Asia/Jerusalem', 'YYYY-MM') = p_month
    group by l.provider_id
  ),
  lifetime as (
    select l.provider_id,
      coalesce(sum(l.price_nis) filter (where l.status = 'billable'), 0)::integer as lifetime_billable_nis
    from public.marketplace_leads l
    join visible v on v.id = l.provider_id
    group by l.provider_id
  ),
  ids as (
    select lt.provider_id from lifetime lt
    union
    select b.provider_id from public.marketplace_provider_lead_balance b join visible v on v.id = b.provider_id
    union
    -- an owner always gets a row for each provider they own, even with no leads yet
    select v.id from visible v where not v_is_admin
  )
  select ids.provider_id,
    coalesce(p.total_leads, 0),
    coalesce(p.billable_leads, 0),
    coalesce(p.free_leads, 0),
    coalesce(p.refunded_leads, 0),
    coalesce(p.needs_review_leads, 0),
    coalesce(p.billable_nis, 0),
    coalesce(b.credits_nis, 0),
    coalesce(lt.lifetime_billable_nis, 0),
    coalesce(b.credits_nis, 0) - coalesce(lt.lifetime_billable_nis, 0)
  from ids
  left join period p on p.provider_id = ids.provider_id
  left join lifetime lt on lt.provider_id = ids.provider_id
  left join public.marketplace_provider_lead_balance b on b.provider_id = ids.provider_id
  order by coalesce(p.billable_nis, 0) desc, coalesce(p.total_leads, 0) desc, ids.provider_id;
end;
$$;

revoke all on function public.lead_totals(text, text) from public, anon;
grant execute on function public.lead_totals(text, text) to authenticated;

-- ── MANUAL VERIFICATION (SQL editor / psql, after applying) ─────────────────
-- vitest cannot exercise Postgres RLS. Verify at the DB level:
-- 1) anon has no direct access:
--      set role anon; select * from public.marketplace_leads;            -- permission denied
--      insert into public.marketplace_leads (provider_id, source, visitor_id)
--        values ('<pid>', 'phone_reveal', 'xxxxxxxxxx');                  -- permission denied
--      reset role;
-- 2) anon can record, and dedupe works:
--      set role anon;
--      select public.record_lead('<published pid>', 'phone_reveal', '{"size":"large","ownerName":"x"}', 'visitor_test_1');
--      select public.record_lead('<published pid>', 'whatsapp_click', '{}', 'visitor_test_1');  -- same id
--      reset role;
--      select dog_summary from public.marketplace_leads where visitor_id = 'visitor_test_1';    -- no ownerName
-- 3) unpublished provider is refused:
--      set role anon; select public.record_lead('<unpublished pid>', 'phone_reveal', '{}', 'visitor_test_2'); -- error 22023
-- 4) owner sees only own leads; non-owner authenticated user sees 0 rows; admin sees all.
--    `select visitor_id from marketplace_leads` as authenticated → permission denied (column not granted).
-- 5) non-admin authenticated: update marketplace_leads set status='refunded', refund_reason='x' → 0 rows;
--    select public.admin_adjust_lead_credits('<pid>', 600, 'x') → error 42501.
-- 6) owner link uses auth.users: set your profiles.email to another user's address, then
--    admin_set_provider_owner('<pid>', '<that address>') links the REAL auth owner (or
--    refuses if unconfirmed / no match / more than one match) — never the spoofer.
-- 7) as an admin JWT: select public.record_lead(...) → NULL, no row inserted.
-- 8) 6 different visitors to one provider within an hour → 5 'billable', the 6th 'free'
--    with needs_review = true, review_reason = 'over_cap'. 21st billable in 24h → same.
-- 9) select * from public.lead_totals('2026-12') as owner → own providers only; as admin →
--    all; as a non-owner → 0 rows; as anon → permission denied.
