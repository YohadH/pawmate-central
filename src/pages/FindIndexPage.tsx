import { Link } from "react-router-dom";

import Layout from "@/components/Layout";
import SEOHead from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { LANDING_CATEGORIES, LANDING_CITIES, SITE_URL, landingPath, landingTitle } from "@/lib/seoLanding";

// PAW-SEO-1: /find — index of every category × city landing page.
const FindIndexPage = () => {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "PawMate", item: `${SITE_URL}/` },
      { "@type": "ListItem", position: 2, name: "מציאת נותני שירות לכלבים", item: `${SITE_URL}/find` },
    ],
  };

  return (
    <Layout>
      <SEOHead
        title="מציאת נותני שירות לכלבים לפי עיר"
        description="מאלפי כלבים, פנסיונים, דוג ווקרים, פט סיטרים ועוד, בערים המרכזיות בישראל. PawMate מתאימה נותן שירות לפי התנהגות הכלב שלכם."
        canonical="/find"
        jsonLd={jsonLd}
      />
      <section className="border-b border-border bg-card/40" dir="rtl">
        <div className="container-main px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <h1 className="font-display text-4xl font-bold text-foreground sm:text-5xl">מציאת נותני שירות לכלבים לפי עיר</h1>
          <p className="mt-5 max-w-3xl text-lg leading-8 text-muted-foreground">
            בחרו שירות ועיר, או מלאו את שאלון ההתאמה ונציג לכם נותני שירות שמתאימים להתנהגות הכלב: כלב תגובתי, חרדתי, גור או כלב עם הרבה אנרגיה.
          </p>
          <div className="mt-7">
            <Link to="/dog-profile">
              <Button variant="cta" size="lg">מלאו את שאלון ההתאמה לכלב</Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="px-4 py-10 sm:px-6 lg:px-8 lg:py-14" dir="rtl">
        <div className="container-main grid gap-10 md:grid-cols-2">
          {LANDING_CATEGORIES.map((category) => (
            <div key={category.slug}>
              <h2 className="mb-3 font-display text-xl font-semibold text-foreground">{category.heading}</h2>
              <ul className="flex flex-wrap gap-2">
                {LANDING_CITIES.map((city) => (
                  <li key={city.slug}>
                    <Link
                      to={landingPath(category.slug, city.slug)}
                      className="inline-block rounded-full border border-border px-3 py-1 text-sm text-muted-foreground hover:text-foreground"
                    >
                      {landingTitle(category, city)}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </Layout>
  );
};

export default FindIndexPage;
