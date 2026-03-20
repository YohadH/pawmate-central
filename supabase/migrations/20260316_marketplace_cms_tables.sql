create table if not exists public.products (
  slug text primary key,
  image text not null,
  title text not null,
  description text not null,
  price text not null,
  category text not null,
  long_description text not null,
  features text[] not null default '{}',
  reviews jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.blog_articles (
  slug text primary key,
  image text not null,
  title text not null,
  excerpt text not null,
  read_time text not null,
  author text not null,
  author_emoji text not null,
  content text[] not null default '{}',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.marketplace_features (
  id text primary key,
  name text not null,
  slug text not null unique,
  description text not null,
  input_type text not null check (input_type in ('toggle', 'text', 'number', 'url', 'gallery')),
  included_in_base boolean not null default false,
  is_active boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.marketplace_tags (
  id text primary key,
  name text not null,
  slug text not null unique,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.marketplace_behavior_tags (
  id text primary key,
  name text not null,
  slug text not null unique,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.marketplace_categories (
  id text primary key,
  name text not null,
  slug text not null unique,
  search_mode text not null check (search_mode in ('city', 'region', 'both')),
  parent_type text,
  is_active boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.marketplace_providers (
  id text primary key,
  slug text not null unique,
  name text not null,
  category_id text not null,
  city text not null,
  region text not null,
  short_description text not null,
  full_description text not null,
  phone text not null,
  whatsapp text,
  cover_image text,
  gallery_images text[] not null default '{}',
  tags text[] not null default '{}',
  service_types text[] not null default '{}',
  features jsonb not null default '{}'::jsonb,
  is_verified boolean not null default false,
  is_featured boolean not null default false,
  is_recommended_in_city boolean not null default false,
  is_published boolean not null default true,
  instagram_embed text,
  youtube_embed text,
  recommended_order integer,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.marketplace_reviews (
  id text primary key,
  provider_id text not null,
  reviewer_name text not null,
  rating integer not null check (rating between 1 and 5),
  text text not null,
  review_date text not null,
  published boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists products_set_updated_at on public.products;
create trigger products_set_updated_at
before update on public.products
for each row execute function public.handle_updated_at();

drop trigger if exists blog_articles_set_updated_at on public.blog_articles;
create trigger blog_articles_set_updated_at
before update on public.blog_articles
for each row execute function public.handle_updated_at();

drop trigger if exists marketplace_features_set_updated_at on public.marketplace_features;
create trigger marketplace_features_set_updated_at
before update on public.marketplace_features
for each row execute function public.handle_updated_at();

drop trigger if exists marketplace_tags_set_updated_at on public.marketplace_tags;
create trigger marketplace_tags_set_updated_at
before update on public.marketplace_tags
for each row execute function public.handle_updated_at();

drop trigger if exists marketplace_behavior_tags_set_updated_at on public.marketplace_behavior_tags;
create trigger marketplace_behavior_tags_set_updated_at
before update on public.marketplace_behavior_tags
for each row execute function public.handle_updated_at();

drop trigger if exists marketplace_categories_set_updated_at on public.marketplace_categories;
create trigger marketplace_categories_set_updated_at
before update on public.marketplace_categories
for each row execute function public.handle_updated_at();

drop trigger if exists marketplace_providers_set_updated_at on public.marketplace_providers;
create trigger marketplace_providers_set_updated_at
before update on public.marketplace_providers
for each row execute function public.handle_updated_at();

drop trigger if exists marketplace_reviews_set_updated_at on public.marketplace_reviews;
create trigger marketplace_reviews_set_updated_at
before update on public.marketplace_reviews
for each row execute function public.handle_updated_at();

alter table public.products enable row level security;
alter table public.blog_articles enable row level security;
alter table public.marketplace_features enable row level security;
alter table public.marketplace_tags enable row level security;
alter table public.marketplace_behavior_tags enable row level security;
alter table public.marketplace_categories enable row level security;
alter table public.marketplace_providers enable row level security;
alter table public.marketplace_reviews enable row level security;

drop policy if exists "products_public_read" on public.products;
create policy "products_public_read" on public.products for select to anon, authenticated using (true);

drop policy if exists "products_admin_manage" on public.products;
create policy "products_admin_manage" on public.products for all to authenticated using (
  exists (select 1 from public.profiles where profiles.id = auth.uid() and profiles.role = 'admin')
) with check (
  exists (select 1 from public.profiles where profiles.id = auth.uid() and profiles.role = 'admin')
);

drop policy if exists "blog_articles_public_read" on public.blog_articles;
create policy "blog_articles_public_read" on public.blog_articles for select to anon, authenticated using (true);

drop policy if exists "blog_articles_admin_manage" on public.blog_articles;
create policy "blog_articles_admin_manage" on public.blog_articles for all to authenticated using (
  exists (select 1 from public.profiles where profiles.id = auth.uid() and profiles.role = 'admin')
) with check (
  exists (select 1 from public.profiles where profiles.id = auth.uid() and profiles.role = 'admin')
);

drop policy if exists "marketplace_features_public_read" on public.marketplace_features;
create policy "marketplace_features_public_read" on public.marketplace_features for select to anon, authenticated using (true);

drop policy if exists "marketplace_features_admin_manage" on public.marketplace_features;
create policy "marketplace_features_admin_manage" on public.marketplace_features for all to authenticated using (
  exists (select 1 from public.profiles where profiles.id = auth.uid() and profiles.role = 'admin')
) with check (
  exists (select 1 from public.profiles where profiles.id = auth.uid() and profiles.role = 'admin')
);

drop policy if exists "marketplace_tags_public_read" on public.marketplace_tags;
create policy "marketplace_tags_public_read" on public.marketplace_tags for select to anon, authenticated using (true);

drop policy if exists "marketplace_tags_admin_manage" on public.marketplace_tags;
create policy "marketplace_tags_admin_manage" on public.marketplace_tags for all to authenticated using (
  exists (select 1 from public.profiles where profiles.id = auth.uid() and profiles.role = 'admin')
) with check (
  exists (select 1 from public.profiles where profiles.id = auth.uid() and profiles.role = 'admin')
);

drop policy if exists "marketplace_behavior_tags_public_read" on public.marketplace_behavior_tags;
create policy "marketplace_behavior_tags_public_read" on public.marketplace_behavior_tags for select to anon, authenticated using (true);

drop policy if exists "marketplace_behavior_tags_admin_manage" on public.marketplace_behavior_tags;
create policy "marketplace_behavior_tags_admin_manage" on public.marketplace_behavior_tags for all to authenticated using (
  exists (select 1 from public.profiles where profiles.id = auth.uid() and profiles.role = 'admin')
) with check (
  exists (select 1 from public.profiles where profiles.id = auth.uid() and profiles.role = 'admin')
);

drop policy if exists "marketplace_categories_public_read" on public.marketplace_categories;
create policy "marketplace_categories_public_read" on public.marketplace_categories for select to anon, authenticated using (true);

drop policy if exists "marketplace_categories_admin_manage" on public.marketplace_categories;
create policy "marketplace_categories_admin_manage" on public.marketplace_categories for all to authenticated using (
  exists (select 1 from public.profiles where profiles.id = auth.uid() and profiles.role = 'admin')
) with check (
  exists (select 1 from public.profiles where profiles.id = auth.uid() and profiles.role = 'admin')
);

drop policy if exists "marketplace_providers_public_read" on public.marketplace_providers;
create policy "marketplace_providers_public_read" on public.marketplace_providers for select to anon, authenticated using (true);

drop policy if exists "marketplace_providers_admin_manage" on public.marketplace_providers;
create policy "marketplace_providers_admin_manage" on public.marketplace_providers for all to authenticated using (
  exists (select 1 from public.profiles where profiles.id = auth.uid() and profiles.role = 'admin')
) with check (
  exists (select 1 from public.profiles where profiles.id = auth.uid() and profiles.role = 'admin')
);

drop policy if exists "marketplace_reviews_public_read" on public.marketplace_reviews;
create policy "marketplace_reviews_public_read" on public.marketplace_reviews for select to anon, authenticated using (true);

drop policy if exists "marketplace_reviews_admin_manage" on public.marketplace_reviews;
create policy "marketplace_reviews_admin_manage" on public.marketplace_reviews for all to authenticated using (
  exists (select 1 from public.profiles where profiles.id = auth.uid() and profiles.role = 'admin')
) with check (
  exists (select 1 from public.profiles where profiles.id = auth.uid() and profiles.role = 'admin')
);
