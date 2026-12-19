import { useEffect, useState } from "react";

import SEOHead from "@/components/SEOHead";
import Layout from "@/components/Layout";
import { GenericBlocksRenderer } from "@/components/page-builder/GenericBlocksRenderer";
import { HomePageSections } from "@/components/page-builder/HomePageSections";
import { PageZoneRenderer } from "@/components/page-builder/PageZoneRenderer";
import heroImg from "@/assets/hero-summer.jpg";
import { useCMS } from "@/contexts/CMSContext";
import { getArticles, getProducts } from "@/lib/cmsData";
import {
  HOME_PAGE_SECTIONS_KEY,
  getDefaultHomePageSections,
  normalizeHomePageSections,
  type HomePageSection,
} from "@/lib/homePageBuilder";
import { fullPageContentKey, normalizeGenericBlocks } from "@/lib/universalBlocks";
import type { BlogArticle } from "@/data/blogArticles";
import type { Product } from "@/data/products";

const Index = () => {
  const { getContent } = useCMS();
  const [articles, setArticles] = useState<BlogArticle[]>([]);
  const [products, setProducts] = useState<Product[]>([]);

  const legacyContent = {
    heroTitle: getContent("hero_title", "PAWMATE"),
    heroSubtitle: getContent("hero_subtitle", "בשבילם, בשבילכם, במקום אחד."),
    heroDescription: getContent(
      "hero_description",
      "עונים על כמה שאלות על הכלב, ו-PawMate מראה לכם את נותני השירות שמתאימים לאופי שלו באמת — ומסבירה למה.",
    ),
    heroCta: getContent("hero_cta", "לגלות את העולם הכלבי"),
    heroImage: getContent("hero_image", heroImg),
    blogTitle: getContent("blog_section_title", "הבלוג של סאמר"),
    blogSubtitle: getContent("blog_section_subtitle", "טיפים, סיפורים ועצות מהכלבה הכי חכמה בשכונה"),
    shopTitle: getContent("shop_section_title", "החנות שלנו"),
    shopSubtitle: getContent("shop_section_subtitle", "מוצרים נבחרים שכל כלב ובעלים יאהבו"),
    servicesTitle: getContent("services_title", "מחפשים איש מקצוע?"),
    servicesSubtitle: getContent(
      "services_subtitle",
      "מאלפים, וטרינרים, פנסיונים, מטפחים ועוד - הכל במקום אחד",
    ),
    // PAW-DESIGN-1: fallback no longer states an unverified count ("500 dogs").
    communityTitle: getContent("community_title", "קהילה של בעלי כלבים שבוחרים בזהירות"),
    communitySubtitle: getContent(
      "community_subtitle",
      "הקהילה שלנו גדלה כל יום. הצטרפו למאות בעלי כלבים שכבר מצאו את הכל במקום אחד.",
    ),
  };

  const sections = normalizeHomePageSections(
    getContent<HomePageSection[] | null>(HOME_PAGE_SECTIONS_KEY, null),
    legacyContent,
  );
  const universalBlocks = normalizeGenericBlocks(getContent(fullPageContentKey("home"), null));

  useEffect(() => {
    void Promise.all([getArticles(), getProducts()]).then(([loadedArticles, loadedProducts]) => {
      setArticles(loadedArticles);
      setProducts(loadedProducts);
    });
  }, []);

  const homepageJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "PAWMATE",
    url: "https://pawmate.co.il/",
    inLanguage: "he-IL",
    description: "מוצרים, שירותים, ידע וקהילה לבעלי כלבים בישראל.",
    potentialAction: {
      "@type": "SearchAction",
      target: "https://pawmate.co.il/services",
      "query-input": "required name=search_term_string",
    },
    publisher: {
      "@type": "Organization",
      name: "PAWMATE",
      url: "https://pawmate.co.il/",
      logo: {
        "@type": "ImageObject",
        url: "https://pawmate.co.il/og-image.svg",
      },
    },
  };

  return (
    <Layout>
      <SEOHead
        title="דף הבית"
        description="PAWMATE - בשבילם, בשבילכם, במקום אחד. מוצרים, שירותים, ידע וקהילה לבעלי כלבים בישראל."
        canonical="/"
        jsonLd={homepageJsonLd}
      />
      {universalBlocks.length > 0 ? (
        <GenericBlocksRenderer blocks={universalBlocks} />
      ) : (
        <>
          <PageZoneRenderer pageId="home" zone="before" />
          <HomePageSections
            sections={sections.length > 0 ? sections : getDefaultHomePageSections(legacyContent)}
            articles={articles}
            products={products}
          />
          <PageZoneRenderer pageId="home" zone="after" />
        </>
      )}
    </Layout>
  );
};

export default Index;
