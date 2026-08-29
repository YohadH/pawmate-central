/**
 * PAW-SEC-CLAIM-TOKEN-LEAK — security regression tests for the public
 * marketplace_providers read-path in src/lib/marketplace/legacy.ts.
 *
 * The bug: getProviders() (and addProvider()) selected "*" via the anon-key
 * BROWSER client. Supabase RLS is row-level, not column-level, so the PAW-CLAIM-
 * MODEL `claim_token` (single-use unguessable claim-verification token) and
 * `claimed_by` (owner user id) were shipped in the public JSON payload to every
 * anonymous visitor — defeating the token's whole purpose before any verify-claim
 * endpoint exists.
 *
 * These tests assert BOTH layers of the fix:
 *   1. getProviders() selects an explicit public-safe column allowlist that
 *      EXCLUDES claim_token and claimed_by (they never leave the DB).
 *   2. mapProviderRow (via getProviders) never surfaces claimToken/claimedBy onto
 *      the returned MarketplaceProvider even if a row still carries those columns
 *      (defense-in-depth against a future select("*") slip).
 *
 * Non-sensitive provenance (claimStatus/source/sourceRef/claimedAt) is still
 * mapped, since the public "unclaimed" badge/CTA depends on claimStatus.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";

// Captured select() argument from the mocked query builder, per test.
let lastSelectArg: string | undefined;

// A fake Supabase provider row that INCLUDES the sensitive claim columns — this
// simulates the raw DB row so we can prove the mapping never surfaces the token
// even when the underlying row carries one.
const rowWithToken = {
  id: "prov-1",
  slug: "dani-dog-trainer",
  name: "דני המאלף",
  business_logo: null,
  profile_image: null,
  contact_name: null,
  first_name: null,
  last_name: null,
  slogan: null,
  category_id: "training",
  city: "תל אביב",
  region: "מרכז",
  short_description: "מאלף מוסמך",
  full_description: "מאלף מוסמך עם ניסיון",
  phone: "050-1234567",
  whatsapp: null,
  first_meeting_price: null,
  price_range_label: null,
  pricing_options: [],
  cover_image: null,
  gallery_images: [],
  tags: [],
  client_tags: [],
  service_types: [],
  features: {},
  embedded_videos: [],
  feature_access: {},
  plan_key: "pilot-free",
  pilot_free_until: null,
  hide_availability: true,
  is_verified: false,
  is_featured: false,
  is_recommended_in_city: false,
  is_published: true,
  instagram_embed: null,
  youtube_embed: null,
  recommended_order: null,
  created_at: "2025-01-15",
  accepts_dog_sizes: null,
  accepts_energy_levels: null,
  accepts_reactivity_levels: null,
  accepts_aggression: null,
  accepts_puppies: null,
  accepts_unneutered: null,
  accepts_anxious_dogs: null,
  avoids_dog_types: null,
  // Non-sensitive provenance — SHOULD still be mapped.
  claim_status: "unclaimed",
  source: "google_places",
  source_ref: "ChIJ_place_id",
  claimed_at: null,
  // Sensitive — must NEVER reach a public provider object.
  claim_token: "super-secret-single-use-token-abc123",
  claimed_by: "owner-user-id-999",
};

vi.mock("@/lib/supabase", () => {
  // Model the real postgrest-js builder: every filter/modifier returns the
  // builder itself (chainable), and the builder is the thenable that resolves to
  // the result. `overrideTypes` is a compile-time-only helper that returns `this`
  // at runtime — mirror that as a passthrough so the real call chain
  // `.select().order().overrideTypes()` resolves here exactly as it does in prod.
  // NOTE: this factory is hoisted above `rowWithToken`, so the result must be
  // built lazily inside `then` (deferred), never eagerly at factory time.
  const builder: Record<string, unknown> = {};
  builder.select = (cols: string) => {
    lastSelectArg = cols;
    return builder;
  };
  builder.order = () => builder;
  builder.overrideTypes = () => builder;
  builder.then = (onFulfilled: (value: { data: unknown[]; error: null }) => unknown) =>
    Promise.resolve({ data: [rowWithToken], error: null }).then(onFulfilled);
  return {
    isSupabaseConfigured: true,
    supabase: {
      from: () => builder,
    },
    getAuthenticatedUserId: async () => null,
    getAuthenticatedUser: async () => null,
  };
});

import { getProviders } from "@/lib/marketplace/legacy";

beforeEach(() => {
  lastSelectArg = undefined;
});

describe("getProviders — public claim-token leak protection (PAW-SEC-CLAIM-TOKEN-LEAK)", () => {
  it("selects an explicit column allowlist, not select('*')", async () => {
    await getProviders();
    expect(lastSelectArg).toBeDefined();
    expect(lastSelectArg).not.toBe("*");
  });

  it("the select allowlist excludes claim_token and claimed_by", async () => {
    await getProviders();
    const cols = (lastSelectArg ?? "").split(",").map((c) => c.trim());
    expect(cols).not.toContain("claim_token");
    expect(cols).not.toContain("claimed_by");
  });

  it("the select allowlist still includes the non-sensitive provenance columns", async () => {
    await getProviders();
    const cols = (lastSelectArg ?? "").split(",").map((c) => c.trim());
    expect(cols).toContain("claim_status");
    expect(cols).toContain("source");
    expect(cols).toContain("source_ref");
    expect(cols).toContain("claimed_at");
  });

  it("the returned public provider object has NO claimToken/claimedBy key (even if the row carried them)", async () => {
    const [provider] = await getProviders();
    expect(provider).toBeDefined();
    expect("claimToken" in provider).toBe(false);
    expect("claimedBy" in provider).toBe(false);
    expect((provider as unknown as Record<string, unknown>).claimToken).toBeUndefined();
    expect((provider as unknown as Record<string, unknown>).claimedBy).toBeUndefined();
  });

  it("still surfaces non-sensitive provenance so the public unclaimed badge/CTA works", async () => {
    const [provider] = await getProviders();
    expect(provider.claimStatus).toBe("unclaimed");
    expect(provider.source).toBe("google_places");
    expect(provider.sourceRef).toBe("ChIJ_place_id");
  });
});
