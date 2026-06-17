import { createGenericBlock, type GenericBlock } from "@/lib/universalBlocks";

export const ABOUT_PAGE_SECTIONS_KEY = "page_builder_about";
export const SERVICES_PAGE_SECTIONS_KEY = "page_builder_services";
export const CONTACT_PAGE_SECTIONS_KEY = "page_builder_contact";

export type AboutSectionType = "hero" | "story" | "dogs" | "mission";
export type ServicesSectionType = "hero" | "login_cta";
export type ContactSectionType = "hero" | "form";

export interface AboutHeroSection {
  id: string;
  type: "hero";
  enabled: boolean;
  props: {
    title: string;
    subtitle: string;
  };
}

export interface AboutStorySection {
  id: string;
  type: "story";
  enabled: boolean;
  props: {
    title: string;
    description: string;
    imageUrl: string;
  };
}

export interface AboutDogsSection {
  id: string;
  type: "dogs";
  enabled: boolean;
  props: {
    title: string;
    cards: Array<{
      emoji: string;
      name: string;
      description: string;
    }>;
  };
}

export interface AboutMissionSection {
  id: string;
  type: "mission";
  enabled: boolean;
  props: {
    title: string;
    description: string;
  };
}

export type AboutSection = AboutHeroSection | AboutStorySection | AboutDogsSection | AboutMissionSection;

export interface ServicesHeroSection {
  id: string;
  type: "hero";
  enabled: boolean;
  props: {
    title: string;
    subtitle: string;
    imageUrl: string;
  };
}

export interface ServicesLoginCtaSection {
  id: string;
  type: "login_cta";
  enabled: boolean;
  props: {
    title: string;
    subtitle: string;
    buttonText: string;
    buttonLink: string;
  };
}

export type ServicesMarketingSection = ServicesHeroSection | ServicesLoginCtaSection;

export interface ContactHeroSection {
  id: string;
  type: "hero";
  enabled: boolean;
  props: {
    title: string;
    subtitle: string;
  };
}

export interface ContactFormSection {
  id: string;
  type: "form";
  enabled: boolean;
  props: {
    title: string;
    subtitle: string;
    buttonText: string;
  };
}

export type ContactSection = ContactHeroSection | ContactFormSection;

function createId(prefix: string) {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function getDefaultAboutSections(legacy: {
  title?: string;
  subtitle?: string;
  storyTitle?: string;
  storyDescription?: string;
  imageUrl?: string;
  missionTitle?: string;
  missionDescription?: string;
  dogs?: Array<{ emoji: string; name: string; description: string }>;
} = {}): AboutSection[] {
  return [
    {
      id: "about-hero",
      type: "hero",
      enabled: true,
      props: {
        title: legacy.title || "הסיפור שמאחורי PawMate",
        subtitle:
          legacy.subtitle ||
          "מתרחיש חירום, כלב אחד, וחיפוש שנגמר בלי תשובה — לפלטפורמה שרצינו שהייתה קיימת",
      },
    },
    {
      id: "about-story",
      type: "story",
      enabled: true,
      props: {
        title: legacy.storyTitle || "טל — המייסדת",
        description:
          legacy.storyDescription ||
          "אני עוסקת בכלבים כמעט כל חיי.\n\nאילפתי, עבדתי בפנסיונות, התנדבתי במקלטים, ליוויתי ווטרינרים בשגרה היומית, ועבדתי עם תכניות כלב בבתי-ספר. ראיתי כלבים בכל מצב אפשרי — חרדתיים, תגובתיים, ״קשים״ שאף אחד לא ידע איך לעזור להם. ידעתי מה הם צריכים ואיך למצוא להם את האדם הנכון.\n\nואז הגיעה אותה ערב עם סאמר.\n\nסאמר — שחורה, חזה לבן — נקלעה לצרה. ורגע לא ידעתי לאן לפנות. למרות כל הניסיון שצברתי, מצאתי את עצמי מול רשימות טלפון ישנות, דפים באינסטגרם שלא ענו, ושמות שקיבלתי בווטסאפ מאנשים שלא הכרתי. שאלתי עשרה אנשים וקיבלתי עשר תשובות שונות.\n\nברגע ההוא הבנתי שהבעיה לא הייתה שלי — היא הייתה בתוך הענף. אין מקום אחד שמאגד את כל מה שבעל כלב צריך: שירותים מאומתים, אנשי מקצוע שמתאימים לכלב הספציפי שלו, ומידע אמין שאפשר לסמוך עליו בשעת לחץ.\n\nPawMate נולדה מאותו רגע חיפוש.",
        imageUrl: legacy.imageUrl || "",
      },
    },
    {
      id: "about-dogs",
      type: "dogs",
      enabled: true,
      props: {
        title: "הכירו את החבורה",
        cards:
          legacy.dogs || [
            {
              emoji: "🐕",
              name: "סאמר",
              description:
                "שחורה, חזה לבן, ולב ענק. סאמר היא הסיבה ש-PawMate קיימת — הרגע שבו הבנו שחייב להיות מקום אחד אמין שאפשר לפנות אליו בשעת צורך.",
            },
            {
              emoji: "🚀",
              name: "רוקט",
              description:
                "לשעבר ״ליבי״, קיבל שם חדש לפני כחצי שנה. עם דחף משחק אדיר ורצון ענק לעשות — ובלי עניין מיוחד בפינוקים. מזכיר לנו שכל כלב מגיב אחרת, וכל התאמה חייבת להתחיל מהכלב עצמו.",
            },
            {
              emoji: "🐾",
              name: "מילו",
              description:
                "גדול, בררן עם כלבים אחרים, ורגיש לרעמים ופיצוצים. מטייל נפלא ברצועה ועצלן ברוב הזמן — עד שרוקט מגיע. מייצג את הכלבים ה״מורכבים״ שדורשים פרופיל מדויק, לא רק שם ועיר.",
            },
          ],
      },
    },
    {
      id: "about-mission",
      type: "mission",
      enabled: true,
      props: {
        title: legacy.missionTitle || "למה PawMate שונה",
        description:
          legacy.missionDescription ||
          "אנחנו לא ספר טלפונים. אנחנו שואלים שאלות — על הכלב שלכם, על האישיות שלו, על מה שמאתגר אתכם — ומוצאים את איש המקצוע שמתאים לו ספציפית. לא לפי מיקום בלבד. לפי כלב.",
      },
    },
  ];
}

export function normalizeAboutSections(value: unknown, legacy?: Parameters<typeof getDefaultAboutSections>[0]): AboutSection[] {
  const defaults = getDefaultAboutSections(legacy);
  if (!Array.isArray(value)) return defaults;
  const normalized = value
    .map((candidate, index) => {
      if (!candidate || typeof candidate !== "object") return null;
      const fallback = defaults[index] || defaults[0];
      const section = candidate as Partial<AboutSection>;
      if (!fallback) return null;
      return {
        id: typeof section.id === "string" ? section.id : fallback.id,
        type: section.type || fallback.type,
        enabled: section.enabled !== false,
        props: { ...fallback.props, ...(section.props && typeof section.props === "object" ? section.props : {}) },
      } as AboutSection;
    })
    .filter(Boolean) as AboutSection[];
  return normalized.length > 0 ? normalized : defaults;
}

export function createAboutSection(type: AboutSectionType): AboutSection {
  const defaults = getDefaultAboutSections();
  const template = defaults.find((section) => section.type === type) || defaults[0];
  return { ...template, id: createId(`about-${type}`) } as AboutSection;
}

export function getDefaultServicesSections(legacy: {
  title?: string;
  subtitle?: string;
  imageUrl?: string;
} = {}): ServicesMarketingSection[] {
  return [
    {
      id: "services-hero",
      type: "hero",
      enabled: true,
      props: {
        title: legacy.title || "מדריך השירותים",
        subtitle: legacy.subtitle || "מצאו את אנשי המקצוע הטובים ביותר לכלב שלכם",
        imageUrl: legacy.imageUrl || "",
      },
    },
    {
      id: "services-login-cta",
      type: "login_cta",
      enabled: true,
      props: {
        title: "רוצים המלצות מותאמות לכלב שלכם?",
        subtitle: "התחברו וצרו פרופיל כלב כדי לקבל התאמות אישיות לנותני השירות הטובים ביותר",
        buttonText: "התחברות",
        buttonLink: "/login",
      },
    },
  ];
}

export function normalizeServicesSections(
  value: unknown,
  legacy?: Parameters<typeof getDefaultServicesSections>[0],
): ServicesMarketingSection[] {
  const defaults = getDefaultServicesSections(legacy);
  if (!Array.isArray(value)) return defaults;
  const normalized = value
    .map((candidate, index) => {
      if (!candidate || typeof candidate !== "object") return null;
      const fallback = defaults[index] || defaults[0];
      const section = candidate as Partial<ServicesMarketingSection>;
      return {
        id: typeof section.id === "string" ? section.id : fallback.id,
        type: section.type || fallback.type,
        enabled: section.enabled !== false,
        props: { ...fallback.props, ...(section.props && typeof section.props === "object" ? section.props : {}) },
      } as ServicesMarketingSection;
    })
    .filter(Boolean) as ServicesMarketingSection[];
  return normalized.length > 0 ? normalized : defaults;
}

export function createServicesSection(type: ServicesSectionType): ServicesMarketingSection {
  const defaults = getDefaultServicesSections();
  const template = defaults.find((section) => section.type === type) || defaults[0];
  return { ...template, id: createId(`services-${type}`) } as ServicesMarketingSection;
}

export function getDefaultContactSections(legacy: {
  title?: string;
  subtitle?: string;
  buttonText?: string;
} = {}): ContactSection[] {
  return [
    {
      id: "contact-hero",
      type: "hero",
      enabled: true,
      props: {
        title: legacy.title || "צור קשר",
        subtitle:
          legacy.subtitle ||
          "רוצים להצטרף למדריך השירותים? מעוניינים לפרסם? מלאו את הטופס ונחזור אליכם!",
      },
    },
    {
      id: "contact-form",
      type: "form",
      enabled: true,
      props: {
        title: "טופס יצירת קשר",
        subtitle: "מלאו את הפרטים ונחזור אליכם בהקדם",
        buttonText: legacy.buttonText || "שלחו הודעה",
      },
    },
  ];
}

export function normalizeContactSections(
  value: unknown,
  legacy?: Parameters<typeof getDefaultContactSections>[0],
): ContactSection[] {
  const defaults = getDefaultContactSections(legacy);
  if (!Array.isArray(value)) return defaults;
  const normalized = value
    .map((candidate, index) => {
      if (!candidate || typeof candidate !== "object") return null;
      const fallback = defaults[index] || defaults[0];
      const section = candidate as Partial<ContactSection>;
      return {
        id: typeof section.id === "string" ? section.id : fallback.id,
        type: section.type || fallback.type,
        enabled: section.enabled !== false,
        props: { ...fallback.props, ...(section.props && typeof section.props === "object" ? section.props : {}) },
      } as ContactSection;
    })
    .filter(Boolean) as ContactSection[];
  return normalized.length > 0 ? normalized : defaults;
}

export function createContactSection(type: ContactSectionType): ContactSection {
  const defaults = getDefaultContactSections();
  const template = defaults.find((section) => section.type === type) || defaults[0];
  return { ...template, id: createId(`contact-${type}`) } as ContactSection;
}

export function convertAboutSectionsToGenericBlocks(sections: AboutSection[]): GenericBlock[] {
  const blocks: GenericBlock[] = [];

  sections.filter((section) => section.enabled).forEach((section) => {
    if (section.type === "hero") {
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
      return;
    }

    if (section.type === "story") {
      blocks.push({
        ...createGenericBlock("split_layout"),
        enabled: true,
        props: {
          title: section.props.title,
          text: section.props.description,
          imageUrl: section.props.imageUrl,
          imageAlt: section.props.title,
          imageSide: "left",
          buttonText: "",
          buttonLink: "/about",
        },
      });
      return;
    }

    if (section.type === "dogs") {
      blocks.push({
        ...createGenericBlock("icon_cards"),
        enabled: true,
        props: {
          title: section.props.title,
          subtitle: "",
          cards: section.props.cards.map((card) => ({
            emoji: card.emoji,
            title: card.name,
            text: card.description,
          })),
        },
      });
      return;
    }

    blocks.push({
      ...createGenericBlock("rich_text"),
      enabled: true,
      props: {
        text: `${section.props.title}\n\n${section.props.description}`,
        align: "center",
      },
    });
  });

  return blocks;
}

export function convertContactSectionsToGenericBlocks(sections: ContactSection[]): GenericBlock[] {
  const blocks: GenericBlock[] = [];

  sections.filter((section) => section.enabled).forEach((section) => {
    if (section.type === "hero") {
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
      return;
    }

    blocks.push({
      ...createGenericBlock("contact_form"),
      enabled: true,
      props: {
        title: section.props.title,
        subtitle: section.props.subtitle,
        buttonText: section.props.buttonText,
      },
    });
  });

  return blocks;
}
