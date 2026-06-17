import Layout from "@/components/Layout";
import SEOHead from "@/components/SEOHead";
import { GenericBlocksRenderer } from "@/components/page-builder/GenericBlocksRenderer";
import { PageZoneRenderer } from "@/components/page-builder/PageZoneRenderer";
import ScrollReveal from "@/components/ScrollReveal";
import aboutImg from "@/assets/about-team.jpg";
import { useCMS } from "@/contexts/CMSContext";
import { ABOUT_PAGE_SECTIONS_KEY, normalizeAboutSections } from "@/lib/marketingPageSections";
import { fullPageContentKey, normalizeGenericBlocks } from "@/lib/universalBlocks";

const AboutPage = () => {
  const { getContent } = useCMS();

  const sections = normalizeAboutSections(getContent(ABOUT_PAGE_SECTIONS_KEY, null), {
    title: getContent("about_title", "הסיפור שמאחורי PawMate"),
    subtitle: getContent(
      "about_subtitle",
      "מתרחיש חירום, כלב אחד, וחיפוש שנגמר בלי תשובה — לפלטפורמה שרצינו שהייתה קיימת",
    ),
    storyTitle: getContent("about_founder_title", "טל — המייסדת"),
    storyDescription: getContent(
      "about_founder_desc",
      "אני עוסקת בכלבים כמעט כל חיי.\n\nאילפתי, עבדתי בפנסיונות, התנדבתי במקלטים, ליוויתי ווטרינרים בשגרה היומית, ועבדתי עם תכניות כלב בבתי-ספר. ראיתי כלבים בכל מצב אפשרי — חרדתיים, תגובתיים, ״קשים״ שאף אחד לא ידע איך לעזור להם. ידעתי מה הם צריכים ואיך למצוא להם את האדם הנכון.\n\nואז הגיעה אותה ערב עם סאמר.\n\nסאמר — שחורה, חזה לבן — נקלעה לצרה. ורגע לא ידעתי לאן לפנות. למרות כל הניסיון שצברתי, מצאתי את עצמי מול רשימות טלפון ישנות, דפים באינסטגרם שלא ענו, ושמות שקיבלתי בווטסאפ מאנשים שלא הכרתי. שאלתי עשרה אנשים וקיבלתי עשר תשובות שונות.\n\nברגע ההוא הבנתי שהבעיה לא הייתה שלי — היא הייתה בתוך הענף. אין מקום אחד שמאגד את כל מה שבעל כלב צריך: שירותים מאומתים, אנשי מקצוע שמתאימים לכלב הספציפי שלו, ומידע אמין שאפשר לסמוך עליו בשעת לחץ.\n\nPawMate נולדה מאותו רגע חיפוש.",
    ),
    imageUrl: getContent("about_team_image", aboutImg),
    missionTitle: getContent("about_mission_title", "למה PawMate שונה"),
    missionDescription: getContent(
      "about_mission_desc",
      "אנחנו לא ספר טלפונים. אנחנו שואלים שאלות — על הכלב שלכם, על האישיות שלו, על מה שמאתגר אתכם — ומוצאים את איש המקצוע שמתאים לו ספציפית. לא לפי מיקום בלבד. לפי כלב.",
    ),
    dogs: [
      {
        emoji: "🐕",
        name: getContent("about_dog_summer_name", "סאמר"),
        description: getContent(
          "about_dog_summer_desc",
          "שחורה, חזה לבן, ולב ענק. סאמר היא הסיבה ש-PawMate קיימת — הרגע שבו הבנו שחייב להיות מקום אחד אמין שאפשר לפנות אליו בשעת צורך.",
        ),
      },
      {
        emoji: "🚀",
        name: getContent("about_dog_rocket_name", "רוקט"),
        description: getContent(
          "about_dog_rocket_desc",
          "לשעבר ״ליבי״, קיבל שם חדש לפני כחצי שנה. עם דחף משחק אדיר ורצון ענק לעשות — ובלי עניין מיוחד בפינוקים. מזכיר לנו שכל כלב מגיב אחרת, וכל התאמה חייבת להתחיל מהכלב עצמו.",
        ),
      },
      {
        emoji: "🐾",
        name: getContent("about_dog_milo_name", "מילו"),
        description: getContent(
          "about_dog_milo_desc",
          "גדול, בררן עם כלבים אחרים, ורגיש לרעמים ופיצוצים. מטייל נפלא ברצועה ועצלן ברוב הזמן — עד שרוקט מגיע. מייצג את הכלבים ה״מורכבים״ שדורשים פרופיל מדויק, לא רק שם ועיר.",
        ),
      },
    ],
  });
  const universalBlocks = normalizeGenericBlocks(getContent(fullPageContentKey("about"), null));

  return (
    <Layout>
      <SEOHead title="אודות" description="הסיפור שמאחורי PawMate — מתרחיש חירום עם סאמר לפלטפורמה שמתאימה אנשי מקצוע לכלב הספציפי שלכם." canonical="/about" />
      {universalBlocks.length > 0 ? (
        <GenericBlocksRenderer blocks={universalBlocks} />
      ) : (
        <>
          <PageZoneRenderer pageId="about" zone="before" />
          <section className="section-padding">
            <div className="container-main max-w-5xl">
              {sections.filter((section) => section.enabled).map((section) => {
                if (section.type === "hero") {
                  return (
                    <ScrollReveal key={section.id}>
                      <div className="mb-12 text-center">
                        <h1 className="mb-2 font-display text-3xl font-bold text-foreground sm:text-4xl">{section.props.title}</h1>
                        <p className="text-muted-foreground">{section.props.subtitle}</p>
                      </div>
                    </ScrollReveal>
                  );
                }

                if (section.type === "story") {
                  return (
                    <div key={section.id} className="mb-10 space-y-6">
                      <ScrollReveal>
                        <div className="overflow-hidden rounded-2xl shadow-md">
                          <img src={section.props.imageUrl || aboutImg} alt={section.props.title} className="h-auto w-full object-cover" />
                        </div>
                      </ScrollReveal>
                      <ScrollReveal>
                        <div className="rounded-xl border border-border bg-card p-6 sm:p-8">
                          <h2 className="mb-4 font-display text-2xl font-bold text-foreground">{section.props.title}</h2>
                          <p className="leading-relaxed text-muted-foreground">{section.props.description}</p>
                        </div>
                      </ScrollReveal>
                    </div>
                  );
                }

                if (section.type === "dogs") {
                  return (
                    <section key={section.id} className="mb-10">
                      <ScrollReveal>
                        <h2 className="mb-6 text-center font-display text-2xl font-bold text-foreground">{section.props.title}</h2>
                      </ScrollReveal>
                      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                        {section.props.cards.map((card, index) => (
                          <ScrollReveal key={`${section.id}-${card.name}-${index}`} delay={index * 0.12}>
                            <div className="h-full rounded-xl border border-border bg-card p-6 text-center">
                              <span className="mb-3 block text-4xl">{card.emoji}</span>
                              <h3 className="mb-2 font-display text-lg font-bold text-foreground">{card.name}</h3>
                              <p className="text-sm leading-relaxed text-muted-foreground">{card.description}</p>
                            </div>
                          </ScrollReveal>
                        ))}
                      </div>
                    </section>
                  );
                }

                return (
                  <ScrollReveal key={section.id}>
                    <div className="rounded-xl border border-accent/20 bg-accent/10 p-6 text-center sm:p-8">
                      <h2 className="mb-3 font-display text-2xl font-bold text-foreground">{section.props.title}</h2>
                      <p className="mx-auto max-w-2xl leading-relaxed text-muted-foreground">{section.props.description}</p>
                    </div>
                  </ScrollReveal>
                );
              })}
            </div>
          </section>
          <PageZoneRenderer pageId="about" zone="after" />
        </>
      )}
    </Layout>
  );
};

export default AboutPage;
