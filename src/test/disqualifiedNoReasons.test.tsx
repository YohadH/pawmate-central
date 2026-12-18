import type { ReactNode } from "react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

/**
 * PAW-SEO-1 round 3 — a disqualified provider must never show "למה זה מתאים?".
 *  (a) engine: no positive reasons (incl. the same-city locality reason) when disqualified
 *  (b) MatchResultsPage: the "why it matches" block is hidden on disqualified cards even
 *      if a result somehow carries reasons (second guard)
 */

const { provider, profile, override } = vi.hoisted(() => ({
  provider: {
    id: "groomer-1",
    slug: "haifa-groomer",
    name: "מספרת חיפה",
    categoryId: "grooming",
    city: "חיפה",
    region: "צפון",
    phone: "050-1234567",
    shortDescription: "",
    fullDescription: "",
    galleryImages: [],
    tags: [],
    serviceTypes: [],
    features: {},
    isVerified: true,
    isFeatured: false,
    isRecommendedInCity: true,
    isPublished: true,
    accepts_aggression: false,
    createdAt: "2026-01-01",
  },
  profile: {
    id: "dog-1",
    dogName: "רקסי",
    breed: "",
    age: "3",
    size: "medium",
    city: "חיפה",
    createdAt: "2026-06-15",
    notes: `__match_meta__=${JSON.stringify({ category: "grooming", answers: { aggressiveDuringGrooming: "yes" }, needs: [] })}`,
  },
  override: { results: null as null | unknown[] },
}));

vi.mock("@/lib/marketplaceData", () => ({
  getDogProfiles: vi.fn().mockResolvedValue([profile]),
  getProviders: vi.fn().mockResolvedValue([provider]),
  getCategories: vi.fn().mockResolvedValue([{ id: "grooming", slug: "grooming", name: "טיפוח" }]),
  logProviderInteraction: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@/lib/matchEngine", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/matchEngine")>();
  return {
    ...actual,
    matchProviders: (...args: Parameters<typeof actual.matchProviders>) =>
      override.results ?? actual.matchProviders(...args),
  };
});

vi.mock("@/components/Layout", () => ({
  default: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

import MatchResultsPage from "@/pages/MatchResultsPage";
import { matchProviders } from "@/lib/matchEngine";
import type { DogProfile, MarketplaceProvider } from "@/lib/marketplace/legacy";

afterEach(() => {
  cleanup();
  override.results = null;
});

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={["/match-results?profileId=dog-1&category=grooming"]}>
      <MatchResultsPage />
    </MemoryRouter>,
  );

describe("disqualified provider shows no 'why it matches'", () => {
  it("engine: aggressive-during-grooming vs same-city no-aggression groomer → score 0, no reasons", () => {
    const [r] = matchProviders(profile as unknown as DogProfile, "grooming", [provider as unknown as MarketplaceProvider]);
    expect(r.score).toBe(0);
    expect(r.reasons).toEqual([]);
    expect(r.reasons.some((x) => x.startsWith("פועל/ת"))).toBe(false);
    expect(r.warnings).toContain("הספק לא מקבל כלבים תוקפניים");
  });

  it("page: the disqualified card renders without the 'למה זה מתאים' section", async () => {
    renderPage();
    await screen.findByText("מספרת חיפה");
    expect(screen.queryByText(/למה זה מתאים/)).toBeNull();
  });

  it("page guard: hidden even if a disqualified result carries reasons", async () => {
    override.results = [
      { provider_id: "groomer-1", dog_profile_id: "dog-1", score: 0, reasons: ["פועל/ת בחיפה"], warnings: ["הספק לא מקבל כלבים תוקפניים"] },
    ];
    renderPage();
    await screen.findByText("מספרת חיפה");
    expect(screen.queryByText(/למה זה מתאים/)).toBeNull();
  });
});
