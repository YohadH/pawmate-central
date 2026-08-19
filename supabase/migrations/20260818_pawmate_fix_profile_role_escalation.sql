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
