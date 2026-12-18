/**
 * Unit tests for the PawMate match engine (src/lib/matchEngine.ts).
 *
 * BUG-PAW-004 (PAW-BUG-004): Covers the five primary semantics of the engine:
 *   1. Hard mismatch  — aggressive dog vs provider that does NOT accept aggression
 *                       (also covers small-only provider rejecting a large dog by
 *                       NOT awarding the size-boost — score stays low).
 *   2. Perfect match  — all dog attributes line up with provider preferences →
 *                       score near 100.
 *   3. Soft mismatch  — `avoids_dog_types` populated + unclear acceptance →
 *                       warning surfaced, score penalized but not zero.
 *   4. No-data case   — provider has no `accepts_*` data → engine still returns
 *                       a result with a baseline score (graceful degradation).
 *   5. Anxious dog    — provider that does NOT accept anxious dogs → no
 *                       anxious-dog boost; behavior is still scored so the
 *                       caller sees the result with the appropriate signal.
 *
 * Builders below create minimally valid DogProfile / MarketplaceProvider objects
 * so each test only sets the fields it actually exercises.
 */

import { describe, it, expect } from "vitest";
import { matchProviders } from "@/lib/matchEngine";
import type {
  DogProfile,
  MarketplaceProvider,
} from "@/lib/marketplace/legacy";

const CATEGORY = "training";

function makeDog(overrides: Partial<DogProfile> = {}): DogProfile {
  return {
    id: "dog-1",
    dogName: "Test",
    breed: "Mixed",
    age: "3",
    size: "medium",
    createdAt: "2026-06-15",
    ...overrides,
  };
}

function makeProvider(
  overrides: Partial<MarketplaceProvider> = {},
): MarketplaceProvider {
  return {
    id: "provider-1",
    slug: "provider-1",
    name: "Test Provider",
    categoryId: CATEGORY,
    city: "Tel Aviv",
    region: "Center",
    shortDescription: "",
    fullDescription: "",
    phone: "050-0000000",
    galleryImages: [],
    tags: [],
    serviceTypes: [],
    features: {},
    isVerified: false,
    isFeatured: false,
    isRecommendedInCity: false,
    isPublished: true,
    createdAt: "2026-01-01",
    ...overrides,
  };
}

describe("matchEngine — matchProviders", () => {
  // ────────────────────────────────────────────────────────────
  // Case 1 — Hard mismatch
  // ────────────────────────────────────────────────────────────
  it("hard-disqualifies a large aggressive dog against a small-only, no-aggression provider", () => {
    const dog = makeDog({
      size: "large",
      dog_behavior: ["aggressive"],
    });
    const provider = makeProvider({
      accepts_dog_sizes: ["small"],
      accepts_aggression: false,
    });

    const [result] = matchProviders(dog, CATEGORY, [provider]);

    // Aggressive + accepts_aggression===false → hard disqualification (score=0).
    expect(result.provider_id).toBe("provider-1");
    expect(result.score).toBe(0);
    expect(result.warnings.length).toBeGreaterThan(0);
    expect(result.warnings.some((w) => w.includes("תוקפניים"))).toBe(true);
    expect(result.recommended_next_action).toBe("התקשרו ישירות לוודא התאמה");
  });

  // ────────────────────────────────────────────────────────────
  // Case 2 — Perfect match
  // ────────────────────────────────────────────────────────────
  it("scores near 100 when every dog attribute matches provider preferences", () => {
    const dog = makeDog({
      size: "medium",
      energy_level: "high",
      age: "גור",                 // puppy
      city: "Tel Aviv",
      sensitivities: ["touch"],   // marks dog as anxious
    });
    const provider = makeProvider({
      accepts_dog_sizes: ["small", "medium", "large"],
      accepts_energy_levels: ["medium", "high"],
      accepts_puppies: true,
      accepts_anxious_dogs: true,
      isVerified: true,
      isFeatured: true,
      isRecommendedInCity: true,
      city: "Tel Aviv",
    });

    const [result] = matchProviders(dog, CATEGORY, [provider]);

    // BASE_SCORE (50) + size(15) + energy(10) + anxious(10) + puppy(10)
    // + verified(5) + featured(3) + city-recommended(5) = 108 → clamped to 100.
    expect(result.score).toBe(100);
    expect(result.warnings).toEqual([]);
    expect(result.reasons.length).toBeGreaterThanOrEqual(5);
    expect(result.reasons).toContain("מתאים לגודל הכלב");
    expect(result.reasons).toContain("מתאים לרמת האנרגיה");
    expect(result.reasons).toContain("ניסיון עם כלבים חרדתיים");
    expect(result.reasons).toContain("מוסמך לגורים");
    expect(result.reasons).toContain("ספק מאומת");
    expect(result.reasons).toContain("מומלץ בעיר שלך");
    expect(result.recommended_next_action).toBeDefined();
  });

  // ────────────────────────────────────────────────────────────
  // Case 3 — Soft mismatch (warning, not hard-disqualified)
  // ────────────────────────────────────────────────────────────
  it("emits a soft warning (not a disqualification) when provider has avoids_dog_types and unclear aggression stance", () => {
    const dog = makeDog({
      dog_behavior: ["aggressive"],
      neutered_spayed: false,
    });
    const provider = makeProvider({
      // accepts_aggression undefined → soft "ודא עם הספק" warning, NOT a disq.
      accepts_aggression: undefined,
      // accepts_unneutered undefined → no hard disq for unneutered (only ===false disqualifies).
      accepts_unneutered: undefined,
      avoids_dog_types: ["לא מתאים לכלבים תוקפניים מאוד"],
    });

    const [result] = matchProviders(dog, CATEGORY, [provider]);

    expect(result.score).toBeGreaterThan(0);              // NOT disqualified
    expect(result.score).toBeLessThanOrEqual(50);          // no boosts applied
    expect(result.warnings.length).toBeGreaterThanOrEqual(2);
    expect(result.warnings.some((w) => w.includes("ודא עם הספק"))).toBe(true);
    expect(result.warnings.some((w) => w.includes("שים לב"))).toBe(true);
  });

  // ────────────────────────────────────────────────────────────
  // Case 4 — No accepts_* data (graceful degradation)
  // ────────────────────────────────────────────────────────────
  it("returns a baseline-scored result when the provider has no accepts_* data at all", () => {
    const dog = makeDog({
      size: "medium",
      energy_level: "high",
      city: "Tel Aviv",
    });
    const provider = makeProvider({
      // Every acceptance field intentionally left undefined.
      accepts_dog_sizes: undefined,
      accepts_energy_levels: undefined,
      accepts_aggression: undefined,
      accepts_puppies: undefined,
      accepts_unneutered: undefined,
      accepts_anxious_dogs: undefined,
      avoids_dog_types: undefined,
    });

    const results = matchProviders(dog, CATEGORY, [provider]);

    expect(results).toHaveLength(1);                       // graceful: still returned
    const [result] = results;
    expect(result.provider_id).toBe("provider-1");
    expect(result.score).toBe(50);                         // exactly BASE_SCORE, no boosts
    expect(result.warnings).toEqual([]);
    // No fit reasons either — no signals to brag about, but no crash and no zero.
    // Only the locality note (same city, PAW-SEO-1), which adds no score.
    expect(result.reasons).toEqual(["פועל/ת בTel Aviv"]);
  });

  // ────────────────────────────────────────────────────────────
  // Case 5 — Anxious dog vs provider that does NOT accept anxious dogs
  // ────────────────────────────────────────────────────────────
  it("does not award the anxious-boost when provider does not accept anxious dogs", () => {
    const anxiousDog = makeDog({
      sensitivities: ["touch"],          // → isAnxious() === true
      size: "medium",
    });
    const provider = makeProvider({
      accepts_dog_sizes: ["medium"],
      accepts_anxious_dogs: false,       // provider does NOT accept anxious dogs
    });

    const [result] = matchProviders(anxiousDog, CATEGORY, [provider]);

    // Size boost (+15) applies, anxious boost does NOT → score = 50 + 15 = 65.
    // No hard disq (current engine only hard-disqs aggression / unneutered),
    // so the caller gets a non-zero score with no anxious-experience reason.
    expect(result.score).toBe(65);
    expect(result.reasons).toContain("מתאים לגודל הכלב");
    expect(result.reasons).not.toContain("ניסיון עם כלבים חרדתיים");
  });

  // ────────────────────────────────────────────────────────────
  // Extra coverage — engine wiring sanity
  // ────────────────────────────────────────────────────────────
  it("filters by category and isPublished, and sorts results highest-score first", () => {
    const dog = makeDog({
      size: "medium",
      energy_level: "medium",
    });

    const goodMatch = makeProvider({
      id: "good",
      accepts_dog_sizes: ["medium"],
      accepts_energy_levels: ["medium"],
      isVerified: true,
    });
    const okMatch = makeProvider({
      id: "ok",
      accepts_dog_sizes: ["medium"],
    });
    const wrongCategory = makeProvider({
      id: "wrong-cat",
      categoryId: "grooming",
      accepts_dog_sizes: ["medium"],
    });
    const unpublished = makeProvider({
      id: "unpublished",
      isPublished: false,
      accepts_dog_sizes: ["medium"],
    });

    const results = matchProviders(dog, CATEGORY, [
      okMatch,
      goodMatch,
      wrongCategory,
      unpublished,
    ]);

    // wrongCategory + unpublished filtered out → only goodMatch + okMatch.
    expect(results).toHaveLength(2);
    expect(results.map((r) => r.provider_id)).toEqual(["good", "ok"]);
    expect(results[0].score).toBeGreaterThan(results[1].score);
  });
});
