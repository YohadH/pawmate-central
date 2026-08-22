/**
 * PAW-CLAIM-APPROVAL — unit tests for updateProviderClaimStatus()
 * (src/lib/marketplace/legacy.ts).
 *
 * Verifies the admin approve/reject transition for the seeded-listing claim queue:
 *   1. approve  => claim row flips to 'approved' AND the target provider's
 *      claimStatus flips to 'claimed' (the unclaimed→claimed ownership transition).
 *   2. reject   => claim row flips to 'rejected' and the provider stays 'unclaimed'
 *      (still a claimable lead).
 *   3. approve with no providerId only touches the claim row (no provider write).
 *
 * Supabase is unconfigured in the test env, so these exercise the localStorage
 * fallback — the same two-write logic mirrored from the Supabase branch.
 */

import { describe, it, expect, beforeEach, vi } from "vitest";

vi.mock("@/lib/supabase", () => ({
  isSupabaseConfigured: false,
  supabase: null,
  getAuthenticatedUserId: async () => null,
  getAuthenticatedUser: async () => null,
}));

import {
  submitProviderClaim,
  getProviderClaims,
  updateProviderClaimStatus,
  addProvider,
  getProviders,
  type MarketplaceProvider,
} from "@/lib/marketplace/legacy";

beforeEach(() => {
  window.localStorage.clear();
});

const seededProvider: Omit<MarketplaceProvider, "id" | "createdAt"> = {
  slug: "dani-dog-trainer",
  name: "דני מאלף",
  categoryId: "training",
  city: "תל אביב",
  region: "מרכז",
  shortDescription: "אילוף כלבים",
  fullDescription: "",
  phone: "050-1111111",
  whatsapp: "050-1111111",
  galleryImages: [],
  tags: [],
  clientTags: [],
  serviceTypes: [],
  features: {},
  embeddedVideos: [],
  featureAccess: {},
  planKey: "pilot-free",
  hideAvailability: true,
  isVerified: false,
  isFeatured: false,
  isRecommendedInCity: false,
  isPublished: true,
  // Seeded-from-public-data lead: unclaimed until an owner is verified.
  claimStatus: "unclaimed",
  source: "google_places",
};

const baseClaim = {
  claimantName: "בעל העסק",
  contactEmail: "owner@example.com",
  verificationMethod: "טלפון תואם",
};

describe("updateProviderClaimStatus — seeded-listing claim approval", () => {
  it("approve flips the claim to 'approved' AND the provider to 'claimed'", async () => {
    const created = await addProvider(seededProvider);
    const claim = await submitProviderClaim({ ...baseClaim, providerId: created.id });

    await updateProviderClaimStatus(claim.id, "approved", created.id);

    const claims = await getProviderClaims();
    expect(claims.find((entry) => entry.id === claim.id)?.status).toBe("approved");

    const providers = await getProviders();
    const provider = providers.find((entry) => entry.id === created.id);
    expect(provider?.claimStatus).toBe("claimed");
    expect(provider?.claimedAt).toBeTruthy();
  });

  it("reject flips the claim to 'rejected' and leaves the provider 'unclaimed'", async () => {
    const created = await addProvider(seededProvider);
    const claim = await submitProviderClaim({ ...baseClaim, providerId: created.id });

    await updateProviderClaimStatus(claim.id, "rejected", created.id);

    const claims = await getProviderClaims();
    expect(claims.find((entry) => entry.id === claim.id)?.status).toBe("rejected");

    const providers = await getProviders();
    expect(providers.find((entry) => entry.id === created.id)?.claimStatus).toBe("unclaimed");
  });

  it("approve without a providerId only updates the claim row", async () => {
    const claim = await submitProviderClaim({ ...baseClaim, providerId: "prov-x" });

    await updateProviderClaimStatus(claim.id, "approved");

    const claims = await getProviderClaims();
    expect(claims.find((entry) => entry.id === claim.id)?.status).toBe("approved");
  });
});
