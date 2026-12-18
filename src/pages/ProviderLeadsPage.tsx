import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { CalendarDays, Inbox, MessageCircle, Phone, Wallet } from "lucide-react";

import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import {
  LEAD_PRICE_NIS,
  LEAD_SOURCE_LABEL_HE,
  LEAD_STATUS_LABEL_HE,
  computeBalanceNis,
  countLeadsInMonth,
  formatDogSummaryHebrew,
  getLeadCredits,
  getLeads,
  getMyLeadProviders,
  type Lead,
} from "@/lib/leads";
import { logger } from "@/lib/logger";

/**
 * PAW-LEADS-1 — provider lead dashboard (/provider/leads).
 *
 * Auth required. Shows only what RLS lets the signed-in owner read: their own
 * providers' leads and credit balance. Anyone who owns no provider sees an empty
 * state, never someone else's data.
 */

const statusPill: Record<Lead["status"], string> = {
  billable: "bg-emerald-100 text-emerald-900 border-emerald-200",
  free: "bg-sky-100 text-sky-900 border-sky-200",
  refunded: "bg-stone-200 text-stone-700 border-stone-300",
};

const formatDate = (iso: string) =>
  new Date(iso).toLocaleString("he-IL", { dateStyle: "short", timeStyle: "short" });

const ProviderLeadsPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [providers, setProviders] = useState<{ id: string; name: string; slug: string }[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [credits, setCredits] = useState<Record<string, number>>({});

  useEffect(() => {
    if (!user) {
      navigate("/login", { replace: true, state: { from: location.pathname } });
      return;
    }
    let cancelled = false;
    void (async () => {
      setLoading(true);
      setError(null);
      try {
        const owned = await getMyLeadProviders();
        if (cancelled) return;
        setProviders(owned);
        if (owned.length === 0) return;
        const ids = owned.map((p) => p.id);
        const [rows, creditMap] = await Promise.all([getLeads(ids), getLeadCredits(ids)]);
        if (cancelled) return;
        setLeads(rows);
        setCredits(creditMap);
      } catch (err) {
        logger.error("ProviderLeadsPage.load", "Failed to load provider leads", err);
        if (!cancelled) setError("לא הצלחנו לטעון את הלידים. נסו לרענן את הדף.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user, navigate, location.pathname]);

  const providerName = useMemo(() => {
    const map = new Map(providers.map((p) => [p.id, p.name]));
    return (id: string) => map.get(id) ?? id;
  }, [providers]);

  const totalCredits = useMemo(() => Object.values(credits).reduce((sum, value) => sum + value, 0), [credits]);
  const balance = computeBalanceNis(totalCredits, leads);
  const thisMonth = countLeadsInMonth(leads);

  if (!user) return null;

  return (
    <Layout>
      <section className="section-padding">
        <div className="container-main max-w-5xl" dir="rtl">
          <div className="mb-8">
            <h1 className="font-display text-3xl font-bold text-foreground">הלידים שלי</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              כל בעל כלב שחשף את מספר הטלפון שלכם או לחץ על WhatsApp דרך PawMate. מחיר ליד: ₪{LEAD_PRICE_NIS}.
            </p>
          </div>

          {loading ? (
            <div className="rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground">טוען לידים...</div>
          ) : error ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">{error}</div>
          ) : providers.length === 0 ? (
            <div className="rounded-2xl border border-border bg-card p-8 text-center">
              <Inbox className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
              <p className="font-display text-lg font-semibold text-foreground">אין עסק שמקושר לחשבון הזה</p>
              <p className="mt-2 text-sm text-muted-foreground">
                אם יש לכם עסק ב-PawMate, צרו איתנו קשר ונקשר אותו לחשבון שלכם.
              </p>
              <Button asChild variant="cta" className="mt-5">
                <Link to="/contact">יצירת קשר עם PawMate</Link>
              </Button>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-border bg-card p-5">
                  <CalendarDays className="mb-2 h-5 w-5 text-accent" />
                  <p className="text-xs text-muted-foreground">לידים החודש</p>
                  <p className="mt-1 font-display text-2xl font-bold text-foreground">{thisMonth}</p>
                </div>
                <div className="rounded-2xl border border-border bg-card p-5">
                  <Wallet className="mb-2 h-5 w-5 text-accent" />
                  <p className="text-xs text-muted-foreground">יתרה</p>
                  <p className={`mt-1 font-display text-2xl font-bold ${balance < 0 ? "text-red-700" : "text-foreground"}`}>
                    ₪{balance}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    ≈ {Math.max(0, Math.floor(balance / LEAD_PRICE_NIS))} לידים
                  </p>
                </div>
                <div className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5">
                  <p className="text-sm text-muted-foreground">צריכים עוד לידים?</p>
                  {/* TODO(PAW-LEADS gateway): replace with a real checkout once the payment
                      gateway (likely Grow) is chosen. Until then an admin adds credit manually. */}
                  <Button asChild variant="cta" className="mt-3">
                    <Link to="/contact">
                      רכישת חבילת לידים
                    </Link>
                  </Button>
                  <p className="mt-2 text-[11px] text-muted-foreground">התשלום מתואם כרגע ישירות מול צוות PawMate.</p>
                </div>
              </div>

              <div className="overflow-hidden rounded-2xl border border-border bg-card">
                {leads.length === 0 ? (
                  <p className="p-6 text-sm text-muted-foreground">עדיין אין לידים. ברגע שבעל כלב ייצור קשר — הוא יופיע כאן.</p>
                ) : (
                  <ul className="divide-y divide-border">
                    {leads.map((lead) => {
                      const summary = formatDogSummaryHebrew(lead.dogSummary).replace(/^על הכלב: /, "");
                      return (
                        <li key={lead.id} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2 text-sm">
                              <span className="font-medium text-foreground">{formatDate(lead.createdAt)}</span>
                              <span className="inline-flex items-center gap-1 text-muted-foreground">
                                {lead.source === "whatsapp_click" ? <MessageCircle className="h-3.5 w-3.5" /> : <Phone className="h-3.5 w-3.5" />}
                                {LEAD_SOURCE_LABEL_HE[lead.source]}
                              </span>
                              {providers.length > 1 && <span className="text-muted-foreground">· {providerName(lead.providerId)}</span>}
                            </div>
                            <p className="text-sm text-muted-foreground">{summary || "ללא פרטי כלב"}</p>
                            {lead.status === "refunded" && lead.refundReason && (
                              <p className="text-xs text-muted-foreground">סיבת זיכוי: {lead.refundReason}</p>
                            )}
                          </div>
                          <span className={`inline-flex w-fit shrink-0 rounded-full border px-3 py-1 text-xs font-semibold ${statusPill[lead.status]}`}>
                            {LEAD_STATUS_LABEL_HE[lead.status]}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </Layout>
  );
};

export default ProviderLeadsPage;
