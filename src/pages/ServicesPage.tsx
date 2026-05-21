import { useEffect, useMemo, useRef, useState } from "react";
import { Search, Sparkles, X } from "lucide-react";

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
  getProviders,
  getTags,
  type MarketplaceProvider,
  type ProfessionalTag,
  type ServiceCategory,
} from "@/lib/marketplaceData";
import {
  getProviderPersonalSentence,
  getProviderTags,
  matchesProviderMainCategory,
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
  const [selectedMainCategory, setSelectedMainCategory] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [providers, setProviders] = useState<MarketplaceProvider[]>([]);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [tags, setTags] = useState<ProfessionalTag[]>([]);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    void Promise.all([getProviders(), getCategories(), getTags()]).then(([loadedProviders, loadedCategories, loadedTags]) => {
      setProviders(loadedProviders.filter((provider) => provider.isPublished));
      setCategories(loadedCategories.filter((category) => category.isActive));
      setTags(loadedTags);
    });
  }, []);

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

  const clearFilters = () => {
    setSelectedMainCategory("");
    setSearchQuery("");
    searchInputRef.current?.focus();
  };

  return (
    <Layout>
      <PageZoneRenderer pageId="services" zone="before" />
      <SEOHead
        title="Service Providers"
        description="Find dog service providers through PAWMATE by experience, personality and compatibility."
        canonical="/services"
      />

      <section className="relative overflow-hidden border-b border-border bg-card/40" dir="ltr">
        <div className="absolute inset-0">
          <img src={defaultServicesHero} alt="" className="h-full w-full object-cover opacity-[0.18]" />
          <div className="absolute inset-0 bg-gradient-to-r from-background via-background/92 to-background/65" />
        </div>

        <div className="relative container-main px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <ScrollReveal direction="up">
            <div className="max-w-3xl">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-border bg-card/85 px-3 py-1.5 text-sm font-medium text-primary shadow-sm">
                <Sparkles className="h-4 w-4" />
                Curated dog professionals
              </div>
              <h1 className="max-w-2xl font-display text-4xl font-bold leading-tight text-foreground sm:text-5xl">
                Find the right person for your dog
              </h1>
              <p className="mt-5 max-w-2xl text-lg leading-8 text-muted-foreground">
                Every dog is different. PAWMATE helps connect dog owners with service providers based on experience,
                personality and real compatibility — not just location.
              </p>
            </div>
          </ScrollReveal>
        </div>
      </section>

      <section className="px-4 py-10 sm:px-6 sm:py-12 lg:px-8 lg:py-16" dir="ltr">
        <div className="container-main">
          <ScrollReveal>
            <div className="mb-10 rounded-2xl border border-border bg-card/90 p-4 shadow-sm sm:p-5">
              <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_320px_auto] lg:items-center">
                <label className="relative block">
                  <span className="sr-only">Search providers</span>
                  <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
                  <input
                    dir="ltr"
                    ref={searchInputRef}
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="Search by name, specialty or approach"
                    className="h-12 w-full rounded-xl border border-input bg-background py-3 pl-12 pr-4 text-left text-base text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-ring/25"
                  />
                </label>

                <label className="block">
                  <span className="sr-only">Main category</span>
                  <select
                    dir="ltr"
                    value={selectedMainCategory}
                    onChange={(event) => setSelectedMainCategory(event.target.value)}
                    className="h-12 w-full rounded-xl border border-input bg-background px-4 text-left text-base text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-ring/25"
                  >
                    <option value="">All main categories</option>
                    {providerMainCategories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.label}
                      </option>
                    ))}
                  </select>
                </label>

                {hasFilters && (
                  <Button type="button" variant="ghost" onClick={clearFilters} className="h-12 justify-center px-4 text-muted-foreground">
                    <X className="h-4 w-4" />
                    Clear
                  </Button>
                )}
              </div>
            </div>
          </ScrollReveal>

          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-sm font-medium uppercase tracking-[0.12em] text-primary">Service Providers</p>
              <h2 className="mt-1 font-display text-2xl font-semibold text-foreground">
                {filteredProviders.length} trusted {filteredProviders.length === 1 ? "professional" : "professionals"}
              </h2>
            </div>
            <p className="max-w-md text-sm leading-6 text-muted-foreground">
              Browse with compatibility in mind: who they help, how they work, and what kind of dog they may fit.
            </p>
          </div>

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
                  {getContent("services_empty_state", "No matching providers found. Try a broader search or category.")}
                </p>
              </div>
            </ScrollReveal>
          )}
        </div>
      </section>

      <PageZoneRenderer pageId="services" zone="after" />
    </Layout>
  );
};

export default ServicesPage;
