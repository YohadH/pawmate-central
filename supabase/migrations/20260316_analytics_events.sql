create table if not exists public.analytics_events (
  id text primary key,
  provider_id text not null,
  event_type text not null check (event_type in ('view', 'phone_click', 'whatsapp_click')),
  created_at timestamptz not null default timezone('utc', now())
);

alter table public.analytics_events enable row level security;

drop policy if exists "analytics_events_public_insert" on public.analytics_events;
create policy "analytics_events_public_insert"
on public.analytics_events
for insert
to anon, authenticated
with check (true);

drop policy if exists "analytics_events_public_read" on public.analytics_events;
create policy "analytics_events_public_read"
on public.analytics_events
for select
to anon, authenticated
using (true);

drop policy if exists "analytics_events_admin_delete" on public.analytics_events;
create policy "analytics_events_admin_delete"
on public.analytics_events
for delete
to authenticated
using (
  exists (
    select 1
    from public.profiles
    where profiles.id = auth.uid()
      and profiles.role = 'admin'
  )
);
