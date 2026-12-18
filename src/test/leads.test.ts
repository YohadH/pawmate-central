import { describe, it, expect, beforeEach, vi } from "vitest";

import {
  LEAD_PRICE_NIS,
  LEAD_VISITOR_KEY,
  __setRecordLeadRpcForTests,
  billableTotalNis,
  buildDogSummary,
  computeBalanceNis,
  countLeadsInMonth,
  filterLeads,
  formatDogSummaryHebrew,
  getLeadVisitorId,
  monthKey,
  recordLead,
  summarizeLeadsByProvider,
  type Lead,
} from "@/lib/leads";
import { buildHandoffMessage, buildWhatsappHandoffUrl, HANDOFF_GREETING } from "@/lib/whatsappHandoff";

/**
 * PAW-LEADS-1 — lead engine client logic.
 * DB-side dedupe/RLS lives in supabase/migrations/20261218_pawmate_leads.sql and cannot
 * run in jsdom; these tests cover the client half: summary builder, per-session dedupe
 * of the RPC call, failure isolation, and the admin/provider totals.
 */

const fullProfile = {
  id: "dog-1",
  dogName: "רקסי",
  ownerName: "ישראל ישראלי",
  city: "תל אביב",
  region: "מרכז",
  notes: "טלפון שלי 050-0000000",
  breed: "לברדור",
  age: "2",
  size: "large" as const,
  energy_level: "high" as const,
  main_problem: "pulls" as const,
  neutered_spayed: true,
  dog_behavior: ["friendly" as const],
  sensitivities: ["none" as const],
  createdAt: "2026-12-01T10:00:00Z",
};

describe("buildDogSummary", () => {
  it("keeps dog traits and the category", () => {
    expect(buildDogSummary(fullProfile, "training")).toEqual({
      category: "training",
      size: "large",
      age: "2",
      breed: "לברדור",
      energy: "high",
      main_problem: "pulls",
      neutered: true,
      dog_behavior: ["friendly"],
    });
  });

  it("never copies owner personal data, location, free-text notes or the dog's name", () => {
    const summary = buildDogSummary(fullProfile, "training") as Record<string, unknown>;
    const serialized = JSON.stringify(summary);
    for (const forbidden of ["ישראל ישראלי", "תל אביב", "מרכז", "050-0000000", "רקסי"]) {
      expect(serialized).not.toContain(forbidden);
    }
    for (const key of ["ownerName", "city", "region", "notes", "dogName", "id"]) {
      expect(key in summary).toBe(false);
    }
  });

  it("returns null when there is nothing to send", () => {
    expect(buildDogSummary(null)).toBeNull();
    expect(buildDogSummary({ dogName: "x", city: "y" })).toBeNull();
  });
});

describe("formatDogSummaryHebrew + WhatsApp greeting", () => {
  it("formats a short Hebrew line", () => {
    const line = formatDogSummaryHebrew(buildDogSummary(fullProfile));
    expect(line).toBe("על הכלב: לברדור · גודל גדול · גיל 2 · אנרגיה גבוהה · אתגר עיקרי: מושך · מעוקר/מסורס");
  });

  it("is empty for no summary, and the greeting is then unchanged", () => {
    expect(formatDogSummaryHebrew(null)).toBe("");
    expect(buildHandoffMessage(null, "")).toBe(HANDOFF_GREETING);
  });

  it("puts the dog line between the greeting and the customer's note", () => {
    expect(buildHandoffMessage("מתי אפשר?", "על הכלב: גודל קטן")).toBe(`${HANDOFF_GREETING}\nעל הכלב: גודל קטן\nמתי אפשר?`);
    const url = buildWhatsappHandoffUrl("0501234567", null, "על הכלב: גודל קטן");
    expect(url).toBe(`https://wa.me/972501234567?text=${encodeURIComponent(`${HANDOFF_GREETING}\nעל הכלב: גודל קטן`)}`);
  });
});

describe("getLeadVisitorId", () => {
  beforeEach(() => window.localStorage.clear());

  it("is stable across calls and stored in localStorage in the server-accepted format", () => {
    const first = getLeadVisitorId();
    expect(first).toMatch(/^[A-Za-z0-9_-]{8,100}$/);
    expect(getLeadVisitorId()).toBe(first);
    expect(window.localStorage.getItem(LEAD_VISITOR_KEY)).toBe(first);
  });

  it("replaces a malformed stored value", () => {
    window.localStorage.setItem(LEAD_VISITOR_KEY, "bad id!");
    expect(getLeadVisitorId()).toMatch(/^[A-Za-z0-9_-]{8,100}$/);
  });
});

describe("recordLead — per-session dedupe and failure isolation", () => {
  beforeEach(() => window.localStorage.clear());

  it("reveal followed by WhatsApp for the same provider is ONE rpc call", async () => {
    const rpc = vi.fn().mockResolvedValue("lead-1");
    __setRecordLeadRpcForTests(rpc);
    const a = await recordLead("prov-1", "phone_reveal", { size: "small" });
    const b = await recordLead("prov-1", "whatsapp_click", { size: "small" });
    expect(a).toBe("lead-1");
    expect(b).toBe("lead-1");
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(rpc.mock.calls[0][0]).toMatchObject({ providerId: "prov-1", source: "phone_reveal", dogSummary: { size: "small" } });
    expect(rpc.mock.calls[0][0].visitorId).toBe(getLeadVisitorId());
  });

  it("concurrent double-click shares the in-flight call", async () => {
    let resolve!: (v: string) => void;
    const rpc = vi.fn().mockImplementation(() => new Promise<string>((r) => (resolve = r)));
    __setRecordLeadRpcForTests(rpc);
    const p1 = recordLead("prov-2", "phone_reveal", null);
    const p2 = recordLead("prov-2", "phone_reveal", null);
    resolve("lead-2");
    expect(await Promise.all([p1, p2])).toEqual(["lead-2", "lead-2"]);
    expect(rpc).toHaveBeenCalledTimes(1);
  });

  it("different providers each get their own call", async () => {
    const rpc = vi.fn().mockResolvedValue("x");
    __setRecordLeadRpcForTests(rpc);
    await recordLead("prov-a", "phone_reveal", null);
    await recordLead("prov-b", "phone_reveal", null);
    expect(rpc).toHaveBeenCalledTimes(2);
  });

  it("never rejects on failure, and a later click may retry", async () => {
    const rpc = vi.fn().mockRejectedValueOnce(new Error("network down")).mockResolvedValueOnce("lead-3");
    __setRecordLeadRpcForTests(rpc);
    await expect(recordLead("prov-3", "phone_reveal", null)).resolves.toBeNull();
    await expect(recordLead("prov-3", "whatsapp_click", null)).resolves.toBe("lead-3");
    expect(rpc).toHaveBeenCalledTimes(2);
  });
});

const lead = (overrides: Partial<Lead>): Lead => ({
  id: Math.random().toString(36).slice(2),
  providerId: "p1",
  source: "phone_reveal",
  dogSummary: {},
  status: "billable",
  priceNis: LEAD_PRICE_NIS,
  refundReason: null,
  createdAt: "2026-12-10T12:00:00Z",
  ...overrides,
});

describe("admin / provider totals", () => {
  const leads: Lead[] = [
    lead({ providerId: "p1" }),
    lead({ providerId: "p1" }),
    lead({ providerId: "p1", status: "refunded", refundReason: "wrong number" }),
    lead({ providerId: "p1", status: "free" }),
    lead({ providerId: "p2" }),
    lead({ providerId: "p2", createdAt: "2026-11-05T12:00:00Z" }),
  ];

  it("billable total counts only billable leads at 60 NIS", () => {
    expect(billableTotalNis(leads)).toBe(4 * 60);
  });

  it("per-provider billable count × 60", () => {
    const rows = summarizeLeadsByProvider(leads);
    expect(rows).toEqual([
      { providerId: "p1", total: 4, billable: 2, free: 1, refunded: 1, billableNis: 120 },
      { providerId: "p2", total: 2, billable: 2, free: 0, refunded: 0, billableNis: 120 },
    ]);
  });

  it("filters by provider and month", () => {
    expect(filterLeads(leads, { providerId: "p2" })).toHaveLength(2);
    expect(filterLeads(leads, { month: "2026-11" })).toHaveLength(1);
    expect(filterLeads(leads, { providerId: "p2", month: "2026-12" })).toHaveLength(1);
    expect(summarizeLeadsByProvider(filterLeads(leads, { month: "2026-12" })).find((r) => r.providerId === "p2")?.billableNis).toBe(60);
  });

  it("balance = credits − billable spend; a refund restores it", () => {
    const p1 = leads.filter((l) => l.providerId === "p1");
    expect(computeBalanceNis(600, p1)).toBe(480);
    expect(computeBalanceNis(0, p1)).toBe(-120);
  });

  it("counts leads in a month", () => {
    expect(countLeadsInMonth(leads, "2026-12")).toBe(5);
    expect(monthKey("2026-11-05T12:00:00Z")).toBe("2026-11");
  });
});
