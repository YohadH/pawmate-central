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
