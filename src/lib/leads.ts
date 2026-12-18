/**
 * PAW-LEADS-1 — pay-per-lead engine (client side).
 *
 * A lead = a dog owner revealing a provider's phone OR clicking WhatsApp from a match /
 * provider page. Providers pay LEAD_PRICE_NIS per billable lead (owner decision
 * 2026-12-18). Leads are written ONLY through the `record_lead` SECURITY DEFINER RPC
 * (supabase/migrations/20261218_pawmate_leads.sql), which validates, dedupes (same
 * provider + visitor within 7 days → one lead) and rate-limits server-side.
 *
 * Rules this module keeps:
 *  - Recording a lead never throws into a click handler and never blocks contact.
 *  - The dog summary carries dog traits only — no owner name/phone/email/city/notes.
 *  - Within one page session, reveal → WhatsApp for the same provider is ONE RPC call.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

import { isSupabaseConfigured, supabase } from "./supabase";
import { logger } from "./logger";
import { getDogProfiles, type DogProfile } from "./marketplace/legacy";

export const LEAD_PRICE_NIS = 60;
export const LEAD_DEDUPE_DAYS = 7;

export type LeadSource = "phone_reveal" | "whatsapp_click";
export type LeadStatus = "billable" | "free" | "refunded";

/** Dog traits sent with a lead. Keys must match the server whitelist in record_lead(). */
export interface LeadDogSummary {
  category?: string;
  size?: DogProfile["size"];
  age?: string;
  breed?: string;
  mixed?: boolean;
  weight?: number;
  energy?: NonNullable<DogProfile["energy_level"]>;
  reactivity?: NonNullable<DogProfile["reactivity_level"]>;
  main_problem?: NonNullable<DogProfile["main_problem"]>;
  neutered?: boolean;
  dog_behavior?: string[];
  stranger_behavior?: string[];
  sensitivities?: string[];
}

export interface Lead {
  id: string;
  providerId: string;
  source: LeadSource;
  dogSummary: LeadDogSummary;
  status: LeadStatus;
  priceNis: number;
  refundReason: string | null;
  /** Recorded over the per-provider billable cap — stored as 'free' until an admin reviews it. */
  needsReview: boolean;
  reviewReason: string | null;
  createdAt: string;
}

export interface LeadCreditAdjustment {
  id: string;
  providerId: string;
  deltaNis: number;
  reason: string;
  createdAt: string;
}

// The generated Database type does not declare the lead tables/RPCs; use an untyped
// view of the same client for these calls only.
const db = supabase as unknown as SupabaseClient | null;

// ───────────────────────────────────────────────
// Visitor id
// ───────────────────────────────────────────────

export const LEAD_VISITOR_KEY = "pawmate_lead_visitor_id";

/** Stable anonymous id for this browser, kept in localStorage. Matches the server's
 *  `^[A-Za-z0-9_-]{8,100}$` check. */
export function getLeadVisitorId(): string {
  const generate = () =>
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
  if (typeof window === "undefined") return generate();
  try {
    const existing = window.localStorage.getItem(LEAD_VISITOR_KEY);
    if (existing && /^[A-Za-z0-9_-]{8,100}$/.test(existing)) return existing;
    const created = generate();
    window.localStorage.setItem(LEAD_VISITOR_KEY, created);
    return created;
  } catch {
    // Storage blocked (private mode etc.) — a per-load id still lets the server dedupe
    // within this page session.
    return generate();
  }
}

// ───────────────────────────────────────────────
// Dog summary
// ───────────────────────────────────────────────

const nonEmpty = <T,>(list: T[] | undefined): T[] | undefined =>
  list && list.length > 0 ? list : undefined;

/**
 * Build the dog summary from the questionnaire profile. Only dog traits — the owner's
 * name, city, region and free-text notes are deliberately NOT copied.
 */
export function buildDogSummary(
  profile: Partial<DogProfile> | null | undefined,
  categorySlug?: string | null,
): LeadDogSummary | null {
  if (!profile && !categorySlug) return null;
  const p = profile ?? {};
  const summary: LeadDogSummary = {
    category: categorySlug?.trim() || undefined,
    size: p.size,
    age: p.age?.trim() || undefined,
    breed: p.breed?.trim() ? p.breed.trim().slice(0, 60) : undefined,
    mixed: p.mixedOrUnknown || undefined,
    weight: typeof p.weight === "number" && Number.isFinite(p.weight) ? p.weight : undefined,
    energy: p.energy_level,
    reactivity: p.reactivity_level,
    main_problem: p.main_problem,
    neutered: typeof p.neutered_spayed === "boolean" ? p.neutered_spayed : undefined,
    dog_behavior: nonEmpty(p.dog_behavior),
    stranger_behavior: nonEmpty(p.stranger_behavior),
    sensitivities: nonEmpty(p.sensitivities?.filter((s) => s !== "none")),
  };
  const cleaned = Object.fromEntries(
    Object.entries(summary).filter(([, value]) => value !== undefined && value !== ""),
  ) as LeadDogSummary;
  return Object.keys(cleaned).length > 0 ? cleaned : null;
}

const SIZE_HE: Record<string, string> = { small: "קטן", medium: "בינוני", large: "גדול", giant: "ענק" };
const ENERGY_HE: Record<string, string> = { low: "נמוכה", medium: "בינונית", high: "גבוהה", very_high: "גבוהה מאוד" };
const REACTIVITY_HE: Record<string, string> = { low: "נמוכה", moderate: "בינונית", high: "גבוהה" };
const PROBLEM_HE: Record<string, string> = {
  escapes: "בורח",
  no_touch: "לא מאפשר מגע",
  destroys: "הרסני",
  barks: "נובח",
  pulls: "מושך",
  anxiety: "חרדה",
  dog_conflict: "קונפליקט עם כלבים",
  people_conflict: "קונפליקט עם אנשים",
  other: "אחר",
};

/** Short Hebrew line describing the dog, e.g. "על הכלב: לברדור · גודל גדול · גיל 2". */
export function formatDogSummaryHebrew(summary: LeadDogSummary | null | undefined): string {
  if (!summary) return "";
  const parts: string[] = [];
  if (summary.breed) parts.push(summary.breed);
  else if (summary.mixed) parts.push("מעורב");
  if (summary.size && SIZE_HE[summary.size]) parts.push(`גודל ${SIZE_HE[summary.size]}`);
  if (summary.age) parts.push(`גיל ${summary.age}`);
  if (summary.energy && ENERGY_HE[summary.energy]) parts.push(`אנרגיה ${ENERGY_HE[summary.energy]}`);
  if (summary.reactivity && REACTIVITY_HE[summary.reactivity]) parts.push(`תגובתיות ${REACTIVITY_HE[summary.reactivity]}`);
  if (summary.main_problem && PROBLEM_HE[summary.main_problem]) parts.push(`אתגר עיקרי: ${PROBLEM_HE[summary.main_problem]}`);
  if (summary.neutered === true) parts.push("מעוקר/מסורס");
  return parts.length > 0 ? `על הכלב: ${parts.join(" · ")}` : "";
}

/** Most recent questionnaire profile on this device / account, or null. Never throws. */
export async function loadLatestDogProfile(): Promise<DogProfile | null> {
  try {
    const profiles = await getDogProfiles();
    if (!profiles || profiles.length === 0) return null;
    return [...profiles].sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""))[0] ?? null;
  } catch (error) {
    logger.warn("leads.loadLatestDogProfile", "Dog profile unavailable for lead summary", error);
    return null;
  }
}

// ───────────────────────────────────────────────
// Recording
// ───────────────────────────────────────────────

type RecordLeadRpc = (args: {
  providerId: string;
  source: LeadSource;
  dogSummary: LeadDogSummary | null;
  visitorId: string;
}) => Promise<string | null>;

const defaultRpc: RecordLeadRpc = async ({ providerId, source, dogSummary, visitorId }) => {
  if (!isSupabaseConfigured || !db) return null;
  const { data, error } = await db.rpc("record_lead", {
    p_provider_id: providerId,
    p_source: source,
    p_dog_summary: dogSummary ?? {},
    p_visitor_id: visitorId,
  });
  if (error) throw error;
  return (data as string | null) ?? null;
};

let rpcImpl: RecordLeadRpc = defaultRpc;
const inFlight = new Map<string, Promise<string | null>>();

/** Test seam: swap the RPC and clear the per-session dedupe cache. */
export function __setRecordLeadRpcForTests(fn: RecordLeadRpc | null): void {
  rpcImpl = fn ?? defaultRpc;
  inFlight.clear();
}

/**
 * Record a lead for this provider. At most ONE RPC per provider per page session
 * (reveal then WhatsApp → one call; the server also dedupes across sessions for 7
 * days). Resolves to the lead id, or null on any failure — never rejects.
 */
export function recordLead(
  providerId: string,
  source: LeadSource,
  dogSummary: LeadDogSummary | null,
): Promise<string | null> {
  if (!providerId) return Promise.resolve(null);
  const existing = inFlight.get(providerId);
  if (existing) return existing;

  const attempt = (async () => {
    try {
      return await rpcImpl({ providerId, source, dogSummary, visitorId: getLeadVisitorId() });
    } catch (error) {
      logger.warn("leads.recordLead", "Lead could not be recorded", error);
      // Allow a later click in this session to retry after a failure.
      inFlight.delete(providerId);
      return null;
    }
  })();
  inFlight.set(providerId, attempt);
  return attempt;
}

// ───────────────────────────────────────────────
// Months (Asia/Jerusalem — the same calendar the DB's lead_totals() uses)
// ───────────────────────────────────────────────

export const LEAD_TIME_ZONE = "Asia/Jerusalem";

/** "YYYY-MM" of a date in Israel time. */
export function monthKey(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: LEAD_TIME_ZONE, year: "numeric", month: "2-digit" }).formatToParts(d);
  const year = parts.find((p) => p.type === "year")?.value ?? "1970";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  return `${year}-${month}`;
}

/** Offset of Israel time from UTC in minutes at an instant (e.g. 120 or 180). */
function israelOffsetMinutes(at: Date): number {
  const name =
    new Intl.DateTimeFormat("en-US", { timeZone: LEAD_TIME_ZONE, timeZoneName: "shortOffset" })
      .formatToParts(at)
      .find((p) => p.type === "timeZoneName")?.value ?? "GMT";
  const match = /GMT([+-])(\d{1,2})(?::(\d{2}))?/.exec(name);
  if (!match) return 0;
  const minutes = Number(match[2]) * 60 + Number(match[3] ?? 0);
  return match[1] === "-" ? -minutes : minutes;
}

/** UTC ISO bounds [from, to) of an Israel-time calendar month "YYYY-MM". */
export function monthBounds(month: string): { from: string; to: string } {
  const [y, m] = month.split("-").map(Number);
  const startOf = (year: number, monthIndex: number) => {
    const utcMidnight = new Date(Date.UTC(year, monthIndex, 1));
    // Israel never changes clocks at midnight on the 1st, so the offset at UTC midnight is right.
    return new Date(utcMidnight.getTime() - israelOffsetMinutes(utcMidnight) * 60_000);
  };
  return { from: startOf(y, m - 1).toISOString(), to: startOf(y, m).toISOString() };
}

/** The last `count` months, newest first, starting from the current Israel month. */
export function recentMonths(count = 12, now: Date = new Date()): string[] {
  const [y, m] = monthKey(now).split("-").map(Number);
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(Date.UTC(y, m - 1 - i, 1));
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
  });
}

// ───────────────────────────────────────────────
// Totals — computed in the DB by lead_totals() (owner: own, admin: all)
// ───────────────────────────────────────────────

export interface ProviderLeadTotals {
  providerId: string;
  total: number;
  billable: number;
  free: number;
  refunded: number;
  needsReview: number;
  /** Billable NIS in the requested month (or all time when no month). */
  billableNis: number;
  creditsNis: number;
  lifetimeBillableNis: number;
  /** Lifetime credits − lifetime billable. Negative = owed. */
  balanceNis: number;
}

export interface LeadTotalsRow {
  provider_id: string;
  total_leads: number;
  billable_leads: number;
  free_leads: number;
  refunded_leads: number;
  needs_review_leads: number;
  billable_nis: number;
  credits_nis: number;
  lifetime_billable_nis: number;
  balance_nis: number;
}

export function mapLeadTotalsRow(row: LeadTotalsRow): ProviderLeadTotals {
  return {
    providerId: row.provider_id,
    total: Number(row.total_leads),
    billable: Number(row.billable_leads),
    free: Number(row.free_leads),
    refunded: Number(row.refunded_leads),
    needsReview: Number(row.needs_review_leads),
    billableNis: Number(row.billable_nis),
    creditsNis: Number(row.credits_nis),
    lifetimeBillableNis: Number(row.lifetime_billable_nis),
    balanceNis: Number(row.balance_nis),
  };
}

/** Adds up DB rows (e.g. an owner with several providers, or the admin grand total). */
export function sumLeadTotals(rows: ProviderLeadTotals[]): Omit<ProviderLeadTotals, "providerId"> {
  return rows.reduce(
    (acc, row) => ({
      total: acc.total + row.total,
      billable: acc.billable + row.billable,
      free: acc.free + row.free,
      refunded: acc.refunded + row.refunded,
      needsReview: acc.needsReview + row.needsReview,
      billableNis: acc.billableNis + row.billableNis,
      creditsNis: acc.creditsNis + row.creditsNis,
      lifetimeBillableNis: acc.lifetimeBillableNis + row.lifetimeBillableNis,
      balanceNis: acc.balanceNis + row.balanceNis,
    }),
    { total: 0, billable: 0, free: 0, refunded: 0, needsReview: 0, billableNis: 0, creditsNis: 0, lifetimeBillableNis: 0, balanceNis: 0 },
  );
}

// ───────────────────────────────────────────────
// Data access (RLS decides what each caller sees)
// ───────────────────────────────────────────────

const LEAD_COLUMNS =
  "id, provider_id, source, dog_summary, status, price_nis, refund_reason, needs_review, review_reason, created_at";

export const LEAD_PAGE_SIZE = 25;

interface LeadRow {
  id: string;
  provider_id: string;
  source: LeadSource;
  dog_summary: LeadDogSummary | null;
  status: LeadStatus;
  price_nis: number;
  refund_reason: string | null;
  needs_review: boolean | null;
  review_reason: string | null;
  created_at: string;
}

export function mapLeadRow(row: LeadRow): Lead {
  return {
    id: row.id,
    providerId: row.provider_id,
    source: row.source,
    dogSummary: row.dog_summary ?? {},
    status: row.status,
    priceNis: row.price_nis,
    refundReason: row.refund_reason,
    needsReview: Boolean(row.needs_review),
    reviewReason: row.review_reason ?? null,
    createdAt: row.created_at,
  };
}

function requireDb(): SupabaseClient {
  if (!isSupabaseConfigured || !db) throw new Error("Supabase is not configured");
  return db;
}

/** Providers owned by the signed-in user. */
export async function getMyLeadProviders(): Promise<{ id: string; name: string; slug: string }[]> {
  const { data, error } = await requireDb().rpc("my_lead_providers");
  if (error) throw error;
  return (data as { id: string; name: string; slug: string }[] | null) ?? [];
}

/** Per-provider totals from the DB. `month` filters the counts; balance is lifetime. */
export async function getLeadTotals(month?: string | null, providerId?: string | null): Promise<ProviderLeadTotals[]> {
  const { data, error } = await requireDb().rpc("lead_totals", {
    p_month: month || null,
    p_provider_id: providerId || null,
  });
  if (error) throw error;
  return ((data as LeadTotalsRow[] | null) ?? []).map(mapLeadTotalsRow);
}

export interface LeadPageQuery {
  page: number;
  pageSize?: number;
  providerId?: string | null;
  providerIds?: string[];
  month?: string | null;
}

/** One page of leads visible to the caller, newest first, plus the total matching count. */
export async function getLeadsPage(query: LeadPageQuery): Promise<{ leads: Lead[]; total: number }> {
  const pageSize = query.pageSize ?? LEAD_PAGE_SIZE;
  const from = Math.max(0, query.page) * pageSize;
  let request = requireDb()
    .from("marketplace_leads")
    .select(LEAD_COLUMNS, { count: "exact" })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(from, from + pageSize - 1);
  if (query.providerId) request = request.eq("provider_id", query.providerId);
  else if (query.providerIds && query.providerIds.length > 0) request = request.in("provider_id", query.providerIds);
  if (query.month) {
    const { from: start, to: end } = monthBounds(query.month);
    request = request.gte("created_at", start).lt("created_at", end);
  }
  const { data, error, count } = await request;
  if (error) throw error;
  return { leads: ((data as LeadRow[] | null) ?? []).map(mapLeadRow), total: count ?? 0 };
}

export async function getLeadCreditAdjustments(providerId?: string): Promise<LeadCreditAdjustment[]> {
  let query = requireDb()
    .from("marketplace_lead_credit_adjustments")
    .select("id, provider_id, delta_nis, reason, created_at")
    .order("created_at", { ascending: false });
  if (providerId) query = query.eq("provider_id", providerId);
  const { data, error } = await query;
  if (error) throw error;
  return ((data as { id: string; provider_id: string; delta_nis: number; reason: string; created_at: string }[] | null) ?? []).map(
    (row) => ({ id: row.id, providerId: row.provider_id, deltaNis: row.delta_nis, reason: row.reason, createdAt: row.created_at }),
  );
}

/** Admin: set a lead's status. A refund requires a reason (also enforced by a DB check). */
export async function adminSetLeadStatus(leadId: string, status: LeadStatus, refundReason?: string): Promise<void> {
  const reason = refundReason?.trim() ?? "";
  if (status === "refunded" && !reason) throw new Error("Refund reason is required");
  const { error } = await requireDb()
    .from("marketplace_leads")
    // An admin decision on the status also settles any over-cap review flag.
    .update({ status, refund_reason: status === "refunded" ? reason : null, needs_review: false })
    .eq("id", leadId);
  if (error) throw error;
}

/** Admin: add (positive) or remove (negative) NIS credit, with a logged reason. Returns new credits total. */
export async function adminAdjustLeadCredits(providerId: string, deltaNis: number, reason: string): Promise<number> {
  const { data, error } = await requireDb().rpc("admin_adjust_lead_credits", {
    p_provider_id: providerId,
    p_delta_nis: deltaNis,
    p_reason: reason,
  });
  if (error) throw error;
  return Number(data ?? 0);
}

/** Admin: link a provider to the account with this email (empty → unlink). */
export async function adminSetProviderOwner(providerId: string, ownerEmail: string): Promise<void> {
  const { error } = await requireDb().rpc("admin_set_provider_owner", {
    p_provider_id: providerId,
    p_owner_email: ownerEmail,
  });
  if (error) throw error;
}

export const LEAD_SOURCE_LABEL_HE: Record<LeadSource, string> = {
  phone_reveal: "חשיפת טלפון",
  whatsapp_click: "WhatsApp",
};

export const LEAD_STATUS_LABEL_HE: Record<LeadStatus, string> = {
  billable: "לחיוב",
  free: "ללא חיוב",
  refunded: "זוכה",
};
