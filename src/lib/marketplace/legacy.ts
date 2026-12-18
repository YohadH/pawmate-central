/**
 * Marketplace Data Layer
 * Manages providers, features, tags, categories, reviews, dog profiles, analytics.
 * Uses localStorage via contentStore.
 */

import { contentStore } from "../contentStore";
import { getAuthenticatedUserId, isSupabaseConfigured, supabase, type Json, type Database } from "../supabase";
import { logger } from "../logger";

// Pre-migration fallback shape for analytics_events: the live DB may predate the
// required `visitor_key` column, so the fallback insert deliberately omits it.
// Cast (via `unknown`) to the current Insert type to represent that legacy-schema
// shape without weakening the generated type for the primary insert path.
type AnalyticsEventInsert = Database["public"]["Tables"]["analytics_events"]["Insert"];

/**
 * Boundary helper for the four provider columns typed `Json` in the DB schema
 * (pricing_options, features, embedded_videos, feature_access). The app models
 * these with richer named shapes (ProviderPricingOption[], ProviderEmbeddedVideo[],
 * Record<string, ProviderFeatureAssignment>, Record<string, any>) that carry `any`
 * members and no index signature, so TS cannot structurally prove them assignable
 * to `Json` even though every value here is plain JSON-serializable data at runtime.
 * This single, explicit boundary conversion keeps the write sites honest without
 * disabling type checking (no `as any` / `@ts-ignore`).
 */
const toJson = (value: unknown): Json => value as Json;

// ═══════════════════════════════════════════
// TYPE DEFINITIONS
// ═══════════════════════════════════════════

export interface PlatformFeature {
  id: string;
  name: string;
  slug: string;
  description: string;
  inputType: "toggle" | "text" | "number" | "url" | "gallery";
  includedInBase: boolean;
  isActive: boolean;
  order: number;
}

export interface ProfessionalTag {
  id: string;
  name: string;
  slug: string;
}

export interface BehaviorTag {
  id: string;
  name: string;
  slug: string;
}

export interface ServiceCategory {
  id: string;
  name: string;
  slug: string;
  searchMode: "city" | "region" | "both";
  parentType?: string;
  isActive: boolean;
  order: number;
}

export interface ProviderReview {
  id: string;
  providerId: string;
  reviewerName: string;
  rating: number;
  text: string;
  date: string;
  published: boolean;
}

export interface AnalyticsEvent {
  id: string;
  providerId: string;
  type: "view" | "phone_click" | "whatsapp_click";
  timestamp: string;
  visitorKey?: string;
  // PAW-WA-HANDOFF / PAW-REVEAL-TRACK: optional demand context captured at click time.
  category?: string;
  city?: string;
}

export interface ProviderFeatureAssignment {
  featureId: string;
  enabled: boolean;
  value?: any;
}

export interface ProviderPricingOption {
  label: string;
  price: string;
  details?: string;
}

export interface ProviderEmbeddedVideo {
  url: string;
  title?: string;
  platform?: "instagram" | "youtube" | "iframe";
}

export interface MarketplaceProvider {
  id: string;
  slug: string;
  name: string;
  businessLogo?: string;
  profileImage?: string;
  contactName?: string;
  firstName?: string;
  lastName?: string;
  slogan?: string;
  categoryId: string;
  city: string;
  region: string;
  shortDescription: string;
  fullDescription: string;
  phone: string;
  whatsapp?: string;
  firstMeetingPrice?: string;
  priceRangeLabel?: string;
  pricingOptions?: ProviderPricingOption[];
  coverImage?: string;
  galleryImages: string[];
  tags: string[];
  clientTags?: string[];
  serviceTypes: string[];
  features: Record<string, ProviderFeatureAssignment>;
  embeddedVideos?: ProviderEmbeddedVideo[];
  featureAccess?: Record<string, any>;
  planKey?: string;
  pilotFreeUntil?: string;
  hideAvailability?: boolean;
  isVerified: boolean;
  isFeatured: boolean;
  isRecommendedInCity: boolean;
  isPublished: boolean;
  instagramEmbed?: string;
  youtubeEmbed?: string;
  recommendedOrder?: number;
  createdAt: string;
  // Matching: what this provider accepts
  accepts_dog_sizes?: ("small" | "medium" | "large" | "giant")[];
  accepts_energy_levels?: ("low" | "medium" | "high" | "very_high")[];
  accepts_reactivity_levels?: ("calm" | "mild" | "moderate" | "high")[];
  accepts_aggression?: boolean;
  accepts_puppies?: boolean;
  accepts_unneutered?: boolean;
  accepts_anxious_dogs?: boolean;
  avoids_dog_types?: string[];   // free text, e.g. "not suitable for very large dogs"
  // PAW-CLAIM-MODEL: ownership / provenance. Defaults to 'unclaimed' for rows
  // seeded from public data (Google Places); onboarded providers are 'claimed'.
  claimStatus?: "unclaimed" | "pending" | "claimed";
  source?: string;          // e.g. 'google_places', 'manual', 'onboarding'
  sourceRef?: string;       // external reference (e.g. Google Places place_id)
  claimedAt?: string;       // ISO timestamp ownership was confirmed
  // PAW-SEC-CLAIM-TOKEN-LEAK — SECURITY: these two are WRITE-ONLY from the client.
  // The write-paths (addProvider/saveProviders/updateProvider) may SET them (e.g.
  // an admin/seed issuing a claim token), but the public read-path deliberately
  // NEVER surfaces them: getProviders()/addProvider() select a public-safe column
  // allowlist that excludes claim_token/claimed_by, and mapProviderRow never maps
  // them. A reader of a MarketplaceProvider must treat these as always-undefined.
  // Anything that legitimately needs to READ the token (a future token-verified
  // claim-confirmation flow) must query it server-side with the service-role key.
  claimedBy?: string;       // profile/user id that verified ownership (write-only)
  claimToken?: string;      // one-time verification token (write-only; never read on client)
}

// PAW-CLAIM-MODEL: a "this is my business — claim it" request. Verification
// backend (approve/reject) is out of scope for the capture task; status starts
// 'pending'.
export interface ProviderClaim {
  id: string;
  providerId: string;
  providerSlug?: string;
  claimantName: string;
  contactEmail?: string;
  contactPhone?: string;
  verificationMethod: string;
  message?: string;
  status: "pending" | "approved" | "rejected";
  createdAt?: string;
}

export interface MatchResult {
  provider_id: string;
  dog_profile_id: string;
  score: number;
  reasons: string[];
  warnings: string[];
  recommended_next_action?: string;
}

export interface DogProfile {
  id: string;
  dogName: string;
  breed: string;
  mixedOrUnknown?: boolean;
  age: string;
  size: "small" | "medium" | "large" | "giant";
  weight?: number;
  city?: string;
  region?: string;
  ownerName?: string;
  createdAt: string;
  // Extended matching fields (from PRODUCT-SPEC.md)
  energy_level?: "low" | "medium" | "high" | "very_high";
  sleep_place?: "bed" | "owners_bed" | "crate" | "garden" | "no_fixed";
  stranger_behavior?: ("jumps" | "runs" | "barks" | "bites")[];
  dog_behavior?: ("friendly" | "selective" | "barks" | "pulls" | "runs" | "aggressive" | "unknown")[];
  sensitivities?: ("touch" | "allergies" | "meds_difficulty" | "none")[];
  main_problem?: "escapes" | "no_touch" | "destroys" | "barks" | "pulls" | "anxiety" | "dog_conflict" | "people_conflict" | "other";
  neutered_spayed?: boolean;
  // Derived from the walker-category wizard reactivity Y/N answers
  // (reactiveToDogs / reactiveToPeople / reactiveToVehicles). Any "yes" → "high",
  // otherwise → "low". The match engine cross-checks this against
  // provider.accepts_reactivity_levels to disqualify or warn.
  reactivity_level?: "low" | "moderate" | "high";
  notes?: string;
  // Legacy field (keep for backwards compatibility)
  behaviorIssues?: string[];
}

// ═══════════════════════════════════════════
// STORAGE KEYS
// ═══════════════════════════════════════════

const KEYS = {
  providers: "mp_providers",
  features: "mp_features",
  tags: "mp_tags",
  behaviorTags: "mp_behavior_tags",
  categories: "mp_categories",
  reviews: "mp_reviews",
  analytics: "mp_analytics",
  dogProfiles: "mp_dog_profiles",
  claims: "mp_provider_claims",
};

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// PAW-CLAIM-MODEL — SECURITY: identifiers/tokens that gate ownership must be
// cryptographically unguessable (never Date.now()+Math.random(), which is
// predictable/sequential). Uses crypto.randomUUID() when available (all target
// browsers + Node 19+), with a getRandomValues()-based UUIDv4 fallback. There is
// NO Math.random() path here on purpose.
function secureUuid(): string {
  const c: Crypto | undefined =
    typeof globalThis !== "undefined" ? (globalThis.crypto as Crypto | undefined) : undefined;
  if (c && typeof c.randomUUID === "function") {
    return c.randomUUID();
  }
  if (c && typeof c.getRandomValues === "function") {
    const bytes = new Uint8Array(16);
    c.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 0x0f) | 0x40; // version 4
    bytes[8] = (bytes[8] & 0x3f) | 0x80; // variant 10
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0"));
    return `${hex.slice(0, 4).join("")}-${hex.slice(4, 6).join("")}-${hex
      .slice(6, 8)
      .join("")}-${hex.slice(8, 10).join("")}-${hex.slice(10, 16).join("")}`;
  }
  // Last-resort: no Web Crypto at all (should never happen in a browser or modern
  // Node). Throw rather than silently fall back to a guessable token — a weak
  // ownership token is worse than a hard failure the caller must handle.
  throw new Error("secureUuid: Web Crypto API unavailable — cannot mint an unguessable token");
}

/**
 * Mint a single-use, cryptographically-unguessable claim verification token.
 * The unclaimed→pending→claimed transition on a provider may ONLY be advanced by
 * the token holder via a token-verified server/admin path (RLS on
 * marketplace_providers restricts UPDATE to admins). This helper exists so any
 * such path (seed/admin/future verify endpoint) uses an unguessable token and
 * never a predictable id. Single-use is enforced by clearing claim_token when a
 * claim is confirmed (claimed_at set) — a stored null token can never re-verify.
 */
export function generateClaimToken(): string {
  return secureUuid();
}

function slugify(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^\w\u0590-\u05FF\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

// ═══════════════════════════════════════════
// DEFAULT DATA
// ═══════════════════════════════════════════

const defaultFeatures: PlatformFeature[] = [
  { id: "reviews", name: "ביקורות", slug: "reviews", description: "הצגת ביקורות לקוחות בפרופיל", inputType: "toggle", includedInBase: true, isActive: true, order: 1 },
  { id: "extended_gallery", name: "גלריה מורחבת", slug: "extended-gallery", description: "גלריית תמונות מורחבת (עד 20 תמונות)", inputType: "toggle", includedInBase: false, isActive: true, order: 2 },
  { id: "video_embed", name: "סרטון מוטמע", slug: "video-embed", description: "הטמעת סרטון מ-Instagram או YouTube", inputType: "toggle", includedInBase: false, isActive: true, order: 3 },
  { id: "verified_badge", name: "תג מאומת", slug: "verified-badge", description: "תג אימות ירוק בפרופיל ובכרטיס", inputType: "toggle", includedInBase: false, isActive: true, order: 4 },
  { id: "highlighted_card", name: "כרטיס מודגש", slug: "highlighted-card", description: "כרטיס בולט במדריך השירותים", inputType: "toggle", includedInBase: false, isActive: true, order: 5 },
  { id: "recommended_city", name: "מומלץ בעיר שלך", slug: "recommended-city", description: "הופעה בסקציית 'מומלצים בעיר שלך'", inputType: "toggle", includedInBase: false, isActive: true, order: 6 },
  { id: "profile_analytics", name: "סטטיסטיקות פרופיל", slug: "profile-analytics", description: "דשבורד צפיות ולחיצות", inputType: "toggle", includedInBase: false, isActive: true, order: 7 },
  { id: "additional_services", name: "שירותים נוספים", slug: "additional-services", description: "הצגת שירותים נוספים מעבר לבסיסי", inputType: "toggle", includedInBase: false, isActive: true, order: 8 },
];

const defaultCategories: ServiceCategory[] = [
  { id: "training", name: "אילוף וחינוך", slug: "training", searchMode: "region", isActive: true, order: 1 },
  { id: "boarding", name: "פנסיון ובית יום", slug: "boarding", searchMode: "region", isActive: true, order: 2 },
  { id: "health-rehab", name: "בריאות ושיקום", slug: "health-rehab", searchMode: "city", isActive: true, order: 3 },
  { id: "sport", name: "ספורט ופעילות", slug: "sport", searchMode: "region", isActive: true, order: 4 },
  { id: "grooming", name: "טיפוח ויופי", slug: "grooming", searchMode: "city", isActive: true, order: 5 },
  { id: "exhibitions", name: "תחרויות ותצוגות", slug: "exhibitions", searchMode: "region", isActive: true, order: 6 },
  { id: "walker", name: "טיולון", slug: "walker", searchMode: "city", isActive: true, order: 7 },
  { id: "pet-sitter", name: "מטפל ביתי (פט סיטר)", slug: "pet-sitter", searchMode: "city", isActive: true, order: 8 },
];

const defaultTags: ProfessionalTag[] = [
  { id: "puppies", name: "גורים", slug: "puppies" },
  { id: "dangerous", name: "כלבים מסוכנים", slug: "dangerous" },
  { id: "positive", name: "אילוף חיובי", slug: "positive" },
  { id: "home_boarding", name: "פנסיון ביתי", slug: "home-boarding" },
  { id: "rehabilitation", name: "שיקום", slug: "rehabilitation" },
  { id: "anxious", name: "כלבים חרדתיים", slug: "anxious" },
  { id: "senior", name: "כלבים מבוגרים", slug: "senior" },
  { id: "large_breeds", name: "גזעים גדולים", slug: "large-breeds" },
  { id: "small_breeds", name: "גזעים קטנים", slug: "small-breeds" },
  { id: "grooming_anxious", name: "טיפוח לכלבים חרדתיים", slug: "grooming-anxious" },
];

const defaultBehaviorTags: BehaviorTag[] = [
  { id: "separation_anxiety", name: "חרדת נטישה", slug: "separation-anxiety" },
  { id: "aggression", name: "תוקפנות", slug: "aggression" },
  { id: "leash_pulling", name: "משיכה ברצועה", slug: "leash-pulling" },
  { id: "reactivity", name: "ריאקטיביות", slug: "reactivity" },
  { id: "barking", name: "נביחות", slug: "barking" },
  { id: "fearfulness", name: "פחדנות", slug: "fearfulness" },
  { id: "puppy_training", name: "אילוף גורים", slug: "puppy-training" },
];

// PAW-REMOVE-FAKES — OWNER DECISION 2026-08-18: NO FAKE PROVIDERS, ever.
// This array WAS a synthetic demo seed (דני המאלף / פנסיון גן עדן / ד״ר שרה
// וטרינרית / מיכל הדוג ווקרית / ספא לכלבים - ברבי / בית הכלב - מוסד לימודי /
// Active Paws / אליט / נועה) that had NO source of truth — fabricated names,
// phones and businesses. It is deliberately EMPTY now: every provider must trace
// to a real business with a source reference (see PAW-CLAIM-MODEL: source /
// source_ref). This array is only the localStorage fallback used when Supabase is
// NOT configured (local dev with no .env). An empty fallback is correct — showing
// invented placeholders is not. Real providers come from the Supabase table,
// seeded via scripts/seed-real-providers.mjs from an audited, sourced list.
// SEED POLICY: do NOT add hardcoded provider objects here. If you need local dev
// data, run the sourced seed against a local Supabase, or add rows carrying a real
// `source`/`sourceRef`.
const defaultProviders: MarketplaceProvider[] = [];

// PAW-REMOVE-FAKES: reviews for the removed demo providers were also synthetic.
// Emptied for the same reason — no real reviewer, no real provider to attach to.
const defaultReviews: ProviderReview[] = [];

// ═══════════════════════════════════════════
// GENERIC CRUD HELPERS
// ═══════════════════════════════════════════

async function getCollection<T>(key: string, defaults: T[]): Promise<T[]> {
  const stored = await contentStore.get<T[]>(key);
  return stored || defaults;
}

async function saveCollection<T>(key: string, items: T[]): Promise<void> {
  await contentStore.set(key, items);
}

function mapFeatureRow(row: {
  id: string;
  name: string;
  slug: string;
  description: string;
  input_type: PlatformFeature["inputType"];
  included_in_base: boolean;
  is_active: boolean;
  display_order: number;
}): PlatformFeature {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    inputType: row.input_type,
    includedInBase: row.included_in_base,
    isActive: row.is_active,
    order: row.display_order,
  };
}

function mapTagRow(row: { id: string; name: string; slug: string }): ProfessionalTag {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
  };
}

function mapBehaviorTagRow(row: { id: string; name: string; slug: string }): BehaviorTag {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
  };
}

function mapCategoryRow(row: {
  id: string;
  name: string;
  slug: string;
  search_mode: ServiceCategory["searchMode"];
  parent_type: string | null;
  is_active: boolean;
  display_order: number;
}): ServiceCategory {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    searchMode: row.search_mode,
    parentType: row.parent_type ?? undefined,
    isActive: row.is_active,
    order: row.display_order,
  };
}

// The public-safe provider row shape as SELECTed via PUBLIC_PROVIDER_COLUMNS.
// PUBLIC_PROVIDER_COLUMNS is a runtime-joined string, so postgrest-js cannot infer
// the result shape from it at compile time (it yields GenericStringError). We name
// the shape here and hand it to `.overrideTypes<PublicProviderReadRow[]>()` at each
// dynamic-select call site so the result is correctly typed without any suppression.
export type PublicProviderReadRow = {
  id: string;
  slug: string;
  name: string;
  business_logo: string | null;
  profile_image: string | null;
  contact_name: string | null;
  first_name: string | null;
  last_name: string | null;
  slogan: string | null;
  category_id: string;
  city: string;
  region: string;
  short_description: string;
  full_description: string;
  phone: string;
  whatsapp: string | null;
  first_meeting_price: string | null;
  price_range_label: string | null;
  pricing_options: unknown;
  cover_image: string | null;
  gallery_images: string[];
  tags: string[];
  client_tags: string[];
  service_types: string[];
  features: unknown;
  embedded_videos: unknown;
  feature_access: unknown;
  plan_key: string;
  pilot_free_until: string | null;
  hide_availability: boolean;
  is_verified: boolean;
  is_featured: boolean;
  is_recommended_in_city: boolean;
  is_published: boolean;
  instagram_embed: string | null;
  youtube_embed: string | null;
  recommended_order: number | null;
  created_at: string;
  // Matching / dog-acceptance columns (PAW-T10 migration). All nullable.
  accepts_dog_sizes?: string[] | null;
  accepts_energy_levels?: string[] | null;
  accepts_reactivity_levels?: string[] | null;
  accepts_aggression?: boolean | null;
  accepts_puppies?: boolean | null;
  accepts_unneutered?: boolean | null;
  accepts_anxious_dogs?: boolean | null;
  avoids_dog_types?: string[] | null;
  // PAW-CLAIM-MODEL ownership columns (migration 20260818). All nullable/defaulted.
  // PAW-SEC-CLAIM-TOKEN-LEAK: claim_token/claimed_by are intentionally NOT in this
  // row shape — the public read-path never selects them, so they are never mapped
  // onto a client-facing MarketplaceProvider. Do not add them back here.
  claim_status?: string | null;
  source?: string | null;
  source_ref?: string | null;
  claimed_at?: string | null;
};

function mapProviderRow(row: PublicProviderReadRow): MarketplaceProvider {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    businessLogo: row.business_logo ?? "",
    profileImage: row.profile_image ?? "",
    contactName: row.contact_name ?? "",
    firstName: row.first_name ?? "",
    lastName: row.last_name ?? "",
    slogan: row.slogan ?? "",
    categoryId: row.category_id,
    city: row.city,
    region: row.region,
    shortDescription: row.short_description,
    fullDescription: row.full_description,
    phone: row.phone,
    whatsapp: row.whatsapp ?? "",
    firstMeetingPrice: row.first_meeting_price ?? "",
    priceRangeLabel: row.price_range_label ?? "",
    pricingOptions: Array.isArray(row.pricing_options)
      ? (row.pricing_options as ProviderPricingOption[])
      : [],
    coverImage: row.cover_image ?? "",
    galleryImages: row.gallery_images ?? [],
    tags: row.tags ?? [],
    clientTags: row.client_tags ?? [],
    serviceTypes: row.service_types ?? [],
    features: typeof row.features === "object" && row.features !== null
      ? (row.features as Record<string, ProviderFeatureAssignment>)
      : {},
    embeddedVideos: Array.isArray(row.embedded_videos)
      ? (row.embedded_videos as ProviderEmbeddedVideo[])
      : [],
    featureAccess: typeof row.feature_access === "object" && row.feature_access !== null
      ? (row.feature_access as Record<string, any>)
      : {},
    planKey: row.plan_key ?? "pilot-free",
    pilotFreeUntil: row.pilot_free_until ?? undefined,
    hideAvailability: row.hide_availability,
    isVerified: row.is_verified,
    isFeatured: row.is_featured,
    isRecommendedInCity: row.is_recommended_in_city,
    isPublished: row.is_published,
    instagramEmbed: row.instagram_embed ?? "",
    youtubeEmbed: row.youtube_embed ?? "",
    recommendedOrder: row.recommended_order ?? undefined,
    createdAt: row.created_at,
    // PAW-T11: dog-acceptance fields. The PAW-T10 migration added these as nullable
    // columns; older rows (and the two columns not yet in the migration —
    // accepts_reactivity_levels, avoids_dog_types) safely fall through as undefined
    // so the match engine's `?? defaults` and `Array.isArray` guards behave the
    // same as for unseeded seed providers.
    accepts_dog_sizes: Array.isArray(row.accepts_dog_sizes)
      ? (row.accepts_dog_sizes as MarketplaceProvider["accepts_dog_sizes"])
      : undefined,
    accepts_energy_levels: Array.isArray(row.accepts_energy_levels)
      ? (row.accepts_energy_levels as MarketplaceProvider["accepts_energy_levels"])
      : undefined,
    accepts_reactivity_levels: Array.isArray(row.accepts_reactivity_levels)
      ? (row.accepts_reactivity_levels as MarketplaceProvider["accepts_reactivity_levels"])
      : undefined,
    accepts_aggression: row.accepts_aggression ?? undefined,
    accepts_puppies: row.accepts_puppies ?? undefined,
    accepts_unneutered: row.accepts_unneutered ?? undefined,
    accepts_anxious_dogs: row.accepts_anxious_dogs ?? undefined,
    avoids_dog_types: Array.isArray(row.avoids_dog_types) ? row.avoids_dog_types : undefined,
    // PAW-CLAIM-MODEL: ownership / provenance. claim_status defaults to
    // 'unclaimed' in the DB; a missing value (older row read pre-migration) also
    // reads as 'unclaimed' so the badge/CTA behaves consistently.
    claimStatus:
      row.claim_status === "pending" || row.claim_status === "claimed"
        ? row.claim_status
        : "unclaimed",
    source: row.source ?? undefined,
    sourceRef: row.source_ref ?? undefined,
    claimedAt: row.claimed_at ?? undefined,
    // PAW-SEC-CLAIM-TOKEN-LEAK: claimToken/claimedBy are intentionally NOT mapped
    // here — they are write-only from the client and must never appear in a public
    // provider object. The read-path allowlist (PUBLIC_PROVIDER_COLUMNS) already
    // omits the underlying columns; leaving them unmapped is defense-in-depth so a
    // future select("*") slip still cannot surface a token.
  };
}

function mapReviewRow(row: {
  id: string;
  provider_id: string;
  reviewer_name: string;
  rating: number;
  text: string;
  review_date: string;
  published: boolean;
}): ProviderReview {
  return {
    id: row.id,
    providerId: row.provider_id,
    reviewerName: row.reviewer_name,
    rating: row.rating,
    text: row.text,
    date: row.review_date,
    published: row.published,
  };
}

// ═══════════════════════════════════════════
// PROVIDERS
// ═══════════════════════════════════════════

// PAW-SEC-CLAIM-TOKEN-LEAK — SECURITY: the marketplace_providers reads below use
// the anon-key BROWSER client. Supabase RLS controls ROW visibility only, NOT
// column visibility, so a `select("*")` here would ship EVERY column — including
// the PAW-CLAIM-MODEL `claim_token` (the single-use, unguessable token that gates
// the future claim-verification step) and `claimed_by` (the owner's user id) — in
// the public JSON payload to every anonymous visitor. Leaking `claim_token` would
// let anyone impersonate the token holder once a verify-claim endpoint exists;
// `claimed_by` is a PII/identity leak.
//
// Fix = an explicit safe-column ALLOWLIST (deny-by-default): only columns the
// client actually consumes (see mapProviderRow) are selected. A future column is
// excluded until it is deliberately added here, so a new sensitive column can
// never silently leak (unlike a deny-list). `claim_token` and `claimed_by` are
// intentionally absent. `claim_status`/`source`/`source_ref`/`claimed_at` ARE
// included — they are non-sensitive and drive the public "unclaimed" badge/CTA.
//
// Any legitimate need for `claim_token`/`claimed_by` (a future token-verified
// claim-confirmation flow, admin ownership tooling) MUST run server-side with the
// service-role key — never through this anon browser client.
const PUBLIC_PROVIDER_COLUMNS = [
  "id",
  "slug",
  "name",
  "business_logo",
  "profile_image",
  "contact_name",
  "first_name",
  "last_name",
  "slogan",
  "category_id",
  "city",
  "region",
  "short_description",
  "full_description",
  "phone",
  "whatsapp",
  "first_meeting_price",
  "price_range_label",
  "pricing_options",
  "cover_image",
  "gallery_images",
  "tags",
  "client_tags",
  "service_types",
  "features",
  "embedded_videos",
  "feature_access",
  "plan_key",
  "pilot_free_until",
  "hide_availability",
  "is_verified",
  "is_featured",
  "is_recommended_in_city",
  "is_published",
  "instagram_embed",
  "youtube_embed",
  "recommended_order",
  "created_at",
  "accepts_dog_sizes",
  "accepts_energy_levels",
  "accepts_reactivity_levels",
  "accepts_aggression",
  "accepts_puppies",
  "accepts_unneutered",
  "accepts_anxious_dogs",
  "avoids_dog_types",
  // PAW-CLAIM-MODEL provenance — safe to expose (public claim UI reads these):
  "claim_status",
  "source",
  "source_ref",
  "claimed_at",
  // NOTE: "claim_token" and "claimed_by" are DELIBERATELY excluded — see the
  // security comment above. Do not add them to this public allowlist.
].join(", ");

export async function getProviders(): Promise<MarketplaceProvider[]> {
  if (!isSupabaseConfigured || !supabase) {
    return getCollection(KEYS.providers, defaultProviders);
  }

  const { data, error } = await supabase
    .from("marketplace_providers")
    .select(PUBLIC_PROVIDER_COLUMNS)
    .order("created_at", { ascending: true })
    .overrideTypes<PublicProviderReadRow[], { merge: false }>();
  if (error) {
    logger.error("marketplace.getProviders", "Failed to load marketplace providers", error);
    return [];
  }
  if (!data || data.length === 0) return [];
  return data.map(mapProviderRow);
}

/**
 * PAW-SERVICES-LOADING-HARDEN — a discriminated-result variant of getProviders().
 *
 * getProviders() swallows a fetch error to `[]`, which is indistinguishable from a
 * genuine "0 providers" result. UI that needs to show a real error state (vs an
 * empty-results state) cannot tell the two apart. This variant preserves the
 * legacy `[]`-swallowing getProviders() for its many existing callers/tests and
 * instead returns a tagged result the ServicesPage (and any future caller) can
 * branch on:
 *   - `{ ok: true, providers }`  — a successful load (providers may be empty; that
 *     is a *genuine* empty result, not a failure).
 *   - `{ ok: false, error }`     — the fetch itself failed (Supabase error). The
 *     caller should render an error/retry state, NOT the empty state.
 *
 * The localStorage-fallback branch (no Supabase configured) is always treated as a
 * success — it cannot "fail to fetch" the way a network call can.
 */
export type ProvidersResult =
  | { ok: true; providers: MarketplaceProvider[] }
  | { ok: false; error: unknown };

export async function getProvidersResult(): Promise<ProvidersResult> {
  if (!isSupabaseConfigured || !supabase) {
    const providers = await getCollection(KEYS.providers, defaultProviders);
    return { ok: true, providers };
  }

  const { data, error } = await supabase
    .from("marketplace_providers")
    .select(PUBLIC_PROVIDER_COLUMNS)
    .order("created_at", { ascending: true })
    .overrideTypes<PublicProviderReadRow[], { merge: false }>();
  if (error) {
    logger.error("marketplace.getProvidersResult", "Failed to load marketplace providers", error);
    return { ok: false, error };
  }
  return { ok: true, providers: (data ?? []).map(mapProviderRow) };
}

export async function saveProviders(providers: MarketplaceProvider[]): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    await saveCollection(KEYS.providers, providers);
    return;
  }

  await supabase.from("marketplace_providers").delete().neq("id", "__none__");
  if (providers.length === 0) return;

  const { error } = await supabase.from("marketplace_providers").insert(
    providers.map((provider) => ({
      id: provider.id,
      slug: provider.slug,
      name: provider.name,
      business_logo: provider.businessLogo || null,
      profile_image: provider.profileImage || null,
      contact_name: provider.contactName || null,
      first_name: provider.firstName || null,
      last_name: provider.lastName || null,
      slogan: provider.slogan || null,
      category_id: provider.categoryId,
      city: provider.city,
      region: provider.region,
      short_description: provider.shortDescription,
      full_description: provider.fullDescription,
      phone: provider.phone,
      whatsapp: provider.whatsapp || null,
      first_meeting_price: provider.firstMeetingPrice || null,
      price_range_label: provider.priceRangeLabel || null,
      pricing_options: toJson(provider.pricingOptions || []),
      cover_image: provider.coverImage || null,
      gallery_images: provider.galleryImages,
      tags: provider.tags,
      client_tags: provider.clientTags || [],
      service_types: provider.serviceTypes,
      features: toJson(provider.features),
      embedded_videos: toJson(provider.embeddedVideos || []),
      feature_access: toJson(provider.featureAccess || {}),
      plan_key: provider.planKey || "pilot-free",
      pilot_free_until: provider.pilotFreeUntil || null,
      hide_availability: provider.hideAvailability ?? true,
      is_verified: provider.isVerified,
      is_featured: provider.isFeatured,
      is_recommended_in_city: provider.isRecommendedInCity,
      is_published: provider.isPublished,
      instagram_embed: provider.instagramEmbed || null,
      youtube_embed: provider.youtubeEmbed || null,
      recommended_order: provider.recommendedOrder ?? null,
      created_at: provider.createdAt || new Date().toISOString(),
      // PAW-T13: dog-acceptance fields. Arrays are nullable in the DB schema
      // (PAW-T10 migration). Use null instead of [] when undefined so the
      // read-path's `Array.isArray` guard correctly returns `undefined` for
      // providers that haven't set acceptance criteria.
      accepts_dog_sizes: provider.accepts_dog_sizes ?? null,
      accepts_energy_levels: provider.accepts_energy_levels ?? null,
      accepts_reactivity_levels: provider.accepts_reactivity_levels ?? null,
      accepts_aggression: provider.accepts_aggression ?? null,
      accepts_puppies: provider.accepts_puppies ?? null,
      accepts_unneutered: provider.accepts_unneutered ?? null,
      accepts_anxious_dogs: provider.accepts_anxious_dogs ?? null,
      avoids_dog_types: provider.avoids_dog_types ?? null,
      // PAW-CLAIM-MODEL: ownership / provenance. Default an unset provider to
      // 'claimed' (a provider created in-app is owned content, not a lead) —
      // only the public-data seed sets 'unclaimed'.
      claim_status: provider.claimStatus ?? "claimed",
      source: provider.source ?? null,
      source_ref: provider.sourceRef ?? null,
      claimed_by: provider.claimedBy ?? null,
      claim_token: provider.claimToken ?? null,
      claimed_at: provider.claimedAt ?? null,
    })),
  );

  if (error) throw error;
}

// PAW-DEF-015: Public slug lookup MUST NOT expose unpublished providers.
// getProviders() returns every row (admin needs drafts too), so filtering
// here mirrors the public list pages (ServicesPage / matchEngine), which all
// gate on `isPublished`. An unpublished provider hit via a direct
// /services/<slug> URL now returns null → ProviderPage renders "not found".
export async function getProviderBySlug(slug: string): Promise<MarketplaceProvider | null> {
  const providers = await getProviders();
  const match = providers.find((p) => p.slug === slug);
  if (!match || !match.isPublished) return null;
  return match;
}

export async function addProvider(provider: Omit<MarketplaceProvider, "id" | "createdAt">): Promise<MarketplaceProvider> {
  if (isSupabaseConfigured && supabase) {
    const id = generateId();
    const { data, error } = await supabase
      .from("marketplace_providers")
      .insert({
        id,
        slug: provider.slug,
        name: provider.name,
        business_logo: provider.businessLogo || null,
        profile_image: provider.profileImage || null,
        contact_name: provider.contactName || null,
        first_name: provider.firstName || null,
        last_name: provider.lastName || null,
        slogan: provider.slogan || null,
        category_id: provider.categoryId,
        city: provider.city,
        region: provider.region,
        short_description: provider.shortDescription,
        full_description: provider.fullDescription,
        phone: provider.phone,
        whatsapp: provider.whatsapp || null,
        first_meeting_price: provider.firstMeetingPrice || null,
        price_range_label: provider.priceRangeLabel || null,
        pricing_options: toJson(provider.pricingOptions || []),
        cover_image: provider.coverImage || null,
        gallery_images: provider.galleryImages,
        tags: provider.tags,
        client_tags: provider.clientTags || [],
        service_types: provider.serviceTypes,
        features: toJson(provider.features),
        embedded_videos: toJson(provider.embeddedVideos || []),
        feature_access: toJson(provider.featureAccess || {}),
        plan_key: provider.planKey || "pilot-free",
        pilot_free_until: provider.pilotFreeUntil || null,
        hide_availability: provider.hideAvailability ?? true,
        is_verified: provider.isVerified,
        is_featured: provider.isFeatured,
        is_recommended_in_city: provider.isRecommendedInCity,
        is_published: provider.isPublished,
        instagram_embed: provider.instagramEmbed || null,
        youtube_embed: provider.youtubeEmbed || null,
        recommended_order: provider.recommendedOrder ?? null,
        // PAW-T13: dog-acceptance fields. See saveProviders for null-vs-[] rationale.
        accepts_dog_sizes: provider.accepts_dog_sizes ?? null,
        accepts_energy_levels: provider.accepts_energy_levels ?? null,
        accepts_reactivity_levels: provider.accepts_reactivity_levels ?? null,
        accepts_aggression: provider.accepts_aggression ?? null,
        accepts_puppies: provider.accepts_puppies ?? null,
        accepts_unneutered: provider.accepts_unneutered ?? null,
        accepts_anxious_dogs: provider.accepts_anxious_dogs ?? null,
        avoids_dog_types: provider.avoids_dog_types ?? null,
        // PAW-CLAIM-MODEL: see saveProviders for the 'claimed' default rationale.
        claim_status: provider.claimStatus ?? "claimed",
        source: provider.source ?? null,
        source_ref: provider.sourceRef ?? null,
        claimed_by: provider.claimedBy ?? null,
        claim_token: provider.claimToken ?? null,
        claimed_at: provider.claimedAt ?? null,
      })
      // PAW-SEC-CLAIM-TOKEN-LEAK: return only the public-safe column allowlist —
      // this insert also runs through the anon/authed browser client, and the
      // returned row is mapped by mapProviderRow, which no longer surfaces
      // claim_token/claimed_by. Nothing reads those two fields on the client.
      .select(PUBLIC_PROVIDER_COLUMNS)
      .single()
      .overrideTypes<PublicProviderReadRow, { merge: false }>();

    if (error) throw error;
    return mapProviderRow(data);
  }

  const providers = await getProviders();
  const newProvider: MarketplaceProvider = {
    ...provider,
    id: generateId(),
    createdAt: new Date().toISOString().split("T")[0],
  };
  providers.push(newProvider);
  await saveProviders(providers);
  return newProvider;
}

export async function updateProvider(id: string, updates: Partial<MarketplaceProvider>): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const payload: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (updates.slug !== undefined) payload.slug = updates.slug;
    if (updates.name !== undefined) payload.name = updates.name;
    if (updates.businessLogo !== undefined) payload.business_logo = updates.businessLogo || null;
    if (updates.profileImage !== undefined) payload.profile_image = updates.profileImage || null;
    if (updates.contactName !== undefined) payload.contact_name = updates.contactName || null;
    if (updates.firstName !== undefined) payload.first_name = updates.firstName || null;
    if (updates.lastName !== undefined) payload.last_name = updates.lastName || null;
    if (updates.slogan !== undefined) payload.slogan = updates.slogan || null;
    if (updates.categoryId !== undefined) payload.category_id = updates.categoryId;
    if (updates.city !== undefined) payload.city = updates.city;
    if (updates.region !== undefined) payload.region = updates.region;
    if (updates.shortDescription !== undefined) payload.short_description = updates.shortDescription;
    if (updates.fullDescription !== undefined) payload.full_description = updates.fullDescription;
    if (updates.phone !== undefined) payload.phone = updates.phone;
    if (updates.whatsapp !== undefined) payload.whatsapp = updates.whatsapp || null;
    if (updates.firstMeetingPrice !== undefined) payload.first_meeting_price = updates.firstMeetingPrice || null;
    if (updates.priceRangeLabel !== undefined) payload.price_range_label = updates.priceRangeLabel || null;
    if (updates.pricingOptions !== undefined) payload.pricing_options = updates.pricingOptions;
    if (updates.coverImage !== undefined) payload.cover_image = updates.coverImage || null;
    if (updates.galleryImages !== undefined) payload.gallery_images = updates.galleryImages;
    if (updates.tags !== undefined) payload.tags = updates.tags;
    if (updates.clientTags !== undefined) payload.client_tags = updates.clientTags;
    if (updates.serviceTypes !== undefined) payload.service_types = updates.serviceTypes;
    if (updates.features !== undefined) payload.features = updates.features;
    if (updates.embeddedVideos !== undefined) payload.embedded_videos = updates.embeddedVideos;
    if (updates.featureAccess !== undefined) payload.feature_access = updates.featureAccess;
    if (updates.planKey !== undefined) payload.plan_key = updates.planKey;
    if (updates.pilotFreeUntil !== undefined) payload.pilot_free_until = updates.pilotFreeUntil || null;
    if (updates.hideAvailability !== undefined) payload.hide_availability = updates.hideAvailability;
    if (updates.isVerified !== undefined) payload.is_verified = updates.isVerified;
    if (updates.isFeatured !== undefined) payload.is_featured = updates.isFeatured;
    if (updates.isRecommendedInCity !== undefined) payload.is_recommended_in_city = updates.isRecommendedInCity;
    if (updates.isPublished !== undefined) payload.is_published = updates.isPublished;
    if (updates.instagramEmbed !== undefined) payload.instagram_embed = updates.instagramEmbed || null;
    if (updates.youtubeEmbed !== undefined) payload.youtube_embed = updates.youtubeEmbed || null;
    if (updates.recommendedOrder !== undefined) payload.recommended_order = updates.recommendedOrder ?? null;
    if (updates.createdAt !== undefined) payload.created_at = updates.createdAt;
    // PAW-T13: dog-acceptance fields. Conditional on `!== undefined` so a
    // partial update that omits acceptance fields does NOT wipe existing DB
    // values. When explicitly provided, `?? null` keeps arrays nullable.
    if (updates.accepts_dog_sizes !== undefined) payload.accepts_dog_sizes = updates.accepts_dog_sizes ?? null;
    if (updates.accepts_energy_levels !== undefined) payload.accepts_energy_levels = updates.accepts_energy_levels ?? null;
    if (updates.accepts_reactivity_levels !== undefined) payload.accepts_reactivity_levels = updates.accepts_reactivity_levels ?? null;
    if (updates.accepts_aggression !== undefined) payload.accepts_aggression = updates.accepts_aggression ?? null;
    if (updates.accepts_puppies !== undefined) payload.accepts_puppies = updates.accepts_puppies ?? null;
    if (updates.accepts_unneutered !== undefined) payload.accepts_unneutered = updates.accepts_unneutered ?? null;
    if (updates.accepts_anxious_dogs !== undefined) payload.accepts_anxious_dogs = updates.accepts_anxious_dogs ?? null;
    if (updates.avoids_dog_types !== undefined) payload.avoids_dog_types = updates.avoids_dog_types ?? null;
    // PAW-CLAIM-MODEL: ownership / provenance. Conditional on `!== undefined` so a
    // partial update that omits claim fields does NOT wipe existing DB values.
    if (updates.claimStatus !== undefined) payload.claim_status = updates.claimStatus;
    if (updates.source !== undefined) payload.source = updates.source ?? null;
    if (updates.sourceRef !== undefined) payload.source_ref = updates.sourceRef ?? null;
    if (updates.claimedBy !== undefined) payload.claimed_by = updates.claimedBy ?? null;
    if (updates.claimToken !== undefined) payload.claim_token = updates.claimToken ?? null;
    if (updates.claimedAt !== undefined) payload.claimed_at = updates.claimedAt ?? null;

    const { error } = await supabase.from("marketplace_providers").update(payload).eq("id", id);
    if (error) throw error;
    return;
  }

  const providers = await getProviders();
  const idx = providers.findIndex((p) => p.id === id);
  if (idx !== -1) {
    providers[idx] = { ...providers[idx], ...updates };
    await saveProviders(providers);
  }
}

export async function deleteProvider(id: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from("marketplace_providers").delete().eq("id", id);
    if (error) throw error;
    return;
  }

  const providers = await getProviders();
  await saveProviders(providers.filter((p) => p.id !== id));
}

// ═══════════════════════════════════════════
// FEATURES
// ═══════════════════════════════════════════

export async function getFeatures(): Promise<PlatformFeature[]> {
  if (!isSupabaseConfigured || !supabase) {
    return getCollection(KEYS.features, defaultFeatures);
  }

  const { data, error } = await supabase.from("marketplace_features").select("*").order("display_order", { ascending: true });
  if (error) {
    logger.error("marketplace.getFeatures", "Failed to load marketplace features", error);
    return [];
  }
  if (!data || data.length === 0) return [];
  return data.map(mapFeatureRow);
}

export async function saveFeatures(features: PlatformFeature[]): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    await saveCollection(KEYS.features, features);
    return;
  }

  await supabase.from("marketplace_features").delete().neq("id", "__none__");
  if (features.length === 0) return;

  const { error } = await supabase.from("marketplace_features").insert(
    features.map((feature) => ({
      id: feature.id,
      name: feature.name,
      slug: feature.slug,
      description: feature.description,
      input_type: feature.inputType,
      included_in_base: feature.includedInBase,
      is_active: feature.isActive,
      display_order: feature.order,
    })),
  );

  if (error) throw error;
}

export async function addFeature(feature: Omit<PlatformFeature, "id">): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from("marketplace_features").insert({
      id: generateId(),
      name: feature.name,
      slug: feature.slug,
      description: feature.description,
      input_type: feature.inputType,
      included_in_base: feature.includedInBase,
      is_active: feature.isActive,
      display_order: feature.order,
    });
    if (error) throw error;
    return;
  }

  const features = await getFeatures();
  features.push({ ...feature, id: generateId() });
  await saveFeatures(features);
}

export async function updateFeature(id: string, updates: Partial<PlatformFeature>): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const payload: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (updates.name !== undefined) payload.name = updates.name;
    if (updates.slug !== undefined) payload.slug = updates.slug;
    if (updates.description !== undefined) payload.description = updates.description;
    if (updates.inputType !== undefined) payload.input_type = updates.inputType;
    if (updates.includedInBase !== undefined) payload.included_in_base = updates.includedInBase;
    if (updates.isActive !== undefined) payload.is_active = updates.isActive;
    if (updates.order !== undefined) payload.display_order = updates.order;

    const { error } = await supabase.from("marketplace_features").update(payload).eq("id", id);
    if (error) throw error;
    return;
  }

  const features = await getFeatures();
  const idx = features.findIndex((f) => f.id === id);
  if (idx !== -1) {
    features[idx] = { ...features[idx], ...updates };
    await saveFeatures(features);
  }
}

export async function deleteFeature(id: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from("marketplace_features").delete().eq("id", id);
    if (error) throw error;
    return;
  }

  const features = await getFeatures();
  await saveFeatures(features.filter((f) => f.id !== id));
}

// ═══════════════════════════════════════════
// TAGS
// ═══════════════════════════════════════════

export async function getTags(): Promise<ProfessionalTag[]> {
  if (!isSupabaseConfigured || !supabase) {
    return getCollection(KEYS.tags, defaultTags);
  }

  const { data, error } = await supabase.from("marketplace_tags").select("*").order("created_at", { ascending: true });
  if (error) {
    logger.error("marketplace.getTags", "Failed to load marketplace tags", error);
    return [];
  }
  if (!data || data.length === 0) return [];
  return data.map(mapTagRow);
}

export async function saveTags(tags: ProfessionalTag[]): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    await saveCollection(KEYS.tags, tags);
    return;
  }

  await supabase.from("marketplace_tags").delete().neq("id", "__none__");
  if (tags.length === 0) return;

  const { error } = await supabase.from("marketplace_tags").insert(tags);
  if (error) throw error;
}

export async function addTag(tag: Omit<ProfessionalTag, "id">): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from("marketplace_tags").insert({ ...tag, id: generateId() });
    if (error) throw error;
    return;
  }

  const tags = await getTags();
  tags.push({ ...tag, id: generateId() });
  await saveTags(tags);
}

export async function updateTag(id: string, updates: Partial<ProfessionalTag>): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const payload: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (updates.name !== undefined) payload.name = updates.name;
    if (updates.slug !== undefined) payload.slug = updates.slug;

    const { error } = await supabase.from("marketplace_tags").update(payload).eq("id", id);
    if (error) throw error;
    return;
  }

  const tags = await getTags();
  const idx = tags.findIndex((t) => t.id === id);
  if (idx !== -1) {
    tags[idx] = { ...tags[idx], ...updates };
    await saveTags(tags);
  }
}

export async function deleteTag(id: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from("marketplace_tags").delete().eq("id", id);
    if (error) throw error;
    return;
  }

  const tags = await getTags();
  await saveTags(tags.filter((t) => t.id !== id));
}

// ═══════════════════════════════════════════
// BEHAVIOR TAGS
// ═══════════════════════════════════════════

export async function getBehaviorTags(): Promise<BehaviorTag[]> {
  if (!isSupabaseConfigured || !supabase) {
    return getCollection(KEYS.behaviorTags, defaultBehaviorTags);
  }

  const { data, error } = await supabase
    .from("marketplace_behavior_tags")
    .select("*")
    .order("created_at", { ascending: true });
  if (error) {
    logger.error("marketplace.getBehaviorTags", "Failed to load behavior tags", error);
    return [];
  }
  if (!data || data.length === 0) return [];
  return data.map(mapBehaviorTagRow);
}

export async function saveBehaviorTags(tags: BehaviorTag[]): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    await saveCollection(KEYS.behaviorTags, tags);
    return;
  }

  await supabase.from("marketplace_behavior_tags").delete().neq("id", "__none__");
  if (tags.length === 0) return;

  const { error } = await supabase.from("marketplace_behavior_tags").insert(tags);
  if (error) throw error;
}

export async function addBehaviorTag(tag: Omit<BehaviorTag, "id">): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from("marketplace_behavior_tags").insert({ ...tag, id: generateId() });
    if (error) throw error;
    return;
  }

  const tags = await getBehaviorTags();
  tags.push({ ...tag, id: generateId() });
  await saveBehaviorTags(tags);
}

export async function deleteBehaviorTag(id: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from("marketplace_behavior_tags").delete().eq("id", id);
    if (error) throw error;
    return;
  }

  const tags = await getBehaviorTags();
  await saveBehaviorTags(tags.filter((t) => t.id !== id));
}

// ═══════════════════════════════════════════
// CATEGORIES
// ═══════════════════════════════════════════

export async function getCategories(): Promise<ServiceCategory[]> {
  if (!isSupabaseConfigured || !supabase) {
    return getCollection(KEYS.categories, defaultCategories);
  }

  const { data, error } = await supabase
    .from("marketplace_categories")
    .select("*")
    .order("display_order", { ascending: true });
  if (error) {
    logger.error("marketplace.getCategories", "Failed to load marketplace categories", error);
    return [];
  }
  if (!data || data.length === 0) return [];
  return data.map(mapCategoryRow);
}

export async function saveCategories(categories: ServiceCategory[]): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    await saveCollection(KEYS.categories, categories);
    return;
  }

  await supabase.from("marketplace_categories").delete().neq("id", "__none__");
  if (categories.length === 0) return;

  const { error } = await supabase.from("marketplace_categories").insert(
    categories.map((category) => ({
      id: category.id,
      name: category.name,
      slug: category.slug,
      search_mode: category.searchMode,
      parent_type: category.parentType || null,
      is_active: category.isActive,
      display_order: category.order,
    })),
  );
  if (error) throw error;
}

export async function addCategory(cat: Omit<ServiceCategory, "id">): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from("marketplace_categories").insert({
      id: generateId(),
      name: cat.name,
      slug: cat.slug,
      search_mode: cat.searchMode,
      parent_type: cat.parentType || null,
      is_active: cat.isActive,
      display_order: cat.order,
    });
    if (error) throw error;
    return;
  }

  const cats = await getCategories();
  cats.push({ ...cat, id: generateId() });
  await saveCategories(cats);
}

export async function updateCategory(id: string, updates: Partial<ServiceCategory>): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const payload: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (updates.name !== undefined) payload.name = updates.name;
    if (updates.slug !== undefined) payload.slug = updates.slug;
    if (updates.searchMode !== undefined) payload.search_mode = updates.searchMode;
    if (updates.parentType !== undefined) payload.parent_type = updates.parentType || null;
    if (updates.isActive !== undefined) payload.is_active = updates.isActive;
    if (updates.order !== undefined) payload.display_order = updates.order;

    const { error } = await supabase.from("marketplace_categories").update(payload).eq("id", id);
    if (error) throw error;
    return;
  }

  const cats = await getCategories();
  const idx = cats.findIndex((c) => c.id === id);
  if (idx !== -1) {
    cats[idx] = { ...cats[idx], ...updates };
    await saveCategories(cats);
  }
}

export async function deleteCategory(id: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from("marketplace_categories").delete().eq("id", id);
    if (error) throw error;
    return;
  }

  const cats = await getCategories();
  await saveCategories(cats.filter((c) => c.id !== id));
}

// ═══════════════════════════════════════════
// REVIEWS
// ═══════════════════════════════════════════

export async function getReviews(): Promise<ProviderReview[]> {
  if (!isSupabaseConfigured || !supabase) {
    return getCollection(KEYS.reviews, defaultReviews);
  }

  const { data, error } = await supabase.from("marketplace_reviews").select("*").order("created_at", { ascending: false });
  if (error) {
    logger.error("marketplace.getReviews", "Failed to load marketplace reviews", error);
    return [];
  }
  if (!data || data.length === 0) return [];
  return data.map(mapReviewRow);
}

export async function saveReviews(reviews: ProviderReview[]): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    await saveCollection(KEYS.reviews, reviews);
    return;
  }

  await supabase.from("marketplace_reviews").delete().neq("id", "__none__");
  if (reviews.length === 0) return;

  const { error } = await supabase.from("marketplace_reviews").insert(
    reviews.map((review) => ({
      id: review.id,
      provider_id: review.providerId,
      reviewer_name: review.reviewerName,
      rating: review.rating,
      text: review.text,
      review_date: review.date,
      published: review.published,
    })),
  );
  if (error) throw error;
}

export async function getReviewsByProvider(providerId: string): Promise<ProviderReview[]> {
  const reviews = await getReviews();
  return reviews.filter((r) => r.providerId === providerId && r.published);
}

export async function addReview(review: Omit<ProviderReview, "id">): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from("marketplace_reviews").insert({
      id: generateId(),
      provider_id: review.providerId,
      reviewer_name: review.reviewerName,
      rating: review.rating,
      text: review.text,
      review_date: review.date,
      published: review.published,
    });
    if (error) throw error;
    return;
  }

  const reviews = await getReviews();
  reviews.push({ ...review, id: generateId() });
  await saveReviews(reviews);
}

export async function updateReview(id: string, updates: Partial<ProviderReview>): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const payload: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (updates.providerId !== undefined) payload.provider_id = updates.providerId;
    if (updates.reviewerName !== undefined) payload.reviewer_name = updates.reviewerName;
    if (updates.rating !== undefined) payload.rating = updates.rating;
    if (updates.text !== undefined) payload.text = updates.text;
    if (updates.date !== undefined) payload.review_date = updates.date;
    if (updates.published !== undefined) payload.published = updates.published;

    const { error } = await supabase.from("marketplace_reviews").update(payload).eq("id", id);
    if (error) throw error;
    return;
  }

  const reviews = await getReviews();
  const idx = reviews.findIndex((r) => r.id === id);
  if (idx !== -1) {
    reviews[idx] = { ...reviews[idx], ...updates };
    await saveReviews(reviews);
  }
}

export async function deleteReview(id: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from("marketplace_reviews").delete().eq("id", id);
    if (error) throw error;
    return;
  }

  const reviews = await getReviews();
  await saveReviews(reviews.filter((r) => r.id !== id));
}

// ═══════════════════════════════════════════
// PROVIDER CLAIMS (PAW-CLAIM-MODEL)
// ═══════════════════════════════════════════

function mapClaimRow(row: {
  id: string;
  provider_id: string;
  provider_slug: string | null;
  claimant_name: string;
  contact_email: string | null;
  contact_phone: string | null;
  verification_method: string;
  message: string | null;
  status: string;
  created_at: string;
}): ProviderClaim {
  return {
    id: row.id,
    providerId: row.provider_id,
    providerSlug: row.provider_slug ?? undefined,
    claimantName: row.claimant_name,
    contactEmail: row.contact_email ?? undefined,
    contactPhone: row.contact_phone ?? undefined,
    verificationMethod: row.verification_method,
    message: row.message ?? undefined,
    status:
      row.status === "approved" || row.status === "rejected" ? row.status : "pending",
    createdAt: row.created_at,
  };
}

/**
 * Submit a "this is my business — claim it" request. Always starts as 'pending'.
 * The verification backend (approve/reject, token issuance) is intentionally out
 * of scope — this only captures the request. Falls back to localStorage when
 * Supabase is not configured (same pattern as reviews/providers).
 */
export async function submitProviderClaim(
  claim: Omit<ProviderClaim, "id" | "status" | "createdAt">,
): Promise<ProviderClaim> {
  // SECURITY: this is a public (anon-insertable) request capture ONLY. It writes
  // to marketplace_provider_claims and NEVER to marketplace_providers — it cannot
  // advance a provider's claim_status (RLS restricts that UPDATE to admins). Status
  // is hard-pinned to 'pending' here regardless of caller input; approval happens
  // out-of-band on the admin/server path. The record id is an unguessable UUID so a
  // submitter cannot enumerate or reference other claimants' request ids.
  const record: ProviderClaim = {
    ...claim,
    id: secureUuid(),
    status: "pending",
    createdAt: new Date().toISOString(),
  };

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("marketplace_provider_claims")
      .insert({
        id: record.id,
        provider_id: record.providerId,
        provider_slug: record.providerSlug || null,
        claimant_name: record.claimantName,
        contact_email: record.contactEmail || null,
        contact_phone: record.contactPhone || null,
        verification_method: record.verificationMethod,
        message: record.message || null,
        status: "pending",
      })
      .select("*")
      .single();

    if (error) throw error;
    return mapClaimRow(data);
  }

  const list = await getCollection(KEYS.claims, [] as ProviderClaim[]);
  list.push(record);
  await saveCollection(KEYS.claims, list);
  return record;
}

/** Admin-only in practice (RLS gates reads); localStorage fallback for offline dev. */
export async function getProviderClaims(): Promise<ProviderClaim[]> {
  if (!isSupabaseConfigured || !supabase) {
    return getCollection(KEYS.claims, [] as ProviderClaim[]);
  }

  const { data, error } = await supabase
    .from("marketplace_provider_claims")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) {
    logger.error("marketplace.getProviderClaims", "Failed to load provider claims", error);
    return [];
  }
  if (!data || data.length === 0) return [];
  return data.map(mapClaimRow);
}

/**
 * PAW-CLAIM-APPROVAL: admin approve/reject a seeded-listing claim
 * (a row in marketplace_provider_claims).
 *
 * - On 'approved': flips the CLAIM row to status='approved' AND, when a
 *   providerId is supplied, advances that provider's ownership lifecycle to
 *   claim_status='claimed' + claimed_at=now (the unclaimed→claimed transition
 *   is admin-only per the marketplace_providers RLS UPDATE policy). The provider
 *   flip runs FIRST so that if it fails (e.g. RLS/permission) we never leave a
 *   claim marked 'approved' while its provider is still 'unclaimed' — the two
 *   would then disagree. On success the claim status follows.
 * - On 'rejected': flips ONLY the claim row; the provider stays 'unclaimed' so
 *   it remains a claimable lead for a legitimate future owner.
 *
 * Reads/writes are gated by admin RLS on both tables (defense-in-depth beyond the
 * app-level isAdmin gate on the admin page). localStorage fallback mirrors the
 * behaviour for offline dev (same pattern as submitProviderClaim/updateProvider).
 */
export async function updateProviderClaimStatus(
  claimId: string,
  status: "approved" | "rejected",
  providerId?: string,
): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    // 1) On approval, advance the provider's ownership first (see doc above).
    if (status === "approved" && providerId) {
      const { error: providerError } = await supabase
        .from("marketplace_providers")
        .update({
          claim_status: "claimed",
          claimed_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", providerId);
      if (providerError) throw providerError;
    }

    // 2) Flip the claim row itself.
    const { error: claimError } = await supabase
      .from("marketplace_provider_claims")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", claimId);
    if (claimError) throw claimError;
    return;
  }

  // localStorage fallback (offline dev): mirror both writes.
  if (status === "approved" && providerId) {
    const providers = await getCollection(KEYS.providers, [] as MarketplaceProvider[]);
    await saveCollection(
      KEYS.providers,
      providers.map((provider) =>
        provider.id === providerId
          ? { ...provider, claimStatus: "claimed", claimedAt: new Date().toISOString() }
          : provider,
      ),
    );
  }

  const claims = await getCollection(KEYS.claims, [] as ProviderClaim[]);
  await saveCollection(
    KEYS.claims,
    claims.map((claim) => (claim.id === claimId ? { ...claim, status } : claim)),
  );
}

// ═══════════════════════════════════════════
// ANALYTICS
// ═══════════════════════════════════════════

export async function getAnalytics(): Promise<AnalyticsEvent[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("analytics_events")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      logger.error("marketplace.getAnalytics", "Failed to load analytics events", error);
      return [];
    }

    return (data ?? []).map((event) => ({
      id: event.id,
      providerId: event.provider_id,
      type: event.event_type,
      timestamp: event.created_at,
      visitorKey: event.visitor_key,
    }));
  }

  return getCollection(KEYS.analytics, []);
}

const ANALYTICS_VISITOR_KEY = "pawmate_analytics_visitor_key";

function isMissingVisitorKeyError(error: { code?: string; message?: string } | null | undefined) {
  return error?.code === "PGRST204" && error.message?.includes("visitor_key");
}

// Postgres 42P10: "there is no unique or exclusion constraint matching the ON CONFLICT
// specification". Thrown when analytics_events lacks the unique index on
// (provider_id, event_type, visitor_key) that the upsert's onConflict clause targets —
// i.e. the 20260321_unique_analytics migration has not (yet) been applied to the live DB.
// Graceful degrade: fall back to a plain insert so the click is never dropped pre-migration.
function isMissingConflictConstraintError(error: { code?: string; message?: string } | null | undefined) {
  if (error?.code === "42P10") return true;
  const message = error?.message?.toLowerCase() ?? "";
  return message.includes("no unique or exclusion constraint");
}

/**
 * True when Supabase rejects the insert because the `category`/`city` context columns
 * are not present yet (the 20260818_analytics_event_context migration has not been
 * applied to the live DB). PGRST204 is PostgREST's "column not found in schema cache"
 * error. Lets trackEvent() retry without the context columns so a click is never lost
 * while the additive migration is pending. See memory/developer-notes.md (AP-T71/drift).
 */
function isMissingContextColumnError(error: { code?: string; message?: string } | null | undefined) {
  return (
    error?.code === "PGRST204" &&
    (error.message?.includes("category") || error.message?.includes("city")) === true
  );
}

/** Optional context logged alongside a provider interaction (PAW-WA-HANDOFF / PAW-REVEAL-TRACK). */
export interface ProviderInteractionContext {
  category?: string;
  city?: string;
}

function getAnalyticsVisitorKey(): string {
  if (typeof window === "undefined") return "server-render";

  const existing = window.localStorage.getItem(ANALYTICS_VISITOR_KEY);
  if (existing) return existing;

  const generated = typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

  window.localStorage.setItem(ANALYTICS_VISITOR_KEY, generated);
  return generated;
}

export async function trackEvent(
  providerId: string,
  type: AnalyticsEvent["type"],
  context?: ProviderInteractionContext,
): Promise<void> {
  const visitorKey = getAnalyticsVisitorKey();
  // Only include context keys that actually carry a value, so the graceful-degrade
  // retry (below) and the pre-migration DB both stay happy.
  const contextCols: Record<string, string> = {};
  if (context?.category) contextCols.category = context.category;
  if (context?.city) contextCols.city = context.city;

  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from("analytics_events").upsert({
      id: generateId(),
      provider_id: providerId,
      event_type: type,
      visitor_key: visitorKey,
      ...contextCols,
    }, {
      onConflict: "provider_id,event_type,visitor_key",
      ignoreDuplicates: true,
    });
    if (error) {
      // Live DB missing the additive category/city columns → retry without them so
      // the click is still recorded (the migration is applied by the owner separately).
      if (isMissingContextColumnError(error) && Object.keys(contextCols).length > 0) {
        return trackEvent(providerId, type);
      }
      if (isMissingVisitorKeyError(error)) {
        const fallbackInsert = await supabase.from("analytics_events").insert({
          id: generateId(),
          provider_id: providerId,
          event_type: type,
          created_at: new Date().toISOString(),
          ...contextCols,
        } as unknown as AnalyticsEventInsert);

        if (fallbackInsert.error) {
          if (isMissingContextColumnError(fallbackInsert.error) && Object.keys(contextCols).length > 0) {
            return trackEvent(providerId, type);
          }
          logger.error("marketplace.trackEvent", "Failed to track analytics event with fallback schema", fallbackInsert.error);
          throw fallbackInsert.error;
        }
      } else if (isMissingConflictConstraintError(error)) {
        // The unique index backing the onConflict clause is not present on the live DB
        // (20260321_unique_analytics migration unapplied). Retry as a plain insert so the
        // event is still recorded. De-dup is best-effort and returns once the index lands.
        const fallbackInsert = await supabase.from("analytics_events").insert({
          id: generateId(),
          provider_id: providerId,
          event_type: type,
          visitor_key: visitorKey,
          created_at: new Date().toISOString(),
        });

        if (fallbackInsert.error) {
          logger.error("marketplace.trackEvent", "Failed to track analytics event without conflict constraint", fallbackInsert.error);
          throw fallbackInsert.error;
        }
      } else {
        logger.error("marketplace.trackEvent", "Failed to track analytics event", error);
        throw error;
      }
    }
    return;
  }

  const events = await getAnalytics();
  events.push({
    id: generateId(),
    providerId,
    type,
    timestamp: new Date().toISOString(),
    visitorKey,
    ...(contextCols.category ? { category: contextCols.category } : {}),
    ...(contextCols.city ? { city: contextCols.city } : {}),
  } as AnalyticsEvent);
  await saveCollection(KEYS.analytics, events);
}

/**
 * Shared server-side interaction logger for provider contact actions
 * (PAW-WA-HANDOFF WhatsApp click; reused by PAW-REVEAL-TRACK phone/whatsapp reveal).
 *
 * Logs (provider_id, event_type, category, city, timestamp) into analytics_events by
 * pulling category + city off the provider object the caller already holds — so both
 * features write the SAME row shape and the reporting/recruitment queries work
 * identically regardless of which action fired. Never throws into the click handler's
 * critical path: the deep-link navigation must proceed even if logging fails.
 */
export async function logProviderInteraction(
  provider: Pick<MarketplaceProvider, "id" | "categoryId" | "city">,
  type: AnalyticsEvent["type"],
): Promise<void> {
  await trackEvent(provider.id, type, {
    category: provider.categoryId,
    city: provider.city,
  });
}

export async function getProviderStats(providerId: string): Promise<{ views: number; phoneClicks: number; whatsappClicks: number }> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("analytics_events")
      .select("event_type")
      .eq("provider_id", providerId);

    if (error) {
      logger.error("marketplace.getProviderStats", "Failed to load provider analytics stats", error);
      return { views: 0, phoneClicks: 0, whatsappClicks: 0 };
    }

    const providerEvents = data ?? [];
    return {
      views: providerEvents.filter((e) => e.event_type === "view").length,
      phoneClicks: providerEvents.filter((e) => e.event_type === "phone_click").length,
      whatsappClicks: providerEvents.filter((e) => e.event_type === "whatsapp_click").length,
    };
  }

  const events = await getAnalytics();
  const providerEvents = events.filter((e) => e.providerId === providerId);
  return {
    views: providerEvents.filter((e) => e.type === "view").length,
    phoneClicks: providerEvents.filter((e) => e.type === "phone_click").length,
    whatsappClicks: providerEvents.filter((e) => e.type === "whatsapp_click").length,
  };
}

// ═══════════════════════════════════════════
// DOG PROFILES
// ═══════════════════════════════════════════

export async function getDogProfiles(): Promise<DogProfile[]> {
  if (!isSupabaseConfigured || !supabase) {
    return getCollection(KEYS.dogProfiles, []);
  }

  // Anonymous (guest) users: read from localStorage so the matching wizard
  // can recover profiles it just saved without requiring sign-in.
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return getCollection(KEYS.dogProfiles, []);
  }

  const { data, error } = await supabase
    .from("dog_profiles")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    logger.error("marketplace.getDogProfiles", "Failed to load dog profiles", error);
    return [];
  }

  return (data ?? []).map((profile) => ({
    id: profile.id,
    dogName: profile.dog_name,
    breed: profile.breed ?? "",
    age: profile.age ?? "",
    size: profile.size,
    behaviorIssues: profile.behavior_issues ?? [],
    city: profile.city ?? "",
    region: profile.region ?? "",
    ownerName: profile.owner_name ?? "",
    createdAt: profile.created_at,
    energy_level: (profile.energy_level ?? undefined) as DogProfile["energy_level"],
    sleep_place: (profile.sleep_place ?? undefined) as DogProfile["sleep_place"],
    stranger_behavior: (profile.stranger_behavior ?? undefined) as DogProfile["stranger_behavior"],
    dog_behavior: (profile.dog_behavior ?? undefined) as DogProfile["dog_behavior"],
    sensitivities: (profile.sensitivities ?? undefined) as DogProfile["sensitivities"],
    main_problem: (profile.main_problem ?? undefined) as DogProfile["main_problem"],
    neutered_spayed: profile.neutered_spayed ?? undefined,
    weight: profile.weight ?? undefined,
    notes: profile.notes ?? undefined,
    reactivity_level: (profile.reactivity_level ?? undefined) as DogProfile["reactivity_level"],
  }));
}

export async function saveDogProfiles(profiles: DogProfile[]): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const userId = await getAuthenticatedUserId();
    if (!userId) throw new Error("You must be logged in to save dog profiles.");

    const { error: deleteError } = await supabase.from("dog_profiles").delete().eq("user_id", userId);
    if (deleteError) {
      logger.error("marketplace.saveDogProfiles", "Failed to reset dog profiles", deleteError);
      throw deleteError;
    }

    if (profiles.length === 0) return;

    const { error } = await supabase.from("dog_profiles").insert(
      profiles.map((profile) => ({
        id: profile.id,
        user_id: userId,
        dog_name: profile.dogName,
        breed: profile.breed || null,
        age: profile.age || null,
        size: profile.size,
        behavior_issues: profile.behaviorIssues ?? [],
        city: profile.city || null,
        region: profile.region || null,
        owner_name: profile.ownerName || null,
        created_at: profile.createdAt || new Date().toISOString(),
        // Extended matching fields (PAW-T10 migration). Without these the
        // wizard-collected answers would silently round-trip as undefined and
        // the match engine would lose its discriminating signals. Aligned
        // with the addDogProfile / updateDogProfile / getDogProfiles mappers.
        energy_level: profile.energy_level ?? null,
        sleep_place: profile.sleep_place ?? null,
        stranger_behavior: Array.isArray(profile.stranger_behavior) ? profile.stranger_behavior : null,
        dog_behavior: Array.isArray(profile.dog_behavior) ? profile.dog_behavior : null,
        sensitivities: Array.isArray(profile.sensitivities) ? profile.sensitivities : null,
        main_problem: profile.main_problem ?? null,
        neutered_spayed: profile.neutered_spayed ?? null,
        weight: profile.weight ?? null,
        notes: profile.notes ?? null,
        reactivity_level: profile.reactivity_level ?? null,
      })),
    );

    if (error) {
      logger.error("marketplace.saveDogProfiles", "Failed to save dog profiles", error);
      throw error;
    }
    return;
  }

  await saveCollection(KEYS.dogProfiles, profiles);
}

export async function addDogProfile(profile: Omit<DogProfile, "id" | "createdAt">): Promise<DogProfile> {
  const userId = isSupabaseConfigured && supabase ? await getAuthenticatedUserId() : null;

  // Guest / anonymous path: persist to localStorage regardless of whether
  // Supabase is configured. The matching wizard must work without sign-in,
  // and `saveDogProfiles` would itself throw for unauthenticated users when
  // Supabase is configured, so write through contentStore directly.
  if (!userId) {
    const profiles = await getCollection<DogProfile>(KEYS.dogProfiles, []);
    const newProfile: DogProfile = {
      ...profile,
      id: generateId(),
      createdAt: new Date().toISOString().split("T")[0],
    };
    profiles.push(newProfile);
    await saveCollection(KEYS.dogProfiles, profiles);
    return newProfile;
  }

  if (!supabase) throw new Error("Supabase client unavailable.");

  const { data, error } = await supabase
    .from("dog_profiles")
    .insert({
      user_id: userId,
      dog_name: profile.dogName,
      breed: profile.breed || null,
      age: profile.age || null,
      size: profile.size,
      behavior_issues: profile.behaviorIssues ?? [],
      city: profile.city || null,
      region: profile.region || null,
      owner_name: profile.ownerName || null,
      energy_level: profile.energy_level ?? null,
      sleep_place: profile.sleep_place ?? null,
      stranger_behavior: Array.isArray(profile.stranger_behavior) ? profile.stranger_behavior : null,
      dog_behavior: Array.isArray(profile.dog_behavior) ? profile.dog_behavior : null,
      sensitivities: Array.isArray(profile.sensitivities) ? profile.sensitivities : null,
      main_problem: profile.main_problem ?? null,
      neutered_spayed: profile.neutered_spayed ?? null,
      weight: profile.weight ?? null,
      notes: profile.notes ?? null,
      reactivity_level: profile.reactivity_level ?? null,
    })
    .select("*")
    .single();

  if (error) {
    logger.error("marketplace.addDogProfile", "Failed to add dog profile", error);
    throw error;
  }

  return {
    id: data.id,
    dogName: data.dog_name,
    breed: data.breed ?? "",
    age: data.age ?? "",
    size: data.size,
    behaviorIssues: data.behavior_issues ?? [],
    city: data.city ?? "",
    region: data.region ?? "",
    ownerName: data.owner_name ?? "",
    createdAt: data.created_at,
    energy_level: (data.energy_level ?? undefined) as DogProfile["energy_level"],
    sleep_place: (data.sleep_place ?? undefined) as DogProfile["sleep_place"],
    stranger_behavior: (data.stranger_behavior ?? undefined) as DogProfile["stranger_behavior"],
    dog_behavior: (data.dog_behavior ?? undefined) as DogProfile["dog_behavior"],
    sensitivities: (data.sensitivities ?? undefined) as DogProfile["sensitivities"],
    main_problem: (data.main_problem ?? undefined) as DogProfile["main_problem"],
    neutered_spayed: data.neutered_spayed ?? undefined,
    weight: data.weight ?? undefined,
    notes: data.notes ?? undefined,
    reactivity_level: (data.reactivity_level ?? undefined) as DogProfile["reactivity_level"],
  };
}

export async function updateDogProfile(id: string, updates: Partial<DogProfile>): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const payload: Record<string, unknown> = {
      dog_name: updates.dogName,
      breed: updates.breed || null,
      age: updates.age || null,
      size: updates.size,
      behavior_issues: updates.behaviorIssues,
      city: updates.city || null,
      region: updates.region || null,
      owner_name: updates.ownerName || null,
      updated_at: new Date().toISOString(),
    };
    if (updates.energy_level !== undefined) payload.energy_level = updates.energy_level;
    if (updates.sleep_place !== undefined) payload.sleep_place = updates.sleep_place;
    if (updates.stranger_behavior !== undefined) {
      payload.stranger_behavior = Array.isArray(updates.stranger_behavior) ? updates.stranger_behavior : null;
    }
    if (updates.dog_behavior !== undefined) {
      payload.dog_behavior = Array.isArray(updates.dog_behavior) ? updates.dog_behavior : null;
    }
    if (updates.sensitivities !== undefined) {
      payload.sensitivities = Array.isArray(updates.sensitivities) ? updates.sensitivities : null;
    }
    if (updates.main_problem !== undefined) payload.main_problem = updates.main_problem;
    if (updates.neutered_spayed !== undefined) payload.neutered_spayed = updates.neutered_spayed;
    if (updates.weight !== undefined) payload.weight = updates.weight;
    if (updates.notes !== undefined) payload.notes = updates.notes;
    if (updates.reactivity_level !== undefined) payload.reactivity_level = updates.reactivity_level ?? null;

    const { error } = await supabase
      .from("dog_profiles")
      .update(payload)
      .eq("id", id);

    if (error) {
      logger.error("marketplace.updateDogProfile", "Failed to update dog profile", error);
      throw error;
    }
    return;
  }

  const profiles = await getDogProfiles();
  const idx = profiles.findIndex((p) => p.id === id);
  if (idx !== -1) {
    profiles[idx] = { ...profiles[idx], ...updates };
    await saveDogProfiles(profiles);
  }
}

export async function deleteDogProfile(id: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from("dog_profiles").delete().eq("id", id);
    if (error) {
      logger.error("marketplace.deleteDogProfile", "Failed to delete dog profile", error);
      throw error;
    }
    return;
  }

  const profiles = await getDogProfiles();
  await saveDogProfiles(profiles.filter((p) => p.id !== id));
}

// ═══════════════════════════════════════════
// SMART MATCHING / RECOMMENDATIONS
// ═══════════════════════════════════════════

export interface ScoredProvider {
  provider: MarketplaceProvider;
  score: number;
  maxScore: number;
  matchReasons: string[];
}

export async function getRecommendedProviders(options?: {
  city?: string;
  region?: string;
  dogProfile?: DogProfile;
  limit?: number;
}): Promise<ScoredProvider[]> {
  const providers = await getProviders();
  
  const limit = options?.limit || 6;

  // Calculate max possible score
  let maxScore = 10; // featured(5) + recommended(3) + verified(2)
  if (options?.city) maxScore += 4;
  if (options?.region) maxScore += 2;
  if (options?.dogProfile) {
    const behaviorToTag: Record<string, string[]> = {
      separation_anxiety: ["anxious"],
      aggression: ["dangerous"],
      fearfulness: ["anxious"],
      puppy_training: ["puppies", "positive"],
      leash_pulling: ["positive"],
      reactivity: ["rehabilitation"],
      barking: ["positive"],
    };
    for (const issue of options.dogProfile.behaviorIssues ?? []) {
      const matchingTags = behaviorToTag[issue] || [];
      maxScore += matchingTags.length * 3;
    }
  }

  let scored = providers
    .filter((p) => p.isPublished)
    .map((p) => {
      let score = 0;
      const matchReasons: string[] = [];

      if (p.isFeatured) { score += 5; matchReasons.push("נותן שירות מוביל ⭐"); }
      if (p.isRecommendedInCity) { score += 3; matchReasons.push("מומלץ באזור שלך"); }
      if (p.isVerified) { score += 2; matchReasons.push("מאומת ✓"); }

      if (options?.city && p.city === options.city) {
        score += 4;
        matchReasons.push(`נמצא ב${options.city}`);
      }
      if (options?.region && p.region === options.region) {
        score += 2;
        matchReasons.push(`באזור ${options.region}`);
      }

      if (options?.dogProfile) {
        const behaviorToTag: Record<string, string[]> = {
          separation_anxiety: ["anxious"],
          aggression: ["dangerous"],
          fearfulness: ["anxious"],
          puppy_training: ["puppies", "positive"],
          leash_pulling: ["positive"],
          reactivity: ["rehabilitation"],
          barking: ["positive"],
        };

        const behaviorLabels: Record<string, string> = {
          separation_anxiety: "חרדת נטישה",
          aggression: "תוקפנות",
          fearfulness: "פחדנות",
          puppy_training: "אילוף גורים",
          leash_pulling: "משיכה ברצועה",
          reactivity: "ריאקטיביות",
          barking: "נביחות",
        };

        for (const issue of options.dogProfile.behaviorIssues ?? []) {
          const matchingTags = behaviorToTag[issue] || [];
          for (const tagId of matchingTags) {
            if (p.tags.includes(tagId)) {
              score += 3;
              matchReasons.push(`מתאים ל${behaviorLabels[issue] || issue}`);
            }
          }
        }
      }

      return { provider: p, score, maxScore, matchReasons };
    });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit);
}

export async function getRecommendedInCity(city: string): Promise<MarketplaceProvider[]> {
  const providers = await getProviders();
  return providers
    .filter((p) => p.isPublished && p.isRecommendedInCity && p.city === city)
    .sort((a, b) => (a.recommendedOrder || 999) - (b.recommendedOrder || 999));
}

// ═══════════════════════════════════════════
// HELPER: Check if provider has feature enabled
// ═══════════════════════════════════════════

export function providerHasFeature(provider: MarketplaceProvider, featureId: string): boolean {
  const assignment = provider.features[featureId];
  return assignment?.enabled === true;
}

export { slugify, generateId };
