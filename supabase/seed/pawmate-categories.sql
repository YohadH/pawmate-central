-- PawMate marketplace categories seed.
-- Apply in Supabase SQL Editor BEFORE running scripts/seed-pawmate-providers.mjs.
-- Idempotent AND self-healing: safe to re-run. Re-running syncs drift-prone
-- columns (search_mode, name, slug, is_active, display_order) onto any rows that
-- already exist in production, so the DB stays aligned with the canonical
-- defaultCategories in src/lib/marketplace/legacy.ts.
--
-- IMPORTANT: search_mode is the source of truth for search/matching behavior
-- (see CategoriesAdmin.tsx + matchEngine). training/boarding are 'region'
-- (matched across a wider area), NOT 'city'. An earlier version of this seed
-- shipped 'city' + ON CONFLICT DO NOTHING, which silently left production stuck
-- on 'city' for those two categories. DO UPDATE below repairs that on re-run.

INSERT INTO public.marketplace_categories (id, name, slug, search_mode, is_active, display_order)
VALUES
  ('training',   'אילוף וחינוך',           'training',   'region', true, 1),
  ('boarding',   'פנסיון ובית יום',        'boarding',   'region', true, 2),
  ('grooming',   'טיפוח ויופי',            'grooming',   'city',   true, 3),
  ('walker',     'טיולון',                 'walker',     'city',   true, 4),
  ('pet-sitter', 'מטפל ביתי (פט סיטר)',    'pet-sitter', 'city',   true, 5)
ON CONFLICT (id) DO UPDATE SET
  name          = EXCLUDED.name,
  slug          = EXCLUDED.slug,
  search_mode   = EXCLUDED.search_mode,
  is_active     = EXCLUDED.is_active,
  display_order = EXCLUDED.display_order;
