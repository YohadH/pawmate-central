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
VALUES
  ('training',     'אילוף וחינוך',           'training',     'region', true, 1),
  ('boarding',     'פנסיון ובית יום',        'boarding',     'region', true, 2),
  ('health-rehab', 'בריאות ושיקום',          'health-rehab', 'city',   true, 3),
  ('sport',        'ספורט ופעילות',          'sport',        'region', true, 4),
  ('grooming',     'טיפוח ויופי',            'grooming',     'city',   true, 5),
  ('exhibitions',  'תחרויות ותצוגות',        'exhibitions',  'region', true, 6),
  ('walker',       'טיולון',                 'walker',       'city',   true, 7),
  ('pet-sitter',   'מטפל ביתי (פט סיטר)',    'pet-sitter',   'city',   true, 8)
ON CONFLICT (id) DO UPDATE SET
  name          = EXCLUDED.name,
  slug          = EXCLUDED.slug,
  search_mode   = EXCLUDED.search_mode,
  is_active     = EXCLUDED.is_active,
  display_order = EXCLUDED.display_order;
