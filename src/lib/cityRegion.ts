// City / region helpers shared by the match engine and the /find landing pages
// (PAW-SEO-1). Region data comes from src/data/seoLandingTaxonomy.json, the same
// list the landing pages and sitemap use.

import taxonomy from "@/data/seoLandingTaxonomy.json";

/** Normalise Hebrew city spellings: hyphens/maqaf → space, drop quotes, collapse spaces. */
export const normalizeCityName = (value: string | undefined | null): string =>
  (value ?? "")
    .replace(/[-\u05BE]/g, " ")
    .replace(/["'\u05F3\u05F4]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

const findTaxonomyCity = (name: string | undefined | null) => {
  const target = normalizeCityName(name);
  if (!target) return undefined;
  return taxonomy.cities.find((c) => [c.name, ...c.aliases].some((n) => normalizeCityName(n) === target));
};

/** True when two city strings name the same city (spelling variants included). */
export const sameCity = (a: string | undefined | null, b: string | undefined | null): boolean => {
  const na = normalizeCityName(a);
  const nb = normalizeCityName(b);
  if (!na || !nb) return false;
  if (na === nb) return true;
  const ca = findTaxonomyCity(a);
  return Boolean(ca && ca === findTaxonomyCity(b));
};

/** Region (Hebrew, e.g. "צפון") for a known city, or undefined. */
export const regionForCity = (name: string | undefined | null): string | undefined => findTaxonomyCity(name)?.region;

export const sameRegion = (a: string | undefined | null, b: string | undefined | null): boolean => {
  const na = normalizeCityName(a);
  return Boolean(na) && na === normalizeCityName(b);
};
