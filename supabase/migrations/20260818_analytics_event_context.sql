-- PAW-WA-HANDOFF / PAW-REVEAL-TRACK: add lightweight context to analytics_events.
--
-- SAFE / ADDITIVE migration: two nullable text columns only. No drops, no renames,
-- no backfill, no NOT NULL on populated data → fully reversible and cannot break any
-- existing INSERT (the app already writes category/city only when present).
--
-- Purpose: the WhatsApp lead-handoff click and the phone/whatsapp reveal both log a
-- (provider_id, event_type, category, city, timestamp) row. category + city let us
-- report per-category / per-city demand and power the provider recruitment pitch
-- ("PawMate sent you N leads in <city> this month") without a join back to
-- marketplace_providers at read time.
--
-- NOTE: applied to the LIVE Supabase project by the owner (no service-role key on the
-- build machine — see memory/developer-notes.md 2026-08-18). Until it is applied live,
-- the client's trackEvent()/logProviderInteraction() degrade gracefully (PGRST204
-- "column not found" → retry the insert without category/city), so shipping the app
-- before this migration lands cannot drop a click.

alter table public.analytics_events
  add column if not exists category text;

alter table public.analytics_events
  add column if not exists city text;
