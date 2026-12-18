# PAW-SOURCE-ALTERNATIVES — Storable data-source coverage for the PawMate provider directory

**Date:** 2026-08-18 · **Author:** developer · **Type:** RESEARCH + REPORT ONLY (no production/seed/schema changes)
**Repo:** D:\pawmate\pawmate-central · **Task:** PAW-SOURCE-ALTERNATIVES (P1)

---

## 0. Why this matters (the problem in one paragraph)

PawMate seeds a provider directory and its whole conversion mechanic is a **wa.me handoff that relies on a
STORED phone number** (`marketplace_providers.whatsapp`, populated from `provider.phone` in
`scripts/seed-real-providers.mjs` → `toWhatsapp()`). Per the task brief (referencing an intended
`docs/legal/unclaimed-listings-rules.md`), **Google Places policy only lets us store the Place ID indefinitely**
— the name/phone/address must be **live-fetched on every view**, with **mandatory Google attribution on every
card**. That is incompatible with PawMate's model: every provider-page view would cost a Places API call, and
the stored `whatsapp` number the handoff depends on cannot legally exist. So we need a source whose contact
fields are **permanently storable**.

> NOTE — the referenced doc does not yet exist in the repo: `find docs/legal -iname "*unclaimed*"` returns
> nothing (`docs/` itself does not exist). The task's own summary supplied the Google constraint, which is the
> only input this research needed; flagging the missing file so the planner can create it if it's meant to be a
> real artifact.

**What "storable" requires:** the source's license must permit us to store name + phone + address in our own DB
indefinitely, with at most an attribution obligation (not a live-fetch obligation).

---

## 1. Sources evaluated (measured, not guessed)

All numbers below are from **real queries run 2026-08-18** (scratch scripts, since deleted). OSM counts are via
Overpass (Israel area 3601473946); data.gov.il counts are via its CKAN `datastore_search` API.

### Source 1 — OpenStreetMap / Overpass (ODbL, storable WITH attribution, free)

Measured result counts across **all of Israel**, and how many rows carry a **storable phone or website/social**:

| PawMate category | OSM tag(s) used | total | has name | has phone | has website/social | has ANY contact |
|---|---|---:|---:|---:|---:|---:|
| Grooming & Beauty | `shop=pet_grooming` / `amenity=pet_grooming` | **6** | 6 | 2 | 1 | **2** |
| Boarding & Daycare | `amenity=animal_boarding` | **3** | 2 | 0 | 2 | **2** |
| Health & Rehab (vet) | `amenity=veterinary` | **71** | 57 | 23 | 15 | **26** |
| Training & Education | `service:animal:training=yes` / `dog=training` | **0** | 0 | 0 | 0 | **0** |
| Sport & Activities | (no OSM tag exists for dog-sport providers) | **0** | — | — | — | **0** |
| Exhibitions & Competitions | (no OSM tag) | **0** | — | — | — | **0** |
| Dog Walker | (no OSM tag — walkers are individuals, not POIs) | **0** | — | — | — | **0** |
| Pet Sitter | (no OSM tag — sitters are individuals, not POIs) | **0** | — | — | — | **0** |
| _context: pet shops_ | `shop=pet` | 106 | 84 | 22 | 15 | 23 |
| _context: dog parks_ | `leisure=dog_park` | 283 | 38 | 0 | 1 | 1 |
| _context: shelters/breeders_ | `amenity=animal_shelter`/`animal_breeding` | ~few | — | — | — | — |

**Read of the numbers:** OSM has **usable-but-thin** coverage for exactly ONE of the 8 categories — **vets** (71
POIs, 26 with a storable contact). Grooming (6) and boarding (3) are near-empty. The other **5 categories
(training, sport, exhibitions, walker, sitter) return literally 0** — because in OSM they are either untagged in
Israel or aren't map POIs at all (a dog walker/sitter is a person, not a building). Even where POIs exist, only
~**35–40% carry any contact detail** (26/71 vets, 2/6 groomers), and phone coverage is worse.

**License:** ODbL — **permanently storable**, free, but **share-alike + attribution required** ("© OpenStreetMap
contributors", and any derived DB we redistribute inherits ODbL). Attribution is a footer line, not a per-view
API call — fully compatible with the PawMate model. **This is the key advantage over Google: the phone we store
is ours to keep.**

### Source 2 — Each business's OWN published website / Facebook contact details

This is the business's own first-party published data (a phone on their own site/FB "About"). Storing a phone a
business itself published for the purpose of being contacted is **not subject to Google's Places ToS** (we never
touched Google), and is the same first-party data any customer copies off the page. **Storable, with normal
good-citizen caveats** (honor robots.txt / rate limits when fetching; a business can ask to be removed — which
the "unclaimed listing" flow already anticipates).

**BUT — this is a data-*enrichment* source, not a data-*discovery* source.** It answers "given a business, get
its phone" but **not** "which businesses exist?". You still need a **seed list of names + URLs** from somewhere
else (Source 1 or 3, or manual curation) before you can scrape their own pages. On its own it produces **zero**
rows. Its real value: once you have a provider's name + website/FB (which OSM often carries — 15/71 vets had a
website/social), you can **fetch the storable phone from their own page** instead of from Google. Coverage is
therefore **bounded by whatever seed list feeds it**, not independent.

### Source 3 — data.gov.il open datasets (Israeli-Gov open-data terms: storable WITH attribution)

Probed the CKAN portal for every relevant term. Real hits:

| Dataset | id | records | contact fields present? | fit for the 8 categories |
|---|---|---:|---|---|
| רופאים וטרינרים בישראל (licensed vets) | `345` | **3,738** | ❌ name + license# ONLY — **no phone, no address, no clinic name** | Health/Vet — **verification only**, not contactable |
| עמותות וארגונים למען בעלי חיים (animal-welfare orgs) | `209` | **39** | ✅ contact name + 2 phones + email | Non-profits (adoption/advocacy) — **not** the 8 commercial categories |
| רישוי עסקים — Beer-Sheva only (`business-licensing-br7`) | `business-licensing-br7` | **3,046** (one city) | ✅ שם עסק + טלפון בעסק + address + מייל | **pet-relevant rows are tiny**: 1 "פנסיון לכלבים", 4 "חיות". Per-**municipality**, not national |
| unified_businesses-br7 (Beer-Sheva, geocoded) | `unified_businesses-br7` | 3,054 (one city) | ✅ name + lat/lng + address + kind | 10 "חיות" rows; again ONE city |
| licences_per_missions_facilities | — | 32,163 | industrial/factory permits | irrelevant |

**Read of the numbers:**
- The **vet registry (3,738)** looks big but is a **professional-license roster keyed by person name +
  license number — it has NO phone, NO address, NO business name.** It's excellent for a **"verified license"
  trust badge** (cross-check a vet claims a real license) but **cannot populate a contactable card**.
- The only datasets with real **business contact fields** (`business-licensing-br7`) are **per-municipality**
  ("br7" = the Beer-Sheva region). There is **no single national business registry** with phones on
  data.gov.il; you'd have to collect ~250 separate municipal datasets, most of which aren't published, and even
  the one that is has only a handful of pet-service rows.

**License:** data.gov.il datasets carry the **Israeli Government open-data Terms of Use** (free reuse **with
attribution to the source ministry**); the BR7 sets are explicitly tagged **"Other (Open)"**. Storable — no
live-fetch obligation. (The vet dataset had a blank `license_id` in metadata but falls under the same site-wide
gov terms; org = משרד החקלאות.)

---

## 2. Side-by-side

| | Google Places (current) | OSM / Overpass | Own site/FB | data.gov.il |
|---|---|---|---|---|
| **Storable name/phone/address?** | ❌ Place ID only; live-fetch rest | ✅ **yes, ODbL** | ✅ yes (first-party) | ✅ yes (gov open terms) |
| **Cost per view** | 💸 an API call every view | free | free | free |
| **Attribution burden** | mandatory Google logo per card | footer "© OSM contributors" | none | source-ministry credit |
| **Discovery (which businesses exist)?** | strong | **weak** (thin, 5 of 8 cats = 0) | ❌ none (enrichment only) | **weak** (vet=no-contact; biz=1 city) |
| **Contactable phone coverage** | high | ~35% of the thin set | depends on seed | vet=0; biz-reg=1 city only |
| **wa.me handoff can rely on stored #?** | ❌ **no** | ✅ **yes** | ✅ yes | ✅ where present (rare) |

---

## 3. Recommendation

**No single storable open source can replace Google Places for discovery across all 8 PawMate categories.** The
measured coverage is decisive: OSM returns **0 rows for 5 of the 8 categories** (training, sport, exhibitions,
walker, sitter) and only single-digit rows for grooming/boarding; data.gov.il has **no national business
registry with phones** and its big vet roster carries **no contact info at all**. Google is "better" only in the
sense that it's a rich discovery index — but its ToS makes it **structurally unusable** for a stored-phone,
wa.me-handoff product. That's not a source we should keep leaning on either.

**Recommended path — a hybrid, storable pipeline, NOT a single-source swap:**

1. **Discovery (which providers exist): manual/curated + OSM as a supplement, NOT the spine.**
   PawMate's real moat is dog-fit matching, and its provider set is small and quality-gated (the spec caps the
   shop at ~50 and treats providers as vetted, not scraped en masse). The existing
   `PAW-REAL-PROVIDERS` flow (audited `temp/real-providers.json`, hand-verified names+phones) is the right
   backbone. Providers' **own published phone (Source 2)** is the storable contact — this is already what the
   current seed does; it just needs the Google dependency removed from any live-fetch path.

2. **Enrich vets with OSM (Source 1) — the one category where it actually helps.** 71 vet POIs, 26 with storable
   contact, ODbL. Worth a one-time import with attribution for the Health/Vet category.

3. **Use data.gov.il vet registry (id=345) as a TRUST/VERIFICATION signal, not a contact source** — cross-check
   a vet's claimed license number → a "רישיון וטרינרי מאומת" badge. This is a genuine differentiator PawMate
   can own that Google cannot.

4. **Make the provider's OWN site/FB the canonical stored contact.** When onboarding or claiming a listing,
   pull/confirm the phone from the provider's first-party page and STORE it. This is the legally-clean
   replacement for a Places live-fetch and keeps the wa.me handoff working on a stored number.

**Do NOT** attempt to backfill the 8 categories from open sources alone — the data isn't there. **Do** treat the
provider-claim / onboarding flow as the primary long-term source (first-party, storable, self-updating), with
OSM+gov data as verification/enrichment. This also aligns with the direction note that PawMate seeds ~1000
claimable providers and pursues **supply-before-traffic** — those seeds should carry storable first-party
contacts, never a Google-Place-ID-only stub.

---

## 4. Evidence / reproducibility

- OSM counts: Overpass POST to `overpass-api.de` / `overpass.kumi.systems`, Israel area `3601473946`,
  `[out:json][timeout:90]; ...; out tags center;`, run 2026-08-18. Vet re-run cleanly after an initial 429.
- data.gov.il: CKAN `package_search` / `package_show` / `datastore_search` against `https://data.gov.il/api/3`,
  run 2026-08-18. Field lists and record totals quoted verbatim above from the API responses.
- Scratch query scripts were written under the repo root, run, and **deleted** (research only — no repo code
  changed beyond this report).

**Scope discipline:** no production writes, no seed-data edits, no schema changes. This file is the only
artifact. Git: local-only if committed; never pushed.
