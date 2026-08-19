alter table public.analytics_events
  add column if not exists visitor_key text;

update public.analytics_events
set visitor_key = id
where visitor_key is null;

alter table public.analytics_events
  alter column visitor_key set not null;

-- De-duplicate any rows that share (provider_id, event_type, visitor_key) before
-- building the unique index, otherwise CREATE UNIQUE INDEX aborts on populated live data.
-- Such duplicates can exist from the trackEvent plain-insert fallback that runs while this
-- index is missing (42P10 graceful-degrade path). Keep the earliest row per tuple.
delete from public.analytics_events a
using public.analytics_events b
where a.provider_id = b.provider_id
  and a.event_type = b.event_type
  and a.visitor_key = b.visitor_key
  and a.created_at > b.created_at;

delete from public.analytics_events a
using public.analytics_events b
where a.provider_id = b.provider_id
  and a.event_type = b.event_type
  and a.visitor_key = b.visitor_key
  and a.created_at = b.created_at
  and a.id > b.id;

create unique index if not exists analytics_events_unique_visitor_event
on public.analytics_events (provider_id, event_type, visitor_key);
