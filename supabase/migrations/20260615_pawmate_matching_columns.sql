-- PAW-T10: matching columns migration 2026-06-15
-- Adds dog-acceptance fields to marketplace_providers and extended dog-profile fields
-- to dog_profiles to back the matching wizard / match engine.
-- All columns are nullable (or have safe defaults) and use IF NOT EXISTS so the
-- migration is idempotent and safe to re-run.

alter table public.marketplace_providers
  add column if not exists accepts_dog_sizes text[],
  add column if not exists accepts_energy_levels text[],
  add column if not exists accepts_reactivity_levels text[],
  add column if not exists accepts_aggression boolean default false,
  add column if not exists accepts_puppies boolean default true,
  add column if not exists accepts_unneutered boolean default true,
  add column if not exists accepts_anxious_dogs boolean default true,
  add column if not exists avoids_dog_types text[];

alter table public.dog_profiles
  add column if not exists energy_level text,
  add column if not exists sleep_place text,
  add column if not exists stranger_behavior text[],
  add column if not exists dog_behavior text[],
  add column if not exists sensitivities text[],
  add column if not exists main_problem text,
  add column if not exists neutered_spayed boolean,
  add column if not exists weight numeric,
  add column if not exists notes text;
