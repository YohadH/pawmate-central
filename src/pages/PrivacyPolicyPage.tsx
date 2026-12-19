import Layout from "@/components/Layout";
import SEOHead from "@/components/SEOHead";
import ScrollReveal from "@/components/ScrollReveal";

const PrivacyPolicyPage = () => {
  return (
    <Layout>
      <SEOHead title="מדיניות פרטיות" description="מדיניות הפרטיות של PAWMATE — כיצד אנו אוספים, משתמשים ומגנים על המידע שלכם." canonical="/privacy" />
      <section className="section-padding">
        <div className="container-main max-w-3xl">
          <ScrollReveal>
            <h1 className="font-display font-bold text-3xl sm:text-4xl text-foreground mb-2">מדיניות פרטיות</h1>
            <p className="text-muted-foreground text-sm mb-8">עדכון אחרון: מרץ 2026</p>
          </ScrollReveal>

          <div className="space-y-8 text-foreground text-sm leading-relaxed">
            <ScrollReveal>
              <section>
                <h2 className="font-display font-semibold text-lg text-foreground mb-3">1. מבוא</h2>
                <p>
                  ברוכים הבאים ל-PAWMATE (להלן: "האתר", "אנחנו", "שלנו"). אנו מכבדים את פרטיותכם ומחויבים להגן על המידע האישי שלכם. מדיניות פרטיות זו מסבירה כיצד אנו אוספים, משתמשים, שומרים ומגנים על המידע שלכם בעת שימוש באתר ובשירותים שלנו.
                </p>
              </section>
            </ScrollReveal>

            <ScrollReveal>
              <section>
                <h2 className="font-display font-semibold text-lg text-foreground mb-3">2. מידע שאנו אוספים</h2>
                <p className="mb-3">אנו עשויים לאסוף את סוגי המידע הבאים:</p>
                <ul className="list-disc list-inside space-y-1.5 mr-4">
                  <li><strong>מידע אישי:</strong> שם, כתובת דוא"ל, מספר טלפון — בעת הרשמה או יצירת קשר.</li>
                  <li><strong>פרטי כלב:</strong> שם, גזע, גיל, גודל ובעיות התנהגות — בעת יצירת פרופיל כלב.</li>
                  <li><strong>מידע מיקום:</strong> נתוני GPS — רק כאשר אתם מאשרים זאת לצורך מציאת שירותים קרובים.</li>
                  <li><strong>נתוני שימוש:</strong> דפים שנצפו, זמן שהייה, סוג דפדפן ומכשיר.</li>
                  <li><strong>עוגיות (Cookies):</strong> קבצי טקסט קטנים הנשמרים במכשיר שלכם לצורך שיפור חוויית הגלישה.</li>
                </ul>
              </section>
            </ScrollReveal>

            <ScrollReveal>
              <section>
                <h2 className="font-display font-semibold text-lg text-foreground mb-3">3. כיצד אנו משתמשים במידע</h2>
                <ul className="list-disc list-inside space-y-1.5 mr-4">
                  <li>מתן שירותים מותאמים אישית, כולל המלצות על נותני שירות.</li>
                  <li>שיפור ופיתוח האתר והשירותים שלנו.</li>
                  <li>תקשורת עמכם בנוגע לעדכונים, מבצעים ושירות לקוחות.</li>
                  <li>עמידה בדרישות חוקיות ורגולטוריות.</li>
                  <li>ניתוח סטטיסטי ואנליטי של דפוסי שימוש באתר.</li>
                </ul>
              </section>
            </ScrollReveal>

            <ScrollReveal>
              <section>
                <h2 className="font-display font-semibold text-lg text-foreground mb-3">4. עוגיות (Cookies)</h2>
                <p className="mb-3">האתר משתמש בעוגיות לצרכים הבאים:</p>
                <ul className="list-disc list-inside space-y-1.5 mr-4">
                  <li><strong>עוגיות הכרחיות:</strong> נדרשות לתפקוד תקין של האתר (כגון שמירת הגדרות שפה והתחברות).</li>
                  <li><strong>עוגיות אנליטיות:</strong> עוזרות לנו להבין כיצד גולשים משתמשים באתר.</li>
                  <li><strong>עוגיות פונקציונליות:</strong> שומרות העדפות אישיות כמו פרופיל כלב וסינון מועדף.</li>
                </ul>
                <p className="mt-3">באפשרותכם לנהל את העדפות העוגיות דרך הגדרות הדפדפן שלכם. שימו לב שחסימת עוגיות מסוימות עלולה לפגוע בחוויית השימוש.</p>
              </section>
            </ScrollReveal>

            <ScrollReveal>
              <section>
                <h2 className="font-display font-semibold text-lg text-foreground mb-3">5. שיתוף מידע עם צדדים שלישיים</h2>
                <p className="mb-3">אנו לא מוכרים את המידע האישי שלכם. אנו עשויים לשתף מידע עם:</p>
                <ul className="list-disc list-inside space-y-1.5 mr-4">
                  <li><strong>נותני שירות:</strong> כאשר אתם יוצרים קשר עם נותן שירות דרך האתר.</li>
                  <li><strong>ספקי טכנולוגיה:</strong> שירותי אחסון, אנליטיקה ותשתיות המסייעים בהפעלת האתר.</li>
                  <li><strong>רשויות חוק:</strong> כאשר נדרש על פי חוק או צו בית משפט.</li>
                </ul>
              </section>
            </ScrollReveal>

            <ScrollReveal>
              <section>
                <h2 className="font-display font-semibold text-lg text-foreground mb-3">6. אבטחת מידע</h2>
                <p>
                  אנו נוקטים באמצעי אבטחה סבירים כדי להגן על המידע שלכם מפני גישה בלתי מורשית, שינוי, חשיפה או השמדה. עם זאת, אין שיטת העברה או אחסון דיגיטלית שהיא בטוחה ב-100%, ואיננו יכולים להבטיח אבטחה מוחלטת.
                </p>
              </section>
            </ScrollReveal>

            <ScrollReveal>
              <section>
                <h2 className="font-display font-semibold text-lg text-foreground mb-3">7. הזכויות שלכם</h2>
                <p className="mb-3">בהתאם לחוקי הגנת הפרטיות, עומדות לכם הזכויות הבאות:</p>
                <ul className="list-disc list-inside space-y-1.5 mr-4">
                  <li><strong>זכות גישה:</strong> לעיין במידע האישי שאנו מחזיקים עליכם.</li>
                  <li><strong>זכות תיקון:</strong> לבקש תיקון מידע שגוי או לא מדויק.</li>
                  <li><strong>זכות מחיקה:</strong> לבקש מחיקת המידע האישי שלכם.</li>
                  <li><strong>זכות התנגדות:</strong> להתנגד לעיבוד המידע שלכם לצרכי שיווק.</li>
                  <li><strong>זכות ניידות:</strong> לקבל את המידע שלכם בפורמט מובנה וקריא.</li>
                </ul>
                <p className="mt-3">למימוש זכויותיכם, צרו איתנו קשר באמצעות פרטי ההתקשרות בתחתית העמוד.</p>
              </section>
            </ScrollReveal>

            <ScrollReveal>
              <section>
                <h2 className="font-display font-semibold text-lg text-foreground mb-3">8. שמירת מידע</h2>
                <p>
                  אנו שומרים את המידע האישי שלכם כל עוד חשבונכם פעיל או כל עוד נדרש לנו לצורך מתן השירותים. ניתן לבקש מחיקת המידע בכל עת.
                </p>
              </section>
            </ScrollReveal>

            <ScrollReveal>
              <section>
                <h2 className="font-display font-semibold text-lg text-foreground mb-3">9. פרטיות ילדים</h2>
                <p>
                  האתר אינו מיועד לילדים מתחת לגיל 16. איננו אוספים ביודעין מידע אישי מילדים. אם גיליתם שילד/ה מסר/ה לנו מידע אישי, אנא צרו קשר ונמחק את המידע.
                </p>
              </section>
            </ScrollReveal>

            <ScrollReveal>
              <section>
                <h2 className="font-display font-semibold text-lg text-foreground mb-3">10. שינויים במדיניות</h2>
                <p>
                  אנו עשויים לעדכן מדיניות זו מעת לעת. שינויים מהותיים יפורסמו באתר ותאריך העדכון האחרון ישתנה בהתאם. המשך השימוש באתר לאחר עדכון המדיניות מהווה הסכמה לשינויים.
                </p>
              </section>
            </ScrollReveal>

            <ScrollReveal>
              <section>
                <h2 className="font-display font-semibold text-lg text-foreground mb-3">11. יצירת קשר</h2>
                <p>לשאלות בנוגע למדיניות הפרטיות שלנו, ניתן לפנות אלינו:</p>
                <ul className="list-disc list-inside space-y-1.5 mr-4 mt-2">
                  <li>דוא"ל: privacy@pawmate.co.il</li>
                  <li>דרך <a href="/contact" className="text-leaf-text underline hover:text-leaf-text/80 transition-colors">עמוד יצירת קשר</a></li>
                </ul>
              </section>
            </ScrollReveal>
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default PrivacyPolicyPage;
