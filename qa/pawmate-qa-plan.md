# QA Plan — PawMate — pawmate-central

## Critical User Flows
1. Provider browse → provider profile → contact (phone / WhatsApp)
2. Matching wizard: dog profile creation → match engine scoring → results display
3. Admin: add/update/delete provider (Supabase path and localStorage fallback)

## DB Round-Trip (accepts_* fields)
- `mapProviderRow`: all 8 accepts_* columns mapped from snake_case DB row
- `addProvider` / `saveProviders`: all 8 fields included in insert payload
- `updateProvider`: conditional `!== undefined` guards — no blind NULL overwrites
- Column names in code match migration SQL exactly
- Match engine uses accepts_* fields for scoring, no hardcoded stubs

## UI Checks
- Marketplace listing renders all providers
- Provider card shows match reasons from engine
- Wizard steps complete without crash
- Mobile responsiveness (RTL layout)

## Regression Areas
- localStorage fallback path still works when Supabase unconfigured
- Partial update of non-accepts_* fields does NOT touch accepts_* columns

## Acceptance Criteria
- 0 TypeScript errors (`npx tsc --noEmit`)
- All 8 accepts_* fields present in mapProviderRow, saveProviders, addProvider, updateProvider
- Migration defines same 8 column names
- Match engine scores differ across providers with different acceptance profiles
