import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { getProviders, type MarketplaceProvider } from "@/lib/marketplaceData";
import {
  LEAD_PRICE_NIS,
  LEAD_SOURCE_LABEL_HE,
  LEAD_STATUS_LABEL_HE,
  adminAdjustLeadCredits,
  adminSetLeadStatus,
  adminSetProviderOwner,
  billableTotalNis,
  computeBalanceNis,
  filterLeads,
  formatDogSummaryHebrew,
  getLeadCredits,
  getLeads,
  monthKey,
  summarizeLeadsByProvider,
  type Lead,
  type LeadStatus,
} from "@/lib/leads";

/**
 * PAW-LEADS-1 admin tab: every lead, filter by provider + month, per-provider billable
 * count × ₪60, refund with reason, manual credit adjustment, link provider ↔ owner account.
 * All reads/writes go through admin-only RLS / admin-checked RPCs.
 */

const inputCls = "w-full rounded-lg border border-input bg-background p-2.5 text-sm text-foreground";
const labelCls = "block text-xs font-display font-medium text-foreground mb-1";

const formatDate = (iso: string) =>
  new Date(iso).toLocaleString("he-IL", { dateStyle: "short", timeStyle: "short" });

const LeadsAdmin = () => {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [credits, setCredits] = useState<Record<string, number>>({});
  const [providers, setProviders] = useState<MarketplaceProvider[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [providerFilter, setProviderFilter] = useState("");
  const [monthFilter, setMonthFilter] = useState(monthKey(new Date()));

  const [adjustProvider, setAdjustProvider] = useState("");
  const [adjustAmount, setAdjustAmount] = useState("");
  const [adjustReason, setAdjustReason] = useState("");
  const [ownerProvider, setOwnerProvider] = useState("");
  const [ownerEmail, setOwnerEmail] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const [rows, creditMap, allProviders] = await Promise.all([getLeads(), getLeadCredits(), getProviders()]);
      setLeads(rows);
      setCredits(creditMap);
      setProviders(allProviders);
    } catch (error) {
      toast.error("טעינת הלידים נכשלה");
      console.error("LeadsAdmin.load", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const providerName = useMemo(() => {
    const map = new Map(providers.map((p) => [p.id, p.name]));
    return (id: string) => map.get(id) ?? id;
  }, [providers]);

  const months = useMemo(() => {
    const set = new Set(leads.map((lead) => monthKey(lead.createdAt)));
    set.add(monthKey(new Date()));
    return [...set].sort().reverse();
  }, [leads]);

  const filtered = useMemo(
    () => filterLeads(leads, { providerId: providerFilter || null, month: monthFilter || null }),
    [leads, providerFilter, monthFilter],
  );
  const totals = useMemo(() => summarizeLeadsByProvider(filtered), [filtered]);

  const setStatus = async (lead: Lead, status: LeadStatus) => {
    let reason: string | undefined;
    if (status === "refunded") {
      const input = window.prompt("סיבת הזיכוי (חובה):", lead.refundReason ?? "");
      if (input === null) return;
      reason = input.trim();
      if (!reason) {
        toast.error("חובה לציין סיבת זיכוי");
        return;
      }
    }
    setBusy(true);
    try {
      await adminSetLeadStatus(lead.id, status, reason);
      toast.success(`הליד עודכן: ${LEAD_STATUS_LABEL_HE[status]}`);
      await load();
    } catch (error) {
      toast.error("עדכון הליד נכשל");
      console.error("LeadsAdmin.setStatus", error);
    } finally {
      setBusy(false);
    }
  };

  const submitAdjustment = async () => {
    const delta = Number(adjustAmount);
    if (!adjustProvider || !Number.isInteger(delta) || delta === 0 || !adjustReason.trim()) {
      toast.error("בחרו ספק, סכום שלם שונה מ-0 וסיבה");
      return;
    }
    setBusy(true);
    try {
      const total = await adminAdjustLeadCredits(adjustProvider, delta, adjustReason.trim());
      toast.success(`הקרדיט עודכן. סה״כ קרדיט: ₪${total}`);
      setAdjustAmount("");
      setAdjustReason("");
      await load();
    } catch (error) {
      toast.error("עדכון הקרדיט נכשל");
      console.error("LeadsAdmin.adjust", error);
    } finally {
      setBusy(false);
    }
  };

  const submitOwner = async () => {
    if (!ownerProvider) {
      toast.error("בחרו ספק");
      return;
    }
    setBusy(true);
    try {
      await adminSetProviderOwner(ownerProvider, ownerEmail.trim());
      toast.success(ownerEmail.trim() ? "הספק קושר לחשבון" : "הקישור הוסר");
      setOwnerEmail("");
    } catch (error) {
      toast.error("קישור הספק נכשל (ודאו שקיים חשבון עם האימייל הזה)");
      console.error("LeadsAdmin.owner", error);
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return <div className="rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground">טוען לידים...</div>;
  }

  const sortedProviders = [...providers].sort((a, b) => a.name.localeCompare(b.name, "he"));

  return (
    <div className="space-y-8">
      <div>
        <h3 className="font-display text-lg font-semibold text-foreground">לידים</h3>
        <p className="text-sm text-muted-foreground">
          ליד = חשיפת טלפון או לחיצה על WhatsApp. מחיר: ₪{LEAD_PRICE_NIS} לליד לחיוב. אין עדיין סליקה — קרדיט מתווסף ידנית.
        </p>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className={labelCls}>ספק</label>
          <select value={providerFilter} onChange={(e) => setProviderFilter(e.target.value)} className={inputCls}>
            <option value="">כל הספקים</option>
            {sortedProviders.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className={labelCls}>חודש</label>
          <select value={monthFilter} onChange={(e) => setMonthFilter(e.target.value)} className={inputCls} dir="ltr">
            <option value="">כל החודשים</option>
            {months.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Per-provider totals */}
      <section className="space-y-3">
        <h4 className="font-display text-base font-semibold text-foreground">
          סיכום לפי ספק — סה״כ לחיוב: ₪{billableTotalNis(filtered)}
        </h4>
        {totals.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground">אין לידים בסינון הזה.</div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-border bg-card">
            <table className="w-full text-sm">
              <thead className="bg-muted/40 text-right text-xs text-muted-foreground">
                <tr>
                  <th className="p-3">ספק</th>
                  <th className="p-3">לידים</th>
                  <th className="p-3">לחיוב</th>
                  <th className="p-3">ללא חיוב</th>
                  <th className="p-3">זוכו</th>
                  <th className="p-3">לחיוב (₪)</th>
                  <th className="p-3">יתרה כוללת (₪)</th>
                </tr>
              </thead>
              <tbody>
                {totals.map((row) => (
                  <tr key={row.providerId} className="border-t border-border">
                    <td className="p-3 font-medium text-foreground">{providerName(row.providerId)}</td>
                    <td className="p-3">{row.total}</td>
                    <td className="p-3">{row.billable} × ₪{LEAD_PRICE_NIS}</td>
                    <td className="p-3">{row.free}</td>
                    <td className="p-3">{row.refunded}</td>
                    <td className="p-3 font-semibold">₪{row.billableNis}</td>
                    <td className="p-3">
                      ₪{computeBalanceNis(credits[row.providerId] ?? 0, leads.filter((l) => l.providerId === row.providerId))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Lead list */}
      <section className="space-y-3">
        <h4 className="font-display text-base font-semibold text-foreground">כל הלידים ({filtered.length})</h4>
        {filtered.length > 0 && (
          <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
            {filtered.map((lead) => (
              <li key={lead.id} className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="min-w-0 space-y-1 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-foreground">{providerName(lead.providerId)}</span>
                    <span className="text-muted-foreground">· {formatDate(lead.createdAt)}</span>
                    <span className="text-muted-foreground">· {LEAD_SOURCE_LABEL_HE[lead.source]}</span>
                    <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium">
                      {LEAD_STATUS_LABEL_HE[lead.status]} · ₪{lead.priceNis}
                    </span>
                  </div>
                  <p className="text-muted-foreground">{formatDogSummaryHebrew(lead.dogSummary) || "ללא פרטי כלב"}</p>
                  {lead.refundReason && <p className="text-xs text-muted-foreground">סיבת זיכוי: {lead.refundReason}</p>}
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  {lead.status !== "refunded" && (
                    <Button size="sm" variant="outline" disabled={busy} onClick={() => void setStatus(lead, "refunded")}>זיכוי</Button>
                  )}
                  {lead.status !== "free" && (
                    <Button size="sm" variant="ghost" disabled={busy} onClick={() => void setStatus(lead, "free")}>ללא חיוב</Button>
                  )}
                  {lead.status !== "billable" && (
                    <Button size="sm" variant="ghost" disabled={busy} onClick={() => void setStatus(lead, "billable")}>החזר לחיוב</Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Manual credit */}
      <section className="space-y-3 rounded-2xl border border-border bg-card p-5">
        <h4 className="font-display text-base font-semibold text-foreground">עדכון קרדיט ידני</h4>
        <p className="text-xs text-muted-foreground">
          סכום חיובי מוסיף קרדיט (למשל אחרי תשלום), שלילי מוריד. כל שינוי נשמר ביומן עם הסיבה.
          {/* TODO(PAW-LEADS gateway): credits will be added automatically once a payment gateway is connected. */}
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className={labelCls}>ספק</label>
            <select value={adjustProvider} onChange={(e) => setAdjustProvider(e.target.value)} className={inputCls}>
              <option value="">בחרו ספק</option>
              {sortedProviders.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>סכום (₪)</label>
            <input type="number" step={1} value={adjustAmount} onChange={(e) => setAdjustAmount(e.target.value)} className={inputCls} dir="ltr" />
          </div>
          <div>
            <label className={labelCls}>סיבה</label>
            <input value={adjustReason} onChange={(e) => setAdjustReason(e.target.value)} className={inputCls} placeholder="לדוגמה: חבילת 10 לידים, העברה בנקאית" />
          </div>
        </div>
        <Button variant="cta" disabled={busy} onClick={() => void submitAdjustment()}>עדכון קרדיט</Button>
      </section>

      {/* Owner link */}
      <section className="space-y-3 rounded-2xl border border-border bg-card p-5">
        <h4 className="font-display text-base font-semibold text-foreground">קישור ספק לחשבון</h4>
        <p className="text-xs text-muted-foreground">
          הספק יראה את הלידים שלו ב-/provider/leads אחרי שיתחבר עם החשבון הזה. השאירו אימייל ריק כדי להסיר קישור.
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={labelCls}>ספק</label>
            <select value={ownerProvider} onChange={(e) => setOwnerProvider(e.target.value)} className={inputCls}>
              <option value="">בחרו ספק</option>
              {sortedProviders.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>אימייל החשבון</label>
            <input type="email" value={ownerEmail} onChange={(e) => setOwnerEmail(e.target.value)} className={inputCls} dir="ltr" />
          </div>
        </div>
        <Button variant="outline" disabled={busy} onClick={() => void submitOwner()}>שמירת קישור</Button>
      </section>
    </div>
  );
};

export default LeadsAdmin;
