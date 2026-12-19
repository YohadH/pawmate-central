import type { MarketplaceProvider } from "@/lib/marketplaceData";

// PAW-DESIGN-1: turns a provider's declared dog-acceptance fields into short Hebrew
// lines for the public profile ("works with" / "does not accept"). Display only — the
// match engine (src/lib/matchEngine.ts) stays the source of truth for scoring. Fields
// the provider did not declare produce no line (no claims from missing data).

const sizeLabels: Record<string, string> = { small: "קטנים", medium: "בינוניים", large: "גדולים", giant: "ענקיים" };

export interface ProviderDogFit {
  worksWith: string[];
  doesNotAccept: string[];
}

export function describeProviderDogFit(provider: MarketplaceProvider): ProviderDogFit {
  const worksWith: string[] = [];
  const doesNotAccept: string[] = [];

  const sizes = (provider.accepts_dog_sizes ?? []).map((size) => sizeLabels[size]).filter(Boolean);
  if (sizes.length > 0 && sizes.length < 4) worksWith.push(`כלבים ${sizes.join(", ")}`);
  if (sizes.length === 4) worksWith.push("כלבים בכל הגדלים");

  if (provider.accepts_puppies === true) worksWith.push("גורים");
  if (provider.accepts_puppies === false) doesNotAccept.push("גורים");
  if (provider.accepts_anxious_dogs === true) worksWith.push("כלבים חרדתיים או רגישים");
  if (provider.accepts_anxious_dogs === false) doesNotAccept.push("כלבים עם חרדה");
  if (provider.accepts_aggression === true) worksWith.push("כלבים עם תוקפנות");
  if (provider.accepts_aggression === false) doesNotAccept.push("כלבים תוקפניים");
  if (provider.accepts_unneutered === false) doesNotAccept.push("כלבים לא מסורסים");

  for (const item of provider.avoids_dog_types ?? []) {
    const text = item.trim();
    if (text) doesNotAccept.push(text);
  }

  return { worksWith, doesNotAccept };
}
