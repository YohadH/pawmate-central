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
  { id: "training-behavior", label: "Training & Behavior" },
  { id: "health-rehabilitation", label: "Health & Rehabilitation" },
  { id: "boarding-hosting", label: "Boarding & Hosting" },
  { id: "grooming-beauty", label: "Grooming & Beauty" },
  { id: "sports-activities", label: "Sports & Activities" },
  { id: "special-services", label: "Special Services" },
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
  ],
  "boarding-hosting": [
    "boarding",
    "hosting",
    "pension",
    "hotel",
    "daycare",
    "home boarding",
    "sitting",
  ],
  "grooming-beauty": [
    "groomer",
    "grooming",
    "beauty",
    "spa",
    "bath",
    "haircut",
    "coat",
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
  ],
};

const knownSpecialtyLabels: Record<string, string> = {
  anxious: "Anxiety",
  dangerous: "Reactive Dogs",
  grooming_anxious: "Anxious Grooming",
  home_boarding: "Home Boarding",
  large_breeds: "Large Breeds",
  positive: "Positive Methods",
  puppies: "Puppies",
  rehabilitation: "Rehabilitation",
  senior: "Senior Dogs",
  small_breeds: "Small Breeds",
};

const knownSpecialtyPhrases: Record<string, string> = {
  anxious: "dogs with anxiety",
  dangerous: "reactive dogs",
  grooming_anxious: "dogs who find grooming stressful",
  home_boarding: "dogs who need a home-style stay",
  large_breeds: "large-breed dogs",
  positive: "dogs who need positive guidance",
  puppies: "puppies",
  rehabilitation: "dogs in rehabilitation",
  senior: "senior dogs",
  small_breeds: "small-breed dogs",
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
        ? `I mainly help ${specialty} build calmer everyday habits at their own pace.`
        : "I focus on calm, patient guidance that helps dogs and their people understand each other better.";
    case "health-rehabilitation":
      return specialty
        ? `I work gently with ${specialty} and offer steady, reassuring care.`
        : "I support dogs with careful attention, clear communication and a gentle clinical approach.";
    case "boarding-hosting":
      return specialty
        ? `I host ${specialty} in a steady, home-like routine that helps them feel secure.`
        : "I create a quiet, cared-for stay where dogs can settle in and feel looked after.";
    case "grooming-beauty":
      return specialty
        ? `I take extra time with ${specialty} so grooming feels slower, softer and less stressful.`
        : "I keep grooming calm and considerate, with attention to each dog's comfort.";
    case "sports-activities":
      return specialty
        ? `I give ${specialty} thoughtful movement, structure and positive outdoor time.`
        : "I help dogs get healthy movement, stimulation and a steady routine outside the home.";
    case "special-services":
    default:
      return specialty
        ? `I offer focused support for ${specialty} with a personal, detail-oriented approach.`
        : "I offer a thoughtful service built around the dog's personality, comfort and real needs.";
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
