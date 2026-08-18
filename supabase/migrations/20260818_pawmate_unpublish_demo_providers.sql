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
