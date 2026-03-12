/**
 * Marketplace Data Layer
 * Manages providers, features, tags, categories, reviews, dog profiles, analytics.
 * Uses localStorage via contentStore.
 */

import { contentStore } from "./contentStore";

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
}

export interface ProviderFeatureAssignment {
  featureId: string;
  enabled: boolean;
  value?: any;
}

export interface MarketplaceProvider {
  id: string;
  slug: string;
  name: string;
  categoryId: string;
  city: string;
  region: string;
  shortDescription: string;
  fullDescription: string;
  phone: string;
  whatsapp?: string;
  coverImage?: string;
  galleryImages: string[];
  tags: string[];
  serviceTypes: string[];
  features: Record<string, ProviderFeatureAssignment>;
  isVerified: boolean;
  isFeatured: boolean;
  isRecommendedInCity: boolean;
  isPublished: boolean;
  instagramEmbed?: string;
  youtubeEmbed?: string;
  recommendedOrder?: number;
  createdAt: string;
}

export interface DogProfile {
  id: string;
  dogName: string;
  breed: string;
  age: string;
  size: "small" | "medium" | "large" | "giant";
  behaviorIssues: string[];
  city?: string;
  region?: string;
  ownerName?: string;
  createdAt: string;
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
};

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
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
  { id: "trainer", name: "מאלף כלבים", slug: "trainer", searchMode: "region", isActive: true, order: 1 },
  { id: "boarding", name: "פנסיון / מלון כלבים", slug: "boarding", searchMode: "region", isActive: true, order: 2 },
  { id: "photographer", name: "צלם חיות מחמד", slug: "photographer", searchMode: "region", isActive: true, order: 3 },
  { id: "walker", name: "דוג ווקר", slug: "walker", searchMode: "city", isActive: true, order: 4 },
  { id: "groomer", name: "מטפח כלבים", slug: "groomer", searchMode: "city", isActive: true, order: 5 },
  { id: "vet", name: "וטרינר", slug: "vet", searchMode: "city", isActive: true, order: 6 },
  { id: "education", name: "מוסד לימודי", slug: "education", searchMode: "region", parentType: "education", isActive: true, order: 7 },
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

const defaultProviders: MarketplaceProvider[] = [
  {
    id: "1", slug: "dani-dog-trainer", name: "דני המאלף", categoryId: "trainer",
    city: "תל אביב", region: "מרכז", shortDescription: "מאלף מוסמך עם 10 שנות ניסיון",
    fullDescription: "מאלף מוסמך עם 10 שנות ניסיון. מתמחה באילוף גורים ובתיקון בעיות התנהגות. שיטת אילוף חיובית בלבד, עובד עם כל הגזעים והגדלים. מציע אילוף פרטי ובקבוצות.",
    phone: "050-1234567", whatsapp: "972501234567",
    coverImage: "", galleryImages: [],
    tags: ["puppies", "positive", "rehabilitation"],
    serviceTypes: ["אילוף פרטי", "אילוף קבוצתי", "ייעוץ התנהגותי"],
    features: { reviews: { featureId: "reviews", enabled: true }, verified_badge: { featureId: "verified_badge", enabled: true }, recommended_city: { featureId: "recommended_city", enabled: true } },
    isVerified: true, isFeatured: true, isRecommendedInCity: true, isPublished: true,
    createdAt: "2025-01-15",
  },
  {
    id: "2", slug: "pension-gan-eden", name: "פנסיון גן עדן", categoryId: "boarding",
    city: "כרמיאל", region: "צפון", shortDescription: "פנסיון בוטיק עם שטחי דשא ירוקים",
    fullDescription: "פנסיון בוטיק עם שטחי דשא ירוקים, בריכת שחייה לכלבים ומצלמות 24/7. צוות מקצועי ואוהב שמטפל בכלבים כמו במשפחה. מציעים גם שירותי טיפוח ואילוף במקום.",
    phone: "052-9876543", whatsapp: "972529876543",
    coverImage: "", galleryImages: [],
    tags: ["home_boarding", "large_breeds", "anxious"],
    serviceTypes: ["פנסיון יומי", "פנסיון לילי", "טיפוח"],
    features: { reviews: { featureId: "reviews", enabled: true }, extended_gallery: { featureId: "extended_gallery", enabled: true } },
    isVerified: false, isFeatured: false, isRecommendedInCity: false, isPublished: true,
    createdAt: "2025-02-10",
  },
  {
    id: "3", slug: "dr-sarah-vet", name: "ד״ר שרה וטרינרית", categoryId: "vet",
    city: "תל אביב", region: "מרכז", shortDescription: "מרפאה וטרינרית מקצועית עם ציוד מתקדם",
    fullDescription: "מרפאה וטרינרית מקצועית עם ציוד מתקדם. פתוח גם בשבת לשעות חירום. מתמחה בכירורגיה, רפואת שיניים לכלבים ורפואה מונעת.",
    phone: "03-5551234", whatsapp: "97235551234",
    coverImage: "", galleryImages: [],
    tags: ["senior", "large_breeds", "small_breeds"],
    serviceTypes: ["בדיקות שגרתיות", "כירורגיה", "רפואת שיניים", "חיסונים"],
    features: { reviews: { featureId: "reviews", enabled: true }, verified_badge: { featureId: "verified_badge", enabled: true }, highlighted_card: { featureId: "highlighted_card", enabled: true } },
    isVerified: true, isFeatured: true, isRecommendedInCity: true, isPublished: true,
    createdAt: "2025-01-20",
  },
  {
    id: "4", slug: "michal-dog-walker", name: "מיכל הדוג ווקרית", categoryId: "walker",
    city: "רמת גן", region: "מרכז", shortDescription: "טיולים יומיים בקבוצות קטנות",
    fullDescription: "טיולים יומיים בקבוצות קטנות. אוהבת כלבים מעל הכל! מציעה טיולים בפארקים ובשטחים ירוקים, עם דגש על סוציאליזציה חיובית בין הכלבים.",
    phone: "054-7778899", whatsapp: "",
    coverImage: "", galleryImages: [],
    tags: ["puppies", "small_breeds"],
    serviceTypes: ["טיול בוקר", "טיול צהריים"],
    features: { reviews: { featureId: "reviews", enabled: true } },
    isVerified: false, isFeatured: false, isRecommendedInCity: false, isPublished: true,
    createdAt: "2025-03-05",
  },
  {
    id: "5", slug: "spa-barbie", name: "ספא לכלבים - ברבי", categoryId: "groomer",
    city: "הרצליה", region: "שרון", shortDescription: "טיפוח מקצועי, רחצה, תספורת וציפורניים",
    fullDescription: "טיפוח מקצועי, רחצה, תספורת וציפורניים. הכלב שלכם ייצא כמו כוכב! ניסיון של 8 שנים, מתמחה בכל סוגי הפרוות.",
    phone: "050-3334455", whatsapp: "972503334455",
    coverImage: "", galleryImages: [],
    tags: ["grooming_anxious", "small_breeds", "large_breeds"],
    serviceTypes: ["תספורת", "רחצה", "ציפורניים", "ניקוי אוזניים"],
    features: { reviews: { featureId: "reviews", enabled: true }, video_embed: { featureId: "video_embed", enabled: true } },
    isVerified: false, isFeatured: false, isRecommendedInCity: false, isPublished: true,
    instagramEmbed: "https://www.instagram.com/reel/example",
    createdAt: "2025-02-20",
  },
  {
    id: "6", slug: "beit-hakelev", name: "בית הכלב - מוסד לימודי", categoryId: "education",
    city: "רעננה", region: "מרכז", shortDescription: "קורסים מוסמכים לאילוף כלבים",
    fullDescription: "קורסים מוסמכים לאילוף כלבים, לימודי וטרינריה וטיפול בעזרת בעלי חיים. מוסד מוכר עם צוות מרצים מהשורה הראשונה.",
    phone: "09-8887766", whatsapp: "",
    coverImage: "", galleryImages: [],
    tags: ["positive", "puppies"],
    serviceTypes: ["קורס אילוף", "לימודי וטרינריה", "הכשרת מאלפים"],
    features: { reviews: { featureId: "reviews", enabled: true } },
    isVerified: true, isFeatured: false, isRecommendedInCity: false, isPublished: true,
    createdAt: "2025-01-10",
  },
  {
    id: "7", slug: "yossi-photographer", name: "יוסי הצלם", categoryId: "photographer",
    city: "נתניה", region: "שרון", shortDescription: "צילומי חיות מחמד מקצועיים",
    fullDescription: "צילומי חיות מחמד מקצועיים בסטודיו ובטבע. מומחה בלתפוס את הרגע! עובד עם תאורה טבעית ומציע גם עריכה מקצועית.",
    phone: "052-1112233", whatsapp: "972521112233",
    coverImage: "", galleryImages: [],
    tags: ["puppies", "large_breeds", "small_breeds"],
    serviceTypes: ["צילום סטודיו", "צילום בטבע", "צילום אירועים"],
    features: { reviews: { featureId: "reviews", enabled: true }, extended_gallery: { featureId: "extended_gallery", enabled: true }, video_embed: { featureId: "video_embed", enabled: true } },
    isVerified: false, isFeatured: true, isRecommendedInCity: false, isPublished: true,
    youtubeEmbed: "https://www.youtube.com/embed/example",
    createdAt: "2025-03-01",
  },
];

const defaultReviews: ProviderReview[] = [
  { id: "r1", providerId: "1", reviewerName: "יעל כהן", rating: 5, text: "דני עשה פלאים עם הגור שלנו! תוך חודש הוא כבר יודע לשבת ולתת יד.", date: "2025-06-15", published: true },
  { id: "r2", providerId: "1", reviewerName: "אבי לוי", rating: 4, text: "מאלף מקצועי וסבלני. ממליץ בחום!", date: "2025-07-20", published: true },
  { id: "r3", providerId: "3", reviewerName: "רונית שמש", rating: 5, text: "ד״ר שרה הצילה את הכלב שלנו. מקצועית ואכפתית.", date: "2025-08-10", published: true },
  { id: "r4", providerId: "2", reviewerName: "משה דוד", rating: 5, text: "פנסיון מדהים! הכלב חזר שמח ורגוע. נחזור בהחלט!", date: "2025-09-01", published: true },
];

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

// ═══════════════════════════════════════════
// PROVIDERS
// ═══════════════════════════════════════════

export async function getProviders(): Promise<MarketplaceProvider[]> {
  return getCollection(KEYS.providers, defaultProviders);
}

export async function saveProviders(providers: MarketplaceProvider[]): Promise<void> {
  await saveCollection(KEYS.providers, providers);
}

export async function getProviderBySlug(slug: string): Promise<MarketplaceProvider | null> {
  const providers = await getProviders();
  return providers.find((p) => p.slug === slug) || null;
}

export async function addProvider(provider: Omit<MarketplaceProvider, "id" | "createdAt">): Promise<MarketplaceProvider> {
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
  const providers = await getProviders();
  const idx = providers.findIndex((p) => p.id === id);
  if (idx !== -1) {
    providers[idx] = { ...providers[idx], ...updates };
    await saveProviders(providers);
  }
}

export async function deleteProvider(id: string): Promise<void> {
  const providers = await getProviders();
  await saveProviders(providers.filter((p) => p.id !== id));
}

// ═══════════════════════════════════════════
// FEATURES
// ═══════════════════════════════════════════

export async function getFeatures(): Promise<PlatformFeature[]> {
  return getCollection(KEYS.features, defaultFeatures);
}

export async function saveFeatures(features: PlatformFeature[]): Promise<void> {
  await saveCollection(KEYS.features, features);
}

export async function addFeature(feature: Omit<PlatformFeature, "id">): Promise<void> {
  const features = await getFeatures();
  features.push({ ...feature, id: generateId() });
  await saveFeatures(features);
}

export async function updateFeature(id: string, updates: Partial<PlatformFeature>): Promise<void> {
  const features = await getFeatures();
  const idx = features.findIndex((f) => f.id === id);
  if (idx !== -1) {
    features[idx] = { ...features[idx], ...updates };
    await saveFeatures(features);
  }
}

export async function deleteFeature(id: string): Promise<void> {
  const features = await getFeatures();
  await saveFeatures(features.filter((f) => f.id !== id));
}

// ═══════════════════════════════════════════
// TAGS
// ═══════════════════════════════════════════

export async function getTags(): Promise<ProfessionalTag[]> {
  return getCollection(KEYS.tags, defaultTags);
}

export async function saveTags(tags: ProfessionalTag[]): Promise<void> {
  await saveCollection(KEYS.tags, tags);
}

export async function addTag(tag: Omit<ProfessionalTag, "id">): Promise<void> {
  const tags = await getTags();
  tags.push({ ...tag, id: generateId() });
  await saveTags(tags);
}

export async function updateTag(id: string, updates: Partial<ProfessionalTag>): Promise<void> {
  const tags = await getTags();
  const idx = tags.findIndex((t) => t.id === id);
  if (idx !== -1) {
    tags[idx] = { ...tags[idx], ...updates };
    await saveTags(tags);
  }
}

export async function deleteTag(id: string): Promise<void> {
  const tags = await getTags();
  await saveTags(tags.filter((t) => t.id !== id));
}

// ═══════════════════════════════════════════
// BEHAVIOR TAGS
// ═══════════════════════════════════════════

export async function getBehaviorTags(): Promise<BehaviorTag[]> {
  return getCollection(KEYS.behaviorTags, defaultBehaviorTags);
}

export async function saveBehaviorTags(tags: BehaviorTag[]): Promise<void> {
  await saveCollection(KEYS.behaviorTags, tags);
}

export async function addBehaviorTag(tag: Omit<BehaviorTag, "id">): Promise<void> {
  const tags = await getBehaviorTags();
  tags.push({ ...tag, id: generateId() });
  await saveBehaviorTags(tags);
}

export async function deleteBehaviorTag(id: string): Promise<void> {
  const tags = await getBehaviorTags();
  await saveBehaviorTags(tags.filter((t) => t.id !== id));
}

// ═══════════════════════════════════════════
// CATEGORIES
// ═══════════════════════════════════════════

export async function getCategories(): Promise<ServiceCategory[]> {
  return getCollection(KEYS.categories, defaultCategories);
}

export async function saveCategories(categories: ServiceCategory[]): Promise<void> {
  await saveCollection(KEYS.categories, categories);
}

export async function addCategory(cat: Omit<ServiceCategory, "id">): Promise<void> {
  const cats = await getCategories();
  cats.push({ ...cat, id: generateId() });
  await saveCategories(cats);
}

export async function updateCategory(id: string, updates: Partial<ServiceCategory>): Promise<void> {
  const cats = await getCategories();
  const idx = cats.findIndex((c) => c.id === id);
  if (idx !== -1) {
    cats[idx] = { ...cats[idx], ...updates };
    await saveCategories(cats);
  }
}

export async function deleteCategory(id: string): Promise<void> {
  const cats = await getCategories();
  await saveCategories(cats.filter((c) => c.id !== id));
}

// ═══════════════════════════════════════════
// REVIEWS
// ═══════════════════════════════════════════

export async function getReviews(): Promise<ProviderReview[]> {
  return getCollection(KEYS.reviews, defaultReviews);
}

export async function saveReviews(reviews: ProviderReview[]): Promise<void> {
  await saveCollection(KEYS.reviews, reviews);
}

export async function getReviewsByProvider(providerId: string): Promise<ProviderReview[]> {
  const reviews = await getReviews();
  return reviews.filter((r) => r.providerId === providerId && r.published);
}

export async function addReview(review: Omit<ProviderReview, "id">): Promise<void> {
  const reviews = await getReviews();
  reviews.push({ ...review, id: generateId() });
  await saveReviews(reviews);
}

export async function updateReview(id: string, updates: Partial<ProviderReview>): Promise<void> {
  const reviews = await getReviews();
  const idx = reviews.findIndex((r) => r.id === id);
  if (idx !== -1) {
    reviews[idx] = { ...reviews[idx], ...updates };
    await saveReviews(reviews);
  }
}

export async function deleteReview(id: string): Promise<void> {
  const reviews = await getReviews();
  await saveReviews(reviews.filter((r) => r.id !== id));
}

// ═══════════════════════════════════════════
// ANALYTICS
// ═══════════════════════════════════════════

export async function getAnalytics(): Promise<AnalyticsEvent[]> {
  return getCollection(KEYS.analytics, []);
}

export async function trackEvent(providerId: string, type: AnalyticsEvent["type"]): Promise<void> {
  const events = await getAnalytics();
  events.push({
    id: generateId(),
    providerId,
    type,
    timestamp: new Date().toISOString(),
  });
  await saveCollection(KEYS.analytics, events);
}

export async function getProviderStats(providerId: string): Promise<{ views: number; phoneClicks: number; whatsappClicks: number }> {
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
  return getCollection(KEYS.dogProfiles, []);
}

export async function saveDogProfiles(profiles: DogProfile[]): Promise<void> {
  await saveCollection(KEYS.dogProfiles, profiles);
}

export async function addDogProfile(profile: Omit<DogProfile, "id" | "createdAt">): Promise<DogProfile> {
  const profiles = await getDogProfiles();
  const newProfile: DogProfile = {
    ...profile,
    id: generateId(),
    createdAt: new Date().toISOString().split("T")[0],
  };
  profiles.push(newProfile);
  await saveDogProfiles(profiles);
  return newProfile;
}

export async function updateDogProfile(id: string, updates: Partial<DogProfile>): Promise<void> {
  const profiles = await getDogProfiles();
  const idx = profiles.findIndex((p) => p.id === id);
  if (idx !== -1) {
    profiles[idx] = { ...profiles[idx], ...updates };
    await saveDogProfiles(profiles);
  }
}

export async function deleteDogProfile(id: string): Promise<void> {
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
  const _tags = await getTags();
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
    for (const issue of options.dogProfile.behaviorIssues) {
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

        for (const issue of options.dogProfile.behaviorIssues) {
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
