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
on conflict (key) do update
set
  name = excluded.name,
  description = excluded.description,
  monthly_price = excluded.monthly_price,
  yearly_price = excluded.yearly_price,
  display_order = excluded.display_order,
  feature_rules = excluded.feature_rules,
  is_active = true;
