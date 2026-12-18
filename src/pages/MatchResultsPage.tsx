import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  ChevronDown,
  ChevronUp,
  MapPin,
  MessageCircle,
  PawPrint,
  Phone,
  Sparkles,
} from "lucide-react";

import Layout from "@/components/Layout";
import ScrollReveal from "@/components/ScrollReveal";
import { Button } from "@/components/ui/button";
import {
  getCategories,
  getDogProfiles,
  getProviders,
  logProviderInteraction,
  type DogProfile,
  type MarketplaceProvider,
  type MatchResult,
  type ServiceCategory,
} from "@/lib/marketplaceData";
import { buildWhatsappHandoffUrl } from "@/lib/whatsappHandoff";
import { buildDogSummary, formatDogSummaryHebrew, recordLead, type LeadDogSummary } from "@/lib/leads";
import { matchProviders } from "@/lib/matchEngine";
import { logger } from "@/lib/logger";

// ───────────────────────────────────────────────
// Score styling
// ───────────────────────────────────────────────

type ScoreBand = "high" | "mid" | "low";

const scoreBand = (score: number): ScoreBand =>
  score >= 70 ? "high" : score >= 50 ? "mid" : "low";

const scoreBandLabel: Record<ScoreBand, string> = {
  high: "התאמה גבוהה",
  mid: "התאמה בינונית",
  low: "התאמה נמוכה",
};

const scoreBandPill: Record<ScoreBand, string> = {
  high: "bg-emerald-100 text-emerald-900 border-emerald-200",
  mid: "bg-amber-100 text-amber-900 border-amber-200",
  low: "bg-stone-200 text-stone-700 border-stone-300",
};

const scoreBandBar: Record<ScoreBand, string> = {
  high: "bg-emerald-500",
  mid: "bg-amber-500",
  low: "bg-stone-400",
};

// ───────────────────────────────────────────────
// Page
// ───────────────────────────────────────────────

const MatchResultsPage = () => {
  const [params] = useSearchParams();
  const profileId = params.get("profileId");
  const categorySlug = params.get("category") ?? "";

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [profile, setProfile] = useState<DogProfile | null>(null);
  const [providers, setProviders] = useState<MarketplaceProvider[]>([]);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        setLoading(true);
        setError(null);
        if (!profileId) {
          setError("חסר מזהה פרופיל. חזרו לדף הפרופיל ונסו שוב.");
          return;
        }
        const [allProfiles, allProviders, allCategories] = await Promise.all([
          getDogProfiles(),
          getProviders(),
          getCategories(),
        ]);
        if (cancelled) return;
        const found = allProfiles.find((p) => p.id === profileId) ?? null;
        if (!found) {
          setError(
            "לא מצאנו את פרופיל הכלב. ייתכן שהוא נשמר במכשיר אחר — בנו אותו שוב כדי שנוכל לחפש התאמה.",
          );
          return;
        }
        setProfile(found);
        setProviders(allProviders);
        setCategories(allCategories);
      } catch (err) {
        if (cancelled) return;
        console.error("MatchResultsPage load failed", err);
        setError("משהו השתבש בטעינת התוצאות. נסו לרענן את הדף.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [profileId]);

  const results = useMemo<MatchResult[]>(() => {
    if (!profile || !categorySlug) return [];
    return matchProviders(profile, categorySlug, providers);
  }, [profile, categorySlug, providers]);

  const providersById = useMemo(() => {
    const map = new Map<string, MarketplaceProvider>();
    for (const p of providers) map.set(p.id, p);
    return map;
  }, [providers]);

  const categoryName = useMemo(() => {
    const c = categories.find((x) => x.slug === categorySlug);
    return c?.name ?? "";
  }, [categories, categorySlug]);

  // PAW-LEADS-1: dog traits only (no owner data) — sent with the lead and shown to the
  // provider as one line in the WhatsApp greeting.
  const dogSummary = useMemo(() => buildDogSummary(profile, categorySlug), [profile, categorySlug]);

  const dogName = profile?.dogName?.trim() ?? "";
  const visibleCount = showAll ? results.length : Math.min(5, results.length);
  const collapsedCount = results.length - visibleCount;

  // ── States ──────────────────────────────────
  if (loading) {
    return (
      <Layout>
        <section className="section-padding bg-gradient-to-b from-secondary/30 via-background to-background">
          <div className="container-main max-w-3xl">
            <LoadingState />
          </div>
        </section>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout>
        <section className="section-padding">
          <div className="container-main max-w-2xl">
            <ErrorState message={error} />
          </div>
        </section>
      </Layout>
    );
  }

  return (
    <Layout>
      <section className="section-padding bg-gradient-to-b from-secondary/40 via-background to-background">
        <div className="container-main max-w-4xl" dir="rtl">
          {/* ── Header ── */}
          <ScrollReveal>
            <header className="mb-10 sm:mb-14">
              <Link
                to="/dog-profile"
                className="inline-flex items-center gap-2 text-sm font-medium text-warm-brown/80 hover:text-warm-brown transition-colors mb-6 group"
              >
                <ArrowLeft className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                חזרה לפרופיל
              </Link>

              <div className="flex items-start gap-4 sm:gap-5">
                <div className="hidden sm:flex w-16 h-16 rounded-2xl bg-accent/25 items-center justify-center shrink-0 shadow-sm ring-1 ring-accent/30">
                  <PawPrint className="w-8 h-8 text-warm-brown" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs uppercase tracking-[0.18em] text-warm-brown/60 font-medium mb-2">
                    {categoryName ? `התאמות ב${categoryName}` : "התאמות"}
                  </p>
                  <h1 className="font-display font-bold text-3xl sm:text-4xl text-warm-brown leading-tight">
                    {results.length > 0 ? (
                      <>
                        מצאנו {results.length}{" "}
                        {results.length === 1 ? "ספק שמתאים" : "ספקים שמתאימים"}
                        {dogName ? (
                          <>
                            {" "}
                            ל
                            <span className="text-accent-foreground bg-accent/30 px-2 rounded-md">
                              {dogName}
                            </span>
                          </>
                        ) : null}
                      </>
                    ) : (
                      <>
                        עדיין לא מצאנו ספקים{" "}
                        {dogName ? (
                          <>
                            ל
                            <span className="text-accent-foreground bg-accent/30 px-2 rounded-md">
                              {dogName}
                            </span>
                          </>
                        ) : null}
                      </>
                    )}
                  </h1>
                  <p className="text-base text-muted-foreground mt-3 max-w-2xl leading-relaxed">
                    דירגנו לפי מה שסיפרתם לנו — גודל, אנרגיה, התנהגות, עיר.
                    מתחת לכל ספק תראו <em>למה דווקא הוא</em>.
                  </p>
                </div>
              </div>
            </header>
          </ScrollReveal>

          {/* ── Empty state ── */}
          {results.length === 0 ? (
            <EmptyState categoryName={categoryName} />
          ) : (
            <>
              {/* ── Results list ── */}
              <div className="space-y-5">
                {results.slice(0, visibleCount).map((result, idx) => {
                  const provider = providersById.get(result.provider_id);
                  if (!provider) return null;
                  return (
                    <ScrollReveal key={result.provider_id} delay={idx * 0.05}>
                      <ProviderResultCard
                        result={result}
                        provider={provider}
                        rank={idx + 1}
                        isTop={idx === 0 && result.score >= 70}
                        dogSummary={dogSummary}
                      />
                    </ScrollReveal>
                  );
                })}
              </div>

              {/* ── Show more toggle ── */}
              {collapsedCount > 0 && (
                <div className="mt-8 text-center">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowAll(true)}
                    className="min-w-[220px]"
                  >
                    הציגו עוד {collapsedCount}{" "}
                    {collapsedCount === 1 ? "ספק" : "ספקים"}
                    <ChevronDown className="w-4 h-4" />
                  </Button>
                </div>
              )}

              {showAll && results.length > 5 && (
                <div className="mt-8 text-center">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setShowAll(false)}
                  >
                    הצגה מצומצמת
                    <ChevronUp className="w-4 h-4" />
                  </Button>
                </div>
              )}

              {/* ── Footer CTA ── */}
              <ScrollReveal>
                <div className="mt-14 rounded-2xl border border-border bg-card p-6 sm:p-8 text-center">
                  <p className="text-sm text-muted-foreground mb-4">
                    משהו לא מדויק? אפשר לעדכן את פרופיל הכלב ולחפש שוב.
                  </p>
                  <div className="flex flex-wrap gap-3 justify-center">
                    <Button asChild variant="outline">
                      <Link to="/dog-profile">עדכון פרופיל</Link>
                    </Button>
                    <Button asChild variant="ghost">
                      <Link to="/services">לכל הספקים</Link>
                    </Button>
                  </div>
                </div>
              </ScrollReveal>
            </>
          )}
        </div>
      </section>
    </Layout>
  );
};

// ───────────────────────────────────────────────
// Provider result card
// ───────────────────────────────────────────────

interface ProviderResultCardProps {
  result: MatchResult;
  provider: MarketplaceProvider;
  rank: number;
  isTop: boolean;
  dogSummary: LeadDogSummary | null;
}

const ProviderResultCard = ({
  result,
  provider,
  rank,
  isTop,
  dogSummary,
}: ProviderResultCardProps) => {
  const [reasonsOpen, setReasonsOpen] = useState(rank <= 3);
  // PAW-WA-HANDOFF / PAW-REVEAL-TRACK: contact (phone + wa.me) is hidden until the
  // customer clicks reveal — before reveal the real number never reaches the DOM /
  // view-source. Revealing logs a server-side event (the real demand metric + the
  // provider-recruitment pitch).
  const [contactRevealed, setContactRevealed] = useState(false);
  const band = scoreBand(result.score);
  const isDisqualified = result.score === 0;

  // Customer-initiated handoff with the PawMate Hebrew greeting prefilled (no custom
  // note here — the match card has no message box; the greeting is the attribution).
  const whatsappHref = buildWhatsappHandoffUrl(provider.whatsapp, null, formatDogSummaryHebrew(dogSummary));
  const phoneHref = provider.phone ? `tel:${provider.phone}` : null;
  const hasContact = Boolean(whatsappHref || phoneHref);

  const handleReveal = () => {
    // Reveal is NOT an analytics event: it exposes both channels at once, so logging a
    // channel here (previously whatsapp_click if configured, else phone_click) always
    // misattributed WhatsApp-configured providers to whatsapp_click and double-counted
    // against the per-channel wa.me handler. Each channel is logged on its OWN click
    // below, so the reveal only toggles visibility.
    // PAW-LEADS-1: the reveal IS the billable lead (phone shown). recordLead() never
    // rejects and is fire-and-forget; a later WhatsApp click for the same provider
    // reuses this call (one lead).
    void recordLead(provider.id, "phone_reveal", dogSummary);
    setContactRevealed(true);
  };

  const handleWhatsappClick = () => {
    void recordLead(provider.id, "whatsapp_click", dogSummary);
    void logProviderInteraction(provider, "whatsapp_click").catch((error) => {
      logger.warn("MatchResults.whatsappAnalytics", "WhatsApp analytics unavailable", error);
    });
  };

  const handlePhoneClick = () => {
    void logProviderInteraction(provider, "phone_click").catch((error) => {
      logger.warn("MatchResults.phoneAnalytics", "Phone analytics unavailable", error);
    });
  };

  return (
    <article
      className={`relative rounded-3xl border bg-card overflow-hidden transition-all ${
        isTop
          ? "border-warm-brown/30 shadow-md ring-1 ring-accent/40"
          : "border-border shadow-sm hover:shadow-md hover:border-accent/50"
      }`}
      dir="rtl"
    >
      {/* Top-pick ribbon */}
      {isTop && (
        <div className="absolute -left-px -top-px">
          <div className="inline-flex items-center gap-1.5 rounded-bl-none rounded-tr-none rounded-br-2xl rounded-tl-3xl bg-warm-brown px-4 py-1.5 text-xs font-display font-semibold text-primary-foreground shadow">
            <Sparkles className="w-3.5 h-3.5" />
            ההתאמה הכי טובה
          </div>
        </div>
      )}

      <div className="p-5 sm:p-7">
        {/* ── Header row ── */}
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-display font-bold text-xl sm:text-2xl text-foreground leading-tight">
                {provider.name}
              </h2>
              {provider.isVerified && (
                <BadgeCheck
                  className="w-5 h-5 text-warm-brown"
                  aria-label="ספק מאומת"
                />
              )}
            </div>
            <div className="mt-1.5 flex items-center gap-3 flex-wrap text-sm text-muted-foreground">
              {provider.city && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-warm-brown/60" />
                  {provider.city}
                </span>
              )}
              {provider.region && provider.city !== provider.region && (
                <span className="text-stone-400">·</span>
              )}
              {provider.region && provider.city !== provider.region && (
                <span>{provider.region}</span>
              )}
            </div>
          </div>

          {/* Score pill */}
          <div className="text-left shrink-0">
            <div
              className={`inline-flex items-baseline gap-1.5 rounded-full border px-3.5 py-1.5 ${scoreBandPill[band]}`}
            >
              <span className="font-display font-bold text-base">
                {result.score}
              </span>
              <span className="text-[10px] uppercase tracking-wider font-semibold opacity-75">
                /100
              </span>
            </div>
            <p className="mt-1.5 text-[11px] text-muted-foreground font-medium">
              {isDisqualified ? "לא מתאים" : scoreBandLabel[band]}
            </p>
          </div>
        </div>

        {/* ── Score bar ── */}
        {!isDisqualified && (
          <div className="mb-5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className={`h-full rounded-full transition-all duration-700 ${scoreBandBar[band]}`}
              style={{ width: `${result.score}%` }}
            />
          </div>
        )}

        {/* ── Short description ── */}
        {provider.shortDescription && (
          <p className="text-sm leading-7 text-muted-foreground mb-5" dir="auto">
            {provider.shortDescription}
          </p>
        )}

        {/* ── Warnings ── */}
        {result.warnings.length > 0 && (
          <div className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 p-4">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-700 mt-0.5 shrink-0" />
              <div className="flex-1 space-y-1.5">
                {result.warnings.map((w, i) => (
                  <p
                    key={i}
                    className="text-sm leading-relaxed text-amber-900"
                  >
                    {w}
                  </p>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── Why it matches (reasons reveal) ── */}
        {/* Second guard: never show "why it matches" on a disqualified card. */}
        {!isDisqualified && result.reasons.length > 0 && (
          <div className="mb-5">
            <button
              type="button"
              onClick={() => setReasonsOpen((v) => !v)}
              className="flex items-center justify-between w-full text-right px-4 py-3 rounded-xl bg-accent/15 hover:bg-accent/25 transition-colors border border-accent/25"
              aria-expanded={reasonsOpen}
            >
              <span className="flex items-center gap-2 font-display font-semibold text-warm-brown text-sm">
                <Sparkles className="w-4 h-4" />
                למה זה מתאים? ({result.reasons.length})
              </span>
              {reasonsOpen ? (
                <ChevronUp className="w-4 h-4 text-warm-brown" />
              ) : (
                <ChevronDown className="w-4 h-4 text-warm-brown" />
              )}
            </button>
            {reasonsOpen && (
              <ul className="mt-3 space-y-2 pr-2">
                {result.reasons.map((reason, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2.5 text-sm text-foreground leading-relaxed"
                  >
                    <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-warm-brown shrink-0" />
                    <span>{reason}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* ── Recommended next action ── */}
        {result.recommended_next_action && !isDisqualified && (
          <p className="mb-4 text-xs italic text-warm-brown/80">
            {result.recommended_next_action}
          </p>
        )}

        {/* ── Actions ── */}
        <div className="flex flex-wrap gap-2.5 pt-2 border-t border-border/60 mt-2">
          {/* PAW-WA-HANDOFF: numbers hidden until the customer reveals them — the real
              wa.me href / tel: number never reaches the DOM before reveal. */}
          {hasContact && !contactRevealed ? (
            <Button
              type="button"
              variant="cta"
              className="flex-1 min-w-[160px]"
              onClick={handleReveal}
              aria-label={`הצג מספר של ${provider.name}`}
            >
              <Phone className="w-4 h-4" />
              הצג מספר
            </Button>
          ) : null}

          {hasContact && contactRevealed && whatsappHref ? (
            <Button asChild variant="cta" className="flex-1 min-w-[160px]">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleWhatsappClick}
                aria-label={`WhatsApp ל${provider.name}`}
              >
                <MessageCircle className="w-4 h-4" />
                WhatsApp
              </a>
            </Button>
          ) : null}

          {hasContact && contactRevealed && phoneHref ? (
            <Button asChild variant="outline" className="flex-1 min-w-[140px]">
              <a
                href={phoneHref}
                onClick={handlePhoneClick}
                aria-label={`התקשרו ל${provider.name}`}
              >
                <Phone className="w-4 h-4" />
                {provider.phone}
              </a>
            </Button>
          ) : null}

          <Button asChild variant="ghost" className="flex-1 min-w-[140px]">
            <Link to={`/services/${provider.slug}`}>לפרופיל המלא</Link>
          </Button>
        </div>
      </div>
    </article>
  );
};

// ───────────────────────────────────────────────
// States
// ───────────────────────────────────────────────

const LoadingState = () => (
  <div className="py-16 text-center">
    <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-accent/25 mb-5 animate-pulse">
      <PawPrint className="w-8 h-8 text-warm-brown" />
    </div>
    <p className="font-display text-warm-brown font-medium">
      מחפשים התאמות בשבילכם...
    </p>
    <div className="mt-8 space-y-4 max-w-2xl mx-auto">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="h-32 rounded-2xl bg-muted/60 animate-pulse"
          style={{ animationDelay: `${i * 100}ms` }}
        />
      ))}
    </div>
  </div>
);

const ErrorState = ({ message }: { message: string }) => (
  <div className="py-16 text-center" dir="rtl">
    <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-amber-100 mb-5">
      <AlertTriangle className="w-8 h-8 text-amber-700" />
    </div>
    <h2 className="font-display font-bold text-2xl text-warm-brown mb-3">
      לא הצלחנו להציג את התוצאות
    </h2>
    <p className="text-muted-foreground mb-8 max-w-md mx-auto leading-relaxed">
      {message}
    </p>
    <div className="flex flex-wrap gap-3 justify-center">
      <Button asChild variant="cta">
        <Link to="/dog-profile">חזרה לפרופיל</Link>
      </Button>
      <Button asChild variant="outline">
        <Link to="/services">לכל הספקים</Link>
      </Button>
    </div>
  </div>
);

const EmptyState = ({ categoryName }: { categoryName: string }) => (
  <ScrollReveal>
    <div className="rounded-3xl border border-border bg-card p-8 sm:p-12 text-center" dir="rtl">
      <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-accent/20 mb-6">
        <PawPrint className="w-10 h-10 text-warm-brown" />
      </div>
      <h2 className="font-display font-bold text-2xl text-warm-brown mb-3">
        עדיין אין לנו ספקים{categoryName ? ` ב${categoryName}` : ""} שמתאימים
      </h2>
      <p className="text-muted-foreground mb-2 max-w-md mx-auto leading-relaxed">
        אנחנו רק מתחילים — ונחזיר אליכם ברגע שנמצא ספק שעובד עם בדיוק הסוג של הכלב שלכם.
      </p>
      <p className="text-sm text-muted-foreground mb-8">
        בינתיים אפשר לעיין בכל הספקים ולבחור באופן עצמאי.
      </p>
      <div className="flex flex-wrap gap-3 justify-center">
        <Button asChild variant="cta">
          <Link to="/services">לכל הספקים</Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/dog-profile">לערוך את הפרופיל</Link>
        </Button>
      </div>
    </div>
  </ScrollReveal>
);

export default MatchResultsPage;
