import { describe, it, expect, beforeEach, vi } from "vitest";

/**
 * Drives the REAL logProviderInteraction() → trackEvent() write path against a fake
 * supabase query builder, proving:
 *  (a) the analytics_events insert carries provider_id, event_type, category, city;
 *  (b) when the live DB is missing the additive category/city columns (PGRST204), the
 *      write degrades gracefully — it retries WITHOUT context and the click still lands.
 * This is the PAW-WA-HANDOFF click-logging code path (reused by PAW-REVEAL-TRACK).
 */

// Captured upsert payloads, in call order.
const upsertCalls: Array<Record<string, unknown>> = [];
// Controls what the Nth upsert returns (error or success).
let upsertResults: Array<{ error: { code?: string; message?: string } | null }> = [];

function makeBuilder() {
  return {
    upsert(payload: Record<string, unknown>) {
      upsertCalls.push(payload);
      const result = upsertResults.shift() ?? { error: null };
      return Promise.resolve(result);
    },
    insert(payload: Record<string, unknown>) {
      upsertCalls.push({ __insert: true, ...payload });
      const result = upsertResults.shift() ?? { error: null };
      return Promise.resolve(result);
    },
  };
}

vi.mock("@/lib/supabase", () => ({
  isSupabaseConfigured: true,
  supabase: {
    from: () => makeBuilder(),
  },
  getAuthenticatedUserId: async () => null,
}));

import { logProviderInteraction } from "@/lib/marketplace/legacy";

const provider = { id: "prov-1", categoryId: "training", city: "תל אביב" };

describe("logProviderInteraction (server-side click log)", () => {
  beforeEach(() => {
    upsertCalls.length = 0;
    upsertResults = [];
    window.localStorage.clear();
  });

  it("logs provider_id, event_type, category and city on a whatsapp_click", async () => {
    await logProviderInteraction(provider, "whatsapp_click");

    expect(upsertCalls).toHaveLength(1);
    expect(upsertCalls[0]).toMatchObject({
      provider_id: "prov-1",
      event_type: "whatsapp_click",
      category: "training",
      city: "תל אביב",
    });
    expect(upsertCalls[0]).toHaveProperty("visitor_key");
  });

  it("degrades gracefully when category/city columns are missing (PGRST204) and still records the click", async () => {
    // First upsert fails as if the migration is not applied live; retry must succeed.
    upsertResults = [
      { error: { code: "PGRST204", message: "Could not find the 'category' column of 'analytics_events'" } },
      { error: null },
    ];

    await expect(logProviderInteraction(provider, "whatsapp_click")).resolves.toBeUndefined();

    expect(upsertCalls).toHaveLength(2);
    // First attempt included context...
    expect(upsertCalls[0]).toMatchObject({ category: "training", city: "תל אביב" });
    // ...retry dropped it but still logged the core click.
    expect(upsertCalls[1]).toMatchObject({ provider_id: "prov-1", event_type: "whatsapp_click" });
    expect(upsertCalls[1]).not.toHaveProperty("category");
    expect(upsertCalls[1]).not.toHaveProperty("city");
  });
});
