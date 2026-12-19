-- PawMate — DB catch-up bundle (PAW-DEPLOY-1), built 2026-12-18
--
-- HOW TO RUN: run supabase/deploy/2026-12-18-precheck.sql first, then paste this whole
-- file into the Supabase dashboard SQL editor and press Run, then run
-- supabase/deploy/2026-12-18-postcheck.sql. See supabase/deploy/README-he.md.
--
-- WHAT IT IS: these files, in filename order, each under a FILE: header:
--   supabase/migrations/20260321_growth_and_editor_fields.sql
--   supabase/migrations/20260321_unique_analytics.sql
--   supabase/migrations/20260615_pawmate_matching_columns.sql
--   supabase/migrations/20260616_pawmate_reactivity_level.sql
--   supabase/migrations/20260818_analytics_event_context.sql
--   supabase/migrations/20260818_blog_slug_cleanup_and_constraint.sql
--   supabase/migrations/20260818_pawmate_fix_profile_role_escalation.sql
--   supabase/migrations/20260818_pawmate_fix_profile_role_escalation_insert.sql
--   supabase/migrations/20260818_pawmate_provider_claims.sql
--   supabase/migrations/20260818_pawmate_unpublish_demo_providers.sql
--   supabase/migrations/20260819_provider_claim_columns_revoke_anon.sql
--   supabase/migrations/20260822_pawmate_fix_unpublished_provider_public_read.sql
--   supabase/migrations/20260822_pawmate_fix_unpublished_review_public_read.sql
--   supabase/migrations/20261218_pawmate_leads.sql
--   supabase/seed/pawmate-categories.sql
-- The original migration files are NOT modified. Where a file was not safe to run on
-- a DB in any state, or twice, the bundle copy is adjusted; every adjustment is marked
-- "BUNDLE CHANGE".
--
-- ONE TRANSACTION: everything below runs between begin; and commit;. If any statement
-- fails, nothing is kept. Safe to run on a DB with none, some or all of these applied,
-- and safe to run twice.
--
-- DATA IT CHANGES (only in the states listed; a second run changes nothing more):
--   * analytics_events (20260321_unique_analytics): fills visitor_key = id where empty;
--     if visitor_key existed WITHOUT the unique index, DELETES duplicate rows with the
--     same (provider_id, event_type, visitor_key), keeping the earliest. The precheck
--     row "data: analytics duplicate rows to delete" shows how many.
--   * marketplace_subscription_plans: inserts the 3 plans if missing (never overwrites).
--   * blog_articles / site_content (20260818 blog slugs): renames 5 old Hebrew comma
--     slugs to ASCII slugs; rewrites site_content 'homepage_article_slugs' while it still
--     holds an old slug.
--   * marketplace_providers (20260818 claims): when claim_status is new, every existing
--     provider is set to claim_status = 'claimed' (one time only).
--   * marketplace_providers (20260818 unpublish demo): sets is_published = false,
--     is_featured = false, is_recommended_in_city = false, source = 'demo_seed' (if empty)
--     on rows named דני המאלף / פנסיון גן עדן / ד״ר שרה וטרינרית / מיכל הדוג ווקרית /
--     ספא לכלבים - ברבי / יוסי הצלם / WOOF / בית הכלב - מוסד לימודי, or slug אאאא.
--     Not a delete. The precheck lists the matching rows: check none is a real business.
--   * marketplace_categories (seed): inserts/updates the 8 canonical categories.
-- PERMISSION CHANGES: anon loses table-level SELECT on marketplace_providers and gets
--   SELECT on every column except claim_token / claimed_by (20260819); public read of
--   providers/reviews is limited to published rows (20260822); profiles.role can no
--   longer be self-changed (20260818 role escalation fixes).

begin;

-- ============================================================================
-- FILE: supabase/migrations/20260321_growth_and_editor_fields.sql   (bundle-adjusted, see BUNDLE CHANGE)
-- ============================================================================

alter table public.blog_articles
  add column if not exists content_html text,
  add column if not exists checklist_enabled boolean not null default false,
  add column if not exists checklist_label text,
  add column if not exists checklist_file_url text;

alter table public.marketplace_providers
  add column if not exists business_logo text,
  add column if not exists profile_image text,
  add column if not exists contact_name text,
  add column if not exists first_name text,
  add column if not exists last_name text,
  add column if not exists slogan text,
  add column if not exists first_meeting_price text,
  add column if not exists price_range_label text,
  add column if not exists pricing_options jsonb not null default '[]'::jsonb,
  add column if not exists client_tags text[] not null default '{}'::text[],
  add column if not exists embedded_videos jsonb not null default '[]'::jsonb,
  add column if not exists feature_access jsonb not null default '{}'::jsonb,
  add column if not exists plan_key text not null default 'pilot-free',
  add column if not exists pilot_free_until date,
  add column if not exists hide_availability boolean not null default true;

create table if not exists public.marketplace_subscription_plans (
  key text primary key,
  name text not null,
  description text not null default '',
  monthly_price numeric(10,2),
  yearly_price numeric(10,2),
  is_active boolean not null default true,
  display_order integer not null default 0,
  feature_rules jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists marketplace_subscription_plans_set_updated_at on public.marketplace_subscription_plans;
create trigger marketplace_subscription_plans_set_updated_at
before update on public.marketplace_subscription_plans
for each row execute function public.handle_updated_at();

alter table public.marketplace_subscription_plans enable row level security;

drop policy if exists "marketplace_subscription_plans_public_read" on public.marketplace_subscription_plans;
create policy "marketplace_subscription_plans_public_read"
on public.marketplace_subscription_plans
for select
to anon, authenticated
using (true);

drop policy if exists "marketplace_subscription_plans_admin_manage" on public.marketplace_subscription_plans;
create policy "marketplace_subscription_plans_admin_manage"
on public.marketplace_subscription_plans
for all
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

create table if not exists public.contact_submissions (
  id text primary key,
  contact_type text not null check (contact_type in ('provider', 'advertiser', 'customer', 'other')),
  full_name text not null,
  business_name text,
  email text not null,
  phone text not null,
  area text,
  provider_type text,
  advertiser_budget text,
  dog_name text,
  dog_needs text,
  message text not null,
  extra_details jsonb not null default '{}'::jsonb,
  status text not null default 'new' check (status in ('new', 'in_progress', 'closed')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists contact_submissions_set_updated_at on public.contact_submissions;
create trigger contact_submissions_set_updated_at
before update on public.contact_submissions
for each row execute function public.handle_updated_at();

alter table public.contact_submissions enable row level security;

drop policy if exists "contact_submissions_public_insert" on public.contact_submissions;
create policy "contact_submissions_public_insert"
on public.contact_submissions
for insert
to anon, authenticated
with check (true);

drop policy if exists "contact_submissions_admin_read" on public.contact_submissions;
create policy "contact_submissions_admin_read"
on public.contact_submissions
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

drop policy if exists "contact_submissions_admin_manage" on public.contact_submissions;
create policy "contact_submissions_admin_manage"
on public.contact_submissions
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

insert into public.marketplace_subscription_plans (key, name, description, monthly_price, yearly_price, display_order, feature_rules)
values
  (
    'pilot-free',
    'Pilot Free',
    'All provider features unlocked during the initial pilot period.',
    0,
    0,
    0,
    jsonb_build_object(
      'galleryLimit', 10,
      'videoLimit', 3,
      'pricingRowsLimit', 5,
      'allFeaturesUnlocked', true
    )
  ),
  (
    'starter',
    'Starter',
    'Future starter package for smaller providers.',
    0,
    0,
    1,
    jsonb_build_object(
      'galleryLimit', 5,
      'videoLimit', 1,
      'pricingRowsLimit', 2
    )
  ),
  (
    'pro',
    'Pro',
    'Future premium package with expanded media and content options.',
    0,
    0,
    2,
    jsonb_build_object(
      'galleryLimit', 10,
      'videoLimit', 3,
      'pricingRowsLimit', 5
    )
  )
-- BUNDLE CHANGE: the original overwrites existing plans (name, prices, rules,
-- is_active) on every run. Here we only insert plans that are missing, so edits
-- made in the admin panel are never reset.
on conflict (key) do nothing;

-- ============================================================================
-- FILE: supabase/migrations/20260321_unique_analytics.sql
-- ============================================================================

alter table public.analytics_events
  add column if not exists visitor_key text;

update public.analytics_events
set visitor_key = id
where visitor_key is null;

alter table public.analytics_events
  alter column visitor_key set not null;

-- De-duplicate any rows that share (provider_id, event_type, visitor_key) before
-- building the unique index, otherwise CREATE UNIQUE INDEX aborts on populated live data.
-- Such duplicates can exist from the trackEvent plain-insert fallback that runs while this
-- index is missing (42P10 graceful-degrade path). Keep the earliest row per tuple.
delete from public.analytics_events a
using public.analytics_events b
where a.provider_id = b.provider_id
  and a.event_type = b.event_type
  and a.visitor_key = b.visitor_key
  and a.created_at > b.created_at;

delete from public.analytics_events a
using public.analytics_events b
where a.provider_id = b.provider_id
  and a.event_type = b.event_type
  and a.visitor_key = b.visitor_key
  and a.created_at = b.created_at
  and a.id > b.id;

create unique index if not exists analytics_events_unique_visitor_event
on public.analytics_events (provider_id, event_type, visitor_key);

-- ============================================================================
-- FILE: supabase/migrations/20260615_pawmate_matching_columns.sql
-- ============================================================================

-- PAW-T10: matching columns migration 2026-06-15
-- Adds dog-acceptance fields to marketplace_providers and extended dog-profile fields
-- to dog_profiles to back the matching wizard / match engine.
-- All columns are nullable (or have safe defaults) and use IF NOT EXISTS so the
-- migration is idempotent and safe to re-run.

alter table public.marketplace_providers
  add column if not exists accepts_dog_sizes text[],
  add column if not exists accepts_energy_levels text[],
  add column if not exists accepts_reactivity_levels text[],
  add column if not exists accepts_aggression boolean default false,
  add column if not exists accepts_puppies boolean default true,
  add column if not exists accepts_unneutered boolean default true,
  add column if not exists accepts_anxious_dogs boolean default true,
  add column if not exists avoids_dog_types text[];

alter table public.dog_profiles
  add column if not exists energy_level text,
  add column if not exists sleep_place text,
  add column if not exists stranger_behavior text[],
  add column if not exists dog_behavior text[],
  add column if not exists sensitivities text[],
  add column if not exists main_problem text,
  add column if not exists neutered_spayed boolean,
  add column if not exists weight numeric,
  add column if not exists notes text;

-- ============================================================================
-- FILE: supabase/migrations/20260616_pawmate_reactivity_level.sql
-- ============================================================================

-- PAW-DEF-002: reactivity_level column on dog_profiles 2026-06-16
-- The reactivity_level field ("low" | "moderate" | "high") is derived by the
-- matching wizard (walker category) and used by the match engine to compare
-- against provider.accepts_reactivity_levels. It was wired through the
-- DogProfile type + match engine + localStorage path but the Supabase column
-- was missing, so signed-in users' reactivity signal silently round-tripped
-- as undefined.
-- Column is nullable: existing rows (and any non-walker wizard run) have no value.

alter table public.dog_profiles
  add column if not exists reactivity_level text;

-- ============================================================================
-- FILE: supabase/migrations/20260818_analytics_event_context.sql
-- ============================================================================

-- PAW-WA-HANDOFF / PAW-REVEAL-TRACK: add lightweight context to analytics_events.
--
-- SAFE / ADDITIVE migration: two nullable text columns only. No drops, no renames,
-- no backfill, no NOT NULL on populated data → fully reversible and cannot break any
-- existing INSERT (the app already writes category/city only when present).
--
-- Purpose: the WhatsApp lead-handoff click and the phone/whatsapp reveal both log a
-- (provider_id, event_type, category, city, timestamp) row. category + city let us
-- report per-category / per-city demand and power the provider recruitment pitch
-- ("PawMate sent you N leads in <city> this month") without a join back to
-- marketplace_providers at read time.
--
-- NOTE: applied to the LIVE Supabase project by the owner (no service-role key on the
-- build machine — see memory/developer-notes.md 2026-08-18). Until it is applied live,
-- the client's trackEvent()/logProviderInteraction() degrade gracefully (PGRST204
-- "column not found" → retry the insert without category/city), so shipping the app
-- before this migration lands cannot drop a click.

alter table public.analytics_events
  add column if not exists category text;

alter table public.analytics_events
  add column if not exists city text;

-- ============================================================================
-- FILE: supabase/migrations/20260818_blog_slug_cleanup_and_constraint.sql   (bundle-adjusted, see BUNDLE CHANGE)
-- ============================================================================

-- PAW-SEO-SLUGS: migrate keyword-stuffed comma/space Hebrew blog slugs to clean
-- single-topic ASCII slugs, fix the homepage featured-slugs reference, and add a
-- CHECK constraint so keyword-stuffed comma/space slugs can never recur.
--
-- Context: blog_articles.slug is the PRIMARY KEY and is used as the public URL
-- (/blog/<slug>). No foreign key references it, so updating the PK in place is safe.
-- Old→new URL redirects are handled client-side in src/App.tsx (React Router
-- <Navigate replace>), following the existing /blog/summer-origin-story pattern.
--
-- Slug map (old keyword-stuffed → new clean single-topic):
--   'פנסיון, פנסיון אילוף, פנסיון ביתי'                         -> 'dog-boarding'
--   'אילוף כלבים, מאלף כלבים, מאלפת כלבים'                       -> 'choosing-dog-trainer'
--   'אילוף חיובי, אילוף שלילי אילוף משולב , השיטה המשולבת'      -> 'training-methods'
--   'אילוף גורים, חינוך גורים, גור כלבים'                       -> 'puppy-training'
--   'חנות חיות'                                                  -> 'choosing-pet-store'

-- BUNDLE CHANGE: inner begin; removed (the bundle is one transaction).

-- 1) Migrate the article slugs (PK update in place).
-- BUNDLE CHANGE: each rename is skipped when the new slug already exists
-- (otherwise a primary-key clash would roll back the whole bundle).
update public.blog_articles set slug = 'dog-boarding'         where slug = 'פנסיון, פנסיון אילוף, פנסיון ביתי'
  and not exists (select 1 from public.blog_articles b2 where b2.slug = 'dog-boarding');
update public.blog_articles set slug = 'choosing-dog-trainer' where slug = 'אילוף כלבים, מאלף כלבים, מאלפת כלבים'
  and not exists (select 1 from public.blog_articles b2 where b2.slug = 'choosing-dog-trainer');
update public.blog_articles set slug = 'training-methods'      where slug = 'אילוף חיובי, אילוף שלילי אילוף משולב , השיטה המשולבת'
  and not exists (select 1 from public.blog_articles b2 where b2.slug = 'training-methods');
update public.blog_articles set slug = 'puppy-training'        where slug = 'אילוף גורים, חינוך גורים, גור כלבים'
  and not exists (select 1 from public.blog_articles b2 where b2.slug = 'puppy-training');
update public.blog_articles set slug = 'choosing-pet-store'    where slug = 'חנות חיות'
  and not exists (select 1 from public.blog_articles b2 where b2.slug = 'choosing-pet-store');

-- 2) Rewrite the homepage featured-article slug list (site_content) so the
--    homepage cards keep pointing at real articles after the rename. This also
--    drops the orphan 'פנסיון' entry (never matched any article slug) and dedupes.
update public.site_content
set value = to_jsonb(array[
  'dog-boarding',
  'choosing-dog-trainer',
  'training-methods',
  'puppy-training',
  'choosing-pet-store',
  'וטרינר'
]::text[])
where key = 'homepage_article_slugs'
  -- BUNDLE CHANGE: only rewrite the list while it still holds an old slug, so a
  -- second run never overwrites a list the owner edited afterwards.
  and jsonb_typeof(value) = 'array'
  and value ?| array[
    'פנסיון, פנסיון אילוף, פנסיון ביתי',
    'אילוף כלבים, מאלף כלבים, מאלפת כלבים',
    'אילוף חיובי, אילוף שלילי אילוף משולב , השיטה המשולבת',
    'אילוף גורים, חינוך גורים, גור כלבים',
    'חנות חיות',
    'פנסיון'
  ];

-- 3) Prevent recurrence: reject slugs containing a comma or any whitespace.
--    (URL-safe slugs never contain ',' or spaces.) Non-ASCII single-word Hebrew
--    slugs like 'וטרינר' remain allowed — this constraint only blocks the
--    keyword-stuffed / multi-word pattern that PAW-SEO-SLUGS targets.
-- BUNDLE CHANGE: if some OTHER article still has a comma/space slug, the original
-- ADD CONSTRAINT would fail and roll back the whole bundle. In that case the
-- constraint is added NOT VALID: it still blocks every new/edited bad slug, and the
-- old rows are listed in a NOTICE (and by the precheck) for a manual fix.
alter table public.blog_articles
  drop constraint if exists blog_articles_slug_no_comma_or_space;
do $bundle_blog$
declare
  bad text;
begin
  select string_agg(slug, ' | ') into bad from public.blog_articles where slug ~ '[,\s]';
  if bad is null then
    alter table public.blog_articles
      add constraint blog_articles_slug_no_comma_or_space
      check (slug !~ '[,\s]');
  else
    alter table public.blog_articles
      add constraint blog_articles_slug_no_comma_or_space
      check (slug !~ '[,\s]') not valid;
    raise notice 'blog_articles_slug_no_comma_or_space added NOT VALID; existing bad slugs: %', bad;
  end if;
end
$bundle_blog$;

-- BUNDLE CHANGE: inner commit; removed (the bundle is one transaction).

-- ============================================================================
-- FILE: supabase/migrations/20260818_pawmate_fix_profile_role_escalation.sql
-- ============================================================================

-- PAW-SEC-ROLE-ESCALATION (P0, CRITICAL) — 2026-08-18
--
-- VULNERABILITY (found by bug-reviewer security review; site is LIVE):
--   The `profiles_update_own` RLS policy in 20260316_initial_schema.sql:140-146 is
--     for update using (auth.uid() = id) with check (auth.uid() = id)
--   with NO column restriction and NO guard on the `role` column. Postgres RLS is
--   ROW-level, not COLUMN-level, so this policy lets any authenticated user run
--     UPDATE public.profiles SET role = 'admin' WHERE id = auth.uid();
--   via the public (anon/authenticated) Supabase client and self-promote to admin.
--   That admin bit is the gate on EVERY admin-only check app-wide — the
--   site_content admin RLS, the marketplace_provider_claims admin RLS, and the
--   marketplace_providers admin-only UPDATE policy that PAW-CLAIM-MODEL's ownership
--   transitions rely on. One self-UPDATE undermines all of them.
--
-- FIX (column-level protection via a BEFORE UPDATE trigger, since RLS can't do it):
--   A BEFORE UPDATE trigger on public.profiles that SILENTLY REVERTS any change to
--   `role` (NEW.role := OLD.role) unless the actor is privileged. "Privileged" =
--     (a) no authenticated end-user in context (auth.uid() IS NULL) — i.e. the
--         service_role key, a SECURITY DEFINER function, a superuser, or a raw SQL
--         console. Service-role / SQL is exactly how the owner legitimately
--         promotes an admin, and it bypasses RLS but NOT triggers, so it must be
--         allowed here; OR
--     (b) the acting user is ALREADY an admin (looked up live from profiles).
--
--   WHY SILENT REVERT AND NOT `RAISE EXCEPTION`:
--   The app (src/contexts/AuthContext.tsx `ensureSupabaseUserRecords`) upserts
--   profiles with role:'user' on EVERY session load. For an existing admin that
--   upsert runs as an UPDATE that sets role 'admin' -> 'user'. A RAISE EXCEPTION
--   would throw on that legitimate login upsert and log the admin out (the app
--   .catch()es it and clears the user). Silent revert instead keeps the admin as
--   admin (reverts 'admin'->'user' back to 'admin') AND blocks a normal user's
--   'user'->'admin' self-escalation. It is transparent to the working app.
--
-- SCOPE / SAFETY:
--   * Additive + idempotent: creates a function + trigger with DROP IF EXISTS; does
--     not alter the old policy or any data. Re-runnable.
--   * Does NOT touch the service-role path: service_role bypasses RLS and here has
--     auth.uid() = NULL, so branch (a) lets the owner keep promoting admins.
--   * Does NOT break login for existing admins (see silent-revert rationale above).
--   * Note on client-supplied signup metadata: with this trigger, a self-declared
--     `role:'admin'` in signup metadata is NOT honored on the profiles UPDATE path
--     for a non-admin actor (that self-declaration is itself an escalation vector).
--     The owner's real admin-bootstrap path is service-role / SQL (branch a), which
--     is unaffected. This is the intended, more-secure behavior.

set search_path = public;

-- Guard function: revert any role change attempted by a non-privileged actor.
create or replace function public.enforce_profiles_role_immutable()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  actor uuid := auth.uid();
  actor_is_admin boolean := false;
begin
  -- Fast path: role unchanged -> nothing to guard (covers the app's role:'user'
  -- session-load upsert for ordinary users, and any non-role column edit).
  if new.role is not distinct from old.role then
    return new;
  end if;

  -- Branch (a): no end-user JWT in context => service_role / SECURITY DEFINER /
  -- superuser / SQL console. This is the owner's legitimate admin-promotion path.
  if actor is null then
    return new;
  end if;

  -- Branch (b): the acting user is ALREADY an admin -> allow the role change.
  select exists (
    select 1 from public.profiles p
    where p.id = actor and p.role = 'admin'
  ) into actor_is_admin;

  if actor_is_admin then
    return new;
  end if;

  -- Otherwise: a non-privileged authenticated user tried to change a role.
  -- Silently revert the role column; all other column edits are preserved so the
  -- legitimate self-update (name/username/etc.) still succeeds.
  new.role := old.role;
  return new;
end;
$$;

-- Lock down the function so the anon/authenticated PostgREST roles cannot redefine
-- or call it out-of-band (defense in depth; the trigger fires it internally).
revoke all on function public.enforce_profiles_role_immutable() from public;

drop trigger if exists profiles_enforce_role_immutable on public.profiles;
create trigger profiles_enforce_role_immutable
before update on public.profiles
for each row execute function public.enforce_profiles_role_immutable();

-- ── MANUAL VERIFICATION (run in the Supabase SQL editor / psql) ──────────────
-- The project's unit tests (vitest + jsdom) cannot exercise Postgres RLS/triggers
-- (no live DB in the test runner), so verify at the DB level:
--
-- 1) Reproduce the OLD vuln is now CLOSED, as a NON-admin authenticated user:
--    Using an ordinary user's JWT (anon key + that user's session), run:
--      update public.profiles set role = 'admin' where id = auth.uid();
--      select role from public.profiles where id = auth.uid();
--    EXPECTED: role is still 'user' (the update "succeeds" but role is reverted).
--
-- 2) A non-role self-edit still works for that same non-admin user:
--      update public.profiles set username = 'new_name' where id = auth.uid();
--      select username, role from public.profiles where id = auth.uid();
--    EXPECTED: username changed, role still 'user'.
--
-- 3) Existing-admin login is NOT broken (simulates AuthContext's role:'user'
--    session-load upsert running as that admin):
--      -- as the admin's own JWT:
--      update public.profiles set role = 'user' where id = auth.uid();
--      select role from public.profiles where id = auth.uid();
--    EXPECTED: role stays 'admin' (reverted), admin keeps admin.
--
-- 4) Owner admin-promotion via service role still works (service_role key / SQL
--    console, auth.uid() IS NULL):
--      update public.profiles set role = 'admin' where id = '<target-user-id>';
--      select role from public.profiles where id = '<target-user-id>';
--    EXPECTED: role = 'admin'.

-- ============================================================================
-- FILE: supabase/migrations/20260818_pawmate_fix_profile_role_escalation_insert.sql
-- ============================================================================

-- PAW-SEC-ROLE-ESCALATION-2 (P0, CRITICAL) — 2026-08-18
--
-- SECOND, INSERT-PATH LEG of the role-escalation fix. This migration MUST be
-- applied TOGETHER with 20260818_pawmate_fix_profile_role_escalation.sql (the
-- UPDATE-trigger leg). Applying only one leaves the other write path open.
--
-- VULNERABILITY (found by bug-reviewer adversarially re-reviewing the UPDATE fix;
-- site is LIVE):
--   The UPDATE-trigger fix (enforce_profiles_role_immutable) closed the UPDATE
--   path into profiles.role, but there is a SECOND, equally exploitable path via
--   INSERT that the UPDATE trigger does NOT cover:
--
--     public.handle_new_user()  (20260316_initial_schema.sql:94-119) is a
--     SECURITY DEFINER trigger AFTER INSERT ON auth.users that seeds the profiles
--     row and set its role DIRECTLY from client-supplied signup metadata:
--         case when coalesce(new.raw_user_meta_data->>'role','user')='admin'
--              then 'admin' else 'user' end
--
--   Because it is SECURITY DEFINER it runs with auth.uid() = NULL and bypasses
--   RLS entirely, and it fires the instant an auth.users row is created (on
--   signUp(), regardless of email confirmation). Any attacker can call, directly
--   against the public anon key embedded in the frontend bundle:
--         supabase.auth.signUp({ email, password,
--           options: { data: { role: 'admin' } } })
--   and get profiles.role = 'admin' written on INSERT — achieving exactly the
--   outcome the UPDATE-trigger fix was meant to prevent, via a different write
--   path into the same column that gates every admin check app-wide (site_content
--   admin RLS, marketplace_provider_claims admin RLS, marketplace_providers
--   admin-only UPDATE, CMSContext isAdmin, etc.).
--
--   Note: the app's own signUp() wrapper (src/contexts/AuthContext.tsx) never
--   sends a `role` key in options.data (only username/first_name/welcome_line),
--   and ensureSupabaseUserRecords() always upserts role:'user'. So normal UI
--   signup is unaffected — this is a direct-anon-key attack, not reachable via
--   the normal UI. There is NO legitimate flow anywhere in src/ that sets
--   role='admin' via signUp metadata (grep-confirmed), so it is safe to fully
--   ignore raw_user_meta_data->>'role'.
--
-- FIX (approach b — remove the vulnerable expression at its source):
--   Redefine public.handle_new_user() so the seeded profiles row ALWAYS gets
--   role = 'user', ignoring raw_user_meta_data->>'role' entirely. All real admin
--   promotions go through the service-role key / SQL console (branch (a) of the
--   UPDATE trigger), which is the owner's existing, intended admin-bootstrap path.
--
--   Additionally, the ON CONFLICT DO UPDATE branch is hardened to NOT touch the
--   `role` column at all (drop `role = excluded.role`). Previously an admin whose
--   profiles row somehow pre-existed a re-fired trigger would be clobbered back to
--   the metadata-derived role; now an existing role is always preserved on the
--   conflict path. (This path is effectively unreachable in normal operation — a
--   new auth user always gets a fresh uuid — but preserving role is the correct,
--   defensive behavior.)
--
-- WHY THIS PLUS THE UPDATE TRIGGER (defense in depth):
--   * INSERT path (this file): the SECURITY DEFINER seed can no longer honor a
--     client-declared admin role. Closed at the source.
--   * UPDATE path (the sibling migration): a non-privileged user can no longer
--     self-promote via UPDATE profiles SET role='admin'. Silently reverted.
--   Together they lock every write path into profiles.role that a public-key
--   caller can reach. Direct-client INSERT into profiles is already blocked by
--   RLS (there is NO profiles INSERT policy for authenticated users; the only
--   INSERT path is this trigger), so no additional guard is needed there.
--
-- SCOPE / SAFETY:
--   * Additive + idempotent: `create or replace function` re-defines the function
--     in place and re-creates its trigger with DROP IF EXISTS. Re-runnable. Does
--     not alter data or any other object.
--   * Does NOT break normal signup: a brand-new user still gets a profiles row
--     with role='user' and full app access. Only the metadata-controlled 'admin'
--     branch is removed.
--   * Does NOT affect the owner's admin-promotion path (service-role / SQL, via
--     the UPDATE trigger's branch (a)).

set search_path = public;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, username, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'username', split_part(coalesce(new.email, ''), '@', 1)),
    -- SECURITY (PAW-SEC-ROLE-ESCALATION-2): role is ALWAYS 'user' on INSERT.
    -- Never derive it from raw_user_meta_data->>'role' — that value is fully
    -- attacker-controlled via a direct anon-key signUp() call. Real admin
    -- promotions go through the service-role key / SQL console only.
    'user'
  )
  on conflict (id) do update
    set email = excluded.email,
        username = excluded.username,
        -- Do NOT overwrite role on conflict: preserve whatever role the existing
        -- profiles row already holds (an established admin must stay admin).
        updated_at = timezone('utc', now());

  return new;
end;
$$;

-- Re-assert the trigger binding (idempotent; unchanged from the initial schema).
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

-- ── MANUAL VERIFICATION (run in the Supabase SQL editor / psql) ──────────────
-- The project's unit tests (vitest + jsdom) cannot exercise Postgres triggers
-- (no live DB in the test runner), so verify at the DB level:
--
-- 1) Reproduce the OLD vuln is now CLOSED — simulate the direct-anon-key attack.
--    Insert an auth.users row carrying attacker metadata role:'admin' (this is
--    what supabase.auth.signUp({options:{data:{role:'admin'}}}) produces):
--      -- as service_role / SQL console:
--      insert into auth.users (id, email, raw_user_meta_data)
--      values (gen_random_uuid(), 'attacker@example.com',
--              '{"role":"admin","username":"attacker"}'::jsonb)
--      returning id;  -- note the id
--      select role from public.profiles where email = 'attacker@example.com';
--    EXPECTED: role = 'user' (the injected 'admin' is ignored).
--
-- 2) Normal signup still works — a plain new user gets role='user':
--      insert into auth.users (id, email, raw_user_meta_data)
--      values (gen_random_uuid(), 'normal@example.com',
--              '{"username":"normal"}'::jsonb);
--      select role, username from public.profiles where email = 'normal@example.com';
--    EXPECTED: role = 'user', username = 'normal'.
--
-- 3) An established admin is NOT clobbered by a re-fire of the trigger for the
--    same id (ON CONFLICT preserves role):
--      -- given an existing profiles row with role='admin' for <id>, re-running
--      -- handle_new_user for that id (e.g. re-insert path) leaves role='admin'.
--    EXPECTED: role stays 'admin'.
--
-- 4) Owner admin-promotion via service role still works (unchanged; handled by
--    the UPDATE-trigger migration's branch (a), auth.uid() IS NULL):
--      update public.profiles set role = 'admin' where id = '<target-user-id>';
--      select role from public.profiles where id = '<target-user-id>';
--    EXPECTED: role = 'admin'.
--
-- ⚠️ DEPLOYMENT: apply BOTH 20260818_pawmate_fix_profile_role_escalation.sql
--    (UPDATE leg) AND this file (INSERT leg) to production together. Applying
--    only one leaves the other role-escalation write path open.

-- ============================================================================
-- FILE: supabase/migrations/20260818_pawmate_provider_claims.sql   (bundle-adjusted, see BUNDLE CHANGE)
-- ============================================================================

-- PAW-CLAIM-MODEL: unclaimed-provider + claim-flow model (2026-08-18)
-- Prerequisite for seeding ~1000 unclaimed businesses from public data (Google Places):
-- providers need a claim/ownership model before that seed can run.
--
-- Part 1: ownership/provenance columns on marketplace_providers.
-- Part 2: the marketplace_provider_claims request table.
--
-- All provider columns are added with IF NOT EXISTS and safe defaults so this
-- migration is idempotent and additive (no drops / renames / backfill of NOT NULL).

-- ── Part 1: ownership + provenance columns on marketplace_providers ──────────
-- BUNDLE CHANGE: remember whether claim_status existed BEFORE this step. The
-- one-time backfill below only runs when the column is new; on a re-run it would
-- otherwise flip later 'unclaimed' providers (source not set) to 'claimed'.
create temp table if not exists _paw_bundle_flags (k text primary key, v boolean) on commit drop;
insert into _paw_bundle_flags (k, v)
select 'claim_status_existed', exists (
  select 1 from information_schema.columns
  where table_schema = 'public' and table_name = 'marketplace_providers'
    and column_name = 'claim_status')
on conflict (k) do nothing;

alter table public.marketplace_providers
  -- lifecycle of ownership: seeded-but-unowned → someone requested it → verified owner
  add column if not exists claim_status text not null default 'unclaimed'
    check (claim_status in ('unclaimed', 'pending', 'claimed')),
  -- where this provider row originated (e.g. 'google_places', 'manual', 'onboarding')
  add column if not exists source text,
  -- external reference for the source (e.g. Google Places place_id) — audit / dedupe
  add column if not exists source_ref text,
  -- the profile / user id that claimed & verified ownership (nullable until claimed)
  add column if not exists claimed_by text,
  -- one-time token used to verify a pending claim (nullable; issued during claim flow)
  add column if not exists claim_token text,
  -- when ownership was confirmed (nullable until claimed)
  add column if not exists claimed_at timestamptz;

-- Existing seeded/onboarded providers should read as already-owned content, not as
-- "unclaimed" leads waiting to be claimed. Only the future public-data seed sets
-- claim_status='unclaimed' explicitly. Backfill existing rows to 'claimed' so the
-- new default does not retroactively slap an "unclaimed" badge on real onboarded
-- businesses. (Safe: touches only the new column, no data loss.)
update public.marketplace_providers
  set claim_status = 'claimed'
  where claim_status = 'unclaimed'
    and source is null
    -- BUNDLE CHANGE: only when claim_status was just added by this bundle.
    and not (select v from _paw_bundle_flags where k = 'claim_status_existed');

-- ── Part 2: claim request records ───────────────────────────────────────────
-- A claimant submits "this is my business" — captured here as a pending request.
-- Verification backend (approve/reject, token issuance) is intentionally out of
-- scope for this task; this table is the capture surface.
create table if not exists public.marketplace_provider_claims (
  id text primary key,
  provider_id text not null,
  provider_slug text,
  claimant_name text not null,
  contact_email text,
  contact_phone text,
  -- how the claimant says they'll prove ownership (free text: business docs,
  -- matching phone/email, social account, etc.)
  verification_method text not null,
  message text,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists marketplace_provider_claims_provider_id_idx
  on public.marketplace_provider_claims (provider_id);

drop trigger if exists marketplace_provider_claims_set_updated_at on public.marketplace_provider_claims;
create trigger marketplace_provider_claims_set_updated_at
before update on public.marketplace_provider_claims
for each row execute function public.handle_updated_at();

alter table public.marketplace_provider_claims enable row level security;

-- Anyone (anon or authenticated) may SUBMIT a claim request — this is a public
-- "claim your business" form, same access shape as contact_submissions.
-- SECURITY (defense-in-depth): the WITH CHECK forces status='pending' on insert so
-- a client that bypasses the app layer (posting directly to PostgREST) still cannot
-- self-mark a claim 'approved'/'rejected'. Advancing a claim's status — and, more
-- importantly, advancing a provider's claim_status (unclaimed→pending→claimed) — is
-- reachable ONLY via the admin/server path (admin RLS below + the providers table's
-- admin-only UPDATE policy). There is no client-writable ownership-transition path.
drop policy if exists "marketplace_provider_claims_public_insert" on public.marketplace_provider_claims;
create policy "marketplace_provider_claims_public_insert"
on public.marketplace_provider_claims
for insert
to anon, authenticated
with check (status = 'pending');

-- Only admins may read claims.
drop policy if exists "marketplace_provider_claims_admin_read" on public.marketplace_provider_claims;
create policy "marketplace_provider_claims_admin_read"
on public.marketplace_provider_claims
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

-- Only admins may update / delete claims (approve/reject later).
drop policy if exists "marketplace_provider_claims_admin_manage" on public.marketplace_provider_claims;
create policy "marketplace_provider_claims_admin_manage"
on public.marketplace_provider_claims
for all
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

-- ============================================================================
-- FILE: supabase/migrations/20260818_pawmate_unpublish_demo_providers.sql
-- ============================================================================

-- PAW-REMOVE-FAKES — OWNER DECISION 2026-08-18: NO FAKE PROVIDERS, ever.
--
-- Unpublishes the invented demo / placeholder providers that were live in
-- marketplace_providers. These rows do NOT trace to a real business (no verified
-- phone / source), which violates the standing policy that every provider must
-- trace to a real business with a source reference (see PAW-CLAIM-MODEL's
-- source / source_ref columns, migration 20260818_pawmate_provider_claims.sql).
--
-- Included: the 8 named demo/garbage rows from the OWNER DECISION card, i.e. the
-- original synthetic seed set (דני המאלף / פנסיון גן עדן / ד״ר שרה וטרינרית /
-- מיכל הדוג ווקרית / ספא לכלבים - ברבי / בית הכלב - מוסד לימודי) plus two manually
-- inserted junk rows (יוסי הצלם, and the PAW-DEF-011 test row "WOOF" whose slug is
-- the garbage placeholder "אאאא").
--
-- POLICY: is_published = false, NOT a hard delete. The rows stay in the table so
-- the removal is auditable and reversible. We also stamp source='demo_seed' (only
-- when source is currently NULL) so any future audit / seed-policy check can flag
-- them. We deliberately DO NOT touch claim_status: it has no reachable UI effect on
-- an unpublished row, and 'pending' would falsely imply an in-progress claim.
--
-- ── LOCAL-ONLY / OWNER-RUN NOTE ────────────────────────────────────────────────
-- This file is committed LOCALLY only. It has NOT been applied to production.
-- Applying it against the LIVE Supabase DB is an explicit OWNER-RUN step:
--   open the Supabase SQL editor for pawmate.co.il and run this file once.
-- It is idempotent (re-running only re-affirms is_published=false on the same
-- named rows) and additive (no drops), so a second run is harmless.
--
-- Match strategy: matched by exact provider NAME (the stable human identifier in
-- the OWNER DECISION card). The WOOF row is ALSO matched by its garbage slug
-- 'אאאא' as a belt-and-suspenders guard in case its display name was edited.
-- NOTE: `name` is NOT unique in this schema (only `slug` is) and several of these
-- names are generic (e.g. יוסי הצלם, WOOF). Against the audited real-provider seed
-- (temp/real-providers.json) there are ZERO name collisions today, but before you
-- run the UPDATE on live, run STEP 0 below and confirm it returns EXACTLY the
-- expected demo rows (and no real business that happened to pick the same name).

-- ── STEP 0 — PRE-RUN SAFETY CHECK (run this SELECT first; do NOT run the UPDATE
-- until you have eyeballed the result and it lists only the intended demo rows) ──
--   select id, name, slug, is_published, source, claim_status
--   from public.marketplace_providers
--   where name in (
--     'דני המאלף','פנסיון גן עדן','ד״ר שרה וטרינרית','מיכל הדוג ווקרית',
--     'ספא לכלבים - ברבי','יוסי הצלם','WOOF','בית הכלב - מוסד לימודי'
--   ) or slug = 'אאאא'
--   order by name;
-- Expect up to 8 rows, every one an obvious demo/placeholder. If ANY row looks
-- like a real business, remove that name from the UPDATE below before running.

-- ── STEP 1 — the unpublish ──
update public.marketplace_providers
set
  is_published = false,
  is_featured = false,
  is_recommended_in_city = false,
  source = coalesce(source, 'demo_seed')
where
  name in (
    'דני המאלף',
    'פנסיון גן עדן',
    'ד״ר שרה וטרינרית',
    'מיכל הדוג ווקרית',
    'ספא לכלבים - ברבי',
    'יוסי הצלם',
    'WOOF',
    'בית הכלב - מוסד לימודי'
  )
  or slug = 'אאאא';

-- ── STEP 2 — VERIFY (run after the UPDATE; every row must show is_published=false) ──
--   select name, slug, is_published, source
--   from public.marketplace_providers
--   where source = 'demo_seed' or slug = 'אאאא'
--   order by name;

-- ============================================================================
-- FILE: supabase/migrations/20260819_provider_claim_columns_revoke_anon.sql
-- ============================================================================

-- PAW-SEC-CLAIM-TOKEN-DB-LAYER (2026-08-19)
-- DB-layer companion to PAW-SEC-CLAIM-TOKEN-LEAK (which was app-layer ONLY).
--
-- BACKGROUND / THREAT
-- -------------------
-- The claim model (migration 20260818_pawmate_provider_claims.sql) added two
-- CLAIM-SENSITIVE columns to public.marketplace_providers:
--   * claim_token  -- single-use, unguessable token that gates claim verification
--   * claimed_by   -- the owner's profile/user id (identity / PII)
--
-- The RLS policy "marketplace_providers_public_read" is ROW-level only:
--     for select to anon, authenticated using (true)
-- RLS controls which ROWS a role may read, NOT which COLUMNS. Supabase's default
-- privilege bootstrap grants the anon role TABLE-LEVEL SELECT on every public
-- table (which implicitly covers ALL columns, current and future), so the public
-- Supabase anon key can hit PostgREST directly --
--     .../rest/v1/marketplace_providers?select=*
-- -- and receive claim_token / claimed_by for every row, bypassing the app
-- entirely and defeating the token's single-use / unguessable property before any
-- verify-claim endpoint exists. PAW-SEC-CLAIM-TOKEN-LEAK only removed those two
-- columns from the APP's select allowlist; a direct REST call is not bound by app
-- code, so the leak remained open at the DB layer.
--
-- FIX (DB layer, defense-in-depth) -- and a Postgres gotcha
-- --------------------------------------------------------
-- Postgres native COLUMN-LEVEL privileges. IMPORTANT: a column-level
-- `REVOKE SELECT (col) ... FROM anon` is a NO-OP while the role still holds a
-- TABLE-LEVEL SELECT grant -- table-level SELECT already satisfies access to
-- every column, and column REVOKE only removes column-level grants, not the
-- broader table grant. (Verified empirically: revoke-column-only left anon still
-- able to `select *` and read claim_token.)
--
-- The correct pattern to hide a column from a role that has table-level SELECT is:
--   1. REVOKE the TABLE-LEVEL SELECT from anon, then
--   2. GRANT SELECT on ONLY the allowed columns back to anon.
-- After this, an anon `select *` (which expands to ALL columns, including the two
-- forbidden ones) FAILS with a permission error instead of leaking, while an anon
-- select of the allowed columns still succeeds.
--
-- We build the allowed-column list DYNAMICALLY from the catalog (all current
-- columns EXCEPT claim_token / claimed_by) rather than hand-enumerating ~50
-- columns. Rationale:
--   * No hand-typed 50-column list to typo -- a typo here would silently break the
--     public provider listing on a LIVE site.
--   * Self-correct for every EXISTING benign column (incl. ones the app's
--     PUBLIC_PROVIDER_COLUMNS allowlist happens to omit, e.g. updated_at) so this
--     migration cannot accidentally hide a column some anon read needs.
--   * FUTURE columns added AFTER this migration runs are NOT auto-granted to anon
--     (deny-by-default) -- this is a deliberate security property, mirroring the
--     app's allowlist philosophy. When a future column must be anon-readable, add
--     it to anon's grant in that column's own migration.
--
-- WHY COLUMN-GRANT (not a public view)
-- ------------------------------------
-- The app already reads providers through an explicit public-safe column allowlist
-- (PUBLIC_PROVIDER_COLUMNS in src/lib/marketplace/legacy.ts) via the SAME base
-- table, and the `authenticated` admin path (RLS "marketplace_providers_admin_
-- manage") also reads/writes the base table and legitimately needs claim_token /
-- claimed_by. A public view would force repointing every anonymous read AND would
-- not, by itself, remove anon's DIRECT access to the base table (PostgREST exposes
-- base tables in the public schema). Column-level grants are the minimal, surgical
-- change that closes the leak while leaving ALL legitimate paths intact:
--   * authenticated admins -> RLS admin policy + retained table grants still see
--                             all columns (we only touch the `anon` role here);
--   * service_role         -> BYPASSES RLS and column grants entirely; a future
--                             token-verified claim-confirmation backend reads the
--                             token via service_role, never via anon.
--
-- SAFETY / IDEMPOTENCE
-- --------------------
-- * Purely a privilege change: no data is read, written, dropped, or backfilled.
-- * Idempotent: re-running re-derives the same allow-list and re-applies the same
--   grants (REVOKE/GRANT of the same state is harmless).
-- * Guarded: if claim_token/claimed_by are not present yet (e.g. this runs before
--   20260818), it is a no-op -- we do NOT want to lock down anon's table access
--   before the sensitive columns even exist, and there is nothing to protect. In
--   normal apply order this migration sorts AFTER 20260818 so the columns exist.
-- * Does NOT touch RLS: row visibility is unchanged; only anon's COLUMN-level read
--   privilege changes.
--
-- DEPLOY-ORDERING DEPENDENCY (read before applying to any live environment)
-- ---------------------------------------------------------------------------
-- This migration currently lives on a branch cut from `main`, which does NOT yet
-- contain 20260818_pawmate_provider_claims.sql (adds claim_token/claimed_by) or the
-- PAW-SEC-CLAIM-TOKEN-LEAK app fix (625eee3, narrows getProviders()'s anon select to
-- PUBLIC_PROVIDER_COLUMNS instead of `select("*")`). On this branch alone the guard
-- above makes this a safe no-op. But if this migration is ever applied to a live
-- database AFTER the columns exist (20260818) but BEFORE the app fix (625eee3) ships,
-- the app's remaining `select("*")` calls (still present on this branch, e.g.
-- src/lib/marketplace/legacy.ts:646) will start failing with a Postgres permission
-- error for every anonymous visitor, breaking the public provider listing/profile
-- pages outright. DO NOT apply this migration to any shared/live environment until
-- BOTH 20260818_pawmate_provider_claims.sql AND the PAW-SEC-CLAIM-TOKEN-LEAK app fix
-- are merged and deployed together with it.

do $$
declare
  allowed_cols text;
begin
  -- Only lock down anon's column access once the sensitive columns actually exist.
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
      and table_name = 'marketplace_providers'
      and column_name = 'claim_token'
  ) or not exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
      and table_name = 'marketplace_providers'
      and column_name = 'claimed_by'
  ) then
    raise notice 'PAW-SEC-CLAIM-TOKEN-DB-LAYER: claim_token/claimed_by not present on marketplace_providers -- no-op (nothing to protect yet)';
    return;
  end if;

  -- Build the anon-safe column list = every column EXCEPT the two sensitive ones,
  -- in ordinal order, each quoted as an identifier.
  select string_agg(quote_ident(column_name), ', ' order by ordinal_position)
    into allowed_cols
  from information_schema.columns
  where table_schema = 'public'
    and table_name = 'marketplace_providers'
    and column_name not in ('claim_token', 'claimed_by');

  if allowed_cols is null then
    raise exception 'PAW-SEC-CLAIM-TOKEN-DB-LAYER: no allowed columns resolved for marketplace_providers -- aborting to avoid a broken grant';
  end if;

  -- Step 1: drop anon's table-level SELECT (this is what currently leaks all cols).
  execute 'revoke select on public.marketplace_providers from anon';

  -- Step 1b (belt-and-suspenders): also drop any SELECT granted to the PUBLIC
  -- pseudo-role. A grant to PUBLIC applies to EVERY role (incl. anon), so it would
  -- silently bypass the anon-specific revoke above and keep leaking claim_token via
  -- `select *`. Supabase's standard bootstrap grants to the NAMED roles
  -- (anon/authenticated/service_role), NOT to PUBLIC, so in a normal project this is
  -- a harmless no-op; we cannot introspect the live grants from the dev machine, so
  -- we revoke defensively to guarantee the leak is closed regardless. The table
  -- owner and the explicitly-granted authenticated/service_role roles keep their
  -- access (this only removes the PUBLIC-wide grant, if any).
  execute 'revoke select on public.marketplace_providers from public';

  -- Step 2: grant back SELECT on only the anon-safe columns.
  execute format(
    'grant select (%s) on public.marketplace_providers to anon',
    allowed_cols
  );

  raise notice 'PAW-SEC-CLAIM-TOKEN-DB-LAYER: anon SELECT restricted to non-claim columns on marketplace_providers (claim_token/claimed_by revoked; PUBLIC select revoked)';
end
$$;

-- ============================================================================
-- FILE: supabase/migrations/20260822_pawmate_fix_unpublished_provider_public_read.sql
-- ============================================================================

-- PAW-SEC-UNPUBLISHED-PROVIDER-LEAK (P2) — 2026-08-22
--
-- VULNERABILITY (found incidentally during bug-reviewer review of PAW-CLAIM-
-- APPROVAL, commit a0db094; site is LIVE — this is a pre-existing gap, NOT
-- introduced by that change):
--   The `marketplace_providers_public_read` RLS policy created in
--   20260316_marketplace_cms_tables.sql:217-218 is
--     for select to anon, authenticated using (true)
--   i.e. it authorizes EVERY row for the public anon/authenticated roles with no
--   `is_published` predicate. Postgres RLS is enforced at the DATA layer, so the
--   only server-side gate on which providers are readable is this USING clause.
--   The app pages (ServicesPage.tsx, ProviderPage.tsx, ClaimsAdmin.tsx) filter
--   `isPublished` in CLIENT code AFTER the fetch — that hides unpublished rows in
--   the UI but does NOT stop a direct API/PostgREST read. Any anonymous caller can
--   hit
--     .../rest/v1/marketplace_providers?select=name,phone,short_description,...
--   (or call getProviders() with the public anon key) and receive the name, phone,
--   and description of UNPUBLISHED / self-onboarded providers — businesses that were
--   deliberately kept off the public marketplace (e.g. the demo rows unpublished in
--   20260818_pawmate_unpublish_demo_providers.sql, or a provider mid-onboarding).
--
-- FIX (defense at the data layer): replace the always-true USING clause with an
--   `is_published = true` predicate. After this, the public read policy authorizes
--   ONLY published rows for anon and non-admin authenticated users.
--
-- WHY THE ADMIN PANEL STILL SEES UNPUBLISHED PROVIDERS (no regression):
--   Postgres combines multiple PERMISSIVE policies for the same command with OR.
--   The sibling `marketplace_providers_admin_manage` policy
--     for all to authenticated using (exists <caller is admin>)
--   is a `for all` policy, so it ALSO applies to SELECT. For an authenticated admin
--   the admin_manage USING is true, so the OR of the two policies is true for EVERY
--   row — admins keep full visibility of unpublished providers. ProvidersAdmin.tsx /
--   ClaimsAdmin.tsx / ReviewsAdmin.tsx all read via the same getProviders() using
--   the logged-in admin session, so their unpublished-provider views are unaffected.
--   Only anon and non-admin authenticated users are newly restricted to published
--   rows — exactly the intended behavior.
--
-- INTERACTION WITH 20260819 (column-grant lockdown): that migration revoked anon's
--   table-level SELECT and granted SELECT back on the non-claim columns only, which
--   INCLUDES `is_published`. RLS USING clauses are evaluated by the policy owner, not
--   under the caller's column grants, so referencing `is_published` here is safe
--   regardless; and `is_published` remains anon-selectable in any case.
--
-- SCOPE / SAFETY:
--   * Idempotent: drop-if-exists + recreate of a single named policy. Re-runnable.
--   * No data is read, written, dropped, renamed, or backfilled — this is purely an
--     RLS policy change. ADDITIVE/SAFE, not a destructive migration.
--   * Does NOT touch the admin_manage policy, the column grants (20260819), the
--     claims policies, or any other table.
--
-- RELATED-TABLE AUDIT (same `using(true)` shape, considered but out of THIS task's
-- scope — the task targets the provider name/phone/description leak specifically):
--   * marketplace_reviews_public_read is also `using(true)`. Reviews carry
--     reviewer_name/rating/text keyed by provider_id but NO provider PII; a review
--     of an unpublished provider could still surface via a direct read. Lower
--     severity (no provider contact PII). Flagged for a follow-up task rather than
--     bundled here to keep this fix minimal and isolated.
--   * products / blog_articles / marketplace_features / marketplace_tags /
--     marketplace_behavior_tags / marketplace_categories / marketplace_subscription_
--     plans / site_content public_read policies are all intentionally fully public
--     content (no per-row publish gate / no PII) — `using(true)` is correct for them.

drop policy if exists "marketplace_providers_public_read" on public.marketplace_providers;
create policy "marketplace_providers_public_read"
on public.marketplace_providers
for select
to anon, authenticated
using (is_published = true);

-- ── MANUAL VERIFICATION (run in the Supabase SQL editor / psql) ──────────────
-- The project's unit tests (vitest + jsdom) cannot exercise Postgres RLS (no live
-- DB in the test runner), so verify at the DB level after applying:
--
-- 0) Precondition: at least one row with is_published = false exists (e.g. the demo
--    rows from 20260818_pawmate_unpublish_demo_providers.sql):
--      select count(*) from public.marketplace_providers where is_published = false;
--    EXPECTED: >= 1.
--
-- 1) The leak is CLOSED for anon (simulate the public anon key / PostgREST):
--      set role anon;
--      select count(*) from public.marketplace_providers where is_published = false;
--      reset role;
--    EXPECTED: 0 (anon can no longer see any unpublished provider).
--
-- 2) Published providers are STILL public for anon (no over-restriction):
--      set role anon;
--      select count(*) from public.marketplace_providers where is_published = true;
--      reset role;
--    EXPECTED: equals the true total of published providers.
--
-- 3) An authenticated ADMIN still sees unpublished providers (admin panel intact):
--    Using an admin user's JWT (anon key + that admin's session):
--      select count(*) from public.marketplace_providers where is_published = false;
--    EXPECTED: >= 1 (admin_manage OR public_read → admin sees all rows).
--
-- 4) A NON-admin authenticated user does NOT see unpublished providers:
--    Using an ordinary user's JWT:
--      select count(*) from public.marketplace_providers where is_published = false;
--    EXPECTED: 0.

-- ============================================================================
-- FILE: supabase/migrations/20260822_pawmate_fix_unpublished_review_public_read.sql
-- ============================================================================

-- pawmate-pawmate-marketplace-reviews-public-read (P3) — 2026-08-22
--
-- FOLLOW-UP to PAW-SEC-UNPUBLISHED-PROVIDER-LEAK (P2, migration
-- 20260822_pawmate_fix_unpublished_provider_public_read.sql). That task fixed the
-- same always-true-RLS shape on marketplace_providers and explicitly flagged
-- marketplace_reviews for a follow-up (see its RELATED-TABLE AUDIT note). This is
-- that follow-up.
--
-- VULNERABILITY (site is LIVE; pre-existing gap since 20260316_marketplace_cms_
-- tables.sql:227-228):
--   The `marketplace_reviews_public_read` RLS policy is
--     for select to anon, authenticated using (true)
--   i.e. it authorizes EVERY review row for the public anon/authenticated roles
--   with no `published` predicate. Postgres RLS is enforced at the DATA layer, so
--   this USING clause is the only server-side gate on which reviews are readable.
--
--   The app gates publish state in CLIENT code, NOT at the data layer:
--     - getReviews() (src/lib/marketplace/legacy.ts:1264) runs
--         .from("marketplace_reviews").select("*")   -- no published filter
--     - getReviewsByProvider() (legacy.ts:1298) then filters `r.published` in JS
--       AFTER the fetch.
--   That hides unpublished reviews in the UI but does NOT stop a direct API read.
--   Any anonymous caller can hit
--     .../rest/v1/marketplace_reviews?select=reviewer_name,text,rating,provider_id
--   with the public anon key and receive UNPUBLISHED reviews — reviews an admin
--   deliberately hid via the ReviewsAdmin "הסתר" (hide) toggle
--   (ReviewsAdmin.tsx:146, togglePublished(r.id, false)).
--
-- WHY THIS IS WORTH A GATE (re-verified against the actual schema, not assumed):
--   The prior provider-leak task described reviews as "lower severity, no PII."
--   That is only partly right, and a gate IS warranted:
--     * `reviewer_name` (20260316:99) is a person's name — PII-adjacent.
--     * `text` (20260316:102) is free-text. `published=false` is an ACTIVE
--       moderation decision made through the admin hide toggle — the exact reason
--       an admin hides a review is often that it is abusive, defamatory, spam, or
--       fake. Exposing that hidden text via a direct read defeats the moderation.
--     * A review of an UNPUBLISHED provider (see 20260818_pawmate_unpublish_demo_
--       providers.sql) can also still surface here, re-linking to a business
--       deliberately kept off the marketplace.
--   Severity is lower than the provider leak (no provider CONTACT PII — no phone),
--   but the unmoderated-content exposure is real, so we close it at the data layer
--   for defense-in-depth, matching the provider fix.
--
-- FIX (defense at the data layer): replace the always-true USING clause with a
--   `published = true` predicate. After this, the public read policy authorizes
--   ONLY published reviews for anon and non-admin authenticated users.
--
-- WHY THE ADMIN PANEL STILL SEES HIDDEN REVIEWS (no regression):
--   Postgres combines multiple PERMISSIVE policies for the same command with OR.
--   The sibling `marketplace_reviews_admin_manage` policy
--     for all to authenticated using (exists <caller is admin>)
--   is a `for all` policy, so it ALSO applies to SELECT. For an authenticated admin
--   the admin_manage USING is true, so the OR of the two policies is true for EVERY
--   row — admins keep full visibility of hidden reviews. ReviewsAdmin.tsx reads via
--   the same getReviews() using the logged-in admin session, so its hidden-review
--   view (the "מוסתר" badge + הסתר/פרסם toggle) is unaffected.
--
-- COLUMN-GRANT NOTE: the 20260819 column-grant lockdown targeted marketplace_
--   providers ONLY; it did not touch marketplace_reviews. So marketplace_reviews
--   keeps its standard Supabase bootstrap table-level anon SELECT grant, and
--   `published` is anon-selectable. (RLS USING clauses are evaluated by the policy
--   owner, not under the caller's column grants, so referencing `published` here is
--   safe regardless.)
--
-- SCOPE / SAFETY:
--   * Idempotent: drop-if-exists + recreate of a single named policy. Re-runnable.
--   * No data is read, written, dropped, renamed, or backfilled — this is purely an
--     RLS policy change. ADDITIVE/SAFE, not a destructive migration.
--   * Does NOT touch the admin_manage policy, any column grants, or any other table.
--
-- LOCAL-ONLY: this project is local-only. The owner applies migrations manually via
--   the Supabase SQL Editor — do NOT apply this from an agent. See the owner-gated
--   board cards (e.g. pawmate-owner-apply-supabase-migrations) for that pattern.

drop policy if exists "marketplace_reviews_public_read" on public.marketplace_reviews;
create policy "marketplace_reviews_public_read"
on public.marketplace_reviews
for select
to anon, authenticated
using (published = true);

-- ── MANUAL VERIFICATION (run in the Supabase SQL editor / psql) ──────────────
-- The project's unit tests (vitest + jsdom) cannot exercise Postgres RLS (no live
-- DB in the test runner), so verify at the DB level after applying:
--
-- 0) Precondition: at least one hidden review exists (create one via the admin
--    "הסתר" toggle if none, or:  update public.marketplace_reviews set published =
--    false where id = '<some id>';):
--      select count(*) from public.marketplace_reviews where published = false;
--    EXPECTED: >= 1.
--
-- 1) The leak is CLOSED for anon (simulate the public anon key / PostgREST):
--      set role anon;
--      select count(*) from public.marketplace_reviews where published = false;
--      reset role;
--    EXPECTED: 0 (anon can no longer see any hidden review).
--
-- 2) Published reviews are STILL public for anon (no over-restriction):
--      set role anon;
--      select count(*) from public.marketplace_reviews where published = true;
--      reset role;
--    EXPECTED: equals the true total of published reviews.
--
-- 3) An authenticated ADMIN still sees hidden reviews (admin panel intact).
--    Using an admin user's JWT (anon key + that admin's session):
--      select count(*) from public.marketplace_reviews where published = false;
--    EXPECTED: >= 1 (admin_manage OR public_read → admin sees all rows).
--
-- 4) A NON-admin authenticated user does NOT see hidden reviews.
--    Using an ordinary user's JWT:
--      select count(*) from public.marketplace_reviews where published = false;
--    EXPECTED: 0.

-- ============================================================================
-- FILE: supabase/migrations/20261218_pawmate_leads.sql
-- ============================================================================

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

-- ============================================================================
-- FILE: supabase/seed/pawmate-categories.sql   (bundle-adjusted, see BUNDLE CHANGE)
-- ============================================================================

-- PawMate marketplace categories seed.
-- Apply in Supabase SQL Editor BEFORE running scripts/seed-pawmate-providers.mjs.
-- Idempotent AND self-healing: safe to re-run. Re-running syncs drift-prone
-- columns (name, slug, search_mode, is_active, display_order) onto any rows that
-- already exist in production, so the DB stays aligned with the canonical
-- defaultCategories in src/lib/marketplace/legacy.ts.
--
-- IMPORTANT: search_mode is the source of truth for search/matching behavior
-- (see CategoriesAdmin.tsx + matchEngine). training/boarding/sport/exhibitions
-- are 'region' (matched across a wider area), NOT 'city'. An earlier version of
-- this seed shipped training/boarding as 'city' + ON CONFLICT DO NOTHING, which
-- silently left production stuck on 'city' for those two categories. The
-- ON CONFLICT DO UPDATE below repairs that (and any future drift) on re-run.
--
-- These 8 rows MUST stay in sync with the canonical `defaultCategories` list in
-- src/lib/marketplace/legacy.ts (same id / name / slug / search_mode / display_order).
-- That list is the single source of truth for the taxonomy providers are stored
-- and queried by (marketplace_providers.category_id). See PRODUCT-SPEC.md
-- "Provider categories (FINAL)" for the business definition of each.
--
-- NOTE on ids: the implemented category ids are `health-rehab` / `sport` /
-- `exhibitions` (NOT `health-rehabilitation` / `sport-activities` /
-- `exhibitions-competitions`). Every category_id reference across the codebase
-- (legacy.ts defaultCategories + seed providers, MatchingWizard, JoinAsProviderPage,
-- EmergencyPage) uses these short ids — the seed matches them so providers land in
-- a category that actually exists. `providerPresentation.ts`'s
-- `providerMainCategories` is a SEPARATE keyword-bucketing enum, not these ids.

INSERT INTO public.marketplace_categories (id, name, slug, search_mode, is_active, display_order)
SELECT v.* FROM (VALUES
  ('training',     'אילוף וחינוך',           'training',     'region', true, 1),
  ('boarding',     'פנסיון ובית יום',        'boarding',     'region', true, 2),
  ('health-rehab', 'בריאות ושיקום',          'health-rehab', 'city',   true, 3),
  ('sport',        'ספורט ופעילות',          'sport',        'region', true, 4),
  ('grooming',     'טיפוח ויופי',            'grooming',     'city',   true, 5),
  ('exhibitions',  'תחרויות ותצוגות',        'exhibitions',  'region', true, 6),
  ('walker',       'טיולון',                 'walker',       'city',   true, 7),
  ('pet-sitter',   'מטפל ביתי (פט סיטר)',    'pet-sitter',   'city',   true, 8)
) AS v(id, name, slug, search_mode, is_active, display_order)
WHERE NOT EXISTS (
  SELECT 1 FROM public.marketplace_categories c WHERE c.slug = v.slug AND c.id <> v.id
)
-- BUNDLE CHANGE: a category whose SLUG is already used by a row with a different id
-- would break the unique slug index and roll back the whole bundle. Such rows are
-- skipped here (the postcheck then shows that category id as missing).
ON CONFLICT (id) DO UPDATE SET
  name          = EXCLUDED.name,
  slug          = EXCLUDED.slug,
  search_mode   = EXCLUDED.search_mode,
  is_active     = EXCLUDED.is_active,
  display_order = EXCLUDED.display_order;

commit;
