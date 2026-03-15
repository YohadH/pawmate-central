import Layout from "@/components/Layout";
import SEOHead from "@/components/SEOHead";
import ScrollReveal from "@/components/ScrollReveal";
import EditableText from "@/components/EditableText";
import aboutImg from "@/assets/about-team.jpg";

const AboutPage = () => {
  return (
    <Layout>
      <SEOHead title="אודות" description="הכירו את PAWMATE — הצוות, החזון והסיפור מאחורי הבית של בעלי הכלבים." canonical="/about" />
      <section className="section-padding">
        <div className="container-main">
          <ScrollReveal>
            <div className="text-center mb-12">
              <EditableText contentKey="about_title" fallback="הסיפור שלנו 💛" as="h1" className="font-display font-bold text-3xl sm:text-4xl text-foreground mb-2" />
              <EditableText contentKey="about_subtitle" fallback="איך שלושה כלבים ובחורה אחת יצרו קהילה" as="p" className="text-muted-foreground" />
            </div>
          </ScrollReveal>

          <div className="max-w-4xl mx-auto">
            <ScrollReveal>
              <div className="rounded-2xl overflow-hidden mb-10 shadow-md">
                <img src={aboutImg} alt="טל, סאמר, רוקט ומילו" className="w-full h-auto object-cover" />
              </div>
            </ScrollReveal>

            <div className="space-y-6">
              <ScrollReveal>
                <div className="bg-card rounded-xl p-6 sm:p-8 border border-border">
                  <EditableText contentKey="about_founder_title" fallback="טל — המייסדת" as="h2" className="font-display font-bold text-2xl text-foreground mb-4" />
                  <EditableText
                    contentKey="about_founder_desc"
                    fallback="טל היא בעלת כלבים מושבעת שגילתה שאין מקום אחד שמרכז את הכל — מוצרים, שירותים, ידע וקהילה. אחרי שנים של חיפושים מפוזרים בין אתרים, קבוצות פייסבוק ופורומים, היא החליטה ליצור את המקום הזה בעצמה. PAWMATE נולד מתוך אהבה אמיתית לכלבים ורצון לעזור לבעליהם."
                    as="p"
                    className="text-muted-foreground leading-relaxed"
                    multiline
                  />
                </div>
              </ScrollReveal>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[
                  { key: "summer", emoji: "🌞", name: "סאמר", fallback: "גולדן רטריבר עם לב ענק. סאמר היא הקול של הבלוג — חכמה, חמה ותמיד יודעת מה להגיד. היא אוהבת טיולים ארוכים, חטיפים ולישון על הספה." },
                  { key: "rocket", emoji: "🚀", name: "רוקט", fallback: "בורדר קולי עם אנרגיה אינסופית. רוקט הוא בודק הצעצועים הרשמי — אם צעצוע שורד אותו, הוא שורד הכל. מומחה בלתפוס כדורים ולגרום לכולם לצחוק." },
                  { key: "milo", emoji: "🐾", name: "מילו", fallback: "דקסהונד קטן עם אישיות גדולה. מילו הוא מומחה הטיפוח והתזונה — תמיד מטופח, תמיד רעב, ותמיד מוכן לחיבוק." },
                ].map((dog, i) => (
                  <ScrollReveal key={dog.name} delay={i * 0.12}>
                    <div className="bg-card rounded-xl p-6 border border-border text-center h-full">
                      <span className="text-4xl mb-3 block">{dog.emoji}</span>
                      <EditableText contentKey={`about_dog_${dog.key}_name`} fallback={dog.name} as="h3" className="font-display font-bold text-lg text-foreground mb-2" />
                      <EditableText contentKey={`about_dog_${dog.key}_desc`} fallback={dog.fallback} as="p" className="text-muted-foreground text-sm leading-relaxed" multiline />
                    </div>
                  </ScrollReveal>
                ))}
              </div>

              <ScrollReveal>
                <div className="bg-accent/10 rounded-xl p-6 sm:p-8 border border-accent/20 text-center">
                  <EditableText contentKey="about_mission_title" fallback="המשימה שלנו 🎯" as="h2" className="font-display font-bold text-2xl text-foreground mb-3" />
                  <EditableText
                    contentKey="about_mission_desc"
                    fallback="ליצור מקום מרכזי לכל מה שבעלי כלבים צריכים — מוצרים איכותיים, מידע אמין, אנשי מקצוע מומלצים וקהילה תומכת. כי כשמדובר בכלבים שלנו, מגיע להם רק את הטוב ביותר."
                    as="p"
                    className="text-muted-foreground leading-relaxed max-w-2xl mx-auto"
                    multiline
                  />
                </div>
              </ScrollReveal>
            </div>
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default AboutPage;
