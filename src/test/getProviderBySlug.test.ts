/**
 * Unit tests for getProviderBySlug (src/lib/marketplace/legacy.ts).
 *
 * PAW-DEF-015: A direct /services/<slug> URL must NOT render an unpublished
 * provider. getProviders() intentionally returns every row (admin needs
 * drafts), so getProviderBySlug is the public gate — it must return null for a
 * provider whose isPublished is false, mirroring the public list pages
 * (ServicesPage / matchEngine) which all filter on isPublished.
 *
 * We force the localStorage-backed contentStore path by mocking @/lib/supabase
 * to report "not configured" — so the test is deterministic and never touches a
 * live/dev Supabase DB (the vitest env otherwise loads .env VITE_SUPABASE_*).
 */

import { describe, it, expect, beforeEach, vi } from "vitest";

vi.mock("@/lib/supabase", () => ({
  isSupabaseConfigured: false,
  supabase: null,
  getAuthenticatedUserId: async () => null,
}));

import {
  saveProviders,
  getProviderBySlug,
  type MarketplaceProvider,
} from "@/lib/marketplace/legacy";

function makeProvider(
  overrides: Partial<MarketplaceProvider> = {},
): MarketplaceProvider {
  return {
    id: "provider-1",
    slug: "provider-1",
    name: "Test Provider",
    categoryId: "training",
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

describe("getProviderBySlug — isPublished gate (PAW-DEF-015)", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("returns null for an unpublished provider hit via direct slug URL", async () => {
    await saveProviders([
      makeProvider({ id: "hidden", slug: "fake-hidden-biz", isPublished: false }),
    ]);

    const result = await getProviderBySlug("fake-hidden-biz");
    expect(result).toBeNull();
  });

  it("returns the provider for a published slug", async () => {
    await saveProviders([
      makeProvider({ id: "live", slug: "real-live-biz", isPublished: true }),
    ]);

    const result = await getProviderBySlug("real-live-biz");
    expect(result).not.toBeNull();
    expect(result?.slug).toBe("real-live-biz");
    expect(result?.isPublished).toBe(true);
  });

  it("does not leak an unpublished provider even when a published one shares the store", async () => {
    await saveProviders([
      makeProvider({ id: "live", slug: "published-one", isPublished: true }),
      makeProvider({ id: "hidden", slug: "unpublished-one", isPublished: false }),
    ]);

    expect(await getProviderBySlug("published-one")).not.toBeNull();
    expect(await getProviderBySlug("unpublished-one")).toBeNull();
  });

  it("returns null for a slug that does not exist at all", async () => {
    await saveProviders([makeProvider({ slug: "exists" })]);
    expect(await getProviderBySlug("does-not-exist")).toBeNull();
  });
});
