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
    and source is null;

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
