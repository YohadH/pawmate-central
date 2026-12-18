import { describe, it, expect, beforeEach, vi } from "vitest";

import {
  LEAD_VISITOR_KEY,
  __setRecordLeadRpcForTests,
  buildDogSummary,
  formatDogSummaryHebrew,
  getLeadVisitorId,
  mapLeadTotalsRow,
  monthBounds,
  monthKey,
  recentMonths,
  recordLead,
  sumLeadTotals,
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

describe("admin / provider totals (rows come from the DB's lead_totals())", () => {
  const rows = [
    mapLeadTotalsRow({
      provider_id: "p1", total_leads: 4, billable_leads: 2, free_leads: 1, refunded_leads: 1, needs_review_leads: 1,
      billable_nis: 120, credits_nis: 600, lifetime_billable_nis: 300, balance_nis: 300,
    }),
    mapLeadTotalsRow({
      provider_id: "p2", total_leads: 2, billable_leads: 2, free_leads: 0, refunded_leads: 0, needs_review_leads: 0,
      billable_nis: 120, credits_nis: 0, lifetime_billable_nis: 1200, balance_nis: -1200,
    }),
  ];

  it("maps a DB row (billable count × 60 = billable NIS is computed server-side)", () => {
    expect(rows[0]).toEqual({
      providerId: "p1", total: 4, billable: 2, free: 1, refunded: 1, needsReview: 1,
      billableNis: 120, creditsNis: 600, lifetimeBillableNis: 300, balanceNis: 300,
    });
    expect(rows[0].billableNis).toBe(rows[0].billable * 60);
  });

  it("sums several providers' rows (grand total / owner with 2 providers)", () => {
    expect(sumLeadTotals(rows)).toEqual({
      total: 6, billable: 4, free: 1, refunded: 1, needsReview: 1,
      billableNis: 240, creditsNis: 600, lifetimeBillableNis: 1500, balanceNis: -900,
    });
    expect(sumLeadTotals([]).balanceNis).toBe(0);
  });
});

describe("Israel-time months (match lead_totals' Asia/Jerusalem month)", () => {
  it("monthKey uses Israel time, not UTC", () => {
    // 22:30 UTC on 31 Dec = 00:30 on 1 Jan in Israel (UTC+2).
    expect(monthKey("2026-12-31T22:30:00Z")).toBe("2027-01");
    expect(monthKey("2026-12-31T21:30:00Z")).toBe("2026-12");
  });

  it("monthBounds gives UTC bounds of the Israel month (winter +2, summer +3)", () => {
    expect(monthBounds("2026-12")).toEqual({ from: "2026-11-30T22:00:00.000Z", to: "2026-12-31T22:00:00.000Z" });
    expect(monthBounds("2026-07")).toEqual({ from: "2026-06-30T21:00:00.000Z", to: "2026-07-31T21:00:00.000Z" });
  });

  it("recentMonths lists newest first across a year boundary", () => {
    expect(recentMonths(3, new Date("2027-01-15T12:00:00Z"))).toEqual(["2027-01", "2026-12", "2026-11"]);
  });
});
