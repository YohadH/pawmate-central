/**
 * PAW-SEO-1 review fixes — make the engine do what the landing-page copy promises.
 *  2. boarding "מסורס / עוקרה?" answer reaches the unneutered rule
 *  3. locality ranks same city → same region → elsewhere (no hard filter) + reason
 *  4. grooming "תוקפני בזמן טיפוח?" / "מרשה מגע?" feed aggression / touch sensitivity
 *  5. boarding / pet-sitter anxiety-on-absence counts as an anxious dog
 */
import { describe, it, expect } from "vitest";
import { deriveAnswerFields, matchProviders } from "@/lib/matchEngine";
import type { DogProfile, MarketplaceProvider } from "@/lib/marketplace/legacy";

const metaNotes = (category: string, answers: Record<string, string>) =>
  `__match_meta__=${JSON.stringify({ category, answers, needs: [] })}`;

function makeDog(overrides: Partial<DogProfile> = {}): DogProfile {
  return { id: "dog-1", dogName: "Rex", breed: "Mixed", age: "3", size: "medium", createdAt: "2026-06-15", ...overrides };
}

function makeProvider(overrides: Partial<MarketplaceProvider> = {}): MarketplaceProvider {
  return {
    id: "p",
    slug: "p",
    name: "Provider",
    categoryId: "boarding",
    city: "",
    region: "",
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

describe("2. boarding neutered answer", () => {
  it("deriveAnswerFields maps the boarding answer onto neutered_spayed", () => {
    expect(deriveAnswerFields("boarding", { neutered: "no" }).neutered_spayed).toBe(false);
    expect(deriveAnswerFields("boarding", { neutered: "yes" }).neutered_spayed).toBe(true);
    expect(deriveAnswerFields("boarding", {}).neutered_spayed).toBeUndefined();
    expect(deriveAnswerFields("training", { neutered: "no" }).neutered_spayed).toBeUndefined();
  });

  it("disqualifies a not-neutered dog (answer only in the notes blob) at a no-unneutered boarding", () => {
    const dog = makeDog({ notes: metaNotes("boarding", { neutered: "no" }) });
    const [r] = matchProviders(dog, "boarding", [makeProvider({ accepts_unneutered: false })]);
    expect(r.score).toBe(0);
    expect(r.warnings).toContain("הספק לא מקבל כלבים לא מסורסים");
  });

  it("does not disqualify a neutered dog", () => {
    const dog = makeDog({ notes: metaNotes("boarding", { neutered: "yes" }) });
    const [r] = matchProviders(dog, "boarding", [makeProvider({ accepts_unneutered: false })]);
    expect(r.score).toBeGreaterThan(0);
  });
});

describe("3. locality ranking", () => {
  const far = makeProvider({ id: "far", city: "באר שבע", region: "דרום", isVerified: true, isFeatured: true });
  const region = makeProvider({ id: "region", city: "קריית חיים", region: "צפון" });
  const local = makeProvider({ id: "local", city: "חיפה", region: "צפון" });

  it("ranks same city, then same region, then elsewhere — without filtering anyone out", () => {
    const results = matchProviders(makeDog({ city: "חיפה" }), "boarding", [far, region, local]);
    expect(results.map((r) => r.provider_id)).toEqual(["local", "region", "far"]);
  });

  it("explains the locality in reasons", () => {
    const results = matchProviders(makeDog({ city: "חיפה" }), "boarding", [far, region, local]);
    const byId = Object.fromEntries(results.map((r) => [r.provider_id, r]));
    expect(byId.local.reasons).toContain("פועל/ת בחיפה");
    expect(byId.region.reasons).toContain("פועל/ת באזור צפון");
    expect(byId.far.reasons.some((x) => x.startsWith("פועל/ת"))).toBe(false);
  });

  it("treats city spelling variants as the same city", () => {
    const tlv = makeProvider({ id: "tlv", city: "תל אביב-יפו", region: "מרכז" });
    const [r] = matchProviders(makeDog({ city: "תל-אביב" }), "boarding", [tlv]);
    expect(r.reasons).toContain("פועל/ת בתל אביב-יפו");
  });

  it("keeps a disqualified local provider below a fitting remote one", () => {
    const badLocal = makeProvider({ id: "bad-local", city: "חיפה", region: "צפון", accepts_aggression: false });
    const results = matchProviders(makeDog({ city: "חיפה", dog_behavior: ["aggressive"] }), "boarding", [badLocal, far]);
    expect(results.map((r) => r.provider_id)).toEqual(["far", "bad-local"]);
  });

  it("without a dog city, ordering is by fit score only", () => {
    const results = matchProviders(makeDog(), "boarding", [local, far]);
    expect(results[0].provider_id).toBe("far"); // verified + featured scores higher
  });
});

describe("4. grooming aggression / touch", () => {
  const groomer = (o: Partial<MarketplaceProvider> = {}) => makeProvider({ categoryId: "grooming", ...o });

  it("aggressive-during-grooming disqualifies a groomer that does not accept aggression", () => {
    const dog = makeDog({ notes: metaNotes("grooming", { aggressiveDuringGrooming: "yes" }) });
    const [r] = matchProviders(dog, "grooming", [groomer({ accepts_aggression: false })]);
    expect(r.score).toBe(0);
    expect(r.warnings).toContain("הספק לא מקבל כלבים תוקפניים");
  });

  it("aggressive-during-grooming with an unknown stance gives a soft warning", () => {
    const dog = makeDog({ notes: metaNotes("grooming", { aggressiveDuringGrooming: "yes" }) });
    const [r] = matchProviders(dog, "grooming", [groomer()]);
    expect(r.score).toBeGreaterThan(0);
    expect(r.warnings).toContain("ודא עם הספק שמתאים לכלב ריאקטיבי");
  });

  it("a dog that allows touch gets no sensitive-dog boost", () => {
    const dog = makeDog({ notes: metaNotes("grooming", { allowsTouch: "yes" }) });
    const [r] = matchProviders(dog, "grooming", [groomer({ accepts_anxious_dogs: true })]);
    expect(r.reasons).not.toContain("ניסיון עם כלבים חרדתיים");
  });

  it("a dog that does not allow touch prefers groomers that accept sensitive dogs", () => {
    const dog = makeDog({ notes: metaNotes("grooming", { allowsTouch: "no" }) });
    const [r] = matchProviders(dog, "grooming", [groomer({ accepts_anxious_dogs: true })]);
    expect(r.reasons).toContain("ניסיון עם כלבים חרדתיים");
  });
});

describe("5. anxiety on absence", () => {
  it.each(["boarding", "pet-sitter"])("%s: anxietyOnAbsence=yes boosts providers that accept anxious dogs", (category) => {
    const dog = makeDog({ notes: metaNotes(category, { anxietyOnAbsence: "yes" }) });
    const [r] = matchProviders(dog, category, [makeProvider({ categoryId: category, accepts_anxious_dogs: true })]);
    expect(r.reasons).toContain("ניסיון עם כלבים חרדתיים");
  });

  it("pet-sitter: cannot stay alone counts as anxiety on absence", () => {
    const dog = makeDog({ notes: metaNotes("pet-sitter", { canStayAlone: "no" }) });
    const [r] = matchProviders(dog, "pet-sitter", [makeProvider({ categoryId: "pet-sitter", accepts_anxious_dogs: true })]);
    expect(r.reasons).toContain("ניסיון עם כלבים חרדתיים");
  });

  it("no anxiety answer → no anxious boost", () => {
    const dog = makeDog({ notes: metaNotes("boarding", { anxietyOnAbsence: "no" }) });
    const [r] = matchProviders(dog, "boarding", [makeProvider({ accepts_anxious_dogs: true })]);
    expect(r.reasons).not.toContain("ניסיון עם כלבים חרדתיים");
  });
});
