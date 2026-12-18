import { describe, it, expect, vi, beforeEach } from "vitest";

/**
 * PAW-LEADS-1 review FIX 4 — totals come from the lead_totals() RPC and the lead list is
 * fetched one page at a time (no client-side sum over a 1000-row-capped select).
 */

const { calls, rpc, from } = vi.hoisted(() => {
  const calls: { method: string; args: unknown[] }[] = [];
  const builder: Record<string, unknown> = {};
  for (const method of ["select", "order", "range", "eq", "in", "gte", "lt"]) {
    builder[method] = (...args: unknown[]) => {
      calls.push({ method, args });
      return builder;
    };
  }
  builder.then = (resolve: (v: unknown) => void) =>
    resolve({
      data: [{ id: "l1", provider_id: "p1", source: "phone_reveal", dog_summary: null, status: "free", price_nis: 60,
        refund_reason: null, needs_review: true, review_reason: "over_cap", created_at: "2026-12-10T10:00:00Z" }],
      error: null,
      count: 137,
    });
  const rpc = vi.fn().mockResolvedValue({
    data: [{ provider_id: "p1", total_leads: 3, billable_leads: 2, free_leads: 1, refunded_leads: 0, needs_review_leads: 1,
      billable_nis: 120, credits_nis: 600, lifetime_billable_nis: 120, balance_nis: 480 }],
    error: null,
  });
  const from = vi.fn(() => builder);
  return { calls, rpc, from };
});

vi.mock("@/lib/supabase", () => ({
  isSupabaseConfigured: true,
  supabase: { rpc, from },
  getAuthenticatedUserId: vi.fn().mockResolvedValue(null),
}));

import { getLeadTotals, getLeadsPage, LEAD_PAGE_SIZE } from "@/lib/leads";

describe("lead data access", () => {
  beforeEach(() => {
    calls.length = 0;
    rpc.mockClear();
  });

  it("getLeadTotals calls lead_totals with month + provider and maps the row", async () => {
    const rows = await getLeadTotals("2026-12", "p1");
    expect(rpc).toHaveBeenCalledWith("lead_totals", { p_month: "2026-12", p_provider_id: "p1" });
    expect(rows[0]).toMatchObject({ providerId: "p1", billable: 2, billableNis: 120, balanceNis: 480, needsReview: 1 });
  });

  it("getLeadTotals passes nulls when unfiltered", async () => {
    await getLeadTotals();
    expect(rpc).toHaveBeenCalledWith("lead_totals", { p_month: null, p_provider_id: null });
  });

  it("getLeadsPage requests one page with an exact count and month bounds", async () => {
    const result = await getLeadsPage({ page: 2, providerId: "p1", month: "2026-12" });
    expect(from).toHaveBeenCalledWith("marketplace_leads");
    const select = calls.find((c) => c.method === "select");
    expect(select?.args[1]).toEqual({ count: "exact" });
    expect(String(select?.args[0])).not.toContain("visitor_id");
    expect(calls.find((c) => c.method === "range")?.args).toEqual([2 * LEAD_PAGE_SIZE, 3 * LEAD_PAGE_SIZE - 1]);
    expect(calls.find((c) => c.method === "eq")?.args).toEqual(["provider_id", "p1"]);
    expect(calls.find((c) => c.method === "gte")?.args).toEqual(["created_at", "2026-11-30T22:00:00.000Z"]);
    expect(calls.find((c) => c.method === "lt")?.args).toEqual(["created_at", "2026-12-31T22:00:00.000Z"]);
    expect(result.total).toBe(137);
    expect(result.leads[0]).toMatchObject({ id: "l1", needsReview: true, reviewReason: "over_cap", dogSummary: {} });
  });
});
