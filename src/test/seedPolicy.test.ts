/**
 * PAW-REMOVE-FAKES — seed-policy guard test.
 *
 * OWNER DECISION 2026-08-18: NO FAKE PROVIDERS, ever. Every provider row seeded
 * into marketplace_providers must trace to a real business via a non-empty
 * source_ref. `requireSourceRef` (scripts/seed-real-providers.mjs) is the runtime
 * enforcement — a sourceless payload is REFUSED, not silently seeded.
 *
 * This test is the guarantee-backing for that policy: it proves the guard throws
 * on a sourceless row and passes a sourced one. If someone weakens the guard, this
 * test goes red.
 */

import { describe, it, expect } from "vitest";
// @ts-expect-error — .mjs seed script has no type declarations; runtime import is fine.
import { requireSourceRef } from "../../scripts/seed-real-providers.mjs";

describe("requireSourceRef (seed policy: every provider needs a source_ref)", () => {
  it("throws when source_ref is null", () => {
    expect(() => requireSourceRef({ source_ref: null }, "PLACEHOLDER FAKE")).toThrow(
      /SEED POLICY VIOLATION/,
    );
  });

  it("throws when source_ref is an empty / whitespace string", () => {
    expect(() => requireSourceRef({ source_ref: "" }, "empty")).toThrow(/SEED POLICY VIOLATION/);
    expect(() => requireSourceRef({ source_ref: "   " }, "spaces")).toThrow(
      /SEED POLICY VIOLATION/,
    );
  });

  it("throws when source_ref is missing entirely", () => {
    expect(() => requireSourceRef({}, "no-field")).toThrow(/SEED POLICY VIOLATION/);
  });

  it("passes when source_ref names a real source", () => {
    expect(() =>
      requireSourceRef({ source_ref: "dogwalker.co.il website" }, "real provider"),
    ).not.toThrow();
  });
});
