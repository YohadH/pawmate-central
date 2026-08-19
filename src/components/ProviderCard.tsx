import { useEffect, useMemo, useState, type MouseEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowUpLeft, BadgeCheck, CircleUserRound, GraduationCap, HelpCircle, MapPin, PawPrint, Sparkles } from "lucide-react";

import type { MarketplaceProvider, ProfessionalTag, ServiceCategory } from "@/lib/marketplaceData";
import {
  getProviderLearningInstitution,
  getProviderPersonalSentence,
  getProviderTags,
  getSpecialtyLabel,
  providerMainCategoryContentKey,
  resolveProviderMainCategory,
} from "@/lib/providerPresentation";
import { useCMS } from "@/contexts/CMSContext";
import { useWishlist } from "@/contexts/WishlistContext";

interface ProviderCardProps {
  provider: MarketplaceProvider;
  tags: ProfessionalTag[];
  categories: ServiceCategory[];
  matchScore?: number;
  matchReasons?: string[];
}

const ProviderCard = ({ provider, tags, categories, matchScore, matchReasons }: ProviderCardProps) => {
  const { getContent } = useCMS();
  const [imageLoaded, setImageLoaded] = useState(false);
  const category = categories.find((current) => current.id === provider.categoryId);
  const providerTags = useMemo(() => getProviderTags(provider, tags), [provider, tags]);
  const mainCategory = useMemo(
    () => resolveProviderMainCategory(provider, category, tags),
    [category, provider, tags],
  );
  const mainCategoryLabel = getContent(providerMainCategoryContentKey(mainCategory.id), mainCategory.label);
  const personalSentence = getProviderPersonalSentence(provider, mainCategory, providerTags);
  const learningInstitution = getProviderLearningInstitution(provider);
  const isFeatured = provider.isFeatured || provider.features?.highlighted_card?.enabled;
  const isUnclaimed = provider.claimStatus === "unclaimed";
  const { isInWishlist, toggleWishlist } = useWishlist();
  const wishlisted = isInWishlist(provider.id);
  const showPublicProfileImage = provider.featureAccess?.showPublicProfileImage !== false;
  const cardImage = (showPublicProfileImage && provider.profileImage) || provider.coverImage || provider.businessLogo || "";

  const handleWishlistClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    toggleWishlist(provider.id);
  };

  useEffect(() => {
    setImageLoaded(false);
  }, [cardImage]);

  return (
    <article
      className={`group relative flex h-full flex-col rounded-2xl border bg-card p-3 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg ${
        isFeatured ? "border-cta/60 ring-2 ring-cta/15" : "border-border"
      }`}
      dir="rtl"
    >
      <Link to={`/services/${provider.slug}`} className="flex h-full flex-col rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
        <div className="relative overflow-hidden rounded-xl bg-muted">
          <div className="aspect-[4/3] w-full">
            {cardImage ? (
              <>
                {!imageLoaded && <div className="absolute inset-0 animate-pulse bg-muted" />}
                <img
                  src={cardImage}
                  alt={provider.name}
                  className={`h-full w-full object-cover transition duration-500 group-hover:scale-[1.03] ${
                    imageLoaded ? "opacity-100" : "opacity-0"
                  }`}
                  onLoad={() => setImageLoaded(true)}
                  onError={(event) => {
                    setImageLoaded(true);
                    (event.target as HTMLImageElement).style.display = "none";
                  }}
                />
              </>
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-muted via-card to-secondary/60 text-muted-foreground">
                <CircleUserRound className="h-14 w-14" />
              </div>
            )}
          </div>

          {isFeatured && (
            <div className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-cta px-3 py-1.5 text-xs font-semibold text-cta-foreground shadow-sm">
              <Sparkles className="h-3.5 w-3.5" />
              {getContent("services_card_featured_label", "נבחר בקפידה")}
            </div>
          )}
        </div>

        <div className="flex flex-1 flex-col px-2 pb-2 pt-5">
          <div className="mb-3 space-y-2">
            <div className="flex items-start justify-between gap-3">
              <h3 className="min-w-0 font-display text-xl font-semibold leading-tight text-foreground" dir="auto">
                {provider.name}
              </h3>
              {provider.isVerified && <BadgeCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-label="נותן שירות מאומת" />}
            </div>
            <p className="text-sm font-medium text-primary">{mainCategoryLabel}</p>
            {isUnclaimed && (
              <span
                className="inline-flex items-center gap-1 rounded-full border border-amber-300/70 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700"
                aria-label={getContent("services_card_unclaimed_label", "עסק לא מאומת — טרם נתבע")}
              >
                <HelpCircle className="h-3 w-3" />
                {getContent("services_card_unclaimed_label", "טרם נתבע")}
              </span>
            )}
          </div>

          {matchScore !== undefined && (
            <div className="mb-4 rounded-xl border border-accent/25 bg-accent/10 p-3">
              <div className="mb-2 flex items-center justify-between gap-3">
                <span className="text-xs font-semibold text-foreground">{getContent("services_match_label", "התאמה אפשרית")}</span>
                <span className="text-sm font-bold text-primary">{matchScore}%</span>
              </div>
              <div className="mb-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-accent transition-all duration-500" style={{ width: `${matchScore}%` }} />
              </div>
              {matchReasons && matchReasons.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {matchReasons.slice(0, 3).map((reason) => (
                    <span key={reason} className="rounded-full bg-card/80 px-2 py-0.5 text-[10px] font-medium text-foreground">
                      {reason}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          <p className="mb-4 min-h-[72px] text-[15px] leading-7 text-muted-foreground" dir="auto">
            {personalSentence}
          </p>

          {providerTags.length > 0 && (
            <div className="mb-4 flex flex-wrap gap-2">
              {providerTags.slice(0, 4).map((tag) => (
                <span key={tag.id} className="rounded-full border border-border bg-secondary/45 px-3 py-1 text-xs font-medium text-foreground">
                  {getSpecialtyLabel(tag)}
                </span>
              ))}
              {providerTags.length > 4 && (
                <span className="rounded-full px-2.5 py-1 text-xs font-medium text-muted-foreground">+{providerTags.length - 4}</span>
              )}
            </div>
          )}

          {learningInstitution && (
            <p className="mb-4 inline-flex items-center gap-1.5 text-xs text-muted-foreground" dir="auto">
              <GraduationCap className="h-3.5 w-3.5 text-primary" />
              {getContent("services_card_studied_at", "למד/ה ב:")} {learningInstitution}
            </p>
          )}

          <div className="mt-auto flex flex-col gap-4 border-t border-border/70 pt-4">
            {(provider.city || provider.region) && (
              <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground" dir="auto">
                <MapPin className="h-3.5 w-3.5 text-primary/70" />
                {[provider.city, provider.region].filter(Boolean).join(" · ")}
              </p>
            )}
            <span className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--button-type-1-border)] bg-[var(--button-type-1-bg)] px-4 py-3 text-sm font-semibold text-[var(--button-type-1-text)] shadow-sm transition-colors group-hover:bg-[var(--button-type-1-hover)]">
              {getContent("services_card_cta", "להכיר מקרוב")}
              <ArrowUpLeft className="h-4 w-4" />
            </span>
          </div>
        </div>
      </Link>

      <button
        onClick={handleWishlistClick}
        className={`absolute left-6 top-6 z-10 rounded-full p-2.5 shadow-sm backdrop-blur transition-colors ${
          wishlisted ? "bg-accent text-accent-foreground" : "bg-card/90 text-muted-foreground hover:bg-card hover:text-foreground"
        }`}
        aria-label={wishlisted ? "הסרה ממועדפים" : "הוספה למועדפים"}
      >
        <PawPrint className="h-4 w-4" />
      </button>
    </article>
  );
};

export default ProviderCard;
