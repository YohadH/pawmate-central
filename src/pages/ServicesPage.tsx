import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Filter, Loader2, MapPin, Search, Sparkles, X } from "lucide-react";
import { toast } from "sonner";

import Layout from "@/components/Layout";
import SEOHead from "@/components/SEOHead";
import ProviderCard from "@/components/ProviderCard";
import ScrollReveal from "@/components/ScrollReveal";
import { PageZoneRenderer } from "@/components/page-builder/PageZoneRenderer";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useCMS } from "@/contexts/CMSContext";
import defaultServicesHero from "@/assets/services-hero.jpg";
import {
  getCategories,
  getDogProfiles,
  getProviders,
  getRecommendedProviders,
  getTags,
  type DogProfile,
  type MarketplaceProvider,
  type ProfessionalTag,
  type ScoredProvider,
  type ServiceCategory,
} from "@/lib/marketplaceData";
import {
  SERVICES_PAGE_SECTIONS_KEY,
  normalizeServicesSections,
} from "@/lib/marketingPageSections";

const regions = ["מרכז", "צפון", "דרום", "שרון", "ירושלים"];
const cities = ["תל אביב", "חיפה", "ירושלים", "באר שבע", "רמת גן", "פתח תקווה", "הרצליה", "נתניה", "רעננה", "כרמיאל"];

const cityCoords: Record<string, { lat: number; lng: number }> = {
  "תל אביב": { lat: 32.0853, lng: 34.7818 },
  "חיפה": { lat: 32.794, lng: 34.9896 },
  "ירושלים": { lat: 31.7683, lng: 35.2137 },
  "באר שבע": { lat: 31.253, lng: 34.7915 },
  "רמת גן": { lat: 32.0684, lng: 34.8248 },
  "פתח תקווה": { lat: 32.0868, lng: 34.8875 },
  "הרצליה": { lat: 32.1629, lng: 34.7914 },
  "נתניה": { lat: 32.3215, lng: 34.8532 },
  "רעננה": { lat: 32.1836, lng: 34.8712 },
  "כרמיאל": { lat: 32.9119, lng: 35.3014 },
};

function haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function getNearestCity(lat: number, lng: number): string | null {
  let nearestCity: string | null = null;
  let nearestDistance = Number.POSITIVE_INFINITY;

  for (const [city, coords] of Object.entries(cityCoords)) {
    const distance = haversineDistance(lat, lng, coords.lat, coords.lng);
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearestCity = city;
    }
  }

  return nearestCity;
}

function dedupeByKey<T>(items: T[], getKey: (item: T) => string): T[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = getKey(item);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

const ServicesPage = () => {
  const { getContent } = useCMS();
  const { isAuthenticated } = useAuth();
  const [heroLoaded, setHeroLoaded] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedLocations, setSelectedLocations] = useState<string[]>([]);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [providers, setProviders] = useState<MarketplaceProvider[]>([]);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [tags, setTags] = useState<ProfessionalTag[]>([]);
  const [dogProfiles, setDogProfiles] = useState<DogProfile[]>([]);
  const [selectedDogId, setSelectedDogId] = useState("all");
  const [scoredProviders, setScoredProviders] = useState<ScoredProvider[]>([]);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [resolvedLocation, setResolvedLocation] = useState<{ city: string; region: string } | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsEnabled, setGpsEnabled] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const pageSections = normalizeServicesSections(
    getContent(SERVICES_PAGE_SECTIONS_KEY, null),
    {
      title: getContent("services_page_title", "מדריך השירותים"),
      subtitle: getContent("services_page_subtitle", "מצאו את אנשי המקצוע הטובים ביותר לכלב שלכם"),
      imageUrl: getContent("services_banner_image", defaultServicesHero),
    },
  );

  const heroSection = pageSections.find((section) => section.type === "hero" && section.enabled);
  const loginCtaSection = pageSections.find((section) => section.type === "login_cta" && section.enabled);
  const servicesHero = heroSection?.props.imageUrl || defaultServicesHero;

  const isAllDogs = selectedDogId === "all";
  const selectedDog = isAllDogs ? null : dogProfiles.find((dog) => dog.id === selectedDogId) || null;
  const mergedDogProfile: DogProfile | null = dogProfiles.length > 0 ? {
    id: "all",
    dogName: "כל הכלבים",
    breed: "",
    age: "",
    size: "medium",
    behaviorIssues: [...new Set(dogProfiles.flatMap((dog) => dog.behaviorIssues))],
    city: dogProfiles[0].city,
    region: dogProfiles[0].region,
    createdAt: "",
  } : null;
  const activeDog = isAllDogs ? mergedDogProfile : selectedDog;

  const uniqueCategories = useMemo(() => dedupeByKey(categories, (category) => category.id || category.slug || category.name), [categories]);
  const uniqueTags = useMemo(() => dedupeByKey(tags, (tag) => tag.id || tag.slug || tag.name), [tags]);
  const uniqueProviders = useMemo(() => dedupeByKey(providers, (provider) => provider.id || provider.slug || provider.name), [providers]);
  const uniqueScoredProviders = useMemo(() => dedupeByKey(scoredProviders, (scored) => scored.provider.id || scored.provider.slug || scored.provider.name), [scoredProviders]);

  const cityToRegion = useMemo(
    () =>
      uniqueProviders.reduce<Record<string, string>>((acc, provider) => {
        if (provider.city && provider.region && !acc[provider.city]) {
          acc[provider.city] = provider.region;
        }
        return acc;
      }, {}),
    [uniqueProviders],
  );

  useEffect(() => {
    setHeroLoaded(false);
    const image = new Image();
    image.src = servicesHero;
    image.onload = () => setHeroLoaded(true);
    image.onerror = () => setHeroLoaded(true);
  }, [servicesHero]);

  useEffect(() => {
    void Promise.all([getProviders(), getCategories(), getTags()]).then(([loadedProviders, loadedCategories, loadedTags]) => {
      setProviders(loadedProviders.filter((provider) => provider.isPublished));
      setCategories(loadedCategories.filter((category) => category.isActive));
      setTags(loadedTags);
    });

    if (isAuthenticated) {
      void getDogProfiles().then(setDogProfiles);
      return;
    }

    setDogProfiles([]);
    setScoredProviders([]);
    setSelectedDogId("all");
  }, [isAuthenticated]);

  useEffect(() => {
    if (!activeDog) {
      setScoredProviders([]);
      return;
    }

    void getRecommendedProviders({
      city: activeDog.city,
      region: activeDog.region,
      dogProfile: activeDog,
      limit: 6,
    }).then(setScoredProviders);
  }, [activeDog, selectedDogId]);

  const enableGPS = useCallback(() => {
    if (!navigator.geolocation) {
      toast.error("הדפדפן שלך לא תומך במיקום GPS");
      return;
    }

    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const nextLocation = { lat: position.coords.latitude, lng: position.coords.longitude };
        const nearestCity = getNearestCity(nextLocation.lat, nextLocation.lng);
        const nearestRegion = nearestCity ? cityToRegion[nearestCity] || "" : "";
        setUserLocation(nextLocation);
        setResolvedLocation(nearestCity ? { city: nearestCity, region: nearestRegion } : null);
        setGpsEnabled(true);
        setGpsLoading(false);
        toast.success(nearestCity ? `Location detected near ${nearestCity}` : "Location detected successfully");
      },
      () => {
        setGpsLoading(false);
        toast.error("לא הצלחנו לזהות את המיקום שלך. אנא אשרו גישה למיקום.");
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }, [cityToRegion]);

  const disableGPS = useCallback(() => {
    setGpsEnabled(false);
    setUserLocation(null);
    setResolvedLocation(null);
  }, []);

  const getProviderDistance = useCallback(
    (provider: MarketplaceProvider) => {
      if (!userLocation) return null;
      const coords = cityCoords[provider.city];
      if (!coords) return null;
      return haversineDistance(userLocation.lat, userLocation.lng, coords.lat, coords.lng);
    },
    [userLocation],
  );

  const currentCategory = uniqueCategories.find((category) => category.id === selectedCategory);
  const locationOptions = useMemo(
    () =>
      Array.from(
        new Set(
          currentCategory?.searchMode === "city"
            ? cities
            : currentCategory?.searchMode === "region"
              ? regions
              : [...cities, ...regions],
        ),
      ),
    [currentCategory?.searchMode],
  );

  const categoryShortcuts = useMemo(
    () =>
      uniqueCategories.map((category) => {
        const categoryProvider = uniqueProviders.find((provider) => provider.categoryId === category.id && (provider.coverImage || provider.businessLogo));
        return {
          id: category.id,
          name: category.name,
          image: categoryProvider?.businessLogo || categoryProvider?.coverImage || servicesHero,
        };
      }),
    [servicesHero, uniqueCategories, uniqueProviders],
  );

  useEffect(() => {
    if (!gpsEnabled || !resolvedLocation) return;
    const nextLocation = currentCategory?.searchMode === "region"
      ? resolvedLocation.region || resolvedLocation.city
      : resolvedLocation.city;
    if (nextLocation) setSelectedLocations([nextLocation]);
  }, [currentCategory?.searchMode, gpsEnabled, resolvedLocation]);

  const filtered = uniqueProviders.filter((provider) => {
    if (selectedCategory && provider.categoryId !== selectedCategory) return false;
    if (selectedLocations.length > 0 && !selectedLocations.some((location) => provider.city === location || provider.region === location)) return false;
    if (selectedTags.length > 0 && !selectedTags.some((tagId) => provider.tags.includes(tagId) || (provider.clientTags || []).includes(tagId))) return false;
    if (searchQuery) {
      const normalizedQuery = searchQuery.toLowerCase();
      const categoryName = uniqueCategories.find((category) => category.id === provider.categoryId)?.name || "";
      const haystack = [provider.name, provider.shortDescription, provider.city, provider.region, categoryName].join(" ").toLowerCase();
      if (!haystack.includes(normalizedQuery)) return false;
    }
    return true;
  });

  const sortedFiltered = gpsEnabled && userLocation
    ? [...filtered].sort((left, right) => {
        const distanceLeft = getProviderDistance(left);
        const distanceRight = getProviderDistance(right);
        if (distanceLeft === null && distanceRight === null) return 0;
        if (distanceLeft === null) return 1;
        if (distanceRight === null) return -1;
        return distanceLeft - distanceRight;
      })
    : filtered;

  const hasFilters = Boolean(selectedCategory || selectedLocations.length > 0 || selectedTags.length > 0 || searchQuery);

  const focusProfessionalSearch = () => {
    searchInputRef.current?.focus();
  };

  const activateDogMatch = () => {
    if (!isAuthenticated || dogProfiles.length === 0) {
      toast.info("כדי להתאים שירותים לפי הכלב שלך, כדאי קודם ליצור פרופיל כלב.");
      return;
    }

    setSelectedDogId("all");
    setSelectedCategory("");
    setSelectedTags([]);
    setSelectedLocations([]);
    setSearchQuery("");
  };

  const activateGeneralSearch = () => {
    setSelectedDogId("all");
    setSelectedCategory("");
    setSelectedTags([]);
    setSelectedLocations([]);
    setSearchQuery("");
  };

  return (
    <Layout>
      <PageZoneRenderer pageId="services" zone="before" />
      <SEOHead title="שירותים" description="שירותים לכלבים — מאלפים, וטרינרים, פנסיונים ועוד ב-PAWMATE." canonical="/services" />

      {heroSection && (
        <section className="relative overflow-hidden">
          <div className="absolute inset-0">
            {!heroLoaded && <div className="absolute inset-0 z-[1] animate-pulse bg-muted" />}
            <img src={servicesHero} alt={heroSection.props.title} className="h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-l from-foreground/70 via-foreground/40 to-transparent" />
          </div>
          <div className="relative container-main section-padding flex min-h-[30vh] items-center">
            <ScrollReveal direction="right">
              <div className="max-w-lg text-primary-foreground">
                <h1 className="mb-3 font-display text-3xl font-bold leading-tight drop-shadow-lg sm:text-4xl">
                  {heroSection.props.title}
                </h1>
                <p className="text-lg opacity-90 drop-shadow-md">{heroSection.props.subtitle}</p>
              </div>
            </ScrollReveal>
          </div>
        </section>
      )}

      <section className="section-padding">
        <div className="container-main">
          <ScrollReveal>
            <div className="mb-8 rounded-xl border border-border bg-card p-6 shadow-sm">
              <div className="relative mb-4">
                <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  ref={searchInputRef}
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="חיפוש לפי שם, מקצוע או אזור..."
                  className="w-full rounded-xl border border-border bg-background py-4 pl-4 pr-10 text-base text-foreground outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div className="mb-5 flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={focusProfessionalSearch}>למצוא איש מקצוע ספציפי</Button>
                <Button variant="outline" size="sm" onClick={activateDogMatch}>מי מתאים לכלב שלי</Button>
                <Button variant="outline" size="sm" onClick={activateGeneralSearch}>חיפוש כללי</Button>
              </div>

              {categoryShortcuts.length > 0 && (
                <div className="mb-6">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-sm font-display font-medium text-foreground">קיצורי קטגוריות</p>
                    {selectedCategory && (
                      <button type="button" onClick={() => setSelectedCategory("")} className="text-xs text-muted-foreground hover:text-foreground">
                        ניקוי בחירה
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                    {categoryShortcuts.map((shortcut) => (
                      <button
                        key={shortcut.id}
                        type="button"
                        onClick={() => setSelectedCategory(shortcut.id)}
                        className={`overflow-hidden rounded-2xl border text-center transition-all ${selectedCategory === shortcut.id ? "border-accent ring-2 ring-accent/20" : "border-border hover:shadow-md"}`}
                      >
                        <div className="flex flex-col items-center gap-2 p-3">
                          <img src={shortcut.image} alt={shortcut.name} className="h-20 w-20 rounded-full object-cover" />
                          <div className="text-xs font-medium text-foreground">{shortcut.name}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-2 block text-sm font-display font-medium text-foreground">
                    <Filter className="ml-1 inline h-3.5 w-3.5" />
                    מקצוע
                  </label>
                  <select value={selectedCategory} onChange={(event) => { setSelectedCategory(event.target.value); setSelectedLocations([]); }} className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring">
                    <option value="">הכל</option>
                    {uniqueCategories.map((category) => (
                      <option key={`${category.id}-${category.slug}`} value={category.id}>{category.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-2 block text-sm font-display font-medium text-foreground">
                    {currentCategory?.searchMode === "city" ? "עיר" : "אזור"}
                  </label>
                  <select value="" onChange={(event) => {
                    const value = event.target.value;
                    if (!value) return;
                    setSelectedLocations((current) => current.includes(value) ? current : [...current, value]);
                  }} className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring">
                    <option value="">בחרו אחד או יותר</option>
                    {locationOptions.map((location) => (
                      <option key={`location-${location}`} value={location}>{location}</option>
                    ))}
                  </select>
                  {selectedLocations.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {selectedLocations.map((location) => (
                        <button key={location} type="button" onClick={() => setSelectedLocations((current) => current.filter((item) => item !== location))} className="inline-flex items-center gap-1 rounded-full bg-accent/15 px-3 py-1 text-xs font-medium text-foreground">
                          {location}
                          <X className="h-3 w-3" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div>
                  <label className="mb-2 block text-sm font-display font-medium text-foreground">תגית מקצועית</label>
                  <select value="" onChange={(event) => {
                    const value = event.target.value;
                    if (!value) return;
                    setSelectedTags((current) => current.includes(value) ? current : [...current, value]);
                  }} className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring">
                    <option value="">בחרו תגיות</option>
                    {uniqueTags.map((tag) => (
                      <option key={`${tag.id}-${tag.slug}`} value={tag.id}>{tag.name}</option>
                    ))}
                  </select>
                  {selectedTags.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {selectedTags.map((tagId) => {
                        const tag = uniqueTags.find((item) => item.id === tagId);
                        if (!tag) return null;
                        return (
                          <button key={tag.id} type="button" onClick={() => setSelectedTags((current) => current.filter((item) => item !== tag.id))} className="inline-flex items-center gap-1 rounded-full bg-secondary/40 px-3 py-1 text-xs font-medium text-foreground">
                            {tag.name}
                            <X className="h-3 w-3" />
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  {!gpsEnabled ? (
                    <Button variant="outline" size="sm" onClick={enableGPS} disabled={gpsLoading} className="gap-2 border-accent/50 text-accent hover:bg-accent/10">
                      {gpsLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <MapPin className="h-4 w-4" />}
                      {gpsLoading ? "מזהה מיקום..." : "מצאו שירותים קרובים אליי"}
                    </Button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-accent/15 px-3 py-1.5 text-sm font-display font-medium text-accent">
                        <MapPin className="h-3.5 w-3.5" />
                        ממוין לפי קרבה למיקום שלך
                      </span>
                      <Button variant="ghost" size="sm" onClick={disableGPS} className="gap-1 text-muted-foreground">
                        <X className="h-3.5 w-3.5" />
                        בטל
                      </Button>
                    </div>
                  )}
                </div>
                {hasFilters && (
                  <Button variant="ghost" size="sm" onClick={() => { setSelectedCategory(""); setSelectedLocations([]); setSelectedTags([]); setSearchQuery(""); }} className="gap-1 text-muted-foreground">
                    <X className="h-3.5 w-3.5" />
                    נקה סינון
                  </Button>
                )}
              </div>
            </div>
          </ScrollReveal>

          {!isAuthenticated && !hasFilters && loginCtaSection && (
            <ScrollReveal>
              <Link to={loginCtaSection.props.buttonLink} className="mb-8 block">
                <div className="flex cursor-pointer items-center gap-4 rounded-xl border border-accent/30 bg-gradient-to-l from-accent/20 via-accent/10 to-transparent p-5 transition-shadow hover:shadow-md">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-accent/20">
                    <Sparkles className="h-6 w-6 text-accent" />
                  </div>
                  <div className="flex-1">
                    <h3 className="mb-0.5 text-base font-display font-semibold text-foreground">{loginCtaSection.props.title}</h3>
                    <p className="text-sm text-muted-foreground">{loginCtaSection.props.subtitle}</p>
                  </div>
                  <Button variant="cta" size="sm" className="shrink-0">{loginCtaSection.props.buttonText}</Button>
                </div>
              </Link>
            </ScrollReveal>
          )}

          {isAuthenticated && !hasFilters && uniqueScoredProviders.length > 0 && activeDog && (
            <ScrollReveal>
              <div className="mb-10">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-accent" />
                    <h2 className="font-display text-2xl font-bold text-foreground">מומלצים עבור {activeDog.dogName}</h2>
                  </div>
                  {dogProfiles.length > 1 && (
                    <div className="flex flex-wrap items-center gap-2">
                      <button onClick={() => setSelectedDogId("all")} className={`rounded-full px-3 py-1.5 text-sm font-display font-medium transition-colors ${isAllDogs ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground hover:bg-secondary/40"}`}>כל הכלבים</button>
                      {dogProfiles.map((dog) => (
                        <button key={dog.id} onClick={() => setSelectedDogId(dog.id)} className={`rounded-full px-3 py-1.5 text-sm font-display font-medium transition-colors ${selectedDogId === dog.id ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground hover:bg-secondary/40"}`}>{dog.dogName}</button>
                      ))}
                    </div>
                  )}
                </div>
                <p className="mb-6 text-sm text-muted-foreground">{isAllDogs ? "נותני שירות מותאמים לפי כל הכלבים שלך" : `נותני שירות מותאמים לפי הפרופיל של ${activeDog.dogName}`}</p>
                <div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {uniqueScoredProviders.map((scored, index) => (
                    <ScrollReveal key={`${scored.provider.id}-${scored.provider.slug}`} delay={index * 0.08} className="h-full">
                      <ProviderCard provider={scored.provider} tags={uniqueTags} categories={uniqueCategories} matchScore={Math.round((scored.score / scored.maxScore) * 100)} matchReasons={scored.matchReasons} />
                    </ScrollReveal>
                  ))}
                </div>
                <hr className="border-border" />
              </div>
            </ScrollReveal>
          )}

          <div className="mb-4 flex items-center justify-between">
            <p className="text-sm text-muted-foreground">{sortedFiltered.length} נותני שירות נמצאו</p>
            {isAuthenticated && (
              <Link to="/dog-profile">
                <Button variant="outline" size="sm">פרופיל הכלב שלי</Button>
              </Link>
            )}
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {sortedFiltered.map((provider, index) => {
              const distance = getProviderDistance(provider);
              return (
                <ScrollReveal key={`${provider.id}-${provider.slug}`} delay={index * 0.06} className="h-full">
                  <div className="relative">
                    {gpsEnabled && distance !== null && (
                      <div className="absolute left-3 top-3 z-10 inline-flex items-center gap-1 rounded-full bg-accent/90 px-2 py-1 text-xs font-display font-medium text-accent-foreground shadow-sm">
                        <MapPin className="h-3 w-3" />
                        {distance < 1 ? `${Math.round(distance * 1000)} מ׳` : `${distance.toFixed(1)} ק"מ`}
                      </div>
                    )}
                    <ProviderCard provider={provider} tags={uniqueTags} categories={uniqueCategories} />
                  </div>
                </ScrollReveal>
              );
            })}
          </div>

          {sortedFiltered.length === 0 && (
            <ScrollReveal>
              <div className="py-12 text-center">
                <p className="font-display text-lg text-muted-foreground">{getContent("services_empty_state", "לא נמצאו תוצאות. נסו לשנות את הסינון.")}</p>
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

