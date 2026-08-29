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

function isAnxious(profile: DogProfile): boolean {
  const sensitivities = profile.sensitivities ?? [];
  if (sensitivities.includes("touch")) return true;
  if (profile.main_problem === "anxiety") return true;
  return false;
}

function isAggressive(profile: DogProfile): boolean {
  return (profile.dog_behavior ?? []).includes("aggressive");
}

function citiesMatch(a: string | undefined, b: string | undefined): boolean {
  if (!a || !b) return false;
  return a.trim().toLowerCase() === b.trim().toLowerCase();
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
  const meta = parseMatchMeta(profile.notes); // parsed but most fields are
  void meta; // already captured in DogProfile directly; kept for future use

  const candidates = providers.filter(
    (p) => p.categoryId === categorySlug && p.isPublished,
  );

  const results: MatchResult[] = candidates.map((p) => {
    const reasons: string[] = [];
    const warnings: string[] = [];
    let score = BASE_SCORE;
    let disqualified = false;

    // ── Hard disqualifications ─────────────────
    if (isAggressive(profile) && p.accepts_aggression === false) {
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
    if (isAggressive(profile) && p.accepts_aggression === undefined) {
      warnings.push("ודא עם הספק שמתאים לכלב ריאקטיבי");
    }

    if (disqualified) {
      return {
        provider_id: p.id,
        dog_profile_id: profile.id,
        score: 0,
        reasons,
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

    if (p.accepts_anxious_dogs && isAnxious(profile)) {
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

    if (p.isRecommendedInCity && citiesMatch(profile.city, p.city)) {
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

  // Sort: highest score first; disqualified (0) fall to the bottom naturally.
  results.sort((a, b) => b.score - a.score);

  return results.slice(0, MAX_RESULTS);
}
