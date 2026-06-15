import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Check, ChevronLeft, Heart, PawPrint, ShieldCheck, Sparkles } from "lucide-react";

import Layout from "@/components/Layout";
import SEOHead from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { addProvider, slugify, type MarketplaceProvider } from "@/lib/marketplaceData";
import { logger } from "@/lib/logger";

// ──────────────────────────────────────────────
// Form option dictionaries (Hebrew labels for UI)
// ──────────────────────────────────────────────

const categoryOptions: { value: string; label: string }[] = [
  { value: "training", label: "אילוף וחינוך" },
  { value: "boarding", label: "פנסיון ובית יום" },
  { value: "health-rehab", label: "בריאות ושיקום" },
  { value: "sport", label: "ספורט ופעילות" },
  { value: "grooming", label: "טיפוח ויופי" },
  { value: "exhibitions", label: "תחרויות ותצוגות" },
  { value: "walker", label: "טיולון" },
  { value: "pet-sitter", label: "מטפל ביתי (פט סיטר)" },
];

const dogSizeOptions: { value: "small" | "medium" | "large" | "giant"; label: string }[] = [
  { value: "small", label: "קטן" },
  { value: "medium", label: "בינוני" },
  { value: "large", label: "גדול" },
  { value: "giant", label: "ענק" },
];

const energyLevelOptions: { value: "low" | "medium" | "high" | "very_high"; label: string }[] = [
  { value: "low", label: "נמוכה" },
  { value: "medium", label: "בינונית" },
  { value: "high", label: "גבוהה" },
  { value: "very_high", label: "גבוהה מאוד" },
];

const reactivityLevelOptions: { value: "calm" | "mild" | "moderate" | "high"; label: string }[] = [
  { value: "calm", label: "רגוע" },
  { value: "mild", label: "קל" },
  { value: "moderate", label: "בינוני" },
  { value: "high", label: "גבוה" },
];

// ──────────────────────────────────────────────
// Shared input styling
// ──────────────────────────────────────────────

const inputCls =
  "w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm text-foreground outline-none transition-shadow focus:ring-2 focus:ring-ring";
const labelCls = "mb-1.5 block text-sm font-display font-medium text-foreground";
const helperCls = "mt-1 text-xs text-muted-foreground";

type DogSize = (typeof dogSizeOptions)[number]["value"];
type EnergyLevel = (typeof energyLevelOptions)[number]["value"];
type ReactivityLevel = (typeof reactivityLevelOptions)[number]["value"];

interface FormState {
  // About you
  name: string;
  phone: string;
  whatsapp: string;
  city: string;
  categoryId: string;
  // Service
  shortDescription: string;
  fullDescription: string;
  experienceYears: string;
  certifications: string;
  serviceTypes: string;
  // Matching
  accepts_dog_sizes: DogSize[];
  accepts_energy_levels: EnergyLevel[];
  accepts_reactivity_levels: ReactivityLevel[];
  accepts_aggression: boolean;
  accepts_puppies: boolean;
  accepts_unneutered: boolean;
  accepts_anxious_dogs: boolean;
  avoids_dog_types: string;
}

const initialForm: FormState = {
  name: "",
  phone: "",
  whatsapp: "",
  city: "",
  categoryId: "",
  shortDescription: "",
  fullDescription: "",
  experienceYears: "",
  certifications: "",
  serviceTypes: "",
  accepts_dog_sizes: [],
  accepts_energy_levels: [],
  accepts_reactivity_levels: [],
  accepts_aggression: false,
  accepts_puppies: true,
  accepts_unneutered: false,
  accepts_anxious_dogs: false,
  avoids_dog_types: "",
};

const SHORT_DESC_LIMIT = 120;

// ──────────────────────────────────────────────
// Chip toggle component (multi-select)
// ──────────────────────────────────────────────

interface ChipToggleProps<T extends string> {
  options: { value: T; label: string }[];
  selected: T[];
  onChange: (next: T[]) => void;
}

function ChipToggle<T extends string>({ options, selected, onChange }: ChipToggleProps<T>) {
  const toggle = (value: T) => {
    onChange(selected.includes(value) ? selected.filter((v) => v !== value) : [...selected, value]);
  };
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => {
        const active = selected.includes(option.value);
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => toggle(option.value)}
            className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-all ${
              active
                ? "border-[hsl(var(--warm-brown))] bg-[hsl(var(--warm-brown))] text-[hsl(var(--cream))] shadow-sm"
                : "border-border bg-background text-foreground hover:border-[hsl(var(--warm-brown))]/40 hover:bg-muted"
            }`}
          >
            {active && <Check className="ml-1 inline h-3.5 w-3.5" />}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

// ──────────────────────────────────────────────
// Section card wrapper
// ──────────────────────────────────────────────

interface SectionProps {
  step: number;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

const Section = ({ step, title, subtitle, children }: SectionProps) => (
  <section className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
    <header className="mb-6 flex items-start gap-4">
      <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-[hsl(var(--sage))] font-display text-base font-semibold text-[hsl(var(--warm-brown))]">
        {step}
      </div>
      <div className="min-w-0">
        <h2 className="font-display text-xl font-semibold text-[hsl(var(--warm-brown))] sm:text-2xl">{title}</h2>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
    </header>
    <div className="space-y-5">{children}</div>
  </section>
);

// ──────────────────────────────────────────────
// Switch row (yes/no question with label)
// ──────────────────────────────────────────────

interface SwitchRowProps {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}

const SwitchRow = ({ label, checked, onChange }: SwitchRowProps) => (
  <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-border bg-background px-4 py-3 transition-colors hover:bg-muted/40">
    <span className="text-sm font-medium text-foreground">{label}</span>
    <Switch checked={checked} onCheckedChange={onChange} />
  </label>
);

// ──────────────────────────────────────────────
// Page component
// ──────────────────────────────────────────────

const JoinAsProviderPage = () => {
  const [form, setForm] = useState<FormState>(initialForm);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const shortDescRemaining = useMemo(() => SHORT_DESC_LIMIT - form.shortDescription.length, [form.shortDescription]);

  const validate = (): string | null => {
    if (!form.name.trim()) return "אנא מלאו שם מלא או שם העסק";
    if (!form.phone.trim()) return "אנא מלאו מספר טלפון";
    if (!form.city.trim()) return "אנא מלאו עיר";
    if (!form.categoryId) return "אנא בחרו קטגוריית שירות";
    if (!form.shortDescription.trim()) return "אנא הוסיפו תיאור קצר";
    if (form.shortDescription.length > SHORT_DESC_LIMIT) return `תיאור קצר חורג מ-${SHORT_DESC_LIMIT} תווים`;
    if (!form.fullDescription.trim()) return "אנא הוסיפו תיאור מלא / אודות";
    return null;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const error = validate();
    if (error) {
      toast.error(error);
      return;
    }

    setSubmitting(true);
    try {
      // Build slug from business name; suffix to reduce collision odds.
      const baseSlug = slugify(form.name) || "provider";
      const slug = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;

      // Compose fullDescription with optional experience + certifications appended
      const extras: string[] = [];
      if (form.experienceYears.trim()) extras.push(`ניסיון: ${form.experienceYears.trim()} שנים`);
      if (form.certifications.trim()) extras.push(`הסמכות: ${form.certifications.trim()}`);
      const fullDescription = extras.length
        ? `${form.fullDescription.trim()}\n\n${extras.join("\n")}`
        : form.fullDescription.trim();

      const serviceTypes = form.serviceTypes
        .split(/[,\n]/)
        .map((s) => s.trim())
        .filter(Boolean);

      const avoidsDogTypes = form.avoids_dog_types
        .split(/[\n]/)
        .map((s) => s.trim())
        .filter(Boolean);

      const payload: Omit<MarketplaceProvider, "id" | "createdAt"> = {
        slug,
        name: form.name.trim(),
        categoryId: form.categoryId,
        city: form.city.trim(),
        region: "",
        shortDescription: form.shortDescription.trim(),
        fullDescription,
        phone: form.phone.trim(),
        whatsapp: form.whatsapp.trim() || form.phone.trim(),
        galleryImages: [],
        tags: [],
        clientTags: [],
        serviceTypes,
        features: {},
        embeddedVideos: [],
        featureAccess: {},
        planKey: "pilot-free",
        hideAvailability: true,
        isVerified: false,
        isFeatured: false,
        isRecommendedInCity: false,
        // Submitted by self-onboarding → needs admin approval before going public
        isPublished: false,
        accepts_dog_sizes: form.accepts_dog_sizes,
        accepts_energy_levels: form.accepts_energy_levels,
        accepts_reactivity_levels: form.accepts_reactivity_levels,
        accepts_aggression: form.accepts_aggression,
        accepts_puppies: form.accepts_puppies,
        accepts_unneutered: form.accepts_unneutered,
        accepts_anxious_dogs: form.accepts_anxious_dogs,
        avoids_dog_types: avoidsDogTypes,
      };

      await addProvider(payload);
      setSubmitted(true);
      toast.success("תודה! בקשתך התקבלה.");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      logger.error("JoinAsProviderPage.handleSubmit", "Failed to submit provider onboarding", { error: err });
      toast.error("לא הצלחנו לשלוח את הבקשה. אנא נסו שוב.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Layout>
      <SEOHead
        title="הצטרפות כספק | PAWMATE"
        description="הצטרפו למשפחת PawMate — רשמו את העסק שלכם בלוח נותני השירות לכלבים בישראל. רישום ללא עלות."
        canonical="/join-as-provider"
      />

      {/* ─── Hero ─── */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-gradient-to-b from-[hsl(var(--sage))]/60 via-[hsl(var(--cream))] to-[hsl(var(--background))]"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -left-24 top-12 -z-10 h-64 w-64 rounded-full bg-[hsl(var(--accent))]/25 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -right-16 top-32 -z-10 h-72 w-72 rounded-full bg-[hsl(var(--sage))]/60 blur-3xl"
        />

        <div className="container-main pt-12 pb-10 sm:pt-16 sm:pb-14">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[hsl(var(--warm-brown))]/20 bg-card/70 px-4 py-1.5 text-xs font-medium text-[hsl(var(--warm-brown))] backdrop-blur-sm">
              <PawPrint className="h-3.5 w-3.5" />
              חינם להצטרפות • פיילוט פתוח לנותני שירות
            </div>
            <h1 className="font-display text-3xl font-bold leading-tight text-[hsl(var(--warm-brown))] sm:text-4xl md:text-5xl">
              הצטרפו למשפחת{" "}
              <span className="relative inline-block">
                PawMate
                <span
                  aria-hidden
                  className="absolute inset-x-0 -bottom-1 -z-10 h-3 rounded-md bg-[hsl(var(--accent))]/50"
                />
              </span>
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-base text-muted-foreground sm:text-lg">
              מלאו את הפרטים ונחזור אליך לאישור הפרופיל. אחרי האישור — תופיעו במנוע ההתאמה ובמדריך השירותים שלנו.
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-[hsl(var(--warm-brown))]" /> חשיפה לבעלי כלבים בכל הארץ
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Heart className="h-4 w-4 text-[hsl(var(--warm-brown))]" /> התאמה לפי אופי הכלב
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-[hsl(var(--warm-brown))]" /> אישור צוות ידני
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Form / Success ─── */}
      <section className="pb-20">
        <div className="container-main max-w-3xl">
          {submitted ? (
            <div className="rounded-3xl border border-[hsl(var(--sage))] bg-card p-8 text-center shadow-sm sm:p-12">
              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-[hsl(var(--sage))] text-[hsl(var(--warm-brown))]">
                <Check className="h-8 w-8" strokeWidth={2.5} />
              </div>
              <h2 className="font-display text-2xl font-bold text-[hsl(var(--warm-brown))] sm:text-3xl">
                תודה! בקשתך נשלחה בהצלחה
              </h2>
              <p className="mx-auto mt-3 max-w-md text-base text-muted-foreground">
                נחזור אליך בקרוב לאישור הפרופיל. הפרופיל יופיע באתר מיד עם האישור.
              </p>
              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                <Button asChild variant="cta" size="lg">
                  <Link to="/">
                    <ChevronLeft className="h-4 w-4" />
                    חזרה לדף הראשי
                  </Link>
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => {
                    setForm(initialForm);
                    setSubmitted(false);
                  }}
                >
                  שליחת בקשה נוספת
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6" noValidate>
              {/* Section 1 — About you */}
              <Section step={1} title="עליכם" subtitle="כך נדע מי אתם וכיצד לפנות אליכם.">
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <label className={labelCls}>
                      שם מלא / שם העסק <span className="text-destructive">*</span>
                    </label>
                    <input
                      required
                      maxLength={100}
                      value={form.name}
                      onChange={(e) => update("name", e.target.value)}
                      className={inputCls}
                      placeholder="לדוגמה: דני המאלף"
                    />
                  </div>
                  <div>
                    <label className={labelCls}>
                      עיר <span className="text-destructive">*</span>
                    </label>
                    <input
                      required
                      value={form.city}
                      onChange={(e) => update("city", e.target.value)}
                      className={inputCls}
                      placeholder="תל אביב"
                    />
                  </div>
                  <div>
                    <label className={labelCls}>
                      טלפון <span className="text-destructive">*</span>
                    </label>
                    <input
                      required
                      type="tel"
                      value={form.phone}
                      onChange={(e) => update("phone", e.target.value)}
                      className={inputCls}
                      dir="ltr"
                      placeholder="050-1234567"
                    />
                  </div>
                  <div>
                    <label className={labelCls}>WhatsApp (אופציונלי)</label>
                    <input
                      type="tel"
                      value={form.whatsapp}
                      onChange={(e) => update("whatsapp", e.target.value)}
                      className={inputCls}
                      dir="ltr"
                      placeholder="972501234567"
                    />
                    <p className={helperCls}>אם ריק — נשתמש במספר הטלפון</p>
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelCls}>
                      קטגוריית שירות <span className="text-destructive">*</span>
                    </label>
                    <select
                      required
                      value={form.categoryId}
                      onChange={(e) => update("categoryId", e.target.value)}
                      className={inputCls}
                    >
                      <option value="">בחרו קטגוריה</option>
                      {categoryOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </Section>

              {/* Section 2 — Service */}
              <Section step={2} title="השירות שלכם" subtitle="ספרו לבעלי הכלבים מה אתם מציעים.">
                <div>
                  <label className={labelCls}>
                    תיאור קצר <span className="text-destructive">*</span>
                  </label>
                  <input
                    required
                    maxLength={SHORT_DESC_LIMIT}
                    value={form.shortDescription}
                    onChange={(e) => update("shortDescription", e.target.value)}
                    className={inputCls}
                    placeholder="מאלף מוסמך עם 10 שנות ניסיון"
                  />
                  <p className={`${helperCls} ${shortDescRemaining < 20 ? "text-[hsl(var(--warm-brown))]" : ""}`}>
                    נותרו {shortDescRemaining} תווים (מקסימום {SHORT_DESC_LIMIT})
                  </p>
                </div>

                <div>
                  <label className={labelCls}>
                    תיאור מלא / אודות <span className="text-destructive">*</span>
                  </label>
                  <textarea
                    required
                    rows={5}
                    value={form.fullDescription}
                    onChange={(e) => update("fullDescription", e.target.value)}
                    className={`${inputCls} resize-none`}
                    placeholder="ספרו על עצמכם, על השיטה שלכם, ועל מה שהופך אתכם מתאימים לבעלי הכלבים"
                  />
                </div>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <label className={labelCls}>שנות ניסיון (אופציונלי)</label>
                    <input
                      type="number"
                      min={0}
                      max={80}
                      value={form.experienceYears}
                      onChange={(e) => update("experienceYears", e.target.value)}
                      className={inputCls}
                      placeholder="10"
                    />
                  </div>
                  <div>
                    <label className={labelCls}>הסמכות (אופציונלי)</label>
                    <input
                      value={form.certifications}
                      onChange={(e) => update("certifications", e.target.value)}
                      className={inputCls}
                      placeholder="הסמכת IACP, קורס מאלפי האקדמיה..."
                    />
                  </div>
                </div>

                <div>
                  <label className={labelCls}>סוגי שירות (אופציונלי)</label>
                  <input
                    value={form.serviceTypes}
                    onChange={(e) => update("serviceTypes", e.target.value)}
                    className={inputCls}
                    placeholder="אילוף פרטי, אילוף קבוצתי, ייעוץ"
                  />
                  <p className={helperCls}>הפרידו בפסיקים</p>
                </div>
              </Section>

              {/* Section 3 — Matching */}
              <Section
                step={3}
                title="עם אילו כלבים אתם עובדים?"
                subtitle="זה עוזר לנו להתאים בין הכלב הנכון לבין השירות שלכם."
              >
                <div>
                  <label className={labelCls}>גדלי כלבים שאתם מקבלים</label>
                  <ChipToggle<DogSize>
                    options={dogSizeOptions}
                    selected={form.accepts_dog_sizes}
                    onChange={(next) => update("accepts_dog_sizes", next)}
                  />
                </div>

                <div>
                  <label className={labelCls}>רמות אנרגיה שאתם מקבלים</label>
                  <ChipToggle<EnergyLevel>
                    options={energyLevelOptions}
                    selected={form.accepts_energy_levels}
                    onChange={(next) => update("accepts_energy_levels", next)}
                  />
                </div>

                <div>
                  <label className={labelCls}>רמות ריאקטיביות שאתם מקבלים</label>
                  <ChipToggle<ReactivityLevel>
                    options={reactivityLevelOptions}
                    selected={form.accepts_reactivity_levels}
                    onChange={(next) => update("accepts_reactivity_levels", next)}
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <SwitchRow
                    label="מקבלים כלבים תוקפניים?"
                    checked={form.accepts_aggression}
                    onChange={(value) => update("accepts_aggression", value)}
                  />
                  <SwitchRow
                    label="מקבלים גורים?"
                    checked={form.accepts_puppies}
                    onChange={(value) => update("accepts_puppies", value)}
                  />
                  <SwitchRow
                    label="מקבלים כלבים לא מסורסים/מעוקרים?"
                    checked={form.accepts_unneutered}
                    onChange={(value) => update("accepts_unneutered", value)}
                  />
                  <SwitchRow
                    label="מקבלים כלבים חרדתיים?"
                    checked={form.accepts_anxious_dogs}
                    onChange={(value) => update("accepts_anxious_dogs", value)}
                  />
                </div>

                <div>
                  <label className={labelCls}>כלבים / סוגים שאתם מעדיפים לא לעבוד איתם (אופציונלי)</label>
                  <textarea
                    rows={3}
                    value={form.avoids_dog_types}
                    onChange={(e) => update("avoids_dog_types", e.target.value)}
                    className={`${inputCls} resize-none`}
                    placeholder="לא מתאים לגזעי ענק / לא מקבל כלבים בעלי עבר של נשיכות"
                  />
                  <p className={helperCls}>שורה לכל סוג</p>
                </div>
              </Section>

              {/* Section 4 — Submit */}
              <div className="rounded-2xl border border-[hsl(var(--warm-brown))]/15 bg-gradient-to-br from-[hsl(var(--sage))]/60 via-card to-card p-6 shadow-sm sm:p-8">
                <p className="mb-4 text-sm text-muted-foreground">
                  אחרי השליחה הבקשה תיבדק ידנית על ידי הצוות שלנו. נחזור אליך טלפונית או ב-WhatsApp בתוך מספר ימי
                  עסקים.
                </p>
                <Button type="submit" variant="cta" size="lg" className="w-full" disabled={submitting}>
                  {submitting ? "שולח..." : "שלחו את הבקשה"}
                </Button>
              </div>
            </form>
          )}
        </div>
      </section>
    </Layout>
  );
};

export default JoinAsProviderPage;
