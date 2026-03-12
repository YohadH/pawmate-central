import { useParams, Link } from "react-router-dom";
import { useState, useEffect } from "react";
import Layout from "@/components/Layout";
import ScrollReveal from "@/components/ScrollReveal";
import ProviderCard from "@/components/ProviderCard";
import { Button } from "@/components/ui/button";
import {
  Phone, MapPin, MessageCircle, BadgeCheck, Star, Sparkles,
  ArrowRight, Eye, MousePointer, ChevronLeft, ChevronRight,
} from "lucide-react";
import {
  getProviderBySlug, getProviders, getCategories, getTags, getFeatures,
  getReviewsByProvider, getProviderStats, trackEvent,
  providerHasFeature,
  type MarketplaceProvider, type ServiceCategory, type ProfessionalTag,
  type PlatformFeature, type ProviderReview,
} from "@/lib/marketplaceData";

const ProviderPage = () => {
  const { slug } = useParams<{ slug: string }>();
  const [provider, setProvider] = useState<MarketplaceProvider | null>(null);
  const [category, setCategory] = useState<ServiceCategory | null>(null);
  const [tags, setTags] = useState<ProfessionalTag[]>([]);
  const [allTags, setAllTags] = useState<ProfessionalTag[]>([]);
  const [allCategories, setAllCategories] = useState<ServiceCategory[]>([]);
  const [features, setFeatures] = useState<PlatformFeature[]>([]);
  const [reviews, setReviews] = useState<ProviderReview[]>([]);
  const [stats, setStats] = useState({ views: 0, phoneClicks: 0, whatsappClicks: 0 });
  const [related, setRelated] = useState<MarketplaceProvider[]>([]);
  const [recommended, setRecommended] = useState<MarketplaceProvider[]>([]);
  const [loading, setLoading] = useState(true);
  const [galleryIdx, setGalleryIdx] = useState(0);

  useEffect(() => {
    if (!slug) return;
    (async () => {
      setLoading(true);
      const [p, cats, t, f] = await Promise.all([
        getProviderBySlug(slug),
        getCategories(),
        getTags(),
        getFeatures(),
      ]);

      if (!p) { setLoading(false); return; }

      setProvider(p);
      setAllCategories(cats);
      setAllTags(t);
      setFeatures(f);
      setCategory(cats.find((c) => c.id === p.categoryId) || null);
      setTags(t.filter((tag) => p.tags.includes(tag.id)));

      // Track view
      await trackEvent(p.id, "view");

      // Load reviews if feature enabled
      if (providerHasFeature(p, "reviews")) {
        const r = await getReviewsByProvider(p.id);
        setReviews(r);
      }

      // Stats if feature enabled
      if (providerHasFeature(p, "profile_analytics")) {
        const s = await getProviderStats(p.id);
        setStats(s);
      }

      // Related providers
      const allProviders = await getProviders();
      const rel = allProviders
        .filter((pr) => pr.id !== p.id && pr.isPublished && pr.categoryId === p.categoryId)
        .slice(0, 3);
      setRelated(rel);

      // Recommended in city
      const rec = allProviders
        .filter((pr) => pr.id !== p.id && pr.isPublished && pr.isRecommendedInCity && pr.city === p.city)
        .slice(0, 3);
      setRecommended(rec);

      setLoading(false);
    })();
  }, [slug]);

  if (loading) {
    return (
      <Layout>
        <div className="section-padding">
          <div className="container-main text-center py-20">
            <div className="animate-pulse space-y-4">
              <div className="h-8 bg-muted rounded w-1/3 mx-auto" />
              <div className="h-4 bg-muted rounded w-1/2 mx-auto" />
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  if (!provider) {
    return (
      <Layout>
        <div className="section-padding">
          <div className="container-main text-center py-20">
            <h1 className="font-display font-bold text-3xl text-foreground mb-4">הדף לא נמצא 🐾</h1>
            <p className="text-muted-foreground mb-6">נותן השירות שחיפשתם לא קיים.</p>
            <Link to="/services">
              <Button variant="cta">חזרה למדריך השירותים</Button>
            </Link>
          </div>
        </div>
      </Layout>
    );
  }

  const hasGallery = provider.galleryImages.length > 0;
  const hasExtendedGallery = providerHasFeature(provider, "extended_gallery") && hasGallery;
  const hasVideo = providerHasFeature(provider, "video_embed") && (provider.instagramEmbed || provider.youtubeEmbed);
  const hasReviews = providerHasFeature(provider, "reviews") && reviews.length > 0;
  const hasAdditionalServices = providerHasFeature(provider, "additional_services") && provider.serviceTypes.length > 0;
  const hasAnalytics = providerHasFeature(provider, "profile_analytics");

  const handlePhoneClick = () => { trackEvent(provider.id, "phone_click"); };
  const handleWhatsappClick = () => { trackEvent(provider.id, "whatsapp_click"); };

  const allImages = provider.coverImage ? [provider.coverImage, ...provider.galleryImages] : provider.galleryImages;

  return (
    <Layout>
      {/* Hero */}
      <section className="bg-card border-b border-border">
        <div className="container-main section-padding">
          <ScrollReveal>
            <Link to="/services" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6">
              <ArrowRight className="w-4 h-4" />
              חזרה למדריך השירותים
            </Link>
          </ScrollReveal>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Info */}
            <div className="lg:col-span-2">
              <ScrollReveal>
                <div className="flex items-start gap-3 mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <h1 className="font-display font-bold text-3xl text-foreground">{provider.name}</h1>
                      {provider.isVerified && <BadgeCheck className="w-6 h-6 text-blue-500" />}
                      {provider.isFeatured && (
                        <span className="bg-cta text-cta-foreground text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1">
                          <Sparkles className="w-3 h-3" />
                          מומלץ
                        </span>
                      )}
                    </div>
                    {category && (
                      <span className="inline-block bg-accent/20 text-accent-foreground text-sm font-medium px-3 py-1 rounded-full">
                        {category.name}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-accent" />
                    {provider.city}{provider.region ? ` · ${provider.region}` : ""}
                  </span>
                </div>

                {/* Tags */}
                {tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-6">
                    {tags.map((tag) => (
                      <span key={tag.id} className="bg-secondary/30 text-foreground text-sm px-3 py-1 rounded-full">
                        {tag.name}
                      </span>
                    ))}
                  </div>
                )}

                <p className="text-foreground leading-relaxed">{provider.fullDescription}</p>
              </ScrollReveal>
            </div>

            {/* Contact Card */}
            <div className="lg:col-span-1">
              <ScrollReveal delay={0.1}>
                <div className="bg-background rounded-xl border border-border p-6 space-y-4 sticky top-20">
                  <h3 className="font-display font-semibold text-foreground text-lg">יצירת קשר</h3>
                  <a
                    href={`tel:${provider.phone}`}
                    onClick={handlePhoneClick}
                    className="flex items-center justify-center gap-2 w-full bg-primary text-primary-foreground rounded-lg py-3 font-medium hover:opacity-90 transition-opacity"
                  >
                    <Phone className="w-5 h-5" />
                    {provider.phone}
                  </a>
                  {provider.whatsapp && (
                    <a
                      href={`https://wa.me/${provider.whatsapp}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={handleWhatsappClick}
                      className="flex items-center justify-center gap-2 w-full bg-green-600 text-white rounded-lg py-3 font-medium hover:bg-green-700 transition-colors"
                    >
                      <MessageCircle className="w-5 h-5" />
                      שלחו הודעת WhatsApp
                    </a>
                  )}

                  {/* Analytics (if enabled) */}
                  {hasAnalytics && (
                    <div className="pt-4 border-t border-border space-y-2">
                      <h4 className="text-sm font-medium text-muted-foreground">📊 סטטיסטיקות</h4>
                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="bg-card rounded-lg p-2">
                          <Eye className="w-4 h-4 text-accent mx-auto mb-1" />
                          <p className="font-bold text-foreground text-sm">{stats.views}</p>
                          <p className="text-xs text-muted-foreground">צפיות</p>
                        </div>
                        <div className="bg-card rounded-lg p-2">
                          <Phone className="w-4 h-4 text-accent mx-auto mb-1" />
                          <p className="font-bold text-foreground text-sm">{stats.phoneClicks}</p>
                          <p className="text-xs text-muted-foreground">שיחות</p>
                        </div>
                        <div className="bg-card rounded-lg p-2">
                          <MessageCircle className="w-4 h-4 text-green-600 mx-auto mb-1" />
                          <p className="font-bold text-foreground text-sm">{stats.whatsappClicks}</p>
                          <p className="text-xs text-muted-foreground">WhatsApp</p>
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

      {/* Gallery */}
      {allImages.length > 0 && (
        <section className="section-padding">
          <div className="container-main">
            <ScrollReveal>
              <h2 className="font-display font-bold text-2xl text-foreground mb-6">📸 גלריה</h2>
              <div className="relative">
                <div className="overflow-hidden rounded-xl">
                  <img
                    src={allImages[galleryIdx]}
                    alt={`${provider.name} - תמונה ${galleryIdx + 1}`}
                    className="w-full h-64 sm:h-96 object-cover"
                    onError={(e) => { (e.target as HTMLImageElement).src = "/placeholder.svg"; }}
                  />
                </div>
                {allImages.length > 1 && (
                  <div className="flex justify-center gap-2 mt-4">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setGalleryIdx((i) => (i > 0 ? i - 1 : allImages.length - 1))}
                    >
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                    <span className="text-sm text-muted-foreground self-center">
                      {galleryIdx + 1} / {allImages.length}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setGalleryIdx((i) => (i < allImages.length - 1 ? i + 1 : 0))}
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </Button>
                  </div>
                )}
              </div>
              {hasExtendedGallery && provider.galleryImages.length > 1 && (
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 mt-4">
                  {allImages.map((img, idx) => (
                    <button
                      key={idx}
                      onClick={() => setGalleryIdx(idx)}
                      className={`rounded-lg overflow-hidden border-2 transition-all ${
                        idx === galleryIdx ? "border-accent" : "border-transparent"
                      }`}
                    >
                      <img
                        src={img}
                        alt=""
                        className="w-full h-16 object-cover"
                        onError={(e) => { (e.target as HTMLImageElement).src = "/placeholder.svg"; }}
                      />
                    </button>
                  ))}
                </div>
              )}
            </ScrollReveal>
          </div>
        </section>
      )}

      {/* Additional Services */}
      {hasAdditionalServices && (
        <section className="section-padding bg-card/50">
          <div className="container-main">
            <ScrollReveal>
              <h2 className="font-display font-bold text-2xl text-foreground mb-6">🛠️ שירותים</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {provider.serviceTypes.map((service, idx) => (
                  <div
                    key={idx}
                    className="bg-card rounded-xl border border-border p-4 text-center"
                  >
                    <p className="font-display font-medium text-foreground">{service}</p>
                  </div>
                ))}
              </div>
            </ScrollReveal>
          </div>
        </section>
      )}

      {/* Video Embed */}
      {hasVideo && (
        <section className="section-padding">
          <div className="container-main">
            <ScrollReveal>
              <h2 className="font-display font-bold text-2xl text-foreground mb-6">🎥 סרטון</h2>
              {provider.youtubeEmbed && (
                <div className="rounded-xl overflow-hidden aspect-video">
                  <iframe
                    src={provider.youtubeEmbed}
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    title="YouTube video"
                  />
                </div>
              )}
              {provider.instagramEmbed && !provider.youtubeEmbed && (
                <div className="rounded-xl overflow-hidden bg-card border border-border p-4 text-center">
                  <p className="text-muted-foreground text-sm mb-2">סרטון Instagram</p>
                  <a
                    href={provider.instagramEmbed}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-accent hover:underline font-medium"
                  >
                    צפו בסרטון באינסטגרם →
                  </a>
                </div>
              )}
            </ScrollReveal>
          </div>
        </section>
      )}

      {/* Reviews */}
      {hasReviews && (
        <section className="section-padding bg-card/50">
          <div className="container-main">
            <ScrollReveal>
              <h2 className="font-display font-bold text-2xl text-foreground mb-6">⭐ ביקורות</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {reviews.map((review) => (
                  <div key={review.id} className="bg-card rounded-xl border border-border p-5">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="flex">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`w-4 h-4 ${
                              i < review.rating ? "text-cta fill-cta" : "text-muted-foreground"
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-xs text-muted-foreground">{review.date}</span>
                    </div>
                    <p className="text-foreground text-sm leading-relaxed mb-2">{review.text}</p>
                    <p className="text-sm font-medium text-muted-foreground">— {review.reviewerName}</p>
                  </div>
                ))}
              </div>
            </ScrollReveal>
          </div>
        </section>
      )}

      {/* Recommended in your city */}
      {recommended.length > 0 && (
        <section className="section-padding">
          <div className="container-main">
            <ScrollReveal>
              <h2 className="font-display font-bold text-2xl text-foreground mb-2">
                🏙️ מומלצים ב{provider.city}
              </h2>
              <p className="text-muted-foreground text-sm mb-6">נותני שירות נוספים מומלצים באזורך</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {recommended.map((rec) => (
                  <ProviderCard key={rec.id} provider={rec} tags={allTags} categories={allCategories} />
                ))}
              </div>
            </ScrollReveal>
          </div>
        </section>
      )}

      {/* Related providers */}
      {related.length > 0 && recommended.length === 0 && (
        <section className="section-padding">
          <div className="container-main">
            <ScrollReveal>
              <h2 className="font-display font-bold text-2xl text-foreground mb-6">🐾 נותני שירות דומים</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {related.map((rel) => (
                  <ProviderCard key={rel.id} provider={rel} tags={allTags} categories={allCategories} />
                ))}
              </div>
            </ScrollReveal>
          </div>
        </section>
      )}

      {/* Mobile sticky CTA */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-card border-t border-border p-3 flex gap-2">
        <a
          href={`tel:${provider.phone}`}
          onClick={handlePhoneClick}
          className="flex-1 flex items-center justify-center gap-2 bg-primary text-primary-foreground rounded-lg py-3 font-medium"
        >
          <Phone className="w-5 h-5" />
          התקשרו
        </a>
        {provider.whatsapp && (
          <a
            href={`https://wa.me/${provider.whatsapp}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleWhatsappClick}
            className="flex-1 flex items-center justify-center gap-2 bg-green-600 text-white rounded-lg py-3 font-medium"
          >
            <MessageCircle className="w-5 h-5" />
            WhatsApp
          </a>
        )}
      </div>

      {/* Spacer for mobile CTA */}
      <div className="lg:hidden h-16" />
    </Layout>
  );
};

export default ProviderPage;
