alter table public.analytics_events
  add column if not exists visitor_key text;

update public.analytics_events
set visitor_key = id
where visitor_key is null;

alter table public.analytics_events
  alter column visitor_key set not null;

create unique index if not exists analytics_events_unique_visitor_event
on public.analytics_events (provider_id, event_type, visitor_key);
