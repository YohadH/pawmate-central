-- PawMate — STEP 4: after the new app is live (PAW-DEPLOY-1), built 2026-12-18
--
-- HOW TO RUN: only AFTER 2026-12-18-catchup.sql has run AND the new app version (with
-- PUBLIC_PROVIDER_COLUMNS, commit 625eee3 or later) is live on the site. Paste the whole
-- file into the Supabase dashboard SQL editor and press Run. Then run
-- 2026-12-18-postcheck-final.sql.
--
-- WHAT IT DOES: supabase/migrations/20260819_provider_claim_columns_revoke_anon.sql, unchanged.
-- Anon (the public site key) loses table-level SELECT on marketplace_providers and gets
-- SELECT on every column except claim_token / claimed_by. No data is read or changed.
-- Running it before the new app is live breaks the old site's provider list (it uses
-- select("*")). Safe to run twice: each run re-derives the same column list.
-- One transaction: if anything fails, nothing is kept.

begin;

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

commit;
