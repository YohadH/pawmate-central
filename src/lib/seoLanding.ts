// PAW-SEO-1 — /find/:category/:city SEO landing pages.
//
// Pure data + helpers (no React) so they are unit-testable and shared by the
// landing page, the /find index and the tests. The slug lists live in
// src/data/seoLandingTaxonomy.json so scripts/generate-sitemap.mjs reads the
// exact same list (no drift between routes and sitemap).
//
// Copy rules: every claim here must be true of the product today. The matching
// questionnaire (MatchingWizard) asks about the dog's behaviour (reaction to dogs
// and strangers, reactivity, anxiety, energy, age/puppy, size) and the match
// engine ranks providers by what they declared they accept. No prices, counts,
// ratings or "verified" claims are made here.

import taxonomy from "@/data/seoLandingTaxonomy.json";
import type { MarketplaceProvider } from "@/lib/marketplaceData";
import { normalizeCityName, sameRegion } from "@/lib/cityRegion";

export const SITE_URL = "https://pawmate.co.il";

export interface LandingCity {
  slug: string;
  name: string;
  region: string;
  aliases: string[];
}

export interface LandingFaq {
  q: string;
  a: string;
}

export interface LandingCategory {
  slug: string;
  name: string;
  /** Search-style noun phrase, e.g. "מאלף כלבים" → H1 "מאלף כלבים בחיפה". */
  heading: string;
  /** Short label used on the /find index. */
  shortLabel: string;
  description: (city: string) => string;
  intro: (city: string) => string[];
  faq: (city: string) => LandingFaq[];
}

type CategoryCopy = Omit<LandingCategory, "slug" | "name">;

const QUESTIONNAIRE_FAQ = (city: string, provider: string): LandingFaq => ({
  q: `איך PawMate בוחרת ${provider} ב${city}?`,
  a: `ממלאים שאלון קצר על הכלב: איך הוא מגיב לכלבים ולאנשים, האם הוא תגובתי או חרדתי, רמת האנרגיה, הגודל והגיל. PawMate מדרגת את נותני השירות לפי מה שהם הצהירו שהם מקבלים, ומסמנת גם מי לא מתאים ולמה.`,
});

const EMPTY_FAQ = (city: string): LandingFaq => ({
  q: `מה עושים אם אין עדיין נותני שירות ב${city} ברשימה?`,
  a: `הרשימה כוללת רק עסקים אמיתיים שפורסמו באתר, והיא מתעדכנת. אפשר למלא את שאלון ההתאמה ולקבל התאמות גם מהאזור הקרוב, או לחזור לעמוד הזה בהמשך.`,
});

const CATEGORY_COPY: Record<string, CategoryCopy> = {
  training: {
    heading: "מאלף כלבים",
    shortLabel: "מאלפי כלבים",
    description: (city) =>
      `מחפשים מאלף כלבים ב${city}? PawMate מתאימה מאלף לפי התנהגות הכלב: כלב תגובתי, חרדתי, גור חדש או כלב שמושך ברצועה.`,
    intro: (city) => [
      `לא כל מאלף מתאים לכל כלב. כלב תגובתי שמתפרץ על כלבים ברחוב, כלב עם חרדת נטישה וגור שרק הגיע הביתה צריכים גישות עבודה שונות.`,
      `ב-PawMate מספרים לנו על הכלב, ואנחנו מציגים מאלפים שהצהירו שהם עובדים עם כלבים כמו שלכם. אנחנו מעדיפים נותני שירות ב${city} ובאזור, כולל סימון ברור כשמאלף לא מקבל כלבים תוקפניים.`,
    ],
    faq: (city) => [
      {
        q: `איך מוצאים מאלף לכלב תגובתי ב${city}?`,
        a: `בשאלון ההתאמה מסמנים ריאקטיביות כצורך ומתארים איך הכלב מתנהג ליד כלבים וזרים. אם הכלב תוקפני, ההתאמה מסמנת מאלפים שלא מקבלים כלבים תוקפניים. כדאי לשאול כל מאלף לפני פגישה ראשונה על הניסיון שלו עם כלבים תגובתיים ועל שיטת העבודה.`,
      },
      QUESTIONNAIRE_FAQ(city, "מאלף כלבים"),
      {
        q: "מאלפים עובדים גם עם גורים?",
        a: "חלק מהמאלפים מתמחים בגורים וחלק לא. כשמציינים בשאלון שמדובר בגור, ההתאמה מעדיפה מאלפים שהצהירו שהם עובדים עם גורים.",
      },
      EMPTY_FAQ(city),
    ],
  },
  boarding: {
    heading: "פנסיון לכלבים",
    shortLabel: "פנסיון ובית יום",
    description: (city) =>
      `פנסיון לכלבים ובית יום ב${city}: מצאו מקום שמתאים לאופי של הכלב שלכם, גם אם הוא חרדתי, לא מסתדר עם כלבים או גור.`,
    intro: (city) => [
      `פנסיון טוב לכלב אחד יכול להיות חוויה קשה לכלב אחר. כלב שלא מסתדר עם כלבים, כלב עם חרדת נטישה או כלב לא מסורס צריכים מקום שמוכן לקבל אותם.`,
      `PawMate מציגה פנסיונים ובתי יום ב${city} והסביבה, ומתאימה ביניהם לבין הכלב לפי מה שכל מקום הצהיר שהוא מקבל: גודל, רמת אנרגיה, כלבים חרדתיים וכלבים לא מסורסים.`,
    ],
    faq: (city) => [
      {
        q: `איך בוחרים פנסיון לכלב חרדתי ב${city}?`,
        a: "מציינים בשאלון שהכלב חרדתי או שהוא מתקשה להישאר לבד. ההתאמה מעדיפה מקומות שהצהירו שהם מקבלים כלבים חרדתיים. מומלץ לבקש ביקור היכרות לפני שהייה ארוכה.",
      },
      QUESTIONNAIRE_FAQ(city, "פנסיון"),
      {
        q: "מה ההבדל בין פנסיון לבית יום?",
        a: "בפנסיון הכלב נשאר גם ללילה, ובבית יום הוא שוהה במהלך היום וחוזר הביתה. בכרטיס של כל עסק מופיעים סוגי השירות שהוא מציע.",
      },
      EMPTY_FAQ(city),
    ],
  },
  "health-rehab": {
    heading: "בריאות ושיקום לכלבים",
    shortLabel: "בריאות ושיקום",
    description: (city) =>
      `בריאות ושיקום לכלבים ב${city}: פיזיותרפיה, שיקום וטיפול. PawMate מתאימה נותן שירות לפי הכלב, כולל כלבים שקשה להם עם מגע.`,
    intro: (city) => [
      `שיקום אחרי ניתוח, כלב מבוגר עם קשיי תנועה או כלב שלא מרשה לגעת בו: כל מצב כזה דורש איש מקצוע שמתאים לכלב הספציפי.`,
      `ב-PawMate מציינים את הרגישויות של הכלב, למשל קושי במגע או בקבלת תרופות, ומקבלים נותני שירות בתחום הבריאות והשיקום שמתאימים לו, בעדיפות לנותני שירות ב${city} ובאזור.`,
    ],
    faq: (city) => [
      {
        q: "האם PawMate מחליפה ביקור אצל וטרינר?",
        a: "לא. PawMate עוזרת למצוא נותני שירות בתחום הבריאות והשיקום. בכל מצב רפואי דחוף פנו לווטרינר או למרפאת חירום.",
      },
      QUESTIONNAIRE_FAQ(city, "נותן שירות בתחום הבריאות והשיקום"),
      EMPTY_FAQ(city),
    ],
  },
  sport: {
    heading: "ספורט ופעילות לכלבים",
    shortLabel: "ספורט ופעילות",
    description: (city) =>
      `ספורט ופעילות לכלבים ב${city}: אג׳יליטי, ריצה ופעילות גופנית. התאמה לפי רמת האנרגיה וההתנהגות של הכלב.`,
    intro: (city) => [
      `לכלב עם הרבה אנרגיה פעילות מסודרת יכולה לשנות את כל היום, וגם את ההתנהגות בבית. אבל כלב שלא מסתדר עם כלבים אחרים צריך מסגרת שמתאימה לו.`,
      `PawMate מציגה נותני שירות לספורט ופעילות ב${city} והסביבה, ומתאימה ביניהם לבין הכלב לפי רמת האנרגיה, הגודל וההתנהגות שלו ליד כלבים.`,
    ],
    faq: (city) => [
      {
        q: "איזו פעילות מתאימה לכלב עם הרבה אנרגיה?",
        a: "זה תלוי בכלב: גיל, גודל ומצב גופני. בשאלון מציינים את רמת האנרגיה, וההתאמה מעדיפה נותני שירות שהצהירו שהם עובדים עם כלבים ברמת אנרגיה כזו.",
      },
      QUESTIONNAIRE_FAQ(city, "פעילות"),
      EMPTY_FAQ(city),
    ],
  },
  grooming: {
    heading: "מספרה וטיפוח לכלבים",
    shortLabel: "טיפוח ומספרות",
    description: (city) =>
      `מספרה וטיפוח לכלבים ב${city}: תספורת, רחצה וציפורניים, עם התאמה לכלבים שפוחדים מאמבטיה, מייבש או מגע.`,
    intro: (city) => [
      `יש כלבים שנהנים מטיפוח ויש כאלה שהמייבש, האמבטיה או גזיזת הציפורניים מלחיצים אותם מאוד. ספר שמכיר כלבים כאלה עושה את כל ההבדל.`,
      `בשאלון של PawMate מספרים אם הכלב מרשה מגע, אם הוא פוחד מאמבטיה או מייבש ואם הוא נלחץ בזמן טיפוח, ומקבלים נותני שירות לטיפוח שמתאימים לו, בעדיפות לנותני שירות ב${city} ובאזור.`,
    ],
    faq: (city) => [
      {
        q: "מה עושים כשהכלב נלחץ או תוקפני בזמן טיפוח?",
        a: "עונים על זה בשאלון. אם מסמנים שהכלב תוקפני, ההתאמה מסמנת נותני שירות שלא מקבלים כלבים תוקפניים, כדי שתדעו את זה לפני שאתם קובעים תור.",
      },
      QUESTIONNAIRE_FAQ(city, "מספרה לכלבים"),
      EMPTY_FAQ(city),
    ],
  },
  exhibitions: {
    heading: "הכנה לתחרויות ותצוגות כלבים",
    shortLabel: "תחרויות ותצוגות",
    description: (city) =>
      `הכנה לתחרויות ותצוגות כלבים ב${city}: אנשי מקצוע לתחרויות גזע ותצוגות, עם התאמה לכלב שלכם.`,
    intro: (city) => [
      `הכנה לתצוגה או לתחרות גזע דורשת עבודה עקבית על הצגה, טיפוח והתנהגות בסביבה עמוסה בכלבים ובאנשים.`,
      `PawMate מציגה אנשי מקצוע בתחום התחרויות והתצוגות ב${city} והסביבה, ומתאימה ביניהם לבין הכלב לפי הגיל, הגודל וההתנהגות שלו.`,
    ],
    faq: (city) => [QUESTIONNAIRE_FAQ(city, "איש מקצוע לתצוגות"), EMPTY_FAQ(city)],
  },
  walker: {
    heading: "דוג ווקר (טיולון)",
    shortLabel: "דוג ווקרים",
    description: (city) =>
      `דוג ווקר ב${city}: טיולון שמתאים לכלב שלכם, גם אם הוא מושך ברצועה, תגובתי לכלבים, לאנשים או לרכבים.`,
    intro: (city) => [
      `טיול עם כלב שמושך ברצועה או מגיב לכלבים ולרכבים הוא לא טיול רגיל. טיולון שלא מכיר כלבים כאלה עלול להפוך כל יציאה למלחיצה.`,
      `בשאלון של PawMate עונים אם הכלב תגובתי לכלבים, לאנשים או לרכבים ואם הוא מושך ברצועה. ההתאמה מעדיפה טיולונים ב${city} ובאזור שמקבלים את רמת התגובתיות של הכלב, ומסמנת את מי שלא.`,
    ],
    faq: (city) => [
      {
        q: `איך מוצאים דוג ווקר לכלב תגובתי ב${city}?`,
        a: "בשאלון מסמנים את סוג התגובתיות. טיולון שהצהיר שאינו מקבל את רמת התגובתיות של הכלב מסומן כלא מתאים, ומי שכן מקבל מקבל עדיפות בתוצאות.",
      },
      QUESTIONNAIRE_FAQ(city, "דוג ווקר"),
      EMPTY_FAQ(city),
    ],
  },
  "pet-sitter": {
    heading: "פט סיטר לכלבים",
    shortLabel: "פט סיטרים",
    description: (city) =>
      `פט סיטר לכלבים ב${city}: מטפל שמגיע אליכם הביתה, עם התאמה לכלבים שנובחים על אורחים, חרדתיים או צריכים תרופות.`,
    intro: (city) => [
      `פט סיטר נכנס לבית שלכם, ולכן חשוב במיוחד איך הכלב מגיב לאנשים זרים, אם הוא צריך תרופות ואם הוא מסוגל להישאר לבד כמה שעות.`,
      `בשאלון של PawMate עונים בדיוק על השאלות האלה, ומקבלים מטפלים ביתיים שמתאימים לכלב שלכם, בעדיפות למטפלים ב${city} ובאזור.`,
    ],
    faq: (city) => [
      {
        q: "מה ההבדל בין פט סיטר לפנסיון?",
        a: "פט סיטר מטפל בכלב בבית שלכם, כך שהכלב נשאר בסביבה המוכרת לו. בפנסיון הכלב שוהה במקום של נותן השירות.",
      },
      QUESTIONNAIRE_FAQ(city, "פט סיטר"),
      EMPTY_FAQ(city),
    ],
  },
};

export const LANDING_CATEGORIES: LandingCategory[] = taxonomy.categories.map((c) => {
  const copy = CATEGORY_COPY[c.slug];
  if (!copy) throw new Error(`seoLanding: missing copy for category "${c.slug}"`);
  return { slug: c.slug, name: c.name, ...copy };
});

export const LANDING_CITIES: LandingCity[] = taxonomy.cities.map((c) => ({ ...c }));

export const getLandingCategory = (slug: string | undefined): LandingCategory | undefined =>
  LANDING_CATEGORIES.find((c) => c.slug === slug);

export const getLandingCity = (slug: string | undefined): LandingCity | undefined =>
  LANDING_CITIES.find((c) => c.slug === slug);

export const landingPath = (categorySlug: string, citySlug: string) => `/find/${categorySlug}/${citySlug}`;

export { normalizeCityName };

export const providerInCity = (provider: Pick<MarketplaceProvider, "city">, city: LandingCity): boolean => {
  const target = normalizeCityName(provider.city);
  if (!target) return false;
  return [city.name, ...city.aliases].some((name) => normalizeCityName(name) === target);
};

/** Published providers of this category in this city. Never invents providers. */
export const filterLandingProviders = (
  providers: MarketplaceProvider[],
  category: LandingCategory,
  city: LandingCity,
): MarketplaceProvider[] =>
  providers.filter((p) => p.isPublished && p.categoryId === category.slug && providerInCity(p, city));

/** Published providers of this category elsewhere in the same region (not in the city itself). */
export const filterRegionProviders = (
  providers: MarketplaceProvider[],
  category: LandingCategory,
  city: LandingCity,
): MarketplaceProvider[] =>
  providers.filter(
    (p) => p.isPublished && p.categoryId === category.slug && !providerInCity(p, city) && sameRegion(p.region, city.region),
  );

export const landingTitle = (category: LandingCategory, city: LandingCity) => `${category.heading} ב${city.name}`;

/**
 * JSON-LD for a landing page: BreadcrumbList + ItemList (providers) + FAQPage in
 * one @graph. Provider items are built from an explicit allowlist of fields —
 * never phone / whatsapp (PAW-REVEAL-TRACK: contact details are reveal-gated).
 * Pass `providers = null` when the provider list is unknown (loading or fetch
 * failed): the ItemList is then omitted rather than claiming "0 providers".
 */
export const buildLandingJsonLd = (
  category: LandingCategory,
  city: LandingCity,
  providers: MarketplaceProvider[] | null,
): Record<string, unknown> => {
  const pageUrl = `${SITE_URL}${landingPath(category.slug, city.slug)}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "PawMate", item: `${SITE_URL}/` },
          { "@type": "ListItem", position: 2, name: "מציאת נותני שירות לכלבים", item: `${SITE_URL}/find` },
          { "@type": "ListItem", position: 3, name: landingTitle(category, city), item: pageUrl },
        ],
      },
      ...(providers === null ? [] : [{
        "@type": "ItemList",
        name: landingTitle(category, city),
        url: pageUrl,
        numberOfItems: providers.length,
        itemListElement: providers.map((p, index) => ({
          "@type": "ListItem",
          position: index + 1,
          item: {
            "@type": "LocalBusiness",
            name: p.name,
            url: `${SITE_URL}/services/${p.slug}`,
            ...(p.shortDescription ? { description: p.shortDescription } : {}),
            address: {
              "@type": "PostalAddress",
              addressLocality: p.city || city.name,
              addressCountry: "IL",
            },
          },
        })),
      }]),
      {
        "@type": "FAQPage",
        mainEntity: category.faq(city.name).map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ],
  };
};
