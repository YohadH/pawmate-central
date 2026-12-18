import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { getProviders, type MarketplaceProvider } from "@/lib/marketplaceData";
import {
  LEAD_PAGE_SIZE,
  LEAD_PRICE_NIS,
  LEAD_SOURCE_LABEL_HE,
  LEAD_STATUS_LABEL_HE,
  adminAdjustLeadCredits,
  adminSetLeadStatus,
  adminSetProviderOwner,
  formatDogSummaryHebrew,
  getLeadTotals,
  getLeadsPage,
  monthKey,
  recentMonths,
  sumLeadTotals,
  type Lead,
  type LeadStatus,
  type ProviderLeadTotals,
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
  const [leadCount, setLeadCount] = useState(0);
  const [page, setPage] = useState(0);
  const [totals, setTotals] = useState<ProviderLeadTotals[]>([]);
  const [providers, setProviders] = useState<MarketplaceProvider[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [providerFilter, setProviderFilter] = useState("");
  const [monthFilter, setMonthFilter] = useState(monthKey(new Date()));
  const [reloadKey, setReloadKey] = useState(0);

  const [adjustProvider, setAdjustProvider] = useState("");
  const [adjustAmount, setAdjustAmount] = useState("");
  const [adjustReason, setAdjustReason] = useState("");
  const [ownerProvider, setOwnerProvider] = useState("");
  const [ownerEmail, setOwnerEmail] = useState("");

  useEffect(() => {
    void getProviders()
      .then(setProviders)
      .catch((error) => console.error("LeadsAdmin.providers", error));
  }, []);

  // Totals (DB-computed) + one page of leads for the current filters.
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const filters = { providerId: providerFilter || null, month: monthFilter || null };
    void Promise.all([getLeadTotals(filters.month, filters.providerId), getLeadsPage({ page, ...filters })])
      .then(([totalRows, pageResult]) => {
        if (cancelled) return;
        setTotals(totalRows);
        setLeads(pageResult.leads);
        setLeadCount(pageResult.total);
      })
      .catch((error) => {
        toast.error("טעינת הלידים נכשלה");
        console.error("LeadsAdmin.load", error);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [providerFilter, monthFilter, page, reloadKey]);

  const reload = () => setReloadKey((k) => k + 1);

  const providerName = useMemo(() => {
    const map = new Map(providers.map((p) => [p.id, p.name]));
    return (id: string) => map.get(id) ?? id;
  }, [providers]);

  const months = useMemo(() => recentMonths(24), []);
  const grand = useMemo(() => sumLeadTotals(totals), [totals]);
  const pageCount = Math.max(1, Math.ceil(leadCount / LEAD_PAGE_SIZE));
  const shownTotals = totals.filter((row) => row.total > 0 || row.creditsNis !== 0);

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
      reload();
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
      reload();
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
      toast.error("קישור הספק נכשל — צריך בדיוק חשבון אחד עם האימייל הזה, שהאימייל שלו אומת");
      console.error("LeadsAdmin.owner", error);
    } finally {
      setBusy(false);
    }
  };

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
          <select value={providerFilter} onChange={(e) => { setProviderFilter(e.target.value); setPage(0); }} className={inputCls}>
            <option value="">כל הספקים</option>
            {sortedProviders.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className={labelCls}>חודש</label>
          <select value={monthFilter} onChange={(e) => { setMonthFilter(e.target.value); setPage(0); }} className={inputCls} dir="ltr">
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
          סיכום לפי ספק — סה״כ לחיוב: ₪{grand.billableNis}
          {grand.needsReview > 0 && (
            <span className="mr-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
              {grand.needsReview} לבדיקה (מעל המכסה)
            </span>
          )}
        </h4>
        <p className="text-xs text-muted-foreground">החישוב נעשה במסד הנתונים. הספירות לפי הסינון; היתרה תמיד מצטברת.</p>
        {loading && totals.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground">טוען לידים...</div>
        ) : shownTotals.length === 0 ? (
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
                  <th className="p-3">לבדיקה</th>
                  <th className="p-3">לחיוב (₪)</th>
                  <th className="p-3">יתרה כוללת (₪)</th>
                </tr>
              </thead>
              <tbody>
                {shownTotals.map((row) => (
                  <tr key={row.providerId} className="border-t border-border">
                    <td className="p-3 font-medium text-foreground">{providerName(row.providerId)}</td>
                    <td className="p-3">{row.total}</td>
                    <td className="p-3">{row.billable} × ₪{LEAD_PRICE_NIS}</td>
                    <td className="p-3">{row.free}</td>
                    <td className="p-3">{row.refunded}</td>
                    <td className="p-3">{row.needsReview}</td>
                    <td className="p-3 font-semibold">₪{row.billableNis}</td>
                    <td className={`p-3 ${row.balanceNis < 0 ? "text-red-700" : ""}`}>₪{row.balanceNis}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Lead list */}
      <section className="space-y-3">
        <h4 className="font-display text-base font-semibold text-foreground">כל הלידים ({leadCount})</h4>
        {leads.length > 0 && (
          <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
            {leads.map((lead) => (
              <li key={lead.id} className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="min-w-0 space-y-1 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-foreground">{providerName(lead.providerId)}</span>
                    <span className="text-muted-foreground">· {formatDate(lead.createdAt)}</span>
                    <span className="text-muted-foreground">· {LEAD_SOURCE_LABEL_HE[lead.source]}</span>
                    <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium">
                      {LEAD_STATUS_LABEL_HE[lead.status]} · ₪{lead.priceNis}
                    </span>
                    {lead.needsReview && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                        לבדיקה{lead.reviewReason === "over_cap" ? " — מעל מכסת הלידים לספק" : ""}
                      </span>
                    )}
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
        {leadCount > LEAD_PAGE_SIZE && (
          <div className="flex items-center justify-center gap-3 text-sm">
            <Button variant="outline" size="sm" disabled={page === 0 || loading} onClick={() => setPage((p) => p - 1)}>הקודם</Button>
            <span className="text-muted-foreground">עמוד {page + 1} מתוך {pageCount}</span>
            <Button variant="outline" size="sm" disabled={page + 1 >= pageCount || loading} onClick={() => setPage((p) => p + 1)}>הבא</Button>
          </div>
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
          הספק יראה את הלידים שלו ב-/provider/leads אחרי שיתחבר עם החשבון הזה. נדרש אימייל התחברות מאומת (לא האימייל שבפרופיל). השאירו אימייל ריק כדי להסיר קישור.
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
