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
