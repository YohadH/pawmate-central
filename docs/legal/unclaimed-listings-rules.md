# Rules for publishing UNCLAIMED business listings (Israel)

Status: DRAFT — research + recommendation only, not yet reviewed by an Israeli privacy
lawyer. Do not treat this as legal advice; treat it as the build brief the team should
implement, then have counsel sign off before the unclaimed-listings feature ships.

Scope: any PawMate page/listing that shows a dog-service provider (trainer, kennel,
groomer, vet, sitter, etc.) that PawMate itself sourced/populated — e.g. from Google
Places — and that has NOT been claimed/verified by the provider yet.

---

## 1. Why this needs rules before we build

Two separate legal regimes both bind an unclaimed listing at once:

1. **Israeli Privacy Protection Law (חוק הגנת הפרטיות), as amended by Amendment 13**
   (in force since 14 Aug 2025) — governs whether/how we may hold and publish a
   provider's contact info.
2. **Google Maps Platform / Places API Terms of Service** — governs whether/how we may
   store and display data we pulled from Google in the first place.

An unclaimed listing is, practically, "a person's business data that PawMate is
publishing without that person's direct sign-off." Both regimes assume that's fine only
under specific conditions — so the build has to satisfy both, not just one.

## 2. Israeli privacy law: is a provider's listing "personal data"?

**Amendment 13's definition of personal data is broad and identifier-based, not
"is this a business."** The amended law defines personal information as data relating
to an "identified person or a person who can be identified with reasonable effort,
directly or indirectly" — through an identifier such as name, contact details,
location, or other data points ([EBN Law summary of Amendment 13](https://www.ebnlaw.co.il/he/%D7%90%D7%95%D7%A9%D7%A8-%D7%AA%D7%99%D7%A7%D7%95%D7%9F-%D7%9E%D7%A1-13-%D7%9C%D7%97%D7%95%D7%A7-%D7%94%D7%92%D7%A0%D7%AA-%D7%94%D7%A4%D7%A8%D7%98%D7%99%D7%95%D7%AA-%D7%A2%D7%99%D7%A7%D7%A8%D7%99/); [Safetica guide](https://safetica.com/resources/guides/israel-s-amendment-13-what-the-new-data-protection-law-means-for-your-business)).

**Working rule for us (until counsel confirms): treat every unclaimed listing as
personal data of the individual behind it, not neutral "business info."** Reasoning:

- Most dog-service providers in Israel operate as a sole trader (**עוסק פטור** or
  **עוסק מורשה**), not a registered company. A sole trader has no separate legal
  personality from the person — the "business" name, phone, and address usually *are*
  the individual's own name/phone/address, or map to them with trivial effort (a quick
  search identifies the person behind almost any small local listing).
- None of the sources found draw a bright line exempting sole-trader business contact
  details from "personal data" — the closest official-adjacent commentary we found
  explicitly declines to resolve it either way and instead points back to the
  "identifiable with reasonable effort" test. Absent a clear carve-out, the safer
  default is to assume it counts.
- Registered companies (חברה בע"מ) with no natural-person-identifiable contact info
  (e.g. a generic office line, not a named owner's cell) are the one case where this
  working rule could later be relaxed — but don't build that distinction into the
  product yet; it needs a real legal read, and most of our providers won't qualify
  anyway.

**What this means for the build:**

- **Lawful basis to publish without prior consent:** Amendment 13 keeps informed
  consent (הסכמה מדעת) as the default requirement to collect/use personal data — the
  subject must know who's asking and why before we hold their data
  ([EBN Law overview](https://www.ebnlaw.co.il/he/media-center/privacy-protection-law-article/)).
  We do not have that consent for an unclaimed listing by definition — the provider
  hasn't interacted with PawMate yet. This is the crux of the legal risk and the reason
  the rest of this doc exists: everything below (attribution to Google as the source,
  a visible unclaimed/unverified label, and an easy opt-out) is the mitigation, not full
  cover. **Flag to Yohad/counsel explicitly:** publishing unclaimed listings is legally
  more exposed than we might assume from "it's just public Google data" — get a real
  lawyer's read before this ships, not after.
- **Registration:** Amendment 13 removed most database-registration requirements;
  registration is now only required for data brokers transmitting personal data to
  third parties at 10,000+ subjects, or public bodies. A local unclaimed-listings
  directory almost certainly does **not** trigger registration on scale alone — but
  confirm actual subject count before launch, don't assume forever
  ([EBN Law summary](https://www.ebnlaw.co.il/he/%D7%90%D7%95%D7%A9%D7%A8-%D7%AA%D7%99%D7%A7%D7%95%D7%9F-%D7%9E%D7%A1-13-%D7%9C%D7%97%D7%95%D7%A7-%D7%94%D7%92%D7%A0%D7%AA-%D7%94%D7%A4%D7%A8%D7%98%D7%99%D7%95%D7%AA-%D7%A2%D7%99%D7%A7%D7%A8%D7%99/)).
- **Access, correction, and deletion rights:** every individual has the right to know
  what data is held on them, see it, request correction if inaccurate, and in some
  cases request deletion (right to opt out / removal) — the database holder must
  respond within a bounded time
  ([summary of general PPL rights](https://www.y-law.co.il/blog/privacy-gdpr/7115/)).
  This is the direct legal basis for the opt-out flow in §4 below — it isn't just good
  practice, it's what the law expects a database holder to offer.

## 3. Google Places API terms: what we may store/display

Verified against Google's current published Places API policy
([Policies and attributions for Places API](https://developers.google.com/maps/documentation/places/web-service/policies)):

- **General rule: no pre-fetching, caching, or storing Places API content**, except for
  specific allowed exceptions. Bulk-downloading Places data to build our own directory
  database is the failure mode to design against, not a shortcut to take.
- **Place ID is the one exempt field** — it may be stored indefinitely. This is the
  field we should key our own `provider` records on, not name/address/phone.
- **Other fields (name, phone, rating, reviews, photos) are not covered by a published
  blanket retention window in Google's current policy text** — Google's own guidance
  routes anything beyond Place ID back to the general "must not cache beyond allowed
  exceptions" rule and the broader Google Maps Platform Terms of Service. Some
  third-party summaries cite a 30-day caching allowance for certain fields, but that
  was not confirmed directly against Google's current primary policy page during this
  research pass — **don't build a "cache for 30 days" assumption into the schema without
  re-checking the live Google Maps Platform Terms of Service (cloud.google.com/maps-platform/terms) at build time**, since Google revises these terms and third-party
  summaries lag.
- **Attribution is mandatory whenever Google-sourced place data is displayed**, on or
  off a Google Map: on-map results need the Google Map itself as the display surface;
  off-map display (e.g. a PawMate directory card) needs the Google logo/"Google Maps"
  text per Google's style spec (min 16dp / max 19dp logo height, Roboto 400 12–16sp
  text, 4.5:1 contrast), plus attributions for any place details, photos, or reviews
  actually shown (author name/link where available).

**Practical build implication:** the safest architecture is "live-lookup + cache only
the Place ID," re-fetching display fields (name/phone/rating/etc.) from the API each
time rather than warehousing them in our own DB — and flag it if the team wants a
different pattern than that, so it becomes a scoped design decision instead of an
accidental ToS violation.

## 4. Required opt-out / removal process

This is not optional polish — it's the mitigation for the consent gap in §2 and the
correction/deletion rights the PPL grants. Minimum bar:

1. **Every unclaimed listing must visibly say it's unclaimed/unverified** — sourced
   from Google, not confirmed by the provider. No unclaimed listing should look
   indistinguishable from a claimed, PawMate-verified one.
2. **A visible, low-friction path for the provider to claim, correct, or remove the
   listing** — reachable directly from the listing itself (not buried in a support
   menu), with no login/signup wall required just to request removal.
3. **A bounded response time** for removal/correction requests — the PPL expects a
   database holder to respond to access/correction requests within a set window; put a
   concrete internal SLA on this (e.g. remove within 3 business days of a verified
   request) so it's enforceable, not aspirational.
4. **Default to removal, not argument, on a good-faith request.** If someone identifies
   themselves as the business owner and asks to be removed, take the listing down first
   and ask clarifying questions after if needed — don't require proof of identity as a
   precondition to removal (that itself creates a new personal-data-collection step).
5. **Log every claim/removal request** (who, when, what action taken) — needed both to
   answer a future PPL access-request and to prove the opt-out actually works if ever
   challenged.
6. **Removal must also stop us re-adding the same listing automatically** on a future
   Places API refresh — an opt-out that gets silently re-populated next sync is not a
   real opt-out.

## 5. Build checklist (what engineering should implement)

- [ ] Schema keys provider records on Google **Place ID** (safe to store indefinitely);
      does not warehouse name/phone/address/rating long-term — fetches those live or
      re-validates the actual current Google Places retention terms before caching them.
- [ ] Every unclaimed listing UI renders a clear "unclaimed / not yet verified by this
      provider" state, visually distinct from claimed listings.
- [ ] Google attribution rendered per spec wherever Places-sourced data is shown off-map
      (logo/text + size/font/contrast rules in §3).
- [ ] A "Is this your business? Claim or remove this listing" action on every unclaimed
      listing, no login required to request removal.
- [ ] A removal-request queue/log (who requested, when, what was done) with an internal
      SLA (recommend 3 business days).
- [ ] Removed/opted-out listings are excluded from future automated Places-API refresh
      cycles, not just deleted once.
- [ ] Before this feature goes live: this doc reviewed by an actual Israeli privacy
      lawyer, specifically to confirm (a) the sole-trader personal-data treatment in §2,
      (b) whether our provider volume triggers any registration/notification duty, and
      (c) the current live Google Maps Platform Terms of Service caching language for
      non-Place-ID fields (§3) — both re-checked at build time since these terms move.

## Sources

- [EBN Law — Amendment 13 to the Privacy Protection Law: key changes and implications](https://www.ebnlaw.co.il/he/%D7%90%D7%95%D7%A9%D7%A8-%D7%AA%D7%99%D7%A7%D7%95%D7%9F-%D7%9E%D7%A1-13-%D7%9C%D7%97%D7%95%D7%A7-%D7%94%D7%92%D7%A0%D7%AA-%D7%94%D7%A4%D7%A8%D7%98%D7%99%D7%95%D7%AA-%D7%A2%D7%99%D7%A7%D7%A8%D7%99/)
- [EBN Law — What is the Privacy Protection Law in Israel](https://www.ebnlaw.co.il/he/media-center/privacy-protection-law-article/)
- [Safetica — Israel's Amendment 13: what the new data protection law means for your business](https://safetica.com/resources/guides/israel-s-amendment-13-what-the-new-data-protection-law-means-for-your-business)
- [Y-Law — Privacy online: guide to the legal right](https://www.y-law.co.il/blog/privacy-gdpr/7115/)
- [Google for Developers — Policies and attributions for Places API](https://developers.google.com/maps/documentation/places/web-service/policies)
- [Google Cloud — Google Maps Platform Service Specific Terms](https://cloud.google.com/maps-platform/terms/maps-service-terms) (re-check at build time — not fully re-verified this pass for non-Place-ID caching windows)

---
*Compiled by content agent (SummerUnionAI) for PawMate, 2026-08-18. Research + write
only, per PAW-LEGAL-UNCLAIMED. No code changes made. Needs legal sign-off before the
team builds against it.*
