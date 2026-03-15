import Layout from "@/components/Layout";
import SEOHead from "@/components/SEOHead";
import ProviderCard from "@/components/ProviderCard";
import ScrollReveal from "@/components/ScrollReveal";
import EditableText from "@/components/EditableText";
import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { Search, Filter, X, Sparkles, MapPin, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  getProviders, getCategories, getTags, getRecommendedProviders, getDogProfiles,
  type MarketplaceProvider, type ServiceCategory, type ProfessionalTag, type DogProfile, type ScoredProvider,
} from "@/lib/marketplaceData";
import { useAuth } from "@/contexts/AuthContext";
import { useCMS } from "@/contexts/CMSContext";
import { toast } from "sonner";
import servicesHero from "@/assets/services-hero.jpg";

const regions = ["מרכז", "צפון", "דרום", "שרון", "ירושלים"];
const cities = ["תל אביב", "חיפה", "ירושלים", "באר שבע", "רמת גן", "פתח תקווה", "הרצליה", "נתניה", "רעננה", "כרמיאל"];

// City coordinates for distance calculation
const cityCoords: Record<string, { lat: number; lng: number }> = {
  "תל אביב": { lat: 32.0853, lng: 34.7818 },
  "חיפה": { lat: 32.7940, lng: 34.9896 },
  "ירושלים": { lat: 31.7683, lng: 35.2137 },
  "באר שבע": { lat: 31.2530, lng: 34.7915 },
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

const ServicesPage = () => {
  const { getContent } = useCMS();
  const { isAuthenticated } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedLocation, setSelectedLocation] = useState("");
  const [selectedTag, setSelectedTag] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [providers, setProviders] = useState<MarketplaceProvider[]>([]);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [tags, setTags] = useState<ProfessionalTag[]>([]);
  const [dogProfiles, setDogProfiles] = useState<DogProfile[]>([]);
  const [selectedDogId, setSelectedDogId] = useState<string>("all");
  const [scoredProviders, setScoredProviders] = useState<ScoredProvider[]>([]);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsEnabled, setGpsEnabled] = useState(false);

  const isAllDogs = selectedDogId === "all";
  const selectedDog = isAllDogs ? null : (dogProfiles.find((d) => d.id === selectedDogId) || dogProfiles[0] || null);

  // Create a merged profile combining all dogs
  const mergedDogProfile: DogProfile | null = dogProfiles.length > 0 ? {
    id: "all",
    dogName: "כל הכלבים",
    breed: "",
    age: "",
    size: "medium",
    behaviorIssues: [...new Set(dogProfiles.flatMap((d) => d.behaviorIssues))],
    city: dogProfiles[0].city,
    region: dogProfiles[0].region,
    createdAt: "",
  } : null;

  const activeDog = isAllDogs ? mergedDogProfile : selectedDog;

  useEffect(() => {
    Promise.all([getProviders(), getCategories(), getTags()]).then(([p, c, t]) => {
      setProviders(p.filter((pr) => pr.isPublished));
      setCategories(c.filter((cat) => cat.isActive));
      setTags(t);
    });

    if (isAuthenticated) {
      getDogProfiles().then((profiles) => {
        setDogProfiles(profiles);
      });
    } else {
      setDogProfiles([]);
      setScoredProviders([]);
      setSelectedDogId("all");
    }
  }, [isAuthenticated]);

  // Refetch recommendations when selected dog changes
  useEffect(() => {
    if (activeDog) {
      getRecommendedProviders({
        city: activeDog.city,
        region: activeDog.region,
        dogProfile: activeDog,
        limit: 6,
      }).then(setScoredProviders);
    } else {
      setScoredProviders([]);
    }
  }, [selectedDogId, dogProfiles]);

  // GPS handler
  const enableGPS = useCallback(() => {
    if (!navigator.geolocation) {
      toast.error("הדפדפן שלך לא תומך במיקום GPS");
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setGpsEnabled(true);
        setGpsLoading(false);
        toast.success("המיקום שלך זוהה! נותני שירות ממוינים לפי קרבה");
      },
      (err) => {
        setGpsLoading(false);
        toast.error("לא הצלחנו לזהות את המיקום שלך. אנא אשרו גישה למיקום.");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, []);

  const disableGPS = useCallback(() => {
    setGpsEnabled(false);
    setUserLocation(null);
  }, []);

  const getProviderDistance = useCallback((provider: MarketplaceProvider): number | null => {
    if (!userLocation) return null;
    const coords = cityCoords[provider.city];
    if (!coords) return null;
    return haversineDistance(userLocation.lat, userLocation.lng, coords.lat, coords.lng);
  }, [userLocation]);

  const currentCat = categories.find((c) => c.id === selectedCategory);
  const locationOptions = currentCat?.searchMode === "city" ? cities : currentCat?.searchMode === "region" ? regions : [...cities, ...regions];

  const filtered = providers.filter((p) => {
    if (selectedCategory && p.categoryId !== selectedCategory) return false;
    if (selectedLocation && p.city !== selectedLocation && p.region !== selectedLocation) return false;
    if (selectedTag && !p.tags.includes(selectedTag)) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const cat = categories.find((c) => c.id === p.categoryId);
      const searchFields = [p.name, p.shortDescription, p.city, p.region, cat?.name || ""].join(" ").toLowerCase();
      if (!searchFields.includes(q)) return false;
    }
    return true;
  });

  // Sort by distance if GPS is enabled
  const sortedFiltered = gpsEnabled && userLocation
    ? [...filtered].sort((a, b) => {
        const distA = getProviderDistance(a);
        const distB = getProviderDistance(b);
        if (distA === null && distB === null) return 0;
        if (distA === null) return 1;
        if (distB === null) return -1;
        return distA - distB;
      })
    : filtered;

  const clearFilters = () => {
    setSelectedCategory("");
    setSelectedLocation("");
    setSelectedTag("");
    setSearchQuery("");
  };

  const hasFilters = selectedCategory || selectedLocation || selectedTag || searchQuery;

  return (
    <Layout>
      <SEOHead title="שירותים" description="שירותים לכלבים — מאלפים, וטרינרים, פנסיונים ועוד ב-PAWMATE." canonical="/services" />
      {/* Hero Banner */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0">
          <img src={servicesHero} alt="שירותים לכלבים" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-l from-foreground/70 via-foreground/40 to-transparent" />
        </div>
        <div className="relative container-main section-padding min-h-[30vh] flex items-center">
          <ScrollReveal direction="right">
            <div className="max-w-lg text-primary-foreground">
              <EditableText
                contentKey="services_page_title"
                fallback="מדריך השירותים 🔍"
                as="h1"
                className="font-display font-bold text-3xl sm:text-4xl leading-tight mb-3 drop-shadow-lg"
              />
              <EditableText
                contentKey="services_page_subtitle"
                fallback="מצאו את אנשי המקצוע הטובים ביותר לכלב שלכם"
                as="p"
                className="text-lg opacity-90 drop-shadow-md"
              />
            </div>
          </ScrollReveal>
        </div>
      </section>

      <section className="section-padding">
        <div className="container-main">
          {/* Filters */}
          <ScrollReveal>
            <div className="bg-card rounded-xl p-6 border border-border shadow-sm mb-8">
              {/* Search */}
              <div className="relative mb-4">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="חיפוש לפי שם, מקצוע או אזור..."
                  className="w-full pr-10 pl-4 py-2.5 rounded-lg border border-border bg-background text-foreground text-sm outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-display font-medium text-foreground mb-2">
                    <Filter className="w-3.5 h-3.5 inline ml-1" />
                    מקצוע
                  </label>
                  <select
                    value={selectedCategory}
                    onChange={(e) => { setSelectedCategory(e.target.value); setSelectedLocation(""); }}
                    className="w-full px-4 py-2.5 rounded-lg border border-border bg-background text-foreground text-sm outline-none focus:ring-2 focus:ring-ring"
                  >
                    <option value="">הכל</option>
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-display font-medium text-foreground mb-2">
                    {currentCat?.searchMode === "city" ? "עיר" : "אזור"}
                  </label>
                  <select
                    value={selectedLocation}
                    onChange={(e) => setSelectedLocation(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-lg border border-border bg-background text-foreground text-sm outline-none focus:ring-2 focus:ring-ring"
                  >
                    <option value="">הכל</option>
                    {locationOptions.map((loc) => <option key={loc} value={loc}>{loc}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-display font-medium text-foreground mb-2">תגית מקצועית</label>
                  <select
                    value={selectedTag}
                    onChange={(e) => setSelectedTag(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-lg border border-border bg-background text-foreground text-sm outline-none focus:ring-2 focus:ring-ring"
                  >
                    <option value="">הכל</option>
                    {tags.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                </div>
              </div>

              {/* GPS + Clear filters row */}
              <div className="mt-4 flex items-center justify-between flex-wrap gap-3">
                <div>
                  {!gpsEnabled ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={enableGPS}
                      disabled={gpsLoading}
                      className="gap-2 border-accent/50 text-accent hover:bg-accent/10"
                    >
                      {gpsLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <MapPin className="w-4 h-4" />
                      )}
                      {gpsLoading ? "מזהה מיקום..." : "📍 מצא שירותים קרובים אליי"}
                    </Button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-accent/15 text-accent text-sm font-display font-medium">
                        <MapPin className="w-3.5 h-3.5" />
                        ממוין לפי קרבה למיקום שלך
                      </span>
                      <Button variant="ghost" size="sm" onClick={disableGPS} className="gap-1 text-muted-foreground">
                        <X className="w-3.5 h-3.5" />
                        בטל
                      </Button>
                    </div>
                  )}
                </div>
                {hasFilters && (
                  <Button variant="ghost" size="sm" onClick={clearFilters} className="gap-1 text-muted-foreground">
                    <X className="w-3.5 h-3.5" />
                    נקו סינון
                  </Button>
                )}
              </div>
            </div>
          </ScrollReveal>

          {/* CTA banner for non-logged-in users */}
          {!isAuthenticated && !hasFilters && (
            <ScrollReveal>
              <Link to="/login" className="block mb-8">
                <div className="bg-gradient-to-l from-accent/20 via-accent/10 to-transparent rounded-xl border border-accent/30 p-5 flex items-center gap-4 hover:shadow-md transition-shadow cursor-pointer">
                  <div className="w-12 h-12 bg-accent/20 rounded-full flex items-center justify-center shrink-0">
                    <Sparkles className="w-6 h-6 text-accent" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-display font-semibold text-foreground text-base mb-0.5">🐾 רוצים המלצות מותאמות לכלב שלכם?</h3>
                    <p className="text-muted-foreground text-sm">התחברו וצרו פרופיל כלב כדי לקבל התאמות אישיות לנותני השירות הטובים ביותר</p>
                  </div>
                  <Button variant="cta" size="sm" className="shrink-0">
                    התחברות
                  </Button>
                </div>
              </Link>
            </ScrollReveal>
          )}

          {/* Personalized recommendations for logged-in users with dog profiles */}
          {isAuthenticated && !hasFilters && scoredProviders.length > 0 && activeDog && (
            <ScrollReveal>
              <div className="mb-10">
                <div className="flex items-center justify-between flex-wrap gap-3 mb-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-accent" />
                    <h2 className="font-display font-bold text-2xl text-foreground">
                      🐾 מומלצים עבור {activeDog.dogName}
                    </h2>
                  </div>
                  {dogProfiles.length > 1 && (
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        onClick={() => setSelectedDogId("all")}
                        className={`px-3 py-1.5 rounded-full text-sm font-display font-medium transition-colors ${
                          isAllDogs
                            ? "bg-accent text-accent-foreground"
                            : "bg-muted text-muted-foreground hover:bg-secondary/40"
                        }`}
                      >
                        🐾 כל הכלבים
                      </button>
                      {dogProfiles.map((dog) => (
                        <button
                          key={dog.id}
                          onClick={() => setSelectedDogId(dog.id)}
                          className={`px-3 py-1.5 rounded-full text-sm font-display font-medium transition-colors ${
                            selectedDogId === dog.id
                              ? "bg-accent text-accent-foreground"
                              : "bg-muted text-muted-foreground hover:bg-secondary/40"
                          }`}
                        >
                          🐕 {dog.dogName}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <p className="text-muted-foreground text-sm mb-6">
                  {isAllDogs
                    ? "נותני שירות מותאמים לפי כל הכלבים שלך"
                    : `נותני שירות מותאמים לפי הפרופיל של ${activeDog.dogName}${activeDog.city ? ` באזור ${activeDog.city}` : ""}`
                  }
                </p>
                {(() => {
                  const minMatch = parseInt(getContent("min_match_percentage", "0"), 10) || 0;
                  const filtered = scoredProviders.filter(
                    (scored) => Math.round((scored.score / scored.maxScore) * 100) >= minMatch
                  );
                  if (filtered.length === 0) return (
                    <p className="text-muted-foreground text-sm col-span-full text-center py-4">אין נותני שירות עם התאמה מעל {minMatch}%</p>
                  );
                  return (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
                      {filtered.map((scored, i) => (
                        <ScrollReveal key={scored.provider.id} delay={i * 0.08}>
                          <ProviderCard
                            provider={scored.provider}
                            tags={tags}
                            categories={categories}
                            matchScore={Math.round((scored.score / scored.maxScore) * 100)}
                            matchReasons={scored.matchReasons}
                          />
                        </ScrollReveal>
                      ))}
                    </div>
                  );
                })()}
                <hr className="border-border" />
              </div>
            </ScrollReveal>
          )}

          {/* Results count */}
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-muted-foreground">
              {sortedFiltered.length} נותני שירות {hasFilters ? "נמצאו" : ""}
            </p>
            {isAuthenticated && (
              <Link to="/dog-profile">
                <Button variant="outline" size="sm" className="gap-1.5">
                  🐕 פרופיל הכלב שלי
                </Button>
              </Link>
            )}
          </div>

          {/* Provider grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sortedFiltered.map((provider, i) => {
              const dist = getProviderDistance(provider);
              return (
                <ScrollReveal key={provider.id} delay={i * 0.06}>
                  <div className="relative">
                    {gpsEnabled && dist !== null && (
                      <div className="absolute top-3 left-3 z-10 inline-flex items-center gap-1 px-2 py-1 rounded-full bg-accent/90 text-accent-foreground text-xs font-display font-medium shadow-sm">
                        <MapPin className="w-3 h-3" />
                        {dist < 1 ? `${Math.round(dist * 1000)} מ׳` : `${dist.toFixed(1)} ק״מ`}
                      </div>
                    )}
                    <ProviderCard provider={provider} tags={tags} categories={categories} />
                  </div>
                </ScrollReveal>
              );
            })}
          </div>

          {sortedFiltered.length === 0 && (
            <ScrollReveal>
              <div className="text-center py-12">
                <EditableText
                  contentKey="services_empty_state"
                  fallback="🐾 לא נמצאו תוצאות. נסו לשנות את הסינון."
                  as="p"
                  className="text-muted-foreground font-display text-lg"
                />
              </div>
            </ScrollReveal>
          )}
        </div>
      </section>
    </Layout>
  );
};

export default ServicesPage;
