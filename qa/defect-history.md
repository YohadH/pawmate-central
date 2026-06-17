# Defect History — PawMate

## 2026-06-15 — PAW-QA-3 (accepts_* round-trip audit)

### Fragile Areas
- `getDogProfiles` / `addDogProfile` / `updateDogProfile` do NOT map the new extended
  DogProfile fields (energy_level, sleep_place, stranger_behavior, dog_behavior,
  sensitivities, main_problem, neutered_spayed, weight, notes) to/from the DB columns
  added in the same migration. Currently the wizard stuffs match_meta into
  DogProfile.notes as an embedded JSON blob instead of using the real columns.
  Risk: if a caller reads from Supabase after a structured write, extended matching
  fields will be lost (round-trip regression for dog_profiles table).

### Defects Filed
- BUG-PAW-001 (P2) — dog_profiles extended fields not persisted to Supabase columns
  (see D:\AgentsTeam\tasks\bugs.md)

## 2026-06-16 — PAW-QA-4 (post-fix regression + unit test audit)

### What was verified
- commit 260f3ce fixes all 9 extended field mappers in getDogProfiles / addDogProfile / saveDogProfiles / updateDogProfile — BUG-PAW-001 CLOSED.
- supabase.ts Database types updated: dog_profiles.Row/Insert/Update now include all 9 extended columns; marketplace_providers now includes all 8 accepts_* columns. Type gap from 2026-06-15 CLOSED.
- Migration 20260615_pawmate_matching_columns.sql: text[] columns corrected from text.
- 7/7 unit tests pass (vitest run, exit 0, 3.63s).
- tsc --noEmit: 0 errors.
- npm run build: exit 0, bundle 540KB (chunk size warning only).

### Fragile Areas (updated)
- matchEngine.ts does NOT score accepts_reactivity_levels. The column is in DB + types + provider mapper, but the engine is unaware of it. Walker step-4 collects reactivity answers (reactiveToDogs, reactiveToPeople, reactiveToVehicles) but these never land in DogProfile fields, so the engine can never use them. Dead column + uncaptured wizard data = silent gap.
- PAW-T9 (seeding Supabase providers with accepts_* values) still OPEN. On a live Supabase deployment with no seeded provider data, every match returns score=50 (base only). Score discrimination is 0% until PAW-T9 is done.

### New Defect Filed
- PAW-DEF-001 (P2-MEDIUM) — accepts_reactivity_levels in schema/types/mapper but unscored by matchEngine; walker reactivity wizard answers not mapped to DogProfile fields.
  File: src/lib/matchEngine.ts (missing reactivity boost); src/components/MatchingWizard/MatchingWizard.tsx (answers.reactiveToDogs/reactiveToPeople/reactiveToVehicles not persisted to DogProfile).
  Fix: add DogProfile.reactivity_level field (or map to existing field); add scoring in matchEngine using accepts_reactivity_levels.
