import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AlertTriangle, Loader2, RefreshCw, Search, Sparkles, X } from "lucide-react";

import Layout from "@/components/Layout";
import SEOHead from "@/components/SEOHead";
import ProviderCard from "@/components/ProviderCard";
import ScrollReveal from "@/components/ScrollReveal";
import { PageZoneRenderer } from "@/components/page-builder/PageZoneRenderer";
import { Button } from "@/components/ui/button";
import { useCMS } from "@/contexts/CMSContext";
import defaultServicesHero from "@/assets/services-hero.jpg";
import {
  getCategories,
  getProvidersResult,
  getTags,
  type MarketplaceProvider,
  type ProfessionalTag,
  type ServiceCategory,
} from "@/lib/marketplaceData";
import {
  getProviderPersonalSentence,
  getProviderTags,
  matchesProviderMainCategory,
  providerMainCategoryContentKey,
  providerMainCategories,
  resolveProviderMainCategory,
} from "@/lib/providerPresentation";

function dedupeByKey<T>(items: T[], getKey: (item: T) => string): T[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = getKey(item);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function getSearchText(
  provider: MarketplaceProvider,
  category: ServiceCategory | undefined,
  tags: ProfessionalTag[],
): string {
  const providerTags = getProviderTags(provider, tags);
  const mainCategory = resolveProviderMainCategory(provider, category, tags);
  const personalSentence = getProviderPersonalSentence(provider, mainCategory, providerTags);

  return [
    provider.name,
    provider.shortDescription,
    provider.fullDescription,
    provider.city,
    provider.region,
    category?.name,
    category?.slug,
    mainCategory.label,
    personalSentence,
    ...(provider.serviceTypes || []),
    ...providerTags.flatMap((tag) => [tag.name, tag.slug]),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

const ServicesPage = () => {
  const { getContent } = useCMS();
  const [searchParams] = useSearchParams();
  const [selectedMainCategory, setSelectedMainCategory] = useState("");
  const [searchQuery, setSearchQuery] = useState(() => searchParams.get("q") ?? "");
  const [providers, setProviders] = useState<MarketplaceProvider[]>([]);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [tags, setTags] = useState<ProfessionalTag[]>([]);
  // PAW-SERVICES-LOADING-HARDEN: "loading" while the fetch is in flight, "error"
  // when the providers fetch itself failed (distinct from a genuine empty result),
  // "ready" once a successful load resolved. Only "ready" + zero results renders
  // the empty state — an error no longer masquerades as "0 providers".
  const [loadStatus, setLoadStatus] = useState<"loading" | "error" | "ready">("loading");
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const loadData = useCallback(async () => {
    setLoadStatus("loading");
    const [providersResult, loadedCategories, loadedTags] = await Promise.all([
      getProvidersResult(),
      getCategories(),
      getTags(),
    ]);

    setCategories(loadedCategories.filter((category) => category.isActive));
    setTags(loadedTags);

    if (!providersResult.ok) {
      // Genuine fetch failure — surface an error/retry state, do NOT fall back to
      // an empty list (which would be indistinguishable from "0 providers").
      setProviders([]);
      setLoadStatus("error");
      return;
    }

    setProviders(providersResult.providers.filter((provider) => provider.isPublished));
    setLoadStatus("ready");
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const uniqueCategories = useMemo(
    () => dedupeByKey(categories, (category) => category.id || category.slug || category.name),
    [categories],
  );
  const uniqueTags = useMemo(() => dedupeByKey(tags, (tag) => tag.id || tag.slug || tag.name), [tags]);
  const uniqueProviders = useMemo(
    () => dedupeByKey(providers, (provider) => provider.id || provider.slug || provider.name),
    [providers],
  );

  const filteredProviders = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    return uniqueProviders.filter((provider) => {
      const category = uniqueCategories.find((current) => current.id === provider.categoryId);

      if (!matchesProviderMainCategory(provider, selectedMainCategory, category, uniqueTags)) {
        return false;
      }

      if (!normalizedQuery) return true;
      return getSearchText(provider, category, uniqueTags).includes(normalizedQuery);
    });
  }, [searchQuery, selectedMainCategory, uniqueCategories, uniqueProviders, uniqueTags]);

  const hasFilters = Boolean(selectedMainCategory || searchQuery.trim());
  const heroImage = getContent("services_banner_image", defaultServicesHero);
  const pageTitle = getContent("services_listing_title", "מצאו את האדם הנכון לכלב שלכם");
  const pageSubtitle = getContent(
    "services_listing_subtitle",
    "כל כלב הוא עולם אחר. PAWMATE עוזרת לחבר בעלי כלבים עם נותני שירות לפי ניסיון, אישיות והתאמה אמיתית - לא רק לפי מיקום.",
  );
  const resultCountText = `${filteredProviders.length} ${
    filteredProviders.length === 1
      ? getContent("services_results_count_singular", "איש מקצוע אמין")
      : getContent("services_results_count_plural", "אנשי מקצוע אמינים")
  }`;

  const clearFilters = () => {
    setSelectedMainCategory("");
    setSearchQuery("");
    searchInputRef.current?.focus();
  };

  return (
    <Layout>
      <PageZoneRenderer pageId="services" zone="before" />
      <SEOHead
        title={getContent("services_seo_title", "נותני שירות לכלבים")}
        description={getContent("services_seo_description", "מצאו נותני שירות לכלבים לפי ניסיון, אישיות והתאמה אמיתית דרך PAWMATE.")}
        canonical="/services"
      />

      <section className="relative overflow-hidden border-b border-border bg-card/40" dir="rtl">
        <div className="absolute inset-0">
          <img src={heroImage} alt="" className="h-full w-full object-cover opacity-[0.18]" />
          <div className="absolute inset-0 bg-gradient-to-l from-background via-background/92 to-background/65" />
        </div>

        <div className="relative container-main px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <ScrollReveal direction="up">
            <div className="max-w-3xl">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-border bg-card/85 px-3 py-1.5 text-sm font-medium text-primary shadow-sm">
                <Sparkles className="h-4 w-4" />
                {getContent("services_page_badge", "אנשי מקצוע שנבחרו בקפידה")}
              </div>
              <h1 className="max-w-2xl font-display text-4xl font-bold leading-tight text-foreground sm:text-5xl">
                {pageTitle}
              </h1>
              <p className="mt-5 max-w-2xl text-lg leading-8 text-muted-foreground">
                {pageSubtitle}
              </p>
            </div>
          </ScrollReveal>
        </div>
      </section>

      <section className="px-4 py-10 sm:px-6 sm:py-12 lg:px-8 lg:py-16" dir="rtl">
        <div className="container-main">
          <ScrollReveal>
            <div className="mb-10 rounded-2xl border border-border bg-card/90 p-4 shadow-sm sm:p-5">
              <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_320px_auto] lg:items-center">
                <label className="relative block">
                  <span className="sr-only">חיפוש נותני שירות</span>
                  <Search className="absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
                  <input
                    ref={searchInputRef}
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder={getContent("services_search_placeholder", "חיפוש לפי שם, התמחות או גישה")}
                    className="h-12 w-full rounded-xl border border-input bg-background py-3 pl-4 pr-12 text-base text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-ring/25"
                  />
                </label>

                <label className="block">
                  <span className="sr-only">קטגוריה ראשית</span>
                  <select
                    value={selectedMainCategory}
                    onChange={(event) => setSelectedMainCategory(event.target.value)}
                    className="h-12 w-full rounded-xl border border-input bg-background px-4 text-base text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-ring/25"
                  >
                    <option value="">{getContent("services_all_categories_label", "כל הקטגוריות הראשיות")}</option>
                    {providerMainCategories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {getContent(providerMainCategoryContentKey(category.id), category.label)}
                      </option>
                    ))}
                  </select>
                </label>

                {hasFilters && (
                  <Button type="button" variant="ghost" onClick={clearFilters} className="h-12 justify-center px-4 text-muted-foreground">
                    <X className="h-4 w-4" />
                    {getContent("services_filter_clear", "ניקוי")}
                  </Button>
                )}
              </div>
            </div>
          </ScrollReveal>

          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-primary">{getContent("services_results_label", "נותני שירות")}</p>
              <h2 className="mt-1 font-display text-2xl font-semibold text-foreground">
                {loadStatus === "ready" ? resultCountText : "…"}
              </h2>
            </div>
            <p className="max-w-md text-sm leading-6 text-muted-foreground">
              {getContent(
                "services_results_description",
                "חפשו מתוך מחשבה על התאמה: למי הם עוזרים, איך הם עובדים, ואיזה כלב יכול להרגיש איתם בבית.",
              )}
            </p>
          </div>

          {/* PAW-SERVICES-LOADING-HARDEN: four visually-distinct states —
              loading (spinner) / error (retry) / genuine-empty / populated. */}
          {loadStatus === "loading" && (
            <div
              className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card/70 px-6 py-16 text-center"
              role="status"
              aria-live="polite"
            >
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="font-display text-lg text-muted-foreground">
                {getContent("services_loading_state", "טוענים נותני שירות...")}
              </p>
            </div>
          )}

          {loadStatus === "error" && (
            <div
              className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-destructive/40 bg-destructive/5 px-6 py-16 text-center"
              role="alert"
            >
              <AlertTriangle className="h-8 w-8 text-destructive" />
              <div>
                <p className="font-display text-lg font-semibold text-foreground">
                  {getContent("services_error_title", "לא הצלחנו לטעון את נותני השירות")}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {getContent("services_error_description", "משהו השתבש בטעינה. בדקו את החיבור ונסו שוב.")}
                </p>
              </div>
              <Button type="button" variant="cta" onClick={() => void loadData()} className="gap-2">
                <RefreshCw className="h-4 w-4" />
                {getContent("services_error_retry", "נסו שוב")}
              </Button>
            </div>
          )}

          {loadStatus === "ready" && (
            <>
              <div className="grid grid-cols-1 gap-7 md:grid-cols-2 xl:grid-cols-3">
                {filteredProviders.map((provider, index) => (
                  <ScrollReveal key={`${provider.id}-${provider.slug}`} delay={index * 0.05} className="h-full">
                    <ProviderCard provider={provider} tags={uniqueTags} categories={uniqueCategories} />
                  </ScrollReveal>
                ))}
              </div>

              {filteredProviders.length === 0 && (
                <ScrollReveal>
                  <div className="rounded-2xl border border-dashed border-border bg-card/70 px-6 py-14 text-center">
                    <p className="font-display text-lg text-muted-foreground">
                      {getContent("services_empty_state", "לא נמצאו נותני שירות מתאימים. נסו חיפוש רחב יותר או קטגוריה אחרת.")}
                    </p>
                  </div>
                </ScrollReveal>
              )}
            </>
          )}

          {/* PAW-SEO-1: internal link to the category × city landing pages. */}
          <p className="mt-10 text-center text-sm text-muted-foreground">
            מחפשים לפי עיר?{" "}
            <Link to="/find" className="font-medium text-primary underline-offset-4 hover:underline">
              נותני שירות לכלבים לפי עיר
            </Link>
          </p>
        </div>
      </section>

      <PageZoneRenderer pageId="services" zone="after" />
    </Layout>
  );
};

export default ServicesPage;
