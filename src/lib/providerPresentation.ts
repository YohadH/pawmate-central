import type { MarketplaceProvider, ProfessionalTag, ServiceCategory } from "@/lib/marketplaceData";

export type ProviderMainCategoryId =
  | "training-behavior"
  | "health-rehabilitation"
  | "boarding-hosting"
  | "grooming-beauty"
  | "sports-activities"
  | "special-services";

export interface ProviderMainCategory {
  id: ProviderMainCategoryId;
  label: string;
}

export const providerMainCategories: ProviderMainCategory[] = [
  { id: "training-behavior", label: "אילוף והתנהגות" },
  { id: "health-rehabilitation", label: "בריאות ושיקום" },
  { id: "boarding-hosting", label: "פנסיון ואירוח" },
  { id: "grooming-beauty", label: "טיפוח ויופי" },
  { id: "sports-activities", label: "ספורט ופעילויות" },
  { id: "special-services", label: "שירותים מיוחדים" },
];

const mainCategoryKeywords: Record<ProviderMainCategoryId, string[]> = {
  "training-behavior": [
    "trainer",
    "training",
    "behavior",
    "behaviour",
    "puppy training",
    "obedience",
    "education",
    "course",
    "academy",
    "אילוף",
    "מאלף",
    "מאלפת",
    "התנהגות",
    "גורים",
    "כלבנות",
    "קורס",
    "לימודי",
  ],
  "health-rehabilitation": [
    "vet",
    "veterinary",
    "health",
    "rehabilitation",
    "rehab",
    "hydrotherapy",
    "physiotherapy",
    "therapy",
    "clinic",
    "וטרינר",
    "וטרינרית",
    "בריאות",
    "שיקום",
    "הידרותרפיה",
    "פיזיותרפיה",
    "מרפאה",
    "טיפול",
  ],
  "boarding-hosting": [
    "boarding",
    "hosting",
    "pension",
    "hotel",
    "daycare",
    "home boarding",
    "sitting",
    "פנסיון",
    "אירוח",
    "דוגיסיטר",
    "מלון",
    "ביתית",
    "ביתי",
  ],
  "grooming-beauty": [
    "groomer",
    "grooming",
    "beauty",
    "spa",
    "bath",
    "haircut",
    "coat",
    "טיפוח",
    "מטפח",
    "מטפחת",
    "מספרה",
    "רחצה",
    "תספורת",
    "ספא",
  ],
  "sports-activities": [
    "walker",
    "walk",
    "walking",
    "activity",
    "activities",
    "sport",
    "sports",
    "agility",
    "fitness",
    "hiking",
    "דוג ווקר",
    "טיול",
    "טיולים",
    "פעילות",
    "ספורט",
    "אג'יליטי",
    "הליכה",
  ],
  "special-services": [
    "photographer",
    "photography",
    "relocation",
    "transport",
    "taxi",
    "nutrition",
    "additional",
    "special",
    "צילום",
    "צלם",
    "צלמת",
    "רילוקיישן",
    "הסעה",
    "הובלה",
    "תזונה",
    "מיוחד",
  ],
};

const knownSpecialtyLabels: Record<string, string> = {
  anxious: "חרדה",
  dangerous: "כלבים ריאקטיביים",
  grooming_anxious: "טיפוח לכלבים רגישים",
  home_boarding: "אירוח ביתי",
  large_breeds: "גזעים גדולים",
  positive: "גישה חיובית",
  puppies: "גורים",
  rehabilitation: "שיקום",
  senior: "כלבים מבוגרים",
  small_breeds: "גזעים קטנים",
};

const knownSpecialtyPhrases: Record<string, string> = {
  anxious: "כלבים רגישים או חרדתיים",
  dangerous: "כלבים ריאקטיביים",
  grooming_anxious: "כלבים שהטיפוח מלחיץ אותם",
  home_boarding: "כלבים שצריכים אירוח ביתי ורגוע",
  large_breeds: "כלבים מגזעים גדולים",
  positive: "כלבים שזקוקים להכוונה חיובית",
  puppies: "גורים",
  rehabilitation: "כלבים בתהליך שיקום",
  senior: "כלבים מבוגרים",
  small_breeds: "כלבים מגזעים קטנים",
};

function normalize(value: string | undefined | null): string {
  return (value || "").toLowerCase();
}

function includesKeyword(text: string, keywords: string[]): boolean {
  return keywords.some((keyword) => text.includes(keyword));
}

function getProviderTagIds(provider: MarketplaceProvider): string[] {
  return provider.clientTags?.length ? provider.clientTags : provider.tags;
}

export function getProviderTags(provider: MarketplaceProvider, tags: ProfessionalTag[]): ProfessionalTag[] {
  const visibleIds = getProviderTagIds(provider);
  return tags.filter((tag) => visibleIds.includes(tag.id));
}

function categoryText(provider: MarketplaceProvider, category?: ServiceCategory): string {
  return [
    provider.categoryId,
    category?.id,
    category?.slug,
    category?.name,
    ...(provider.serviceTypes || []),
  ]
    .map(normalize)
    .join(" ");
}

function providerText(provider: MarketplaceProvider, category?: ServiceCategory, providerTags: ProfessionalTag[] = []): string {
  return [
    categoryText(provider, category),
    provider.name,
    provider.shortDescription,
    provider.fullDescription,
    ...getProviderTagIds(provider),
    ...providerTags.flatMap((tag) => [tag.id, tag.slug, tag.name]),
  ]
    .map(normalize)
    .join(" ");
}

export function resolveProviderMainCategory(
  provider: MarketplaceProvider,
  category?: ServiceCategory,
  tags: ProfessionalTag[] = [],
): ProviderMainCategory {
  const providerTags = getProviderTags(provider, tags);
  const serviceText = categoryText(provider, category);
  const fullText = providerText(provider, category, providerTags);

  const primaryMatch = providerMainCategories.find(({ id }) => includesKeyword(serviceText, mainCategoryKeywords[id]));
  if (primaryMatch) return primaryMatch;

  const secondaryMatch = providerMainCategories.find(({ id }) => includesKeyword(fullText, mainCategoryKeywords[id]));
  return secondaryMatch || providerMainCategories[providerMainCategories.length - 1];
}

export function matchesProviderMainCategory(
  provider: MarketplaceProvider,
  selectedCategoryId: string,
  category?: ServiceCategory,
  tags: ProfessionalTag[] = [],
): boolean {
  if (!selectedCategoryId) return true;
  return resolveProviderMainCategory(provider, category, tags).id === selectedCategoryId;
}

export function providerMainCategoryContentKey(categoryId: ProviderMainCategoryId): string {
  return `services_main_category_${categoryId}`;
}

export function getSpecialtyLabel(tag: ProfessionalTag): string {
  return knownSpecialtyLabels[tag.id] || knownSpecialtyLabels[tag.slug] || tag.name;
}

function findKnownSpecialty(providerTags: ProfessionalTag[], ids: string[]): string | null {
  const match = providerTags.find((tag) => ids.includes(tag.id) || ids.includes(tag.slug));
  if (!match) return null;
  return knownSpecialtyPhrases[match.id] || knownSpecialtyPhrases[match.slug] || getSpecialtyLabel(match).toLowerCase();
}

function isUsefulPersonalLine(value: string | undefined): value is string {
  const text = value?.trim();
  if (!text) return false;

  const lower = normalize(text);
  const placeholderTerms = ["slogan", "tagline", "placeholder", "lorem", "test", "סלוגן", "בדיקה"];
  if (placeholderTerms.some((term) => lower.includes(term))) return false;

  const words = lower.split(/\s+/).filter(Boolean);
  if (words.length >= 4) {
    const counts = new Map<string, number>();
    words.forEach((word) => counts.set(word, (counts.get(word) || 0) + 1));
    const highestRepeat = Math.max(...counts.values());
    if (highestRepeat / words.length > 0.5) return false;
  }

  return true;
}

export function getProviderPersonalSentence(
  provider: MarketplaceProvider,
  mainCategory: ProviderMainCategory,
  providerTags: ProfessionalTag[],
): string {
  const customLine = provider.slogan?.trim();
  if (isUsefulPersonalLine(customLine)) return customLine;

  const lowerDescription = normalize(provider.shortDescription);
  const soundsPersonal =
    lowerDescription.includes("i ") ||
    lowerDescription.includes("my ") ||
    lowerDescription.includes("with calm") ||
    lowerDescription.includes("patient");

  if (provider.shortDescription && soundsPersonal) {
    return provider.shortDescription;
  }

  const specialty = findKnownSpecialty(providerTags, [
    "anxious",
    "grooming_anxious",
    "rehabilitation",
    "puppies",
    "senior",
    "positive",
    "home_boarding",
  ]);

  switch (mainCategory.id) {
    case "training-behavior":
      return specialty
        ? `הגישה שלי מתמקדת ב${specialty}, עם תהליך רגוע וסבלני בקצב שמתאים לכלב.`
        : "הגישה שלי רגועה וסבלנית, כדי לעזור לכלב ולאנשים שלו להבין אחד את השני טוב יותר.";
    case "health-rehabilitation":
      return specialty
        ? `אני מלווה ${specialty} בעדינות, עם תשומת לב ותחושת ביטחון לאורך הדרך.`
        : "אני נותן לכל כלב ליווי עדין וברור, עם תשומת לב מלאה לצרכים הבריאותיים שלו.";
    case "boarding-hosting":
      return specialty
        ? `השהות מתאימה במיוחד ל${specialty}, עם שגרה יציבה וביתית שעוזרת להם להרגיש בטוחים.`
        : "השהות בנויה סביב שגרה רגועה וביתית, כדי שכלב יוכל להרגיש שמור ומטופל.";
    case "grooming-beauty":
      return specialty
        ? `הטיפוח נעשה לאט ובעדינות עבור ${specialty}, כדי שהחוויה תהיה פחות מלחיצה.`
        : "הטיפוח נעשה בקצב רגוע ומתחשב, עם תשומת לב לנוחות של כל כלב.";
    case "sports-activities":
      return specialty
        ? `הפעילות מותאמת ל${specialty}, עם תנועה בריאה, מבנה וזמן חוץ חיובי.`
        : "אני עוזר לכלבים לקבל תנועה בריאה, גירוי נכון ושגרה טובה מחוץ לבית.";
    case "special-services":
    default:
      return specialty
        ? `השירות מותאם ל${specialty}, עם יחס אישי ותשומת לב לפרטים הקטנים.`
        : "השירות מותאם לאופי של הכלב, לנוחות שלו ולמה שהוא באמת צריך.";
  }
}

export function getProviderLearningInstitution(provider: MarketplaceProvider): string | null {
  const featureAccess = provider.featureAccess || {};
  const value =
    featureAccess.studiedAt ||
    featureAccess.learningInstitution ||
    featureAccess.educationInstitution ||
    featureAccess.school ||
    featureAccess.academy;

  return typeof value === "string" && value.trim() ? value.trim() : null;
}
