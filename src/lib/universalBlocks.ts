export type GenericBlockType =
  | "hero_banner"
  | "headline"
  | "subheadline"
  | "rich_text"
  | "image"
  | "button"
  | "featured_articles"
  | "split_layout"
  | "icon_cards"
  | "contact_form"
  | "custom_product_ads"
  | "embed_code"
  | "spacer"
  | "custom_css";

export interface HeroBannerBlock {
  id: string;
  type: "hero_banner";
  enabled: boolean;
  props: {
    title: string;
    subtitle: string;
    description: string;
    imageUrl: string;
    imageAlt: string;
    heightPreset: "small" | "medium" | "full";
    textPosition: "left" | "center" | "right";
    buttonText: string;
    buttonLink: string;
  };
}

export interface HeadlineBlock {
  id: string;
  type: "headline";
  enabled: boolean;
  props: {
    text: string;
    align: "left" | "center" | "right";
  };
}

export interface SubheadlineBlock {
  id: string;
  type: "subheadline";
  enabled: boolean;
  props: {
    text: string;
    align: "left" | "center" | "right";
  };
}

export interface RichTextBlock {
  id: string;
  type: "rich_text";
  enabled: boolean;
  props: {
    text: string;
    align: "left" | "center" | "right";
  };
}

export interface ImageBlock {
  id: string;
  type: "image";
  enabled: boolean;
  props: {
    imageUrl: string;
    alt: string;
    caption: string;
  };
}

export interface ButtonBlock {
  id: string;
  type: "button";
  enabled: boolean;
  props: {
    text: string;
    href: string;
    variant: "cta" | "warm" | "outline";
    align: "left" | "center" | "right";
  };
}

export interface FeaturedArticlesBlock {
  id: string;
  type: "featured_articles";
  enabled: boolean;
  props: {
    title: string;
    subtitle: string;
    articleSlugs: string[];
    buttonText: string;
    buttonLink: string;
  };
}

export interface SplitLayoutBlock {
  id: string;
  type: "split_layout";
  enabled: boolean;
  props: {
    title: string;
    text: string;
    imageUrl: string;
    imageAlt: string;
    imageSide: "left" | "right";
    buttonText: string;
    buttonLink: string;
  };
}

export interface IconCardsBlock {
  id: string;
  type: "icon_cards";
  enabled: boolean;
  props: {
    title: string;
    subtitle: string;
    cards: Array<{
      emoji: string;
      title: string;
      text: string;
    }>;
  };
}

export interface ContactFormBlock {
  id: string;
  type: "contact_form";
  enabled: boolean;
  props: {
    title: string;
    subtitle: string;
    buttonText: string;
  };
}

export interface CustomProductAdsBlock {
  id: string;
  type: "custom_product_ads";
  enabled: boolean;
  props: {
    title: string;
    subtitle: string;
    productSlugs: string[];
    buttonText: string;
    buttonLink: string;
  };
}

export interface EmbedCodeBlock {
  id: string;
  type: "embed_code";
  enabled: boolean;
  props: {
    title: string;
    description: string;
    embedCode: string;
  };
}

export interface SpacerBlock {
  id: string;
  type: "spacer";
  enabled: boolean;
  props: {
    size: "sm" | "md" | "lg";
  };
}

export interface CustomCssBlock {
  id: string;
  type: "custom_css";
  enabled: boolean;
  props: {
    css: string;
  };
}

export type GenericBlock =
  | HeroBannerBlock
  | HeadlineBlock
  | SubheadlineBlock
  | RichTextBlock
  | ImageBlock
  | ButtonBlock
  | FeaturedArticlesBlock
  | SplitLayoutBlock
  | IconCardsBlock
  | ContactFormBlock
  | CustomProductAdsBlock
  | EmbedCodeBlock
  | SpacerBlock
  | CustomCssBlock;

export type GenericBlockDefinition = {
  internalId: GenericBlockType;
  displayName: string;
  category: "Text" | "Media" | "Actions" | "Layout" | "Advanced" | "Content" | "Forms";
  icon: "type" | "pilcrow" | "image" | "mouse-pointer" | "space" | "code" | "package" | "panel" | "newspaper" | "columns" | "cards" | "mail" | "hero";
  description: string;
};

export interface CustomBuilderPage {
  id: string;
  title: string;
  slug: string;
  description: string;
  seoTitle: string;
  seoDescription: string;
  blocks: GenericBlock[];
}

export const CUSTOM_PAGES_KEY = "custom_builder_pages";

export function pageZoneContentKey(pageId: string, zone: "before" | "after"): string {
  return `page_zone_${pageId}_${zone}`;
}

export function fullPageContentKey(pageId: string): string {
  return `page_full_${pageId}`;
}

export const genericBlockRegistry: Record<GenericBlockType, GenericBlockDefinition> = {
  hero_banner: {
    internalId: "hero_banner",
    displayName: "Hero Banner",
    category: "Layout",
    icon: "hero",
    description: "Full-width hero section with background image, overlay copy, and primary CTA.",
  },
  headline: {
    internalId: "headline",
    displayName: "Headline",
    category: "Text",
    icon: "type",
    description: "Large section heading for page intros and content breaks.",
  },
  subheadline: {
    internalId: "subheadline",
    displayName: "Subheadline",
    category: "Text",
    icon: "type",
    description: "Secondary heading or supporting line below a main title.",
  },
  rich_text: {
    internalId: "rich_text",
    displayName: "Rich Text",
    category: "Text",
    icon: "pilcrow",
    description: "Paragraph block for descriptive copy and simple body content.",
  },
  image: {
    internalId: "image",
    displayName: "Image",
    category: "Media",
    icon: "image",
    description: "Standalone image with optional alt text and caption.",
  },
  button: {
    internalId: "button",
    displayName: "Button",
    category: "Actions",
    icon: "mouse-pointer",
    description: "Clickable CTA button with link target and style variant.",
  },
  featured_articles: {
    internalId: "featured_articles",
    displayName: "Featured Articles",
    category: "Content",
    icon: "newspaper",
    description: "Blog/article spotlight section using selected articles from your content library.",
  },
  split_layout: {
    internalId: "split_layout",
    displayName: "Split Layout",
    category: "Media",
    icon: "columns",
    description: "Two-column block with image, text, and optional CTA.",
  },
  icon_cards: {
    internalId: "icon_cards",
    displayName: "Icon Cards",
    category: "Content",
    icon: "cards",
    description: "Simple card grid for dogs, values, features, testimonials, or team highlights.",
  },
  contact_form: {
    internalId: "contact_form",
    displayName: "Contact Form",
    category: "Forms",
    icon: "mail",
    description: "Lead form block with title, supporting text, and submit CTA.",
  },
  custom_product_ads: {
    internalId: "custom_product_ads",
    displayName: "Custom Product Ads",
    category: "Actions",
    icon: "package",
    description: "Internal ad section for selected shop products with full control over titles and CTA.",
  },
  embed_code: {
    internalId: "embed_code",
    displayName: "Embed Code",
    category: "Advanced",
    icon: "panel",
    description: "Paste Google AdSense, iframe, partner widget, or custom embed code.",
  },
  spacer: {
    internalId: "spacer",
    displayName: "Spacer",
    category: "Layout",
    icon: "space",
    description: "Vertical spacing block to create rhythm between sections.",
  },
  custom_css: {
    internalId: "custom_css",
    displayName: "Custom CSS",
    category: "Advanced",
    icon: "code",
    description: "Page-scoped CSS for one-off styling overrides.",
  },
};

function generateId(type: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${type}-${crypto.randomUUID()}`;
  }

  return `${type}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createGenericBlock(type: GenericBlockType): GenericBlock {
  switch (type) {
    case "hero_banner":
      return {
        id: generateId(type),
        type,
        enabled: true,
        props: {
          title: "PAWMATE",
          subtitle: "בשבילם, בשבילכם, במקום אחד.",
          description: "הבית של כל מה שבעלי כלבים צריכים - מוצרים, שירותים, ידע וקהילה.",
          imageUrl: "",
          imageAlt: "Hero image",
          heightPreset: "medium",
          textPosition: "left",
          buttonText: "לגלות את העולם הכלבי",
          buttonLink: "/shop",
        },
      };
    case "headline":
      return { id: generateId(type), type, enabled: true, props: { text: "New headline", align: "center" } };
    case "subheadline":
      return { id: generateId(type), type, enabled: true, props: { text: "Supporting subheadline", align: "center" } };
    case "rich_text":
      return { id: generateId(type), type, enabled: true, props: { text: "Write your content here.", align: "center" } };
    case "image":
      return { id: generateId(type), type, enabled: true, props: { imageUrl: "", alt: "", caption: "" } };
    case "button":
      return { id: generateId(type), type, enabled: true, props: { text: "Learn more", href: "/", variant: "cta", align: "center" } };
    case "featured_articles":
      return {
        id: generateId(type),
        type,
        enabled: true,
        props: {
          title: "Featured articles",
          subtitle: "Highlight selected articles from your blog.",
          articleSlugs: [],
          buttonText: "Read the blog",
          buttonLink: "/blog",
        },
      };
    case "split_layout":
      return {
        id: generateId(type),
        type,
        enabled: true,
        props: {
          title: "Story block",
          text: "Use this block for brand story, service explanation, or a founder note.",
          imageUrl: "",
          imageAlt: "",
          imageSide: "left",
          buttonText: "",
          buttonLink: "/",
        },
      };
    case "icon_cards":
      return {
        id: generateId(type),
        type,
        enabled: true,
        props: {
          title: "Cards section",
          subtitle: "Use these cards for dogs, values, testimonials, or highlights.",
          cards: [
            { emoji: "🐾", title: "Card one", text: "Add supporting text here." },
            { emoji: "✨", title: "Card two", text: "Add supporting text here." },
            { emoji: "🦴", title: "Card three", text: "Add supporting text here." },
          ],
        },
      };
    case "contact_form":
      return {
        id: generateId(type),
        type,
        enabled: true,
        props: {
          title: "Contact form",
          subtitle: "Let visitors leave their details and message.",
          buttonText: "Send message",
        },
      };
    case "custom_product_ads":
      return {
        id: generateId(type),
        type,
        enabled: true,
        props: {
          title: "Featured products",
          subtitle: "Show selected products in an ad-style spotlight block.",
          productSlugs: [],
          buttonText: "Shop now",
          buttonLink: "/shop",
        },
      };
    case "embed_code":
      return {
        id: generateId(type),
        type,
        enabled: true,
        props: {
          title: "Embed slot",
          description: "Paste Google AdSense code, iframe, or partner widget here.",
          embedCode: "",
        },
      };
    case "spacer":
      return { id: generateId(type), type, enabled: true, props: { size: "md" } };
    case "custom_css":
      return { id: generateId(type), type, enabled: true, props: { css: "" } };
  }
}

export function normalizeGenericBlocks(value: unknown): GenericBlock[] {
  if (!Array.isArray(value)) return [];

  return value
    .map((candidate) => {
      if (!candidate || typeof candidate !== "object") return null;
      const block = candidate as Partial<GenericBlock> & { type?: GenericBlockType };
      if (!block.type || !(block.type in genericBlockRegistry)) return null;
      const template = createGenericBlock(block.type);
      return {
        ...template,
        ...block,
        props: {
          ...template.props,
          ...(block.props && typeof block.props === "object" ? block.props : {}),
        },
      } as GenericBlock;
    })
    .filter(Boolean) as GenericBlock[];
}

export function normalizeCustomPages(value: unknown): CustomBuilderPage[] {
  if (!Array.isArray(value)) return [];

  return value
    .map((candidate) => {
      if (!candidate || typeof candidate !== "object") return null;
      const page = candidate as Partial<CustomBuilderPage>;
      if (!page.id || !page.slug || !page.title) return null;
      return {
        id: page.id,
        title: page.title,
        slug: page.slug,
        description: page.description || "",
        seoTitle: page.seoTitle || page.title,
        seoDescription: page.seoDescription || page.description || "",
        blocks: normalizeGenericBlocks(page.blocks),
      } satisfies CustomBuilderPage;
    })
    .filter(Boolean) as CustomBuilderPage[];
}

export function createCustomBuilderPage(): CustomBuilderPage {
  const id = generateId("page");
  return {
    id,
    title: "New Page",
    slug: `new-page-${id.slice(-6)}`,
    description: "",
    seoTitle: "New Page",
    seoDescription: "",
    blocks: [
      createGenericBlock("headline"),
      createGenericBlock("rich_text"),
      createGenericBlock("button"),
    ],
  };
}
