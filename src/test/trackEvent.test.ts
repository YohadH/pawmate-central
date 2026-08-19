/**
 * Unit tests for trackEvent analytics upsert (src/lib/marketplace/legacy.ts).
 *
 * PAW-DEF-013: provider-page analytics tracking failed on the live DB with Postgres
 * 42P10 ("there is no unique or exclusion constraint matching the ON CONFLICT
 * specification"). The trackEvent upsert targets onConflict
 * "provider_id,event_type,visitor_key", which requires the unique index created by
 * migration 20260321_unique_analytics.sql. When that migration is not yet applied to
 * the live Supabase DB, the upsert throws 42P10 and the click is dropped.
 *
 * Root-cause fix has two parts:
 *   1. The migration (durable fix, owner-applied on live — no service-role key here).
 *   2. A graceful-degrade fallback: on 42P10, retry as a plain insert (no onConflict)
 *      so a click is NEVER dropped pre-migration. This suite proves that fallback.
 *
 * These tests fake @/lib/supabase with a query-builder stub whose upsert/insert results
 * are script-driven, so we can assert the exact retry behavior without a live DB.
 */

import { describe, it, expect, beforeEach, vi } from "vitest";

type PgError = { code?: string; message?: string } | null;

// Recorded calls + scripted results, controlled per-test.
const calls: {
  upsert: { row: Record<string, unknown>; options: Record<string, unknown> }[];
  insert: Record<string, unknown>[];
} = { upsert: [], insert: [] };

let nextUpsertError: PgError = null;
let nextInsertError: PgError = null;

vi.mock("@/lib/supabase", () => {
  const from = (_table: string) => ({
    upsert: (row: Record<string, unknown>, options: Record<string, unknown>) => {
      calls.upsert.push({ row, options });
      return Promise.resolve({ error: nextUpsertError });
    },
    insert: (row: Record<string, unknown>) => {
      calls.insert.push(row);
      return Promise.resolve({ error: nextInsertError });
    },
  });
  return {
    isSupabaseConfigured: true,
    supabase: { from },
    getAuthenticatedUserId: () => Promise.resolve(null),
  };
});

import { trackEvent } from "@/lib/marketplace/legacy";

beforeEach(() => {
  calls.upsert = [];
  calls.insert = [];
  nextUpsertError = null;
  nextInsertError = null;
  // Give getAnalyticsVisitorKey a stable value.
  window.localStorage.setItem("pawmate_analytics_visitor_key", "visitor-abc");
});

describe("trackEvent — happy path", () => {
  it("performs a single upsert with the correct onConflict clause and does not fall back", async () => {
    await trackEvent("prov-1", "view");

    expect(calls.upsert).toHaveLength(1);
    expect(calls.insert).toHaveLength(0);
    const { row, options } = calls.upsert[0];
    expect(row).toMatchObject({
      provider_id: "prov-1",
      event_type: "view",
      visitor_key: "visitor-abc",
    });
    expect(options.onConflict).toBe("provider_id,event_type,visitor_key");
    expect(options.ignoreDuplicates).toBe(true);
  });
});

describe("trackEvent — 42P10 missing-unique-constraint fallback (PAW-DEF-013)", () => {
  it("retries as a plain insert (no onConflict) when the upsert throws 42P10", async () => {
    nextUpsertError = {
      code: "42P10",
      message:
        'there is no unique or exclusion constraint matching the ON CONFLICT specification',
    };

    await expect(trackEvent("prov-2", "phone_click")).resolves.toBeUndefined();

    // One upsert attempt, then exactly one insert fallback — click is preserved, not dropped.
    expect(calls.upsert).toHaveLength(1);
    expect(calls.insert).toHaveLength(1);
    const inserted = calls.insert[0];
    expect(inserted).toMatchObject({
      provider_id: "prov-2",
      event_type: "phone_click",
      visitor_key: "visitor-abc",
    });
    expect(inserted).toHaveProperty("created_at");
  });

  it("also falls back when 42P10 is signalled only by the message text (no code)", async () => {
    nextUpsertError = {
      message: "ERROR: there is no unique or exclusion constraint matching...",
    };

    await expect(trackEvent("prov-3", "whatsapp_click")).resolves.toBeUndefined();
    expect(calls.insert).toHaveLength(1);
    expect(calls.insert[0]).toMatchObject({ provider_id: "prov-3", event_type: "whatsapp_click" });
  });

  it("throws if even the plain-insert fallback fails (event genuinely undeliverable)", async () => {
    nextUpsertError = { code: "42P10", message: "no unique or exclusion constraint" };
    nextInsertError = { code: "500", message: "db down" };

    await expect(trackEvent("prov-4", "view")).rejects.toMatchObject({ code: "500" });
    expect(calls.insert).toHaveLength(1);
  });
});

describe("trackEvent — existing PGRST204 visitor_key fallback still works", () => {
  it("inserts without visitor_key when the column is missing", async () => {
    nextUpsertError = { code: "PGRST204", message: "column visitor_key does not exist" };

    await expect(trackEvent("prov-5", "view")).resolves.toBeUndefined();
    expect(calls.insert).toHaveLength(1);
    expect(calls.insert[0]).not.toHaveProperty("visitor_key");
    expect(calls.insert[0]).toMatchObject({ provider_id: "prov-5", event_type: "view" });
  });
});

describe("trackEvent — unrelated upsert error is rethrown (no silent swallow)", () => {
  it("rethrows an error that is neither PGRST204 nor 42P10", async () => {
    nextUpsertError = { code: "42501", message: "permission denied for table analytics_events" };

    await expect(trackEvent("prov-6", "view")).rejects.toMatchObject({ code: "42501" });
    expect(calls.insert).toHaveLength(0);
  });
});
