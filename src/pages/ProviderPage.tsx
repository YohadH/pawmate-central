import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowRight,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  Eye,
  HelpCircle,
  MapPin,
  MessageCircle,
  MousePointer,
  Phone,
  Sparkles,
  X,
} from "lucide-react";

import Layout from "@/components/Layout";
import AppLoader from "@/components/AppLoader";
import SEOHead from "@/components/SEOHead";
import ScrollReveal from "@/components/ScrollReveal";
import ProviderCard from "@/components/ProviderCard";
import ClaimBusinessDialog from "@/components/ClaimBusinessDialog";
import { Button } from "@/components/ui/button";
import {
  getCategories,
  getProviderBySlug,
  getProviderStats,
  getProviders,
  getTags,
  trackEvent,
  logProviderInteraction,
  providerHasFeature,
  type MarketplaceProvider,
  type ProfessionalTag,
  type ServiceCategory,
  type ProviderEmbeddedVideo,
} from "@/lib/marketplaceData";
import { buildWhatsappHandoffUrl } from "@/lib/whatsappHandoff";
import {
  buildDogSummary,
  formatDogSummaryHebrew,
  loadLatestDogProfile,
  recordLead,
  type LeadDogSummary,
} from "@/lib/leads";
import { logger } from "@/lib/logger";

const ProviderPage = () => {
  const { slug } = useParams<{ slug: string }>();
  const [provider, setProvider] = useState<MarketplaceProvider | null>(null);
  const [category, setCategory] = useState<ServiceCategory | null>(null);
  const [allTags, setAllTags] = useState<ProfessionalTag[]>([]);
  const [allCategories, setAllCategories] = useState<ServiceCategory[]>([]);
  const [stats, setStats] = useState({ views: 0, phoneClicks: 0, whatsappClicks: 0 });
  const [related, setRelated] = useState<MarketplaceProvider[]>([]);
  const [recommended, setRecommended] = useState<MarketplaceProvider[]>([]);
  const [loading, setLoading] = useState(true);
  const [galleryIdx, setGalleryIdx] = useState(0);
  const [showPhoneConfirm, setShowPhoneConfirm] = useState(false);
  const [phoneRevealed, setPhoneRevealed] = useState(false);
  const [showClaimDialog, setShowClaimDialog] = useState(false);
  const [customerMessage, setCustomerMessage] = useState("");
  const [dogSummary, setDogSummary] = useState<LeadDogSummary | null>(null);

  // PAW-LEADS-1: the visitor's most recent questionnaire profile (if any) gives the
  // lead its dog summary. Best-effort only — never blocks the page.
  useEffect(() => {
    let cancelled = false;
    void loadLatestDogProfile().then((profile) => {
      if (!cancelled) setDogSummary(buildDogSummary(profile));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!slug) return;
    void (async () => {
      setLoading(true);
      try {
        const [p, cats, tags] = await Promise.all([getProviderBySlug(slug), getCategories(), getTags()]);
        if (!p) return;

        setProvider(p);
        setCategory(cats.find((c) => c.id === p.categoryId) || null);
        setAllCategories(cats);
        setAllTags(tags);

        if (providerHasFeature(p, "profile_analytics")) {
          try {
            await trackEvent(p.id, "view");
            setStats(await getProviderStats(p.id));
          } catch (error) {
            logger.warn("ProviderPage.viewAnalytics", "Analytics unavailable for provider page", error);
          }
        }

        const allProviders = await getProviders();
        setRelated(
          allProviders.filter((candidate) => candidate.id !== p.id && candidate.isPublished && candidate.categoryId === p.categoryId).slice(0, 3),
        );
        setRecommended(
          allProviders.filter((candidate) => candidate.id !== p.id && candidate.isPublished && candidate.isRecommendedInCity && candidate.city === p.city).slice(0, 3),
        );
      } finally {
        setLoading(false);
      }
    })();
  }, [slug]);

  const handlePhoneReveal = async () => {
    if (!provider) return;
    // PAW-LEADS-1: billable lead. Fire-and-forget, never rejects; a later WhatsApp click
    // for this provider reuses the same call (one lead).
    void recordLead(provider.id, "phone_reveal", dogSummary);
    try {
      await trackEvent(provider.id, "phone_click");
    } catch (error) {
      logger.warn("ProviderPage.phoneAnalytics", "Phone analytics unavailable", error);
    }
    setPhoneRevealed(true);
    setShowPhoneConfirm(false);
  };

  const handleWhatsappClick = () => {
    if (!provider) return;
    // Customer-initiated handoff: the link opens the customer's OWN WhatsApp. We only
    // record the click server-side (provider_id, category, city, timestamp) — the send
    // itself never touches a PawMate number or the WhatsApp API. Logging must not block
    // the deep-link navigation, so swallow any error.
    void recordLead(provider.id, "whatsapp_click", dogSummary);
    void logProviderInteraction(provider, "whatsapp_click").catch((error) => {
      logger.warn("ProviderPage.whatsappAnalytics", "WhatsApp analytics unavailable", error);
    });
  };

  const allImages = useMemo(() => {
    if (!provider) return [];
    return [provider.coverImage, ...(provider.galleryImages || [])].filter(Boolean) as string[];
  }, [provider]);

  // Customer-initiated wa.me deep link: provider's number + Hebrew greeting + the
  // customer's own note. Rebuilds as they type. null when the provider has no number.
  const whatsappHref = useMemo(
    () => buildWhatsappHandoffUrl(provider?.whatsapp, customerMessage, formatDogSummaryHebrew(dogSummary)),
    [provider?.whatsapp, customerMessage, dogSummary],
  );

  const providerTags = useMemo(() => {
    if (!provider) return [];
    return allTags.filter((tag) => provider.tags.includes(tag.id));
  }, [allTags, provider]);

  const embeddedVideos = useMemo(() => {
    if (!provider) return [];
    const fromStructured = provider.embeddedVideos || [];
    const legacy: ProviderEmbeddedVideo[] = [provider.youtubeEmbed, provider.instagramEmbed]
      .filter(Boolean)
      .map((url) => ({ url: url as string }));
    return [...fromStructured, ...legacy].slice(0, 10);
  }, [provider]);

  if (loading) return <AppLoader />;

  if (!provider) {
    return (
      <Layout>
        <SEOHead title="העסק לא נמצא" noindex />
        <div className="section-padding">
          <div className="container-main py-20 text-center">
            <h1 className="mb-4 font-display text-3xl font-bold text-foreground">העסק לא נמצא</h1>
            <p className="mb-6 text-muted-foreground">נותן השירות שביקשת לא קיים.</p>
            <Link to="/services">
              <Button variant="cta">חזרה למדריך השירותים</Button>
            </Link>
          </div>
        </div>
      </Layout>
    );
  }

  const showPublicContactName = provider.featureAccess?.showPublicContactName !== false;
  const showPublicProfileImage = provider.featureAccess?.showPublicProfileImage !== false;
  const displayContactName = showPublicContactName ? (provider.contactName || [provider.firstName, provider.lastName].filter(Boolean).join(" ")) : "";
  const hasAnalytics = providerHasFeature(provider, "profile_analytics");
  const isUnclaimed = provider.claimStatus === "unclaimed";
  const selectedImage = allImages[galleryIdx] || provider.coverImage || provider.businessLogo || "/placeholder.svg";

  // PAW-SEO-1 (ported from paw-seo-prerender): per-provider SEO head + JSON-LD.
  const seoDescription = (provider.shortDescription || provider.fullDescription || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 160);
  const seoImage = provider.coverImage || provider.profileImage || provider.businessLogo || undefined;
  const seoTitle = category ? `${provider.name} — ${category.name}` : provider.name;
  // PAW-REVEAL-TRACK: phone/whatsapp are gated behind an explicit, server-logged
  // reveal. JSON-LD is crawlable with no reveal state, so it must NEVER carry
  // `telephone` (guarded by src/test/providerPageSeoNoPhoneLeak.test.ts).
  const providerJsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: provider.name,
    description: provider.fullDescription || provider.shortDescription || undefined,
    image: seoImage,
    address: {
      "@type": "PostalAddress",
      addressLocality: provider.city || undefined,
      addressRegion: provider.region || undefined,
      addressCountry: "IL",
    },
    url: `https://pawmate.co.il/services/${provider.slug}`,
  };

  return (
    <Layout>
      <SEOHead
        title={seoTitle}
        description={seoDescription || undefined}
        canonical={`/services/${provider.slug}`}
        type="profile"
        image={seoImage}
        jsonLd={providerJsonLd}
      />
      <section className="overflow-x-hidden border-b border-border bg-card">
        <div className="container-main section-padding">
          <ScrollReveal>
            <Link to="/services" className="mb-6 inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground">
              <ArrowRight className="h-4 w-4" />
              חזרה לכל נותני השירות
            </Link>
          </ScrollReveal>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.4fr)_380px] lg:gap-8">
            <div className="min-w-0">
              <ScrollReveal>
                <div className="mb-5 flex flex-wrap items-start gap-4">
                  <div className="h-20 w-20 overflow-hidden rounded-2xl border border-border bg-muted/30">
                    <img src={provider.businessLogo || provider.coverImage || "/placeholder.svg"} alt={provider.name} className="h-full w-full object-cover" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="mb-1 flex flex-wrap items-center gap-2">
                      <h1 className="break-words font-display text-3xl font-bold text-foreground sm:text-4xl">{provider.name}</h1>
                      {provider.isVerified && <BadgeCheck className="h-6 w-6 text-primary" />}
                      {provider.isFeatured && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-cta px-2.5 py-1 text-xs font-bold text-cta-foreground">
                          <Sparkles className="h-3 w-3" />
                          מומלץ
                        </span>
                      )}
                      {isUnclaimed && (
                        <span
                          className="inline-flex items-center gap-1 rounded-full border border-amber-300/70 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700"
                          title="הרישום נוצר מנתונים ציבוריים וטרם אומת על ידי בעל העסק"
                        >
                          <HelpCircle className="h-3.5 w-3.5" />
                          עסק לא מאומת — טרם נתבע
                        </span>
                      )}
                    </div>
                    {provider.slogan && <p className="mb-2 text-base text-leaf-text">{provider.slogan}</p>}
                  {displayContactName && <p className="text-sm text-muted-foreground">{displayContactName}</p>}
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                      {category && <span className="rounded-full bg-accent/15 px-3 py-1 text-accent-foreground">{category.name}</span>}
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-4 w-4 text-leaf-text" />
                        {provider.city}{provider.region ? ` · ${provider.region}` : ""}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mb-6 overflow-hidden rounded-3xl border border-border bg-background">
                  <img src={selectedImage} alt={provider.name} className="h-[280px] w-full object-cover sm:h-[380px]" />
                </div>

                <div className="space-y-6">
                  <div>
                    <h2 className="mb-2 font-display text-xl font-semibold text-foreground">על בית העסק</h2>
                    <p className="leading-relaxed text-muted-foreground">{provider.fullDescription}</p>
                  </div>

                  {(provider.firstMeetingPrice || provider.priceRangeLabel || (provider.pricingOptions || []).length > 0) && (
                    <div>
                      <h2 className="mb-3 font-display text-xl font-semibold text-foreground">תמחור</h2>
                      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                        {provider.firstMeetingPrice && (
                          <div className="rounded-xl border border-border bg-card p-4">
                            <p className="text-xs text-muted-foreground">פגישת היכרות</p>
                            <p className="mt-1 font-display text-lg font-semibold text-foreground">{provider.firstMeetingPrice}</p>
                          </div>
                        )}
                        {provider.priceRangeLabel && (
                          <div className="rounded-xl border border-border bg-card p-4">
                            <p className="text-xs text-muted-foreground">טווח מחירים</p>
                            <p className="mt-1 font-display text-lg font-semibold text-foreground">{provider.priceRangeLabel}</p>
                          </div>
                        )}
                      </div>
                      {(provider.pricingOptions || []).length > 0 && (
                        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                          {(provider.pricingOptions || []).map((option, index) => (
                            <div key={`${option.label}-${index}`} className="rounded-xl border border-border bg-background p-4">
                              <div className="flex items-start justify-between gap-3">
                                <div>
                                  <p className="font-medium text-foreground">{option.label}</p>
                                  {option.details && <p className="mt-1 text-sm text-muted-foreground">{option.details}</p>}
                                </div>
                                <span className="font-display font-semibold text-leaf-text">{option.price}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {providerTags.length > 0 && (
                    <div>
                      <h2 className="mb-3 font-display text-xl font-semibold text-foreground">כל התגיות</h2>
                      <div className="flex flex-wrap gap-2">
                        {providerTags.map((tag) => (
                          <span key={tag.id} className="rounded-full bg-secondary/30 px-3 py-1 text-sm text-foreground">
                            {tag.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {(provider.serviceTypes || []).length > 0 && (
                    <div>
                      <h2 className="mb-3 font-display text-xl font-semibold text-foreground">שירותים נוספים</h2>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {(provider.serviceTypes || []).map((service, index) => (
                          <div key={`${service}-${index}`} className="rounded-xl border border-border bg-card p-4 text-sm text-foreground">
                            {service}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {allImages.length > 1 && (
                    <div>
                      <h2 className="mb-3 font-display text-xl font-semibold text-foreground">גלריה</h2>
                      <div className="mb-3 flex flex-wrap items-center justify-center gap-2">
                        <Button variant="outline" size="sm" onClick={() => setGalleryIdx((current) => (current > 0 ? current - 1 : allImages.length - 1))}>
                          <ChevronRight className="h-4 w-4" />
                        </Button>
                        <span className="text-sm text-muted-foreground">{galleryIdx + 1} / {allImages.length}</span>
                        <Button variant="outline" size="sm" onClick={() => setGalleryIdx((current) => (current < allImages.length - 1 ? current + 1 : 0))}>
                          <ChevronLeft className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-5">
                        {allImages.map((image, index) => (
                          <button
                            key={`${image}-${index}`}
                            type="button"
                            onClick={() => setGalleryIdx(index)}
                            className={`overflow-hidden rounded-2xl border-2 ${index === galleryIdx ? "border-accent" : "border-border/50"}`}
                          >
                            <img src={image} alt="" className="h-24 w-full object-cover" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {embeddedVideos.length > 0 && (
                    <div>
                      <h2 className="mb-3 font-display text-xl font-semibold text-foreground">סרטונים</h2>
                      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                        {embeddedVideos.map((video, index) => (
                          <div key={`${video.url}-${index}`} className="overflow-hidden rounded-2xl border border-border bg-card">
                            <div className="aspect-video">
                              <iframe
                                src={video.url}
                                title={video.title || `${provider.name} video ${index + 1}`}
                                className="h-full w-full"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </ScrollReveal>
            </div>

            <div className="min-w-0">
              <ScrollReveal delay={0.05}>
                <div className="space-y-4 rounded-2xl border border-border bg-background p-5 lg:sticky lg:top-24">
                  {provider.profileImage && showPublicProfileImage && (
                    <div className="overflow-hidden rounded-2xl border border-border bg-card">
                      <img src={provider.profileImage} alt={displayContactName || provider.name} className="h-44 w-full object-cover" />
                    </div>
                  )}

                  <div>
                    <h3 className="font-display text-lg font-semibold text-foreground">יצירת קשר</h3>
                    <p className="mt-1 text-sm text-muted-foreground">לחצו כדי לקבל פרטים על השירות, מחיר ותיאום ישירות מול הספק.</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowPhoneConfirm(true)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 font-medium text-primary-foreground transition-opacity hover:opacity-90"
                  >
                    <Phone className="h-5 w-5" />
                    {phoneRevealed ? provider.phone : "הצג מספר טלפון"}
                  </button>

                  {/* PAW-WA-HANDOFF: the wa.me link is gated behind the SAME reveal as the
                      phone number (matching PAW-REVEAL-TRACK). Before reveal we never render
                      the real wa.me href — no provider number reaches the DOM / view-source —
                      only a CTA that opens the same confirm modal. One reveal shows phone +
                      the WhatsApp message box together. */}
                  {whatsappHref && !phoneRevealed && (
                    <button
                      type="button"
                      onClick={() => setShowPhoneConfirm(true)}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-3 font-medium text-white transition-colors hover:bg-green-700"
                    >
                      <MessageCircle className="h-5 w-5" />
                      הצג WhatsApp
                    </button>
                  )}

                  {whatsappHref && phoneRevealed && (
                    <div className="space-y-2">
                      <label htmlFor="wa-handoff-message" className="block text-sm font-medium text-foreground">
                        מה תרצו לשאול? <span className="font-normal text-muted-foreground">(לא חובה)</span>
                      </label>
                      <textarea
                        id="wa-handoff-message"
                        value={customerMessage}
                        onChange={(event) => setCustomerMessage(event.target.value)}
                        rows={3}
                        maxLength={600}
                        placeholder="לדוגמה: יש לי כלב לברדור בן שנה, מתי אפשר לתאם פגישה?"
                        className="w-full resize-none rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                      />
                      <a
                        href={whatsappHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={handleWhatsappClick}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-3 font-medium text-white transition-colors hover:bg-green-700"
                      >
                        <MessageCircle className="h-5 w-5" />
                        שליחת הודעת WhatsApp
                      </a>
                      <p className="text-xs text-muted-foreground">ההודעה תישלח מה-WhatsApp שלכם ישירות לספק, עם ברכה קצרה מ-PawMate.</p>
                    </div>
                  )}

                  {isUnclaimed && (
                    <div className="space-y-2 rounded-xl border border-amber-300/60 bg-amber-50/70 p-4">
                      <p className="text-sm font-semibold text-amber-800">זה העסק שלך?</p>
                      <p className="text-xs leading-5 text-amber-700">
                        הרישום נוצר מנתונים ציבוריים וטרם אומת. תבעו בעלות כדי לנהל את הפרופיל ולעדכן פרטים.
                      </p>
                      <button
                        type="button"
                        onClick={() => setShowClaimDialog(true)}
                        className="flex w-full items-center justify-center gap-2 rounded-xl border border-amber-400 bg-white px-4 py-2.5 text-sm font-semibold text-amber-800 transition-colors hover:bg-amber-100"
                      >
                        <HelpCircle className="h-4 w-4" />
                        זה העסק שלי — לתבוע בעלות
                      </button>
                    </div>
                  )}

                  {hasAnalytics && (
                    <div className="space-y-3 border-t border-border pt-4">
                      <h4 className="text-sm font-medium text-muted-foreground">נתוני פרופיל</h4>
                      <div className="grid grid-cols-3 gap-2 text-center text-xs">
                        <div className="rounded-lg bg-card p-3">
                          <Eye className="mx-auto mb-1 h-4 w-4 text-leaf-text" />
                          <p className="font-semibold text-foreground">{stats.views}</p>
                          <p className="text-muted-foreground">צפיות</p>
                        </div>
                        <div className="rounded-lg bg-card p-3">
                          <Phone className="mx-auto mb-1 h-4 w-4 text-leaf-text" />
                          <p className="font-semibold text-foreground">{stats.phoneClicks}</p>
                          <p className="text-muted-foreground">שיחות</p>
                        </div>
                        <div className="rounded-lg bg-card p-3">
                          <MousePointer className="mx-auto mb-1 h-4 w-4 text-leaf-text" />
                          <p className="font-semibold text-foreground">{stats.whatsappClicks}</p>
                          <p className="text-muted-foreground">WhatsApp</p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </ScrollReveal>
            </div>
          </div>
        </div>
      </section>

      {recommended.length > 0 && (
        <section className="section-padding">
          <div className="container-main">
            <ScrollReveal>
              <h2 className="mb-2 font-display text-2xl font-bold text-foreground">מומלצים ב{provider.city}</h2>
              <p className="mb-6 text-sm text-muted-foreground">נותני שירות נוספים שפועלים באותו אזור</p>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                {recommended.map((candidate) => (
                  <ProviderCard key={candidate.id} provider={candidate} tags={allTags} categories={allCategories} />
                ))}
              </div>
            </ScrollReveal>
          </div>
        </section>
      )}

      {related.length > 0 && recommended.length === 0 && (
        <section className="section-padding">
          <div className="container-main">
            <ScrollReveal>
              <h2 className="mb-6 font-display text-2xl font-bold text-foreground">עוד נותני שירות</h2>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                {related.map((candidate) => (
                  <ProviderCard key={candidate.id} provider={candidate} tags={allTags} categories={allCategories} />
                ))}
              </div>
            </ScrollReveal>
          </div>
        </section>
      )}

      {showPhoneConfirm && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-foreground/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-border bg-background p-5 shadow-2xl">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-semibold text-foreground">קבלת פרטי התקשרות</h3>
                <p className="mt-1 text-sm text-muted-foreground">אני רוצה לקבל פרטים על השירות</p>
              </div>
              <button type="button" onClick={() => setShowPhoneConfirm(false)} className="rounded-full p-1 text-muted-foreground hover:bg-muted">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex gap-2">
              <Button variant="cta" className="flex-1" onClick={handlePhoneReveal}>הצג מספר</Button>
              <Button variant="outline" className="flex-1" onClick={() => setShowPhoneConfirm(false)}>ביטול</Button>
            </div>
          </div>
        </div>
      )}

      <div className="fixed bottom-0 left-0 right-0 z-40 flex gap-2 border-t border-border bg-card p-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] lg:hidden">
        <button type="button" onClick={() => setShowPhoneConfirm(true)} className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-primary py-3 font-medium text-primary-foreground">
          <Phone className="h-5 w-5" />
          {phoneRevealed ? provider.phone : "הצג מספר"}
        </button>
        {/* PAW-WA-HANDOFF: mobile sticky bar — same reveal gate as desktop; no wa.me
            link in the DOM until phoneRevealed. */}
        {whatsappHref && !phoneRevealed && (
          <button
            type="button"
            onClick={() => setShowPhoneConfirm(true)}
            className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-green-600 py-3 font-medium text-white"
          >
            <MessageCircle className="h-5 w-5" />
            WhatsApp
          </button>
        )}
        {whatsappHref && phoneRevealed && (
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleWhatsappClick}
            className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-green-600 py-3 font-medium text-white"
          >
            <MessageCircle className="h-5 w-5" />
            WhatsApp
          </a>
        )}
      </div>
      <div className="h-24 lg:hidden" />

      <ClaimBusinessDialog
        provider={{ id: provider.id, slug: provider.slug, name: provider.name }}
        open={showClaimDialog}
        onOpenChange={setShowClaimDialog}
      />
    </Layout>
  );
};

export default ProviderPage;
