import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  Ban,
  Flame,
  Heart,
  HeartPulse,
  Home,
  MapPin,
  Phone,
  Search,
  Siren,
  Stethoscope,
  Wind,
} from "lucide-react";

import Layout from "@/components/Layout";
import ScrollReveal from "@/components/ScrollReveal";
import SEOHead from "@/components/SEOHead";

// ───────────────────────────────────────────────
// Placeholder hotline numbers — to be replaced by
// the owner with real Israeli emergency vet numbers.
// ───────────────────────────────────────────────
const emergencyHotlines: Array<{ name: string; phone: string; hours: string }> = [
  { name: "מוקד וטרינרי ארצי 24/7", phone: "*3131", hours: "24/7" },
  { name: "וטרינר חירום מרכז", phone: "03-555-0118", hours: "24/7" },
  { name: "וטרינר חירום צפון", phone: "04-555-0218", hours: "24/7" },
  { name: "וטרינר חירום דרום", phone: "08-555-0318", hours: "24/7" },
  { name: "מוקד מידע ארצי להרעלות בעלי חיים", phone: "*6900", hours: "06:00–23:00" },
];

const immediateSigns: string[] = [
  "קושי בנשימה / נשימה מאומצת",
  "עוויתות או אובדן הכרה",
  "בטן נפוחה ומאוד כואבת (עלול להיות מפוח קיבה — חירום!)",
  "חוסר תגובה / ריפיון פתאומי",
  "דימום שלא נעצר",
  "הקאות או שלשול דמוי דם",
  "צריבה כימית, נגיסת חוט חשמלי",
  "נפילה מגובה / תאונת דרכים",
];

const poisonFoods: string[] = [
  "שוקולד",
  "ענבים וצימוקים",
  "בצל ושום",
  "קסיליטול / ממתיקים מלאכותיים",
  "אבוקדו",
  "אגוזי מקדמיה",
  "אלכוהול",
];

const householdPoisons: string[] = [
  "חומרי ניקוי",
  "רעל לעכברים ולחולדות",
  "צמחים רעילים: סאגו פאלם, אלוורה, פילודנדרון",
  "תרופות אדם (משככי כאבים, אנטי-דיכאון)",
];

const heatstrokeSigns: string[] = [
  "התנשפות חזקה ומאומצת",
  "ריור מוגבר",
  "חולשה, חוסר יציבות",
  "הקאות",
  "חניכיים חיוורות / אפרפרות",
];

const heatstrokeActions: string[] = [
  "העבירו לצל או למזגן מיד",
  "קררו במים בטמפרטורת חדר (לא קרים כקרח!) על הצוואר, בית השחי והבטן",
  "הציעו מים — אל תכריחו לשתות",
  "סעו לוטרינר מיד, גם אם נראה ש״עבר״",
];

const lostDogSteps: string[] = [
  "חפשו באזור מיד וקראו בשמו של הכלב",
  "פרסמו בקבוצות פייסבוק מקומיות + ביד2 בקטגוריית חיות אבודות",
  "דווחו לוטרינר המקומי ולרשות העירונית",
  "הפיצו פוסטרים באזור המקום האחרון בו נראה",
  "בדקו בבתי מחסה בסביבה תוך 24 שעות",
];

const anxietySigns: string[] = [
  "מסתתר ורוצה להיעלם",
  "רעידות, נשימה מהירה, ריור",
  "התנהגות הרסנית: נשיכה, חפירה, יללות",
  "סירוב לאכול או לשתות",
];

const anxietyHelp: string[] = [
  "צרו מאורת מחבוא בטוחה (כלוב מכוסה בשמיכה, פינה חשוכה)",
  "הישארו רגועים — הכלב קורא את הסטרס שלכם",
  "השתמשו במפזר פרומונים (Adaptil) או חולצת לחץ (ThunderShirt)",
  "אל תענישו — חרדה היא לא אי-ציות",
  "התייעצו עם הוטרינר על תרופות הרגעה לימי כינוס המוניים (יום העצמאות, ראש השנה)",
];

// ───────────────────────────────────────────────
// Reusable building blocks
// ───────────────────────────────────────────────
interface SectionCardProps {
  index: string;
  title: string;
  icon: React.ReactNode;
  accent: "amber" | "sage" | "brown" | "rose";
  children: React.ReactNode;
}

const accentStyles: Record<SectionCardProps["accent"], { tab: string; iconBg: string; text: string }> = {
  amber: { tab: "bg-amber-500", iconBg: "bg-amber-100 text-amber-700", text: "text-amber-700" },
  sage: { tab: "bg-leaf", iconBg: "bg-leaf-soft text-leaf-text", text: "text-leaf-text" },
  brown: { tab: "bg-warm-brown", iconBg: "bg-[hsl(var(--warm-brown)/0.15)] text-warm-brown", text: "text-warm-brown" },
  rose: { tab: "bg-destructive", iconBg: "bg-destructive/10 text-destructive", text: "text-destructive" },
};

const SectionCard = ({ index, title, icon, accent, children }: SectionCardProps) => {
  const a = accentStyles[accent];
  return (
    <article className="relative overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-all hover:shadow-md">
      {/* RTL: right-side colored tab */}
      <span aria-hidden className={`absolute right-0 top-0 h-full w-1.5 ${a.tab}`} />
      <div className="p-6 pr-8 sm:p-8 sm:pr-10">
        <header className="mb-5 flex items-start gap-4">
          <span
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${a.iconBg}`}
            aria-hidden
          >
            {icon}
          </span>
          <div className="flex-1">
            <div className={`mb-1 font-display text-xs font-bold uppercase tracking-[0.18em] ${a.text}`}>
              חלק {index}
            </div>
            <h2 className="font-display text-xl font-bold text-foreground sm:text-2xl">{title}</h2>
          </div>
        </header>
        <div className="space-y-4">{children}</div>
      </div>
    </article>
  );
};

const BulletList = ({ items, tone = "default" }: { items: string[]; tone?: "default" | "warn" | "good" }) => {
  const dotClass =
    tone === "warn"
      ? "bg-amber-500"
      : tone === "good"
      ? "bg-leaf"
      : "bg-warm-brown";
  return (
    <ul className="space-y-2.5">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-3 text-sm leading-relaxed text-foreground sm:text-base">
          <span aria-hidden className={`mt-2 inline-block h-1.5 w-1.5 shrink-0 rounded-full ${dotClass}`} />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
};

const NumberedList = ({ items }: { items: string[] }) => (
  <ol className="space-y-3">
    {items.map((item, i) => (
      <li key={item} className="flex items-start gap-4">
        <span
          aria-hidden
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[hsl(var(--sage))] font-display text-sm font-bold text-warm-brown"
        >
          {i + 1}
        </span>
        <span className="pt-1 text-sm leading-relaxed text-foreground sm:text-base">{item}</span>
      </li>
    ))}
  </ol>
);

// ───────────────────────────────────────────────
// Page
// ───────────────────────────────────────────────
const EmergencyPage = () => {
  return (
    <Layout>
      <SEOHead
        title="מידע לחירום"
        description="מדריך חירום מהיר לבעלי כלבים: מספרי וטרינר, סימני אזהרה, הרעלות, מכת חום, כלב אבוד וחרדת רעמים."
        canonical="/emergency"
      />

      {/* Soft hero band */}
      <section
        className="relative overflow-hidden border-b border-border"
        style={{
          backgroundImage:
            "radial-gradient(1100px 360px at 50% -10%, hsl(var(--sage) / 0.55), transparent 60%), linear-gradient(180deg, hsl(var(--cream)), hsl(var(--background)))",
        }}
      >
        <div className="container-main pb-10 pt-12 sm:pb-14 sm:pt-16">
          <ScrollReveal>
            <div className="mx-auto max-w-3xl text-center">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-amber-300 bg-amber-50 px-4 py-1.5">
                <Siren className="h-4 w-4 text-amber-600" aria-hidden />
                <span className="font-display text-xs font-bold uppercase tracking-[0.2em] text-amber-700">
                  מדריך חירום
                </span>
              </div>
              <h1 className="mb-3 font-display text-3xl font-bold text-warm-brown sm:text-5xl">
                כשכל שנייה חשובה
              </h1>
              <p className="mx-auto max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                מידע מהיר ומדויק לבעלי כלבים — סימני אזהרה, מספרי חירום ופעולות ראשונות.
                שמרו את הדף במועדפים.
              </p>
            </div>
          </ScrollReveal>

          {/* Top disclaimer */}
          <ScrollReveal delay={0.1}>
            <div
              role="alert"
              className="mx-auto mt-8 flex max-w-3xl items-start gap-3 rounded-xl border-2 border-amber-300 bg-amber-50/80 p-4 sm:p-5"
            >
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden />
              <p className="text-sm leading-relaxed text-amber-900 sm:text-base">
                <strong className="font-display font-bold">חשוב:</strong> דף זה למידע כללי בלבד —
                בכל מצב חירום פנו מיד לוטרינר. אין לראות במידע תחליף לייעוץ וטרינרי מקצועי.
              </p>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* Main content */}
      <section className="section-padding">
        <div className="container-main max-w-4xl space-y-8">
          {/* 1. Emergency hotlines */}
          <ScrollReveal>
            <SectionCard index="01" title="מספרי חירום וטרינריים בישראל" icon={<Phone className="h-6 w-6" />} accent="rose">
              <div className="grid gap-3 sm:grid-cols-2">
                {emergencyHotlines.map((h) => (
                  <a
                    key={h.phone}
                    href={`tel:${h.phone.replace(/[^\d*+]/g, "")}`}
                    className="group flex items-center justify-between gap-3 rounded-xl border border-border bg-background/60 p-4 transition-all hover:border-destructive/40 hover:bg-destructive/5 hover:shadow-sm"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-display text-sm font-semibold text-foreground">{h.name}</div>
                      <div className="text-xs text-muted-foreground">{h.hours}</div>
                    </div>
                    <div
                      dir="ltr"
                      className="flex items-center gap-1.5 rounded-lg bg-destructive/5 px-3 py-1.5 font-mono text-base font-bold text-destructive group-hover:bg-destructive/10"
                    >
                      <Phone className="h-3.5 w-3.5" aria-hidden />
                      {h.phone}
                    </div>
                  </a>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">
                המספרים מוצגים למידע בלבד — ודאו תמיד עם הוטרינר שלכם.
              </p>
            </SectionCard>
          </ScrollReveal>

          {/* 2. Critical signs */}
          <ScrollReveal>
            <SectionCard
              index="02"
              title="סימנים שמחייבים פנייה מיידית לוטרינר"
              icon={<HeartPulse className="h-6 w-6" />}
              accent="amber"
            >
              <p className="text-sm text-muted-foreground">
                אם הכלב שלכם מציג אחד או יותר מהסימנים הבאים — אל תחכו. סעו לוטרינר עכשיו.
              </p>
              <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 sm:p-5">
                <BulletList items={immediateSigns} tone="warn" />
              </div>
            </SectionCard>
          </ScrollReveal>

          {/* 3. Poisoning */}
          <ScrollReveal>
            <SectionCard index="03" title="הרעלה — מה לעשות" icon={<Ban className="h-6 w-6" />} accent="brown">
              <div>
                <h3 className="mb-2 font-display text-sm font-bold uppercase tracking-wider text-warm-brown">
                  מזונות אסורים לכלבים
                </h3>
                <div className="flex flex-wrap gap-2">
                  {poisonFoods.map((food) => (
                    <span
                      key={food}
                      className="inline-flex items-center gap-1.5 rounded-full border border-warm-brown/20 bg-[hsl(var(--cream))] px-3 py-1 text-sm text-foreground"
                    >
                      <Ban className="h-3 w-3 text-warm-brown/70" aria-hidden />
                      {food}
                    </span>
                  ))}
                </div>
              </div>

              <div className="rounded-xl bg-[hsl(var(--sage))] p-4 sm:p-5">
                <h3 className="mb-2 font-display text-sm font-bold uppercase tracking-wider text-warm-brown">
                  חושדים בהרעלה?
                </h3>
                <ol className="space-y-2 text-sm leading-relaxed text-foreground sm:text-base">
                  <li>
                    <strong className="font-display">1.</strong> שמרו על קור רוח
                  </li>
                  <li>
                    <strong className="font-display">2.</strong> התקשרו מיד לוטרינר ותארו את המצב
                  </li>
                  <li>
                    <strong className="font-display">3.</strong>{" "}
                    <span className="font-semibold text-destructive">
                      אל תגרמו להקאה ללא הוראה מפורשת מהוטרינר
                    </span>
                  </li>
                  <li>
                    <strong className="font-display">4.</strong> אם אפשר — קחו דגימה של מה שהכלב אכל
                  </li>
                </ol>
              </div>

              <div>
                <h3 className="mb-2 font-display text-sm font-bold uppercase tracking-wider text-warm-brown">
                  רעלים נפוצים בבית
                </h3>
                <BulletList items={householdPoisons} />
              </div>
            </SectionCard>
          </ScrollReveal>

          {/* 4. Heatstroke */}
          <ScrollReveal>
            <SectionCard index="04" title="מכת חום והתחממות יתר" icon={<Flame className="h-6 w-6" />} accent="amber">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <h3 className="mb-2 font-display text-sm font-bold uppercase tracking-wider text-amber-700">
                    סימני אזהרה
                  </h3>
                  <BulletList items={heatstrokeSigns} tone="warn" />
                </div>
                <div>
                  <h3 className="mb-2 font-display text-sm font-bold uppercase tracking-wider text-leaf-text">
                    מה לעשות
                  </h3>
                  <BulletList items={heatstrokeActions} tone="good" />
                </div>
              </div>
              <div
                role="alert"
                className="flex items-start gap-3 rounded-xl border-2 border-destructive/40 bg-destructive/5 p-4"
              >
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" aria-hidden />
                <p className="text-sm leading-relaxed text-foreground">
                  <strong className="font-display font-bold">אזהרה:</strong> לעולם אל תשאירו כלב
                  ברכב סגור — גם לא ל-5 דקות, גם לא בצל. הטמפרטורה ברכב עולה במהירות והעלולה
                  להיות קטלנית.
                </p>
              </div>
            </SectionCard>
          </ScrollReveal>

          {/* 5. Lost dog */}
          <ScrollReveal>
            <SectionCard
              index="05"
              title="כלב אבוד — צעדים ראשונים"
              icon={<Search className="h-6 w-6" />}
              accent="sage"
            >
              <p className="text-sm text-muted-foreground">
                פעלו במהירות — 24 השעות הראשונות הן הקריטיות ביותר.
              </p>
              <NumberedList items={lostDogSteps} />
              <div className="flex items-start gap-3 rounded-xl border border-leaf/40 bg-leaf-soft/60 p-4">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-leaf-text" aria-hidden />
                <p className="text-sm leading-relaxed text-leaf-text">
                  טיפ: כלבים נוטים לחזור או להישאר באזור מוכר. הקיפו תחילה רדיוס של 1–2 ק״מ
                  סביב המקום בו ראיתם אותו לאחרונה.
                </p>
              </div>
            </SectionCard>
          </ScrollReveal>

          {/* 6. Thunder / fireworks anxiety */}
          <ScrollReveal>
            <SectionCard
              index="06"
              title="חרדת רעמים ופיצוצים"
              icon={<Wind className="h-6 w-6" />}
              accent="brown"
            >
              <p className="text-sm text-muted-foreground">
                ביום העצמאות, בראש השנה ובסופות רעמים — כלבים רבים חווים סטרס חריף. חרדה איננה
                אי-ציות.
              </p>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <h3 className="mb-2 font-display text-sm font-bold uppercase tracking-wider text-warm-brown">
                    איך מזהים
                  </h3>
                  <BulletList items={anxietySigns} />
                </div>
                <div>
                  <h3 className="mb-2 font-display text-sm font-bold uppercase tracking-wider text-leaf-text">
                    איך עוזרים
                  </h3>
                  <BulletList items={anxietyHelp} tone="good" />
                </div>
              </div>
            </SectionCard>
          </ScrollReveal>

          {/* Bottom CTAs */}
          <ScrollReveal>
            <div className="grid gap-4 pt-2 sm:grid-cols-2">
              <Link
                to="/"
                className="group flex items-center justify-between gap-3 rounded-2xl border border-border bg-card p-5 transition-all hover:border-warm-brown/40 hover:shadow-md"
              >
                <div className="flex items-center gap-3">
                  <span
                    className="flex h-11 w-11 items-center justify-center rounded-xl bg-[hsl(var(--cream))] text-warm-brown"
                    aria-hidden
                  >
                    <Home className="h-5 w-5" />
                  </span>
                  <div>
                    <div className="font-display text-base font-semibold text-foreground">חזרה לעמוד הבית</div>
                    <div className="text-xs text-muted-foreground">PAWMATE — הבית של בעלי הכלבים</div>
                  </div>
                </div>
                <ArrowLeft className="h-5 w-5 text-muted-foreground transition-transform group-hover:-translate-x-1" aria-hidden />
              </Link>

              <Link
                to="/services?category=health-rehab"
                className="group flex items-center justify-between gap-3 rounded-2xl border border-leaf/40 bg-leaf-soft/60 p-5 transition-all hover:border-leaf/40 hover:shadow-md"
              >
                <div className="flex items-center gap-3">
                  <span
                    className="flex h-11 w-11 items-center justify-center rounded-xl bg-leaf-soft text-leaf-text"
                    aria-hidden
                  >
                    <Stethoscope className="h-5 w-5" />
                  </span>
                  <div>
                    <div className="font-display text-base font-semibold text-foreground">מצא וטרינר באזורך</div>
                    <div className="text-xs text-leaf-text/70">בריאות ושיקום — ספקים מומלצים</div>
                  </div>
                </div>
                <ArrowLeft className="h-5 w-5 text-leaf-text transition-transform group-hover:-translate-x-1" aria-hidden />
              </Link>
            </div>
          </ScrollReveal>

          {/* Closing note */}
          <ScrollReveal>
            <div className="flex items-center justify-center gap-2 pt-2 text-center text-xs text-muted-foreground">
              <Heart className="h-3.5 w-3.5 text-leaf" aria-hidden />
              <span>נכתב באהבה לבעלי כלבים בישראל — עדכון אחרון בודק כל רבעון</span>
            </div>
          </ScrollReveal>
        </div>
      </section>
    </Layout>
  );
};

export default EmergencyPage;
