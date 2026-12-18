/**
 * Match Engine v2 — PawMate
 *
 * Scores providers for a given dog profile + category. Returns top 10 results
 * sorted by score (highest first), with hard-disqualified providers still
 * shown (score = 0) so the user understands why they appeared/didn't appear.
 *
 * The wizard (MatchingWizard.tsx) stuffs structured wizard data into the
 * DogProfile.notes field as `__match_meta__={...JSON}` because the Supabase
 * column mapper drops unknown fields. We parse that blob here to augment
 * scoring when present.
 */

import type {
  DogProfile,
  MarketplaceProvider,
  MatchResult,
} from "./marketplace/legacy";
import { regionForCity, sameCity, sameRegion } from "./cityRegion";

interface MatchMeta {
  category?: string;
  needs?: string[];
  answers?: Record<string, unknown>;
}

const BASE_SCORE = 50;
const MAX_RESULTS = 10;

// ───────────────────────────────────────────────
// Helpers
// ───────────────────────────────────────────────

function parseMatchMeta(notes: string | undefined): MatchMeta | null {
  if (!notes) return null;
  const marker = "__match_meta__=";
  const idx = notes.indexOf(marker);
  if (idx === -1) return null;
  // The blob is the JSON immediately after the marker until end-of-line or EOS.
  const after = notes.slice(idx + marker.length);
  const eol = after.indexOf("\n");
  const raw = eol === -1 ? after : after.slice(0, eol);
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") return parsed as MatchMeta;
  } catch {
    // malformed blob — ignore, fall back to other DogProfile fields
  }
  return null;
}

function isPuppyAge(age: string | undefined): boolean {
  if (!age) return false;
  const trimmed = age.trim();
  if (trimmed === "גור" || trimmed.includes("גור")) return true;
  // numeric "≤ 1" — accept "1", "1 שנה", "0.5", "6 חודשים" etc.
  const monthsMatch = trimmed.match(/(\d+(?:\.\d+)?)\s*(?:חודש|חודשים|months?|mo)/i);
  if (monthsMatch && Number(monthsMatch[1]) <= 12) return true;
  const yearsMatch = trimmed.match(/(\d+(?:\.\d+)?)/);
  if (yearsMatch) {
    const n = Number(yearsMatch[1]);
    // bare number with no unit → assume years if <= 20
    if (!Number.isNaN(n) && n <= 1) return true;
  }
  return false;
}

type Answers = Record<string, unknown>;

const yesNoToBool = (v: unknown): boolean | undefined => (v === "yes" ? true : v === "no" ? false : undefined);

/**
 * Map category-specific wizard answers (step 4) onto the DogProfile fields the
 * engine scores against. Used by MatchingWizard at save time AND by the engine
 * as a fallback for profiles saved before the mapping existed.
 *  - boarding "מסורס / עוקרה?"  → neutered_spayed
 *  - walker reactivity Y/N      → reactivity_level (any "yes" → high; any answer → low)
 */
export function deriveAnswerFields(
  categorySlug: string | null | undefined,
  answers: Answers | undefined,
): Pick<DogProfile, "neutered_spayed" | "reactivity_level"> {
  const a = answers ?? {};
  const out: Pick<DogProfile, "neutered_spayed" | "reactivity_level"> = {};
  if (categorySlug === "boarding") {
    const neutered = yesNoToBool(a.neutered);
    if (neutered !== undefined) out.neutered_spayed = neutered;
  }
  if (categorySlug === "walker") {
    const keys = ["reactiveToDogs", "reactiveToPeople", "reactiveToVehicles"];
    if (keys.some((k) => a[k] === "yes")) out.reactivity_level = "high";
    else if (keys.some((k) => a[k] !== undefined)) out.reactivity_level = "low";
  }
  return out;
}

function isAnxious(profile: DogProfile, categorySlug: string, answers: Answers): boolean {
  const sensitivities = profile.sensitivities ?? [];
  if (sensitivities.includes("touch")) return true;
  if (profile.main_problem === "anxiety") return true;
  // Grooming: "מרשה מגע?" = no is the same touch sensitivity.
  if (categorySlug === "grooming" && answers.allowsTouch === "no") return true;
  // Boarding / pet-sitter: anxiety when the owner is away.
  if (categorySlug === "boarding" || categorySlug === "pet-sitter") {
    if (answers.anxietyOnAbsence === "yes") return true;
    // Pet-sitter asks the same thing as "can stay alone for a few hours?".
    if (categorySlug === "pet-sitter" && answers.canStayAlone === "no") return true;
  }
  return false;
}

function isAggressive(profile: DogProfile, categorySlug: string, answers: Answers): boolean {
  if ((profile.dog_behavior ?? []).includes("aggressive")) return true;
  // Grooming: "תוקפני בזמן טיפוח?" = yes.
  return categorySlug === "grooming" && answers.aggressiveDuringGrooming === "yes";
}

// Locality tier for ranking: 0 = same city, 1 = same region, 2 = elsewhere/unknown.
function localityTier(profile: DogProfile, p: MarketplaceProvider): 0 | 1 | 2 {
  if (sameCity(profile.city, p.city)) return 0;
  const dogRegion = profile.region || regionForCity(profile.city);
  if (dogRegion && sameRegion(dogRegion, p.region || regionForCity(p.city))) return 1;
  return 2;
}

// ───────────────────────────────────────────────
// Public API
// ───────────────────────────────────────────────

export function matchProviders(
  profile: DogProfile,
  categorySlug: string,
  providers: MarketplaceProvider[],
): MatchResult[] {
  // categorySlug from the wizard is the category id (training/boarding/...) —
  // legacy data uses `categoryId` to refer to the same slug-as-id pattern.
  // Step-4 answers live in the notes blob. Fold the ones the engine scores on
  // back into the profile (explicit profile fields win) so the rules apply even
  // to profiles saved before MatchingWizard mapped them.
  const meta = parseMatchMeta(profile.notes);
  const answers: Answers = (meta?.answers as Answers | undefined) ?? {};
  const derived = deriveAnswerFields(categorySlug, answers);
  profile = {
    ...profile,
    neutered_spayed: profile.neutered_spayed ?? derived.neutered_spayed,
    reactivity_level: profile.reactivity_level ?? derived.reactivity_level,
  };
  const aggressive = isAggressive(profile, categorySlug, answers);
  const anxious = isAnxious(profile, categorySlug, answers);

  // No hard city filter (supply is thin): locality only affects ranking.
  const candidates = providers.filter(
    (p) => p.categoryId === categorySlug && p.isPublished,
  );
  const tierById = new Map<string, number>();

  const results: MatchResult[] = candidates.map((p) => {
    const reasons: string[] = [];
    const warnings: string[] = [];
    let score = BASE_SCORE;
    let disqualified = false;

    const tier = localityTier(profile, p);
    tierById.set(p.id, tier);
    if (tier === 0) reasons.push(`פועל/ת ב${p.city}`);
    else if (tier === 1 && p.region) reasons.push(`פועל/ת באזור ${p.region}`);

    // ── Hard disqualifications ─────────────────
    if (aggressive && p.accepts_aggression === false) {
      warnings.push("הספק לא מקבל כלבים תוקפניים");
      disqualified = true;
    }
    if (profile.neutered_spayed === false && p.accepts_unneutered === false) {
      warnings.push("הספק לא מקבל כלבים לא מסורסים");
      disqualified = true;
    }
    // Reactivity check (PAW-DEF-001): if the dog has a reactivity_level recorded
    // (currently only collected by the walker category) AND the provider has
    // declared which reactivity levels it accepts, the dog's level must be in
    // the accepted set. An undeclared provider (accepts_reactivity_levels =
    // undefined) is treated as "unknown stance" → soft warning, not disq.
    if (
      profile.reactivity_level &&
      Array.isArray(p.accepts_reactivity_levels) &&
      p.accepts_reactivity_levels.length > 0 &&
      // Provider vocabulary (calm|mild|moderate|high) and dog vocabulary
      // (low|moderate|high) only partially overlap — compare as strings.
      !(p.accepts_reactivity_levels as readonly string[]).includes(profile.reactivity_level)
    ) {
      warnings.push(
        `הספק לא מקבל כלבים ברמת ריאקטיביות ${profile.reactivity_level === "high" ? "גבוהה" : profile.reactivity_level === "moderate" ? "בינונית" : "נמוכה"}`,
      );
      disqualified = true;
    }

    // ── Soft warnings (provider still shown, just flagged) ──
    if (Array.isArray(p.avoids_dog_types) && p.avoids_dog_types.length > 0) {
      const avoidText = p.avoids_dog_types.filter(Boolean).join(", ");
      if (avoidText) warnings.push(`שים לב: ${avoidText}`);
    }
    // `accepts_aggression` undefined (unknown stance) + aggressive dog
    if (aggressive && p.accepts_aggression === undefined) {
      warnings.push("ודא עם הספק שמתאים לכלב ריאקטיבי");
    }

    if (disqualified) {
      return {
        provider_id: p.id,
        dog_profile_id: profile.id,
        score: 0,
        // No positive reasons (location included) on a disqualified provider:
        // the card must not say "why it matches" next to "not a fit".
        reasons: [],
        warnings,
        recommended_next_action: "התקשרו ישירות לוודא התאמה",
      };
    }

    // ── Score boosts ───────────────────────────
    if (
      profile.size &&
      Array.isArray(p.accepts_dog_sizes) &&
      p.accepts_dog_sizes.includes(profile.size)
    ) {
      score += 15;
      reasons.push("מתאים לגודל הכלב");
    }

    if (
      profile.energy_level &&
      Array.isArray(p.accepts_energy_levels) &&
      p.accepts_energy_levels.includes(profile.energy_level)
    ) {
      score += 10;
      reasons.push("מתאים לרמת האנרגיה");
    }

    if (
      profile.reactivity_level &&
      Array.isArray(p.accepts_reactivity_levels) &&
      (p.accepts_reactivity_levels as readonly string[]).includes(profile.reactivity_level)
    ) {
      score += 10;
      reasons.push("מתאים לרמת הריאקטיביות");
    }

    if (p.accepts_anxious_dogs && anxious) {
      score += 10;
      reasons.push("ניסיון עם כלבים חרדתיים");
    }

    if (p.accepts_puppies && isPuppyAge(profile.age)) {
      score += 10;
      reasons.push("מוסמך לגורים");
    }

    if (p.isVerified) {
      score += 5;
      reasons.push("ספק מאומת");
    }

    if (p.isFeatured) {
      score += 3;
    }

    if (p.isRecommendedInCity && tier === 0) {
      score += 5;
      reasons.push("מומלץ בעיר שלך");
    }

    // Clamp score to 0-100 just in case future boosts overflow.
    if (score > 100) score = 100;
    if (score < 0) score = 0;

    const recommendedNextAction =
      score >= 70 && p.whatsapp
        ? "שלחו הודעת WhatsApp עכשיו"
        : score >= 70
          ? "התקשרו עכשיו לתיאום"
          : warnings.length > 0
            ? "התייעצו עם הספק לפני קביעת פגישה"
            : undefined;

    return {
      provider_id: p.id,
      dog_profile_id: profile.id,
      score,
      reasons,
      warnings,
      recommended_next_action: recommendedNextAction,
    };
  });

  // Sort: disqualified (0) always last; then same city, same region, elsewhere;
  // then highest fit score. Locality never hides a provider, it only orders them.
  results.sort((a, b) => {
    const aOut = a.score === 0 ? 1 : 0;
    const bOut = b.score === 0 ? 1 : 0;
    if (aOut !== bOut) return aOut - bOut;
    const tierDiff = (tierById.get(a.provider_id) ?? 2) - (tierById.get(b.provider_id) ?? 2);
    if (tierDiff !== 0) return tierDiff;
    return b.score - a.score;
  });

  return results.slice(0, MAX_RESULTS);
}
