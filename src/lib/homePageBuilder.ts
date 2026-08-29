import { createGenericBlock, type GenericBlock } from "@/lib/universalBlocks";

export const HOME_PAGE_SECTIONS_KEY = "page_builder_home";

export type HomePageSectionType =
  | "hero"
  | "blog"
  | "shop"
  | "services"
  | "community"
  | "ad";

export interface HeroSectionProps {
  title: string;
  subtitle: string;
  description: string;
  ctaText: string;
  ctaLink: string;
  imageUrl: string;
}

export interface BlogSectionProps {
  title: string;
  subtitle: string;
  articleSlugs: string[];
}

export interface ShopSectionProps {
  title: string;
  subtitle: string;
  buttonText: string;
  buttonLink: string;
  productSlugs: string[];
}

export interface ServicesSectionProps {
  title: string;
  subtitle: string;
  placeholder: string;
  buttonText: string;
  buttonLink: string;
}

export interface CommunitySectionProps {
  title: string;
  subtitle: string;
}

export interface AdSectionProps {
  title: string;
  description: string;
  linkText: string;
  linkHref: string;
}

export type HomePageSectionPropsMap = {
  hero: HeroSectionProps;
  blog: BlogSectionProps;
  shop: ShopSectionProps;
  services: ServicesSectionProps;
  community: CommunitySectionProps;
  ad: AdSectionProps;
};

type HomePageSectionOf<T extends HomePageSectionType> = {
  id: string;
  type: T;
  enabled: boolean;
  props: HomePageSectionPropsMap[T];
};

// Distributive discriminated union: narrowing on `type` narrows `props`.
// `HomePageSection<"hero">` still yields the single hero variant, while the
// default `HomePageSection` is the full union of all variants (not a single
// object whose `props` is the union of every prop shape).
export type HomePageSection<T extends HomePageSectionType = HomePageSectionType> =
  T extends HomePageSectionType ? HomePageSectionOf<T> : never;

export interface LegacyHomePageContent {
  heroTitle?: string;
  heroSubtitle?: string;
  heroDescription?: string;
  heroCta?: string;
  heroImage?: string;
  blogTitle?: string;
  blogSubtitle?: string;
  shopTitle?: string;
  shopSubtitle?: string;
  servicesTitle?: string;
  servicesSubtitle?: string;
  communityTitle?: string;
  communitySubtitle?: string;
}

export const homePageSectionLabels: Record<HomePageSectionType, string> = {
  hero: "Hero Banner",
  blog: "בלוג",
  shop: "חנות",
  services: "חיפוש שירותים",
  community: "קהילה",
  ad: "באנר/פרסום",
};

function createSectionId(type: HomePageSectionType): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${type}-${crypto.randomUUID()}`;
  }

  return `${type}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function getDefaultSectionProps(
  type: HomePageSectionType,
  legacy: LegacyHomePageContent = {},
): HomePageSectionPropsMap[HomePageSectionType] {
  switch (type) {
    case "hero":
      return {
        title: legacy.heroTitle || "PAWMATE",
        subtitle: legacy.heroSubtitle || "בשבילם, בשבילכם, במקום אחד.",
        description:
          legacy.heroDescription ||
          "הבית של כל מה שבעלי כלבים צריכים — מוצרים, שירותים, ידע וקהילה.",
        ctaText: legacy.heroCta || "לגלות את העולם הכלבי",
        ctaLink: "/shop",
        imageUrl: legacy.heroImage || "",
      };
    case "blog":
      return {
        title: legacy.blogTitle || "הבלוג של סאמר",
        subtitle: legacy.blogSubtitle || "טיפים, סיפורים ועצות מהכלבה הכי חכמה בשכונה",
        articleSlugs: [],
      };
    case "shop":
      return {
        title: legacy.shopTitle || "החנות שלנו",
        subtitle: legacy.shopSubtitle || "מוצרים נבחרים שכל כלב (ובעליו) יאהבו",
        buttonText: "לכל המוצרים",
        buttonLink: "/shop",
        productSlugs: [],
      };
    case "services":
      return {
        title: legacy.servicesTitle || "מחפשים איש מקצוע?",
        subtitle:
          legacy.servicesSubtitle ||
          "מאלפים, וטרינרים, פנסיונים, מטפחים ועוד — הכל במקום אחד",
        placeholder: "חפשו שירות או מקצוע...",
        buttonText: "מצא מאלף / פנסיון / וטרינר קרוב",
        buttonLink: "/services",
      };
    case "community":
      return {
        title: legacy.communityTitle || "נבחנו כבר מעל 500 כלבים ומצאו חבר לחיים",
        subtitle:
          legacy.communitySubtitle ||
          "הקהילה שלנו גדלה כל יום. הצטרפו למאות בעלי כלבים שכבר מצאו את הכל במקום אחד.",
      };
    case "ad":
      return {
        title: "מקום לפרסום שותפים",
        description: "צרו קשר לפרטים על שיתופי פעולה",
        linkText: "צרו קשר",
        linkHref: "/contact",
      };
  }
}

export function getDefaultHomePageSections(
  legacy: LegacyHomePageContent = {},
): HomePageSection[] {
  return [
    {
      id: "home-hero",
      type: "hero",
      enabled: true,
      props: getDefaultSectionProps("hero", legacy) as HeroSectionProps,
    },
    {
      id: "home-blog",
      type: "blog",
      enabled: true,
      props: getDefaultSectionProps("blog", legacy) as BlogSectionProps,
    },
    {
      id: "home-shop",
      type: "shop",
      enabled: true,
      props: getDefaultSectionProps("shop", legacy) as ShopSectionProps,
    },
    {
      id: "home-services",
      type: "services",
      enabled: true,
      props: getDefaultSectionProps("services", legacy) as ServicesSectionProps,
    },
    {
      id: "home-community",
      type: "community",
      enabled: true,
      props: getDefaultSectionProps("community", legacy) as CommunitySectionProps,
    },
    {
      id: "home-ad",
      type: "ad",
      enabled: true,
      props: getDefaultSectionProps("ad", legacy) as AdSectionProps,
    },
  ];
}

export function createHomePageSection(
  type: HomePageSectionType,
  legacy: LegacyHomePageContent = {},
): HomePageSection {
  return {
    id: createSectionId(type),
    type,
    enabled: true,
    props: getDefaultSectionProps(type, legacy),
  } as HomePageSection;
}

export function normalizeHomePageSections(
  value: unknown,
  legacy: LegacyHomePageContent = {},
): HomePageSection[] {
  const defaults = getDefaultHomePageSections(legacy);

  if (!Array.isArray(value)) {
    return defaults;
  }

  const normalized = value
    .map((candidate, index) => {
      if (!candidate || typeof candidate !== "object") {
        return null;
      }

      const section = candidate as Partial<HomePageSection>;
      const fallback = defaults.find((item) => item.type === section.type) || defaults[index];
      if (!fallback) {
        return null;
      }

      return {
        id: typeof section.id === "string" && section.id ? section.id : `${fallback.id}-${index}`,
        type: fallback.type,
        enabled: section.enabled !== false,
        props: {
          ...fallback.props,
          ...(section.props && typeof section.props === "object" ? section.props : {}),
        },
      } as HomePageSection;
    })
    .filter(Boolean) as HomePageSection[];

  return normalized.length > 0 ? normalized : defaults;
}

export function convertHomeSectionsToGenericBlocks(sections: HomePageSection[]): GenericBlock[] {
  const blocks: GenericBlock[] = [];

  sections.filter((section) => section.enabled).forEach((section) => {
    switch (section.type) {
      case "hero": {
        const heroBlock = createGenericBlock("hero_banner");
        blocks.push({
          ...heroBlock,
          enabled: true,
          props: {
            // Preserve the layout defaults (heightPreset, textPosition,
            // imageFocusX/Y, desktopTextSize) from the template, then override
            // the content fields from the home section.
            ...heroBlock.props,
            title: section.props.title,
            subtitle: section.props.subtitle,
            description: section.props.description,
            imageUrl: section.props.imageUrl,
            imageAlt: section.props.title,
            buttonText: section.props.ctaText,
            buttonLink: section.props.ctaLink,
          },
        });
        break;
      }
      case "blog":
        blocks.push({
          ...createGenericBlock("featured_articles"),
          enabled: true,
          props: {
            title: section.props.title,
            subtitle: section.props.subtitle,
            articleSlugs: section.props.articleSlugs,
            buttonText: "לבלוג",
            buttonLink: "/blog",
          },
        });
        break;
      case "shop":
        blocks.push({
          ...createGenericBlock("custom_product_ads"),
          enabled: true,
          props: {
            title: section.props.title,
            subtitle: section.props.subtitle,
            productSlugs: section.props.productSlugs,
            buttonText: section.props.buttonText,
            buttonLink: section.props.buttonLink,
          },
        });
        break;
      case "services":
        blocks.push({
          ...createGenericBlock("headline"),
          enabled: true,
          props: { text: section.props.title, align: "center" },
        });
        blocks.push({
          ...createGenericBlock("subheadline"),
          enabled: true,
          props: { text: section.props.subtitle, align: "center" },
        });
        blocks.push({
          ...createGenericBlock("button"),
          enabled: true,
          props: {
            text: section.props.buttonText,
            href: section.props.buttonLink,
            variant: "cta",
            align: "center",
          },
        });
        break;
      case "community":
        blocks.push({
          ...createGenericBlock("icon_cards"),
          enabled: true,
          props: {
            title: section.props.title,
            subtitle: section.props.subtitle,
            cards: [
              { emoji: "🐾", title: "קהילה", text: "צרו חיבור עם בעלי כלבים נוספים." },
              { emoji: "✨", title: "ידע", text: "גלו תכנים, טיפים והמלצות." },
              { emoji: "🦴", title: "שירותים", text: "מצאו את כל מה שכלב צריך במקום אחד." },
            ],
          },
        });
        break;
      case "ad":
        blocks.push({
          ...createGenericBlock("embed_code"),
          enabled: true,
          props: {
            title: section.props.title,
            description: `${section.props.description} ${section.props.linkText}`.trim(),
            embedCode: `<div class="rounded-xl border border-dashed border-border p-8 text-center">
  <p style="font-weight:600;margin-bottom:8px;">${section.props.title}</p>
  <a href="${section.props.linkHref}" style="color:inherit;text-decoration:underline;">${section.props.linkText}</a>
  <p style="margin-top:8px;">${section.props.description}</p>
</div>`,
          },
        });
        break;
    }
  });

  return blocks;
}
