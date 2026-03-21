import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CircleUserRound, MapPin, MessageCircle, BadgeCheck, Sparkles, PawPrint } from "lucide-react";
import type { MarketplaceProvider, ProfessionalTag, ServiceCategory } from "@/lib/marketplaceData";
import { useWishlist } from "@/contexts/WishlistContext";

interface ProviderCardProps {
  provider: MarketplaceProvider;
  tags: ProfessionalTag[];
  categories: ServiceCategory[];
  matchScore?: number;
  matchReasons?: string[];
}

const ProviderCard = ({ provider, tags, categories, matchScore, matchReasons }: ProviderCardProps) => {
  const [coverLoaded, setCoverLoaded] = useState(false);
  const category = categories.find((c) => c.id === provider.categoryId);
  const visibleTagIds = provider.clientTags?.length ? provider.clientTags : provider.tags;
  const providerTags = tags.filter((t) => visibleTagIds.includes(t.id));
  const isFeatured = provider.isFeatured || provider.features?.highlighted_card?.enabled;
  const { isInWishlist, toggleWishlist } = useWishlist();
  const wishlisted = isInWishlist(provider.id);
  const displayContactName = provider.contactName || [provider.firstName, provider.lastName].filter(Boolean).join(" ");

  const handleWishlistClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(provider.id);
  };

  useEffect(() => {
    setCoverLoaded(false);
  }, [provider.coverImage]);

  return (
    <Link to={`/services/${provider.slug}`} className="block h-full">
      <div
        className={`bg-card rounded-xl shadow-sm hover:shadow-md transition-all duration-300 border h-full flex flex-col ${
          isFeatured ? "border-cta border-2 ring-2 ring-cta/20" : "border-border"
        }`}
      >
        {provider.coverImage && (
          <div className="relative h-40 overflow-hidden rounded-t-xl">
            {!coverLoaded && <div className="absolute inset-0 animate-pulse bg-muted" />}
            <img
              src={provider.coverImage}
              alt={provider.name}
              className={`w-full h-full object-cover transition-opacity duration-300 ${coverLoaded ? "opacity-100" : "opacity-0"}`}
              onLoad={() => setCoverLoaded(true)}
              onError={(e) => {
                setCoverLoaded(true);
                (e.target as HTMLImageElement).style.display = "none";
              }}
            />
            {isFeatured && (
              <div className="absolute top-2 right-2 bg-cta text-cta-foreground text-xs font-bold px-2 py-1 rounded-full flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                ?????
              </div>
            )}
            <button
              onClick={handleWishlistClick}
              className={`absolute top-2 left-2 p-2 rounded-full transition-colors ${
                wishlisted ? "bg-accent text-accent-foreground" : "bg-card/80 text-muted-foreground hover:bg-card"
              }`}
              aria-label={wishlisted ? "???? ?????????" : "????? ????????"}
            >
              <PawPrint className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="p-5 flex flex-col flex-1">
          <div className="mb-3 flex items-start justify-between gap-3">
            <div className="flex min-w-0 flex-1 gap-3">
              <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full border border-border bg-muted/40">
                {provider.businessLogo ? (
                  <img src={provider.businessLogo} alt={provider.name} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                    <CircleUserRound className="w-5 h-5" />
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h3 className="font-display font-semibold text-foreground text-lg leading-tight">{provider.name}</h3>
                  {provider.isVerified && <BadgeCheck className="w-5 h-5 text-primary shrink-0" />}
                </div>
                {displayContactName && (
                  <p className="mt-0.5 text-xs text-muted-foreground">{displayContactName}</p>
                )}
                {category && (
                  <span className="inline-block bg-accent/20 text-accent-foreground text-xs font-medium px-2.5 py-1 rounded-full mt-1">
                    {category.name}
                  </span>
                )}
              </div>
            </div>
            {!provider.coverImage && (
              <button
                onClick={handleWishlistClick}
                className={`p-2 rounded-full transition-colors shrink-0 ${
                  wishlisted ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-muted"
                }`}
                aria-label={wishlisted ? "???? ?????????" : "????? ????????"}
              >
                <PawPrint className="w-4 h-4" />
              </button>
            )}
          </div>

          {matchScore !== undefined && (
            <div className="mb-3 bg-accent/10 rounded-lg p-2.5 border border-accent/20">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-display font-semibold text-foreground">????? ???? ???</span>
                <span className="text-sm font-bold text-accent">{matchScore}%</span>
              </div>
              <div className="w-full bg-muted rounded-full h-1.5 mb-2">
                <div className="bg-accent h-1.5 rounded-full transition-all duration-500" style={{ width: `${matchScore}%` }} />
              </div>
              {matchReasons && matchReasons.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {matchReasons.slice(0, 3).map((reason, idx) => (
                    <span key={idx} className="text-[10px] bg-accent/20 text-foreground px-1.5 py-0.5 rounded-full">
                      {reason}
                    </span>
                  ))}
                  {matchReasons.length > 3 && <span className="text-[10px] text-muted-foreground">+{matchReasons.length - 3}</span>}
                </div>
              )}
            </div>
          )}

          <p className="min-h-[48px] text-muted-foreground text-sm leading-relaxed mb-3 line-clamp-2">
            {provider.slogan || provider.shortDescription}
          </p>

          <div className="mb-3 min-h-[32px]">
            {providerTags.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {providerTags.slice(0, 4).map((tag) => (
                  <span key={tag.id} className="bg-secondary/30 text-foreground text-xs px-2 py-0.5 rounded-full">
                    {tag.name}
                  </span>
                ))}
                {providerTags.length > 4 && <span className="text-xs text-muted-foreground">+{providerTags.length - 4}</span>}
              </div>
            )}
          </div>

          <div className="space-y-2 text-sm text-muted-foreground mt-auto">
            {provider.firstMeetingPrice && (
              <div className="flex items-center justify-between gap-2 rounded-lg bg-muted/40 px-3 py-2 text-xs">
                <span className="font-medium text-foreground">????? ??????</span>
                <span className="font-display font-semibold text-accent">{provider.firstMeetingPrice}</span>
              </div>
            )}
            {provider.priceRangeLabel && (
              <div className="flex items-center justify-between gap-2 rounded-lg bg-muted/30 px-3 py-2 text-xs">
                <span>???? ??????</span>
                <span className="font-medium text-foreground">{provider.priceRangeLabel}</span>
              </div>
            )}
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-accent shrink-0" />
              <span>{provider.city}{provider.region ? ` · ${provider.region}` : ""}</span>
            </div>
            {provider.whatsapp && (
              <div className="flex items-center gap-2">
                <MessageCircle className="w-4 h-4 text-accent shrink-0" />
                <span>WhatsApp ????</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
};

export default ProviderCard;
