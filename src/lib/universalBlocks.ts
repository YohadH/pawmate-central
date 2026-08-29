export type GenericBlockType =
  | "hero_banner"
  | "headline"
  | "subheadline"
  | "rich_text"
  | "image"
  | "button"
  | "featured_articles"
  | "featured_products_cards"
  | "split_layout"
  | "icon_cards"
  | "contact_form"
  | "custom_product_ads"
  | "embed_code"
  | "spacer"
  | "custom_css";

export interface GenericBlockUi {
  showBlockLabel: boolean;
  borderRadius: "none" | "sm" | "md" | "lg" | "xl" | "2xl" | "3xl";
  heightPreset: "auto" | "sm" | "md" | "lg" | "xl" | "full";
  padding: "0" | "sm" | "md" | "lg" | "xl";
  align: "left" | "center" | "right";
  generalHeight: number;
  imageHeight: number;
  marginTop: number;
  marginRight: number;
  marginBottom: number;
  marginLeft: number;
  textColor: string;
  backgroundColor: string;
  titleTextMobile: number;
  titleTextDesktop: number;
  subtitleTextMobile: number;
  subtitleTextDesktop: number;
  bodyTextMobile: number;
  bodyTextDesktop: number;
  buttonTextMobile: number;
  buttonTextDesktop: number;
}

interface GenericBlockBase<TType extends GenericBlockType, TProps> {
  id: string;
  type: TType;
  enabled: boolean;
  ui: GenericBlockUi;
  props: TProps;
}

export type HeroBannerBlock = GenericBlockBase<"hero_banner", {
  title: string;
  subtitle: string;
  description: string;
  imageUrl: string;
  imageAlt: string;
  heightPreset: "small" | "medium" | "full";
  textPosition:
    | "top_left"
    | "top_center"
    | "top_right"
    | "center_left"
    | "center"
    | "center_right"
    | "bottom_left"
    | "bottom_center"
    | "bottom_right";
  imageFocusX: "left" | "center" | "right";
  imageFocusY: "top" | "center" | "bottom";
  desktopTextSize: "sm" | "md" | "lg" | "xl";
  buttonText: string;
  buttonLink: string;
}>;

export type HeadlineBlock = GenericBlockBase<"headline", {
  text: string;
  align: "left" | "center" | "right";
}>;

export type SubheadlineBlock = GenericBlockBase<"subheadline", {
  text: string;
  align: "left" | "center" | "right";
}>;

export type RichTextBlock = GenericBlockBase<"rich_text", {
  text: string;
  align: "left" | "center" | "right";
}>;

export type ImageBlock = GenericBlockBase<"image", {
  imageUrl: string;
  alt: string;
  caption: string;
}>;

export type ButtonBlock = GenericBlockBase<"button", {
  text: string;
  href: string;
  variant: "cta" | "warm" | "outline";
  align: "left" | "center" | "right";
}>;

export type FeaturedArticlesBlock = GenericBlockBase<"featured_articles", {
  title: string;
  subtitle: string;
  articleSlugs: string[];
  buttonText: string;
  buttonLink: string;
}>;

export type FeaturedProductsCardsBlock = GenericBlockBase<"featured_products_cards", {
  title: string;
  subtitle: string;
  productSlugs: string[];
  buttonText: string;
  buttonLink: string;
}>;

export type SplitLayoutBlock = GenericBlockBase<"split_layout", {
  title: string;
  text: string;
  imageUrl: string;
  imageAlt: string;
  imageSide: "left" | "right";
  buttonText: string;
  buttonLink: string;
}>;

export type IconCardsBlock = GenericBlockBase<"icon_cards", {
  title: string;
  subtitle: string;
  cards: Array<{
    emoji: string;
    title: string;
    text: string;
    buttonText?: string;
    buttonLink?: string;
  }>;
}>;

export type ContactFormBlock = GenericBlockBase<"contact_form", {
  title: string;
  subtitle: string;
  buttonText: string;
}>;

export type CustomProductAdsBlock = GenericBlockBase<"custom_product_ads", {
  title: string;
  subtitle: string;
  productSlugs: string[];
  buttonText: string;
  buttonLink: string;
}>;

export type EmbedCodeBlock = GenericBlockBase<"embed_code", {
  title: string;
  description: string;
  embedCode: string;
}>;

export type SpacerBlock = GenericBlockBase<"spacer", {
  size: "sm" | "md" | "lg";
}>;

export type CustomCssBlock = GenericBlockBase<"custom_css", {
  css: string;
}>;

export type GenericBlock =
  | HeroBannerBlock
  | HeadlineBlock
  | SubheadlineBlock
  | RichTextBlock
  | ImageBlock
  | ButtonBlock
  | FeaturedArticlesBlock
  | FeaturedProductsCardsBlock
  | SplitLayoutBlock
  | IconCardsBlock
  | ContactFormBlock
  | CustomProductAdsBlock
  | EmbedCodeBlock
  | SpacerBlock
  | CustomCssBlock;

// Maps each block type to its exact block variant, so `createGenericBlock`
// can return the precise variant instead of the whole union — this lets
// callers spread it and override `props` without losing the discriminant.
export type GenericBlockOf<T extends GenericBlockType> = Extract<GenericBlock, { type: T }>;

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
    displayName: "באנר גיבור",
    category: "Layout",
    icon: "hero",
    description: "Full-width hero section with background image, overlay copy, and primary CTA.",
  },
  headline: {
    internalId: "headline",
    displayName: "כותרת",
    category: "Text",
    icon: "type",
    description: "Large section heading for page intros and content breaks.",
  },
  subheadline: {
    internalId: "subheadline",
    displayName: "תת-כותרת",
    category: "Text",
    icon: "type",
    description: "Secondary heading or supporting line below a main title.",
  },
  rich_text: {
    internalId: "rich_text",
    displayName: "טקסט עשיר",
    category: "Text",
    icon: "pilcrow",
    description: "Paragraph block for descriptive copy and simple body content.",
  },
  image: {
    internalId: "image",
    displayName: "תמונה",
    category: "Media",
    icon: "image",
    description: "Standalone image with optional alt text and caption.",
  },
  button: {
    internalId: "button",
    displayName: "כפתור",
    category: "Actions",
    icon: "mouse-pointer",
    description: "Clickable CTA button with link target and style variant.",
  },
  featured_articles: {
    internalId: "featured_articles",
    displayName: "מאמרים מומלצים",
    category: "Content",
    icon: "newspaper",
    description: "Blog/article spotlight section using selected articles from your content library.",
  },
  featured_products_cards: {
    internalId: "featured_products_cards",
    displayName: "כרטיסי מוצרים מומלצים",
    category: "Content",
    icon: "package",
    description: "Selected shop products shown as a static card grid.",
  },
  split_layout: {
    internalId: "split_layout",
    displayName: "פריסה מפוצלת",
    category: "Media",
    icon: "columns",
    description: "Two-column block with image, text, and optional CTA.",
  },
  icon_cards: {
    internalId: "icon_cards",
    displayName: "כרטיסים עם אייקונים",
    category: "Content",
    icon: "cards",
    description: "Simple card grid for dogs, values, features, testimonials, or team highlights.",
  },
  contact_form: {
    internalId: "contact_form",
    displayName: "טופס יצירת קשר",
    category: "Forms",
    icon: "mail",
    description: "Lead form block with title, supporting text, and submit CTA.",
  },
  custom_product_ads: {
    internalId: "custom_product_ads",
    displayName: "קרוסלת מוצרים מומלצים",
    category: "Content",
    icon: "package",
    description: "Selected shop products shown in a carousel with navigation controls.",
  },
  embed_code: {
    internalId: "embed_code",
    displayName: "קוד הטמעה",
    category: "Advanced",
    icon: "panel",
    description: "Paste Google AdSense, iframe, partner widget, or custom embed code.",
  },
  spacer: {
    internalId: "spacer",
    displayName: "רווח",
    category: "Layout",
    icon: "space",
    description: "Vertical spacing block to create rhythm between sections.",
  },
  custom_css: {
    internalId: "custom_css",
    displayName: "CSS מותאם אישית",
    category: "Advanced",
    icon: "code",
    description: "Page-scoped CSS for one-off styling overrides.",
  },
};

const defaultBlockUi: GenericBlockUi = {
  showBlockLabel: false,
  borderRadius: "2xl",
  heightPreset: "auto",
  padding: "0",
  align: "center",
  generalHeight: 0,
  imageHeight: 0,
  marginTop: 0,
  marginRight: 0,
  marginBottom: 0,
  marginLeft: 0,
  textColor: "",
  backgroundColor: "",
  titleTextMobile: 32,
  titleTextDesktop: 48,
  subtitleTextMobile: 20,
  subtitleTextDesktop: 28,
  bodyTextMobile: 16,
  bodyTextDesktop: 20,
  buttonTextMobile: 14,
  buttonTextDesktop: 16,
};

function generateId(type: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${type}-${crypto.randomUUID()}`;
  }

  return `${type}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function createBaseBlock<TType extends GenericBlockType, TProps>(
  type: TType,
  props: TProps,
): GenericBlockBase<TType, TProps> {
  return {
    id: generateId(type),
    type,
    enabled: true,
    ui: { ...defaultBlockUi },
    props,
  };
}

export function createGenericBlock<T extends GenericBlockType>(type: T): GenericBlockOf<T>;
export function createGenericBlock(type: GenericBlockType): GenericBlock {
  switch (type) {
    case "hero_banner":
      return createBaseBlock(type, {
        title: "PAWMATE",
        subtitle: "בשבילם, בשבילכם, במקום אחד.",
        description: "הבית של כל מה שבעלי כלבים צריכים - מוצרים, שירותים, ידע וקהילה.",
        imageUrl: "",
        imageAlt: "Hero image",
        heightPreset: "medium" as const,
        textPosition: "center_left" as const,
        imageFocusX: "center" as const,
        imageFocusY: "center" as const,
        desktopTextSize: "lg" as const,
        buttonText: "לגלות את העולם הכלבי",
        buttonLink: "/shop",
      });
    case "headline":
      return createBaseBlock(type, { text: "New headline", align: "center" as const });
    case "subheadline":
      return createBaseBlock(type, { text: "Supporting subheadline", align: "center" as const });
    case "rich_text":
      return createBaseBlock(type, { text: "Write your content here.", align: "center" as const });
    case "image":
      return createBaseBlock(type, { imageUrl: "", alt: "", caption: "" });
    case "button":
      return createBaseBlock(type, { text: "Learn more", href: "/", variant: "cta" as const, align: "center" as const });
    case "featured_articles":
      return createBaseBlock(type, {
        title: "Featured articles",
        subtitle: "Highlight selected articles from your blog.",
        articleSlugs: [],
        buttonText: "Read the blog",
        buttonLink: "/blog",
      });
    case "featured_products_cards":
      return createBaseBlock(type, {
        title: "Featured products",
        subtitle: "Show selected products in a clean card grid.",
        productSlugs: [],
        buttonText: "Shop now",
        buttonLink: "/shop",
      });
    case "split_layout":
      return createBaseBlock(type, {
        title: "Story block",
        text: "Use this block for brand story, service explanation, or a founder note.",
        imageUrl: "",
        imageAlt: "",
        imageSide: "left" as const,
        buttonText: "",
        buttonLink: "/",
      });
    case "icon_cards":
      return createBaseBlock(type, {
        title: "Cards section",
        subtitle: "Use these cards for dogs, values, testimonials, or highlights.",
        cards: [
          { emoji: "🐾", title: "Card one", text: "Add supporting text here.", buttonText: "", buttonLink: "/" },
          { emoji: "✨", title: "Card two", text: "Add supporting text here.", buttonText: "", buttonLink: "/" },
          { emoji: "🦴", title: "Card three", text: "Add supporting text here.", buttonText: "", buttonLink: "/" },
        ],
      });
    case "contact_form":
      return createBaseBlock(type, {
        title: "Contact form",
        subtitle: "Let visitors leave their details and message.",
        buttonText: "Send message",
      });
    case "custom_product_ads":
      return createBaseBlock(type, {
        title: "Featured products",
        subtitle: "Show selected products in an ad-style spotlight block.",
        productSlugs: [],
        buttonText: "Shop now",
        buttonLink: "/shop",
      });
    case "embed_code":
      return createBaseBlock(type, {
        title: "Embed slot",
        description: "Paste Google AdSense code, iframe, or partner widget here.",
        embedCode: "",
      });
    case "spacer":
      return createBaseBlock(type, { size: "md" as const });
    case "custom_css":
      return createBaseBlock(type, { css: "" });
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
        ui: {
          ...defaultBlockUi,
          ...(block.ui && typeof block.ui === "object" ? block.ui : {}),
        },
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
