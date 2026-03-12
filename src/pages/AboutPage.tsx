import Layout from "@/components/Layout";
import aboutImg from "@/assets/about-team.jpg";

const AboutPage = () => {
  return (
    <Layout>
      <section className="section-padding">
        <div className="container-main">
          <div className="text-center mb-12">
            <h1 className="font-display font-bold text-3xl sm:text-4xl text-foreground mb-2">הסיפור שלנו 💛</h1>
            <p className="text-muted-foreground">איך שלושה כלבים ובחורה אחת יצרו קהילה</p>
          </div>

          <div className="max-w-4xl mx-auto">
            <div className="rounded-2xl overflow-hidden mb-10 shadow-md">
              <img src={aboutImg} alt="טל, סאמר, רוקט ומילו" className="w-full h-auto object-cover" />
            </div>

            <div className="prose prose-lg max-w-none space-y-6 text-foreground leading-relaxed">
              <div className="bg-card rounded-xl p-6 sm:p-8 border border-border">
                <h2 className="font-display font-bold text-2xl text-foreground mb-4">טל — המייסדת</h2>
                <p className="text-muted-foreground leading-relaxed">
                  טל היא בעלת כלבים מושבעת שגילתה שאין מקום אחד שמרכז את הכל — מוצרים, שירותים, ידע וקהילה.
                  אחרי שנים של חיפושים מפוזרים בין אתרים, קבוצות פייסבוק ופורומים, היא החליטה ליצור את המקום הזה בעצמה.
                  PAWMATE נולד מתוך אהבה אמיתית לכלבים ורצון לעזור לבעליהם.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-card rounded-xl p-6 border border-border text-center">
                  <span className="text-4xl mb-3 block">🌞</span>
                  <h3 className="font-display font-bold text-lg text-foreground mb-2">סאמר</h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    גולדן רטריבר עם לב ענק. סאמר היא הקול של הבלוג — חכמה, חמה ותמיד יודעת מה להגיד.
                    היא אוהבת טיולים ארוכים, חטיפים ולישון על הספה.
                  </p>
                </div>

                <div className="bg-card rounded-xl p-6 border border-border text-center">
                  <span className="text-4xl mb-3 block">🚀</span>
                  <h3 className="font-display font-bold text-lg text-foreground mb-2">רוקט</h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    בורדר קולי עם אנרגיה אינסופית. רוקט הוא בודק הצעצועים הרשמי —
                    אם צעצוע שורד אותו, הוא שורד הכל. מומחה בלתפוס כדורים ולגרום לכולם לצחוק.
                  </p>
                </div>

                <div className="bg-card rounded-xl p-6 border border-border text-center">
                  <span className="text-4xl mb-3 block">🐾</span>
                  <h3 className="font-display font-bold text-lg text-foreground mb-2">מילו</h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    דקסהונד קטן עם אישיות גדולה. מילו הוא מומחה הטיפוח והתזונה —
                    תמיד מטופח, תמיד רעב, ותמיד מוכן לחיבוק.
                  </p>
                </div>
              </div>

              <div className="bg-accent/10 rounded-xl p-6 sm:p-8 border border-accent/20 text-center">
                <h2 className="font-display font-bold text-2xl text-foreground mb-3">המשימה שלנו 🎯</h2>
                <p className="text-muted-foreground leading-relaxed max-w-2xl mx-auto">
                  ליצור מקום מרכזי לכל מה שבעלי כלבים צריכים — מוצרים איכותיים, מידע אמין, אנשי מקצוע מומלצים
                  וקהילה תומכת. כי כשמדובר בכלבים שלנו, מגיע להם רק את הטוב ביותר.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default AboutPage;
