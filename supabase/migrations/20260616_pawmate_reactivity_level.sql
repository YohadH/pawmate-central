-- PAW-DEF-002: reactivity_level column on dog_profiles 2026-06-16
-- The reactivity_level field ("low" | "moderate" | "high") is derived by the
-- matching wizard (walker category) and used by the match engine to compare
-- against provider.accepts_reactivity_levels. It was wired through the
-- DogProfile type + match engine + localStorage path but the Supabase column
-- was missing, so signed-in users' reactivity signal silently round-tripped
-- as undefined.
-- Column is nullable: existing rows (and any non-walker wizard run) have no value.

alter table public.dog_profiles
  add column if not exists reactivity_level text;
