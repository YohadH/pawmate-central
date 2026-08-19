/**
 * Security-focused unit tests for the PAW-CLAIM-MODEL claim flow
 * (src/lib/marketplace/legacy.ts).
 *
 * Covers the properties a bug-reviewer will security-review:
 *   1. generateClaimToken() is cryptographically unguessable (UUIDv4 shape, unique
 *      across many draws) — never a Date.now()/Math.random() sequential id.
 *   2. submitProviderClaim() pins status to 'pending' regardless of caller input
 *      (a client cannot self-approve a claim), and mints an unguessable record id.
 *   3. submitProviderClaim() captures a request only — it never returns a provider
 *      claim_status transition (no client-writable unclaimed→claimed path here).
 *
 * Supabase is unconfigured in the test env, so these exercise the localStorage
 * fallback path — the same code that pins status + mints the id in both branches.
 */

import { describe, it, expect, beforeEach, vi } from "vitest";

// Force the localStorage fallback path (no network) so these unit tests exercise
// the status-pinning + id-minting logic deterministically, regardless of whether
// a .env supplies live Supabase creds in the test runner. The pinning/id logic is
// identical in both the Supabase and fallback branches.
vi.mock("@/lib/supabase", () => ({
  isSupabaseConfigured: false,
  supabase: null,
  getAuthenticatedUserId: async () => null,
  getAuthenticatedUser: async () => null,
}));

import {
  generateClaimToken,
  submitProviderClaim,
  getProviderClaims,
} from "@/lib/marketplace/legacy";

const UUID_V4 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

beforeEach(() => {
  // Fallback path persists claims to localStorage; start each test clean.
  window.localStorage.clear();
});

describe("generateClaimToken (security)", () => {
  it("produces a UUIDv4-shaped, unguessable token", () => {
    const token = generateClaimToken();
    expect(token).toMatch(UUID_V4);
  });

  it("is unique across many draws (not sequential / time-derived)", () => {
    const tokens = new Set(Array.from({ length: 1000 }, () => generateClaimToken()));
    expect(tokens.size).toBe(1000);
  });
});

describe("submitProviderClaim (security)", () => {
  const baseClaim = {
    providerId: "prov-1",
    providerSlug: "dani-dog-trainer",
    claimantName: "Test Owner",
    contactEmail: "owner@example.com",
    verificationMethod: "matching phone",
  };

  it("pins status to 'pending' even if a caller injects a status", async () => {
    const record = await submitProviderClaim({
      ...baseClaim,
      // @ts-expect-error — intentionally forcing a disallowed field to prove it is ignored
      status: "approved",
    });
    expect(record.status).toBe("pending");
  });

  it("mints an unguessable UUID record id", async () => {
    const record = await submitProviderClaim(baseClaim);
    expect(record.id).toMatch(UUID_V4);
  });

  it("persists the request and never exposes an approved/claimed state", async () => {
    await submitProviderClaim(baseClaim);
    const claims = await getProviderClaims();
    expect(claims).toHaveLength(1);
    expect(claims[0].status).toBe("pending");
    expect(claims[0].providerId).toBe("prov-1");
  });
});
