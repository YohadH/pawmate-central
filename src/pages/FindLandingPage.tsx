import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AlertTriangle, ChevronLeft, Loader2, RefreshCw } from "lucide-react";

import Layout from "@/components/Layout";
import SEOHead from "@/components/SEOHead";
import ProviderCard from "@/components/ProviderCard";
import { Button } from "@/components/ui/button";
import NotFound from "@/pages/NotFound";
import {
  getCategories,
  getProvidersResult,
  getTags,
  type MarketplaceProvider,
  type ProfessionalTag,
  type ServiceCategory,
} from "@/lib/marketplaceData";
import {
  LANDING_CATEGORIES,
  LANDING_CITIES,
  buildLandingJsonLd,
  filterLandingProviders,
  filterRegionProviders,
  getLandingCategory,
  getLandingCity,
  landingPath,
  landingTitle,
} from "@/lib/seoLanding";

const REGION_LIMIT = 6;

// PAW-SEO-1: /find/:category/:city — SEO / AI-search landing page.
const FindLandingPage = () => {
  const { category: categorySlug, city: citySlug } = useParams<{ category: string; city: string }>();
  const category = getLandingCategory(categorySlug);
  const city = getLandingCity(citySlug);

  const [providers, setProviders] = useState<MarketplaceProvider[]>([]);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [tags, setTags] = useState<ProfessionalTag[]>([]);
  const [status, setStatus] = useState<"loading" | "error" | "ready">("loading");

  const load = useCallback(async () => {
    setStatus("loading");
    let result: Awaited<ReturnType<typeof getProvidersResult>>;
    try {
      const [providersResult, loadedCategories, loadedTags] = await Promise.all([
        getProvidersResult(),
        getCategories(),
        getTags(),
      ]);
      result = providersResult;
      setCategories(loadedCategories);
      setTags(loadedTags);
    } catch (error) {
      // A thrown fetch (not just a returned error) must also land in the error
      // state, never leave the page spinning forever.
      result = { ok: false, error };
    }
    if (!result.ok) {
      setProviders([]);
      setStatus("error");
      return;
    }
    setProviders(result.providers);
    setStatus("ready");
  }, []);

  const isKnown = Boolean(category && city);
  useEffect(() => {
    if (isKnown) void load();
  }, [isKnown, load]);

  const cityProviders = useMemo(
    () => (category && city ? filterLandingProviders(providers, category, city) : []),
    [providers, category, city],
  );
  const regionProviders = useMemo(
    () => (category && city ? filterRegionProviders(providers, category, city).slice(0, REGION_LIMIT) : []),
    [providers, category, city],
  );

  if (!category || !city) {
    return (
      <>
        <SEOHead title="הדף לא נמצא" noindex />
        <NotFound />
      </>
    );
  }

  const title = landingTitle(category, city);
  const faq = category.faq(city.name);
  const canonical = landingPath(category.slug, city.slug);

  return (
    <Layout>
      <SEOHead
        title={`${title} — התאמה לפי התנהגות הכלב`}
        description={category.description(city.name)}
        canonical={canonical}
        jsonLd={buildLandingJsonLd(category, city, status === "ready" ? cityProviders : null)}
      />

      <section className="border-b border-border bg-card/40" dir="rtl">
        <div className="container-main px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <nav aria-label="פירורי לחם" className="mb-5 flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
            <Link to="/" className="hover:text-foreground">PawMate</Link>
            <ChevronLeft className="h-4 w-4" />
            <Link to="/find" className="hover:text-foreground">מציאת נותני שירות</Link>
            <ChevronLeft className="h-4 w-4" />
            <span className="text-foreground">{title}</span>
          </nav>
          <h1 className="max-w-3xl font-display text-4xl font-bold leading-tight text-foreground sm:text-5xl">{title}</h1>
          <div className="mt-5 max-w-3xl space-y-3 text-lg leading-8 text-muted-foreground">
            {category.intro(city.name).map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
          <div className="mt-7">
            <Link to="/dog-profile">
              <Button variant="cta" size="lg">מלאו את שאלון ההתאמה לכלב</Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="px-4 py-10 sm:px-6 lg:px-8 lg:py-14" dir="rtl">
        <div className="container-main">
          <h2 className="mb-6 font-display text-2xl font-semibold text-foreground">
            {category.shortLabel} ב{city.name}
          </h2>

          {status === "loading" && (
            <div role="status" aria-live="polite" className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card/70 px-6 py-14 text-center">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="text-muted-foreground">טוענים נותני שירות...</p>
            </div>
          )}

          {status === "error" && (
            <div role="alert" className="flex flex-col items-center gap-4 rounded-2xl border border-destructive/40 bg-destructive/5 px-6 py-14 text-center">
              <AlertTriangle className="h-8 w-8 text-destructive" />
              <p className="font-display text-lg font-semibold text-foreground">לא הצלחנו לטעון את נותני השירות</p>
              <Button type="button" variant="cta" onClick={() => void load()} className="gap-2">
                <RefreshCw className="h-4 w-4" />
                נסו שוב
              </Button>
            </div>
          )}

          {status === "ready" && cityProviders.length > 0 && (
            <div className="grid grid-cols-1 gap-7 md:grid-cols-2 xl:grid-cols-3">
              {cityProviders.map((provider) => (
                <ProviderCard key={provider.id} provider={provider} tags={tags} categories={categories} />
              ))}
            </div>
          )}

          {status === "ready" && cityProviders.length === 0 && (
            <div data-testid="find-empty-state" className="rounded-2xl border border-dashed border-border bg-card/70 px-6 py-12 text-center">
              <p className="font-display text-lg text-foreground">
                עדיין אין ב-PawMate {category.shortLabel} שפורסמו ב{city.name}.
              </p>
              <p className="mt-2 text-muted-foreground">
                ספרו לנו על הכלב ונציג לכם את נותני השירות שהכי מתאימים לו.
              </p>
              <Link to="/dog-profile" className="mt-5 inline-block">
                <Button variant="cta">לשאלון ההתאמה</Button>
              </Link>
            </div>
          )}

          {status === "ready" && regionProviders.length > 0 && (
            <div className="mt-12">
              <h2 className="mb-6 font-display text-xl font-semibold text-foreground">
                {category.shortLabel} נוספים באזור {city.region}
              </h2>
              <div className="grid grid-cols-1 gap-7 md:grid-cols-2 xl:grid-cols-3">
                {regionProviders.map((provider) => (
                  <ProviderCard key={provider.id} provider={provider} tags={tags} categories={categories} />
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="border-t border-border px-4 py-10 sm:px-6 lg:px-8 lg:py-14" dir="rtl">
        <div className="container-main max-w-3xl">
          <h2 className="mb-6 font-display text-2xl font-semibold text-foreground">שאלות נפוצות</h2>
          <div className="space-y-6">
            {faq.map((item) => (
              <div key={item.q}>
                <h3 className="font-display text-lg font-semibold text-foreground">{item.q}</h3>
                <p className="mt-2 leading-7 text-muted-foreground">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-border px-4 py-10 sm:px-6 lg:px-8" dir="rtl">
        <div className="container-main grid gap-8 md:grid-cols-2">
          <div>
            <h2 className="mb-3 font-display text-lg font-semibold text-foreground">{category.heading} בערים נוספות</h2>
            <div className="flex flex-wrap gap-2">
              {LANDING_CITIES.filter((c) => c.slug !== city.slug).map((c) => (
                <Link key={c.slug} to={landingPath(category.slug, c.slug)} className="rounded-full border border-border px-3 py-1 text-sm text-muted-foreground hover:text-foreground">
                  {c.name}
                </Link>
              ))}
            </div>
          </div>
          <div>
            <h2 className="mb-3 font-display text-lg font-semibold text-foreground">שירותים נוספים ב{city.name}</h2>
            <div className="flex flex-wrap gap-2">
              {LANDING_CATEGORIES.filter((c) => c.slug !== category.slug).map((c) => (
                <Link key={c.slug} to={landingPath(c.slug, city.slug)} className="rounded-full border border-border px-3 py-1 text-sm text-muted-foreground hover:text-foreground">
                  {c.heading}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default FindLandingPage;
