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

## 2026-06-17 — PAW-QA-5 (full sweep post PAW-DEF-001/002 fix)

### What was verified
- Commit fe38516 (2026-06-17 08:05 +03:00) confirmed committed on main; working tree clean.
- PAW-DEF-001 CLOSED: matchEngine.ts scores accepts_reactivity_levels with disqualify + Hebrew warning; deriveReactivityLevel() in MatchingWizard.tsx maps walker wizard answers to DogProfile.reactivity_level.
- PAW-DEF-002 CLOSED: migration 20260616_pawmate_reactivity_level.sql confirmed (ALTER TABLE dog_profiles ADD COLUMN reactivity_level text); supabase.ts DB types include reactivity_level; legacy.ts CRUD mappers cover the column.
- accepts_* round-trip: all 8 fields verified in mapProviderRow, saveProviders, addProvider, updateProvider — no regressions.
- tsc --noEmit: 0 errors (exit 0).
- 7/7 unit tests pass (vitest, exit 0).
- npm run build: exit 0, 540 kB main chunk (chunk-size warning only, no errors).
- No new defects found.

### Fragile Areas (unchanged)
- PAW-T9 (non-code): Supabase live provider seed with accepts_* values still OPEN. Score discrimination = 0 on production until an owner/admin seeds providers. This is a data gap, not a code bug.
- Main JS chunk at 540 kB (gzip 163 kB) — advisory only; no functional impact until deploy performance is a requirement.

### New Defects Filed
- None.

## 2026-06-17 — PAW-QA-6 (auth flow QA: sign-up, sign-in, favorites, dog profile)

### What was verified
- tsc --noEmit: 0 errors (exit 0).
- npm run build: exit 0, 540 kB main chunk (chunk-size warning only).
- Homepage /: 200, renders, 0 console errors.
- /login page: renders correctly, form fields present (email, password; first-name on signup mode).
- Sign-in with invalid credentials: proper Supabase 400 + AuthApiError logged, stays on /login, no crash.
- Sign-up flow: form toggles to signup mode, form submits without JS errors (Supabase requiresConfirmation path), returns to login mode — PASS.
- /favorites (unauthenticated): redirects to /login with 0 JS errors — BUG-PAW-001 FIX VERIFIED.
- /profile (unauthenticated): redirects to /login, 0 errors — PASS.
- /dog-profile: renders wizard, 0 errors — PASS.
- /match-results?profileId=nonexistent: renders friendly Hebrew error state, 0 errors — PASS.
- Supabase client config: isSupabaseConfigured=true, persistSession=true, autoRefreshToken=true — session persistence logic structurally PASS.
- WishlistContext: localStorage-backed, no auth dependency — favorites page safe for authenticated users.
- Auth state persistence: getSession() + onAuthStateChange pattern in AuthContext is structurally correct for persistence across refreshes.

### New Defect Filed
- PAW-DEF-003 (P3-LOW) — Sign-up form heading stays "התחברות" when in signup mode; CMS static key overrides mode-aware fallback.
  File: src/pages/LoginPage.tsx:90 + src/pages/CMSPage.tsx:114

### Confirmed Fixed
- BUG-PAW-001 (P0-CRITICAL): /favorites no longer throws; unauthenticated users redirected cleanly to /login. CLOSED.
- PAW-DEF-001 (P2-MEDIUM): walker reactivity answers now mapped and scored (verified in PAW-QA-5 commit fe38516). CLOSED.

### Fragile Areas (updated)
- Login/signup share a single CMS key (`login_title`) — heading is always static regardless of mode. Low-friction UX bug but cosmetically confusing.
- Auth is fully Supabase-dependent when env configured — there is no in-app test account path; QA must use Supabase-registered accounts for sign-in verification.
- PAW-T9 (data gap): no seeded accepts_* values on live providers — match score discrimination = 0 on production until admin seeds data.
