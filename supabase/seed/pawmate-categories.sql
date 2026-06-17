-- PawMate marketplace categories seed.
-- Apply in Supabase SQL Editor BEFORE running scripts/seed-pawmate-providers.mjs.
-- Idempotent: safe to re-run.

INSERT INTO public.marketplace_categories (id, name, slug, search_mode, is_active, display_order)
VALUES
  ('training',   'אילוף וחינוך',           'training',   'city', true, 1),
  ('boarding',   'פנסיון ובית יום',        'boarding',   'city', true, 2),
  ('grooming',   'טיפוח ויופי',            'grooming',   'city', true, 3),
  ('walker',     'טיולון',                 'walker',     'city', true, 4),
  ('pet-sitter', 'מטפל ביתי (פט סיטר)',    'pet-sitter', 'city', true, 5)
ON CONFLICT (id) DO NOTHING;
