# PawMate — Product Spec (source of truth)

**One line:** A smart dog-service matching platform for Israeli dog owners — built around dog *behavior*,
provider *suitability*, and direct *WhatsApp* contact. Not a directory; a matchmaker that understands the dog.

**Positioning (use this, not "find services near you"):**
> "Answer a few questions about your dog, and PawMate finds the right trainer / boarding / walker / groomer /
> sitter for your dog's real personality." — "near you" is copyable; **dog-fit matching is the moat.**

**Slogan:** PAWMATE — בשבילם, בשבילכם, במקום אחד. (For them, for you, in one place.)

## The core principle (guard this on every decision)
Match by **dog traits × provider profile**, not location alone. Every UX choice must answer: is this provider
*safe for this dog*? is this dog *the right fit* for this provider? can we *explain why*? does it reduce owner
stress + bad leads for providers? A reactive dog ≠ a casual walker; a puppy → someone who likes puppies; a
thunder-anxious dog → a calm/quiet environment. The "why this match" explanation is essential for trust.

## Brand & story
- **Tal** — human/professional face (dog training; experience with kennels, shelters, vets, school dog
  classes). The About page is MISSING and must be created, telling Tal's story + the origin.
- **Origin:** during an emergency with the dog **Summer**, there was no single reliable place to call. PawMate
  removes that "who do I call?" panic.
- **Mascots / matching examples:** **Summer** (black, white chest — brand voice for blog). **Rocket** (ex-"Libi",
  renamed ~6 mo; high play drive, NOT food-motivated → matching must not assume treats work). **Milo** (large,
  selective with dogs, thunder/explosion anxiety, walks nicely, lazy but plays with Rocket → the sensitive/
  contextual profile the engine must handle well).
- **Colors:** brown, beige, light green, black. **NO pink.** Logo: two-line wordmark "Paw" over "Mate",
  Poppins, brown text, green dog-paw inside the "a" of Paw, green human-hand inside the "a" of Mate, both
  "a"s aligned. Clean, friendly, warm — not childish.

## Pages
Home (what/why/how matching works + service categories + trust + CTA to start matching) · Shop (CURATED, ≤~50
products for Israeli dog owners — not an endless marketplace; may be curated recommendations/affiliate) · Blog
(Summer's voice) · Service Index (provider directory, but profiles built for matching) · Schools (school dog
programs, from Tal's experience) · Jobs (join as provider, walker/trainer applications, volunteers, internal
roles later) · About (Tal + the Summer story) · Emergency/help info (vet numbers, poisoning/heatstroke signs,
lost-dog steps, fireworks anxiety, when to call emergency vet — informational, not a vet substitute).

## Provider categories (FINAL — note the removals)
1. **Training & Education** — home training, group classes, boarding-training, puppy education, behavioral,
   introducing a new dog, dogs that don't get along with other pets.
2. **Boarding & Daycare** — home/cage/mixed boarding, boarding-training, daycare. Extra field: neutered/spayed?
3. **Health & Rehab** — vet, physiotherapy, mobility solutions. (REMOVED: complementary medicine, nutrition.)
4. **Sport & Activities** — frisbee, swimming, agility, other.
5. **Grooming & Beauty** — dog groomer. (REMOVED: "beauty therapist" as a separate term.)
6. **Exhibitions & Competitions** — preparation, presentation, show handling. ("Handler" MERGED here.)
7. **Dog Walker** — matching considers pulling, reactivity, fear, energy, size, selectiveness, walk-with-others.
8. **Pet Sitter** — matching considers comfort with strangers, anxiety, sleep habits, medical needs, reactivity,
   can-be-left-alone.

## Dog questionnaire (4 steps)
1. **Dog profile:** city · size (small/medium/large) + weight · breed (+ mixed/unknown) · age (+ unknown) ·
   sleeps where (bed / owners' bed / crate / garden / no fixed place) · energy · behavior w/ strangers (jumps/
   runs/barks/bites) · behavior w/ dogs (friendly/selective/barks/pulls/runs/aggressive/unknown) · sensitivities
   (touch/allergies/meds-difficulty/none) · "most disturbing problem now" (escapes/no-touch/destroys/barks/
   pulls/anxiety/dog-conflict/people-conflict/other).
2. **Choose provider category** (the 8 above).
3. **Choose issues/needs** (new puppy, introducing a dog, pet conflict, leash pulling, fear of strangers,
   barking, biting, separation anxiety, destructive, reactivity, needs exercise/grooming/boarding/medical/rehab).
4. **Provider-specific questions:**
   - Boarding: neutered? crate-ok? with other dogs? medication? food sensitivity? anxiety when away?
   - Training: new puppy? introducing a dog? pet conflict? main goal?
   - Walker: walk with other dogs? pulls? reacts to dogs/people/cars? walk length?
   - Grooming: allows touch? sensitive areas? bath/dryer fear? aggressive during grooming?
   - Pet sitter: strangers enter home? barks at guests? medication? can be left alone?

## Matching scales (internal)
Openness-to-strangers · Reactivity/aggression · Confidence (fear↔confident) · Arousal/energy. Each influences
which categories/providers fit and the training/boarding/activity approach.

## Data model
**DogProfile:** name, city, breed, mixed_unknown, age, size, weight, energy_level, sleep_place,
stranger_behavior, dog_behavior, sensitivities, main_problem, neutered_spayed, notes.
**Provider:** name, category, subcategories, city, service_area, phone, whatsapp, description, experience,
certifications, media, accepts_dog_sizes, accepts_energy_levels, accepts_reactivity_levels, accepts_aggression,
accepts_puppies, accepts_unneutered, accepts_anxious_dogs, avoids_dog_types, pricing, availability, slogan.
**MatchResult:** provider_id, dog_profile_id, score, reasons[], warnings[], recommended_next_action.
- reasons e.g. "Works with puppies", "Experienced with leash reactivity", "Available for home sessions".
- warnings e.g. "Does not accept aggressive dogs", "Does not board unneutered males", "Not suitable for dogs
  that can't be around other dogs".

## Provider profile/card
Actions: **Phone + WhatsApp only** (NO Instagram as a primary action — direct contact/conversion). Media: 1–2
optional videos, before/after, work process, promo. Text: name, category, city/area, short description,
services, preferred dog types, experience, certs (if any), pricing (optional), slogan (optional). **The key
field: which dog types the provider prefers / can vs cannot work with** (puppies-only, small-only, no-aggressive,
ok-reactive, ok-big, ok-anxiety, ok-barkers/jumpers, board-unneutered or not, ok-touch-averse or not). Editable.

## MVP scope
- **Owner:** Home → dog questionnaire → choose category → match results (each with a "why this match") →
  provider card → WhatsApp/phone contact.
- **Provider:** onboarding form → profile page → preferences (which dogs they're good for) → media upload →
  lead/contact actions.
- **Admin:** approve/edit providers · manage categories · manage questionnaire options · featured providers ·
  review match quality · manage shop/recommendations.

## Trust & safety
Verified phone, category, experience, certificates, reviews, media, "works with these dog types" / "does NOT
accept these", and explicit warnings ("this provider does not accept aggressive dogs"; "this boarding may not
suit dogs with separation anxiety").

## Business model (not finalized — options)
Provider subscription · pay-per-lead · featured providers (without destroying trust) · shop affiliate/curated
margin · B2B partnerships (vets/trainers/boarding/groomers/brands/schools) · premium owner plan later
(saved dog profile, emergency contacts, discounts, personalized recs).

## Still open (flag when speccing)
App stack · DB schema specifics · provider payment day-one vs later · reviews in MVP? · location model
(city vs radius vs manual service area) · Hebrew-only vs bilingual · shop in-app vs affiliate links · exact
match scoring formula · provider verification process · admin dashboard design · emergency info as full
feature vs content page first.

_Source: owner's PawMate conversations, captured 2026-06-13._
