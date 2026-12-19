import { useEffect, useId, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { Check, ChevronLeft, ChevronRight, PawPrint } from "lucide-react";
import { Button } from "@/components/ui/button";
import { addDogProfile, type DogProfile } from "@/lib/marketplaceData";
import { deriveAnswerFields } from "@/lib/matchEngine";
import { isServiceCategorySlug, serviceCategoryCards } from "@/lib/serviceCategoryCards";

// ───────────────────────────────────────────────
// Option dictionaries (Hebrew labels)
// ───────────────────────────────────────────────

type SizeKey = NonNullable<DogProfile["size"]>;
type EnergyKey = NonNullable<DogProfile["energy_level"]>;
type SleepKey = NonNullable<DogProfile["sleep_place"]>;
type StrangerKey = NonNullable<DogProfile["stranger_behavior"]>[number];
type DogBehaviorKey = NonNullable<DogProfile["dog_behavior"]>[number];
type SensitivityKey = NonNullable<DogProfile["sensitivities"]>[number];
type MainProblemKey = NonNullable<DogProfile["main_problem"]>;

const sizeOptions: { value: SizeKey; label: string; hint: string }[] = [
  { value: "small", label: "קטן", hint: "עד 10 ק״ג" },
  { value: "medium", label: "בינוני", hint: "10-25 ק״ג" },
  { value: "large", label: "גדול", hint: "25-45 ק״ג" },
  { value: "giant", label: "ענק", hint: "45+ ק״ג" },
];

const energyOptions: { value: EnergyKey; label: string }[] = [
  { value: "low", label: "נמוכה" },
  { value: "medium", label: "בינונית" },
  { value: "high", label: "גבוהה" },
  { value: "very_high", label: "גבוהה מאוד" },
];

const sleepOptions: { value: SleepKey; label: string }[] = [
  { value: "owners_bed", label: "במיטה של הבעלים" },
  { value: "bed", label: "במיטה משלו" },
  { value: "crate", label: "בכלוב" },
  { value: "garden", label: "בחוץ / בגינה" },
  { value: "no_fixed", label: "בלי מקום קבוע" },
];

const strangerOptions: { value: StrangerKey; label: string }[] = [
  { value: "jumps", label: "קופץ" },
  { value: "runs", label: "בורח" },
  { value: "barks", label: "נובח" },
  { value: "bites", label: "נושך" },
];

const dogBehaviorOptions: { value: DogBehaviorKey; label: string }[] = [
  { value: "friendly", label: "חברותי" },
  { value: "selective", label: "סלקטיבי" },
  { value: "barks", label: "נובח" },
  { value: "pulls", label: "מושך" },
  { value: "runs", label: "בורח" },
  { value: "aggressive", label: "תוקפני" },
  { value: "unknown", label: "לא יודע" },
];

const sensitivityOptions: { value: SensitivityKey; label: string }[] = [
  { value: "touch", label: "קשיי מגע" },
  { value: "allergies", label: "אלרגיות" },
  { value: "meds_difficulty", label: "קשיי תרופות" },
  { value: "none", label: "אין" },
];

const mainProblemOptions: { value: MainProblemKey; label: string }[] = [
  { value: "escapes", label: "בורח" },
  { value: "no_touch", label: "לא מאפשר מגע" },
  { value: "destroys", label: "הרסני" },
  { value: "barks", label: "נובח" },
  { value: "pulls", label: "מושך" },
  { value: "anxiety", label: "חרדה" },
  { value: "dog_conflict", label: "קונפליקט עם כלבים" },
  { value: "people_conflict", label: "קונפליקט עם אנשים" },
  { value: "other", label: "אחר" },
];

// ───────────────────────────────────────────────
// Step 2 — Categories
// ───────────────────────────────────────────────

// Shared with the home page category grid (src/lib/serviceCategoryCards.ts).
const categoryCards = serviceCategoryCards;

// ───────────────────────────────────────────────
// Step 3 — Needs / issues
// ───────────────────────────────────────────────

interface NeedOption {
  value: string;
  label: string;
}

const needOptions: NeedOption[] = [
  { value: "new_puppy", label: "גור חדש" },
  { value: "introducing_dog", label: "הכנסת כלב חדש" },
  { value: "animal_conflict", label: "קונפליקט עם חיות" },
  { value: "leash_pulling", label: "משיכה ברצועה" },
  { value: "stranger_fear", label: "פחד מזרים" },
  { value: "barking", label: "נביחות" },
  { value: "biting", label: "נשיכה" },
  { value: "separation_anxiety", label: "חרדת נטישה" },
  { value: "destructiveness", label: "הרסנות" },
  { value: "reactivity", label: "ריאקטיביות" },
  { value: "exercise_need", label: "צורך בפעילות" },
  { value: "grooming", label: "טיפוח" },
  { value: "boarding", label: "פנסיון" },
  { value: "medical_care", label: "טיפול רפואי" },
  { value: "rehab", label: "שיקום" },
];

// ───────────────────────────────────────────────
// Step 4 — Provider-specific answers
// ───────────────────────────────────────────────

type YesNo = "yes" | "no";

interface ProviderAnswers {
  // boarding
  neutered?: YesNo;
  calmInCrate?: YesNo;
  withOtherDogs?: YesNo;
  needsMedication?: YesNo;
  foodSensitive?: YesNo;
  anxietyOnAbsence?: YesNo;
  // training (some reuse)
  newPuppy?: YesNo;
  introducingDog?: YesNo;
  animalConflict?: YesNo;
  trainingGoal?: string;
  // walker
  getsAlongOtherDogs?: YesNo;
  pulls?: YesNo;
  reactiveToDogs?: YesNo;
  reactiveToPeople?: YesNo;
  reactiveToVehicles?: YesNo;
  walkLength?: "short" | "medium" | "long";
  // grooming
  allowsTouch?: YesNo;
  sensitiveAreas?: string;
  fearsBathDryer?: YesNo;
  aggressiveDuringGrooming?: YesNo;
  // pet-sitter
  strangersWelcome?: YesNo;
  barksAtGuests?: YesNo;
  canStayAlone?: YesNo;
  // generic
  additionalNotes?: string;
}

// ───────────────────────────────────────────────
// Reusable building blocks
// ───────────────────────────────────────────────

const inputCls =
  "h-12 w-full rounded-xl border border-input bg-card px-4 text-base text-foreground placeholder:text-muted-foreground/80 outline-none transition-shadow focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40";
const labelCls = "mb-2 block font-display text-[15px] font-semibold text-foreground";

interface ChipProps {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  size?: "default" | "lg";
}
const Chip = ({ active, onClick, children, size = "default" }: ChipProps) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    className={`inline-flex items-center gap-1.5 rounded-full border font-medium transition-colors ${
      size === "lg" ? "min-h-11 px-4 py-2 text-[15px]" : "min-h-9 px-3 py-1.5 text-sm"
    } ${
      active
        ? "border-leaf-deep bg-accent text-accent-foreground"
        : "border-border bg-card text-foreground hover:border-input hover:bg-secondary/60"
    }`}
  >
    {active && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
    {children}
  </button>
);

/** A labelled group of chips — the label names the group for screen readers. */
const ChipGroup = ({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) => {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id}>
      <p id={id} className={labelCls}>
        {label}
        {hint && <span className="ms-1.5 text-sm font-normal text-muted-foreground">{hint}</span>}
      </p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
};

interface YesNoToggleProps {
  value: YesNo | undefined;
  onChange: (v: YesNo) => void;
}
const YesNoToggle = ({ value, onChange }: YesNoToggleProps) => (
  <div className="flex shrink-0 gap-2">
    <Chip active={value === "yes"} onClick={() => onChange("yes")} size="lg">
      כן
    </Chip>
    <Chip active={value === "no"} onClick={() => onChange("no")} size="lg">
      לא
    </Chip>
  </div>
);

interface YesNoFieldProps {
  label: string;
  value: YesNo | undefined;
  onChange: (v: YesNo) => void;
}
const YesNoField = ({ label, value, onChange }: YesNoFieldProps) => {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id} className="flex items-center justify-between gap-4 py-3.5">
      <span id={id} className="text-[15px] font-medium text-foreground">{label}</span>
      <YesNoToggle value={value} onChange={onChange} />
    </div>
  );
};

const stepLabels = ["הכלב שלך", "סוג השירות", "מה הכי חשוב", "פרטים אחרונים"] as const;

// ───────────────────────────────────────────────
// Main wizard
// ───────────────────────────────────────────────

const TOTAL_STEPS = 4;

const MatchingWizard = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const topRef = useRef<HTMLDivElement>(null);
  const [submitting, setSubmitting] = useState(false);

  // Step 1 — profile draft
  const [profile, setProfile] = useState<Partial<DogProfile>>({
    dogName: "",
    breed: "",
    age: "",
    size: "medium",
    city: "",
    mixedOrUnknown: false,
    stranger_behavior: [],
    dog_behavior: [],
    sensitivities: [],
  });

  // Step 2 — chosen category
  // PAW-DESIGN-1: a home-page category tile links here with ?category=<slug>; it only
  // preselects step 2 (the owner can still change it).
  const [categorySlug, setCategorySlug] = useState<string | null>(() => {
    const fromUrl = searchParams.get("category");
    return isServiceCategorySlug(fromUrl) ? fromUrl : null;
  });

  // Bring the step heading into view when the step changes (long steps on mobile).
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    topRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [step]);

  // Step 3 — needs
  const [needs, setNeeds] = useState<string[]>([]);

  // Step 4 — provider answers
  const [providerAnswers, setProviderAnswers] = useState<ProviderAnswers>({});

  // Helpers
  const update = <K extends keyof DogProfile>(key: K, value: DogProfile[K]) => {
    setProfile((p) => ({ ...p, [key]: value }));
  };

  const toggleInArray = <K extends "stranger_behavior" | "dog_behavior" | "sensitivities">(
    key: K,
    value: string,
  ) => {
    setProfile((p) => {
      const list = ((p[key] as string[] | undefined) ?? []).slice();
      const i = list.indexOf(value);
      if (i === -1) list.push(value);
      else list.splice(i, 1);
      return { ...p, [key]: list as DogProfile[K] };
    });
  };

  const toggleNeed = (v: string) => {
    setNeeds((n) => (n.includes(v) ? n.filter((x) => x !== v) : [...n, v]));
  };

  const updateAnswer = <K extends keyof ProviderAnswers>(key: K, value: ProviderAnswers[K]) => {
    setProviderAnswers((a) => ({ ...a, [key]: value }));
  };

  // Step validation
  const canAdvanceFromStep1 = !!(profile.dogName && profile.dogName.trim()) && !!profile.size;
  const canAdvanceFromStep2 = !!categorySlug;
  const canAdvanceFromStep3 = true; // needs are optional

  const goNext = () => {
    if (step === 1 && !canAdvanceFromStep1) {
      toast.error("חסר שם הכלב");
      return;
    }
    if (step === 2 && !canAdvanceFromStep2) {
      toast.error("בחרו קטגוריה כדי להמשיך");
      return;
    }
    setStep((s) => (s < TOTAL_STEPS ? ((s + 1) as 1 | 2 | 3 | 4) : s));
  };

  const goBack = () => {
    setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3 | 4) : s));
  };

  // Build notes blob that captures the rich step-3 and step-4 inputs in the
  // DogProfile.notes field (so PAW-T5 match engine can read them without a
  // schema migration).
  const buildNotesBlob = (): string => {
    const lines: string[] = [];
    if (needs.length > 0) {
      const labels = needs
        .map((v) => needOptions.find((o) => o.value === v)?.label ?? v)
        .join(", ");
      lines.push(`צרכים: ${labels}`);
    }
    if (categorySlug) {
      const meta = JSON.stringify({ category: categorySlug, answers: providerAnswers, needs });
      lines.push(`__match_meta__=${meta}`);
    }
    return lines.join("\n");
  };

  // Map walker-category reactivity Y/N answers into the DogProfile.reactivity_level
  // enum the match engine checks against provider.accepts_reactivity_levels.
  // Reactivity is walker-specific — leave undefined for other categories so the
  // engine does not score against a field that wasn't actually collected.
  // (Only "low" when at least one question was answered — no claim from no data.)
  // The same helper also maps the boarding "מסורס / עוקרה?" answer onto
  // neutered_spayed, the field the engine's unneutered rule checks (PAW-SEO-1 fix).
  const answerFields = () => deriveAnswerFields(categorySlug, { ...providerAnswers });

  const handleSubmit = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const payload: Omit<DogProfile, "id" | "createdAt"> = {
        dogName: profile.dogName!.trim(),
        breed: (profile.breed ?? "").trim(),
        mixedOrUnknown: profile.mixedOrUnknown ?? false,
        age: (profile.age ?? "").trim(),
        size: (profile.size ?? "medium") as DogProfile["size"],
        weight: profile.weight,
        city: (profile.city ?? "").trim(),
        ownerName: profile.ownerName,
        energy_level: profile.energy_level,
        sleep_place: profile.sleep_place,
        stranger_behavior: profile.stranger_behavior,
        dog_behavior: profile.dog_behavior,
        sensitivities: profile.sensitivities,
        main_problem: profile.main_problem,
        neutered_spayed: answerFields().neutered_spayed ?? profile.neutered_spayed,
        reactivity_level: answerFields().reactivity_level,
        notes: buildNotesBlob(),
        // legacy compatibility — DB column is NOT NULL
        behaviorIssues: needs,
      };
      const saved = await addDogProfile(payload);
      toast.success("פרופיל הכלב נשמר! מחפשים לכם התאמה");
      navigate(
        `/match-results?profileId=${encodeURIComponent(saved.id)}&category=${encodeURIComponent(
          categorySlug ?? "",
        )}`,
      );
    } catch (err) {
      console.error("MatchingWizard submit failed", err);
      toast.error("שמירה נכשלה, נסו שוב");
    } finally {
      setSubmitting(false);
    }
  };

  // ───────────────────────────────────────────
  // RENDER
  // ───────────────────────────────────────────
  return (
    <div ref={topRef} className="mx-auto w-full max-w-3xl scroll-mt-24">
      {/* Progress */}
      <div className="mb-6">
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <span className="font-display text-sm font-semibold text-foreground">
            שלב {step} מתוך {TOTAL_STEPS}
          </span>
          <span className="text-sm text-muted-foreground">{stepLabels[step - 1]}</span>
        </div>
        <ol
          className="grid grid-cols-4 gap-1.5"
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={TOTAL_STEPS}
          aria-valuenow={step}
          aria-valuetext={`שלב ${step} מתוך ${TOTAL_STEPS}: ${stepLabels[step - 1]}`}
        >
          {stepLabels.map((label, index) => (
            <li key={label} className="min-w-0">
              <span
                className={`block h-2 rounded-full transition-colors duration-300 ${
                  index + 1 <= step ? "bg-primary" : "bg-secondary"
                }`}
              />
              <span
                className={`mt-2 hidden truncate text-xs sm:block ${
                  index + 1 === step ? "font-semibold text-foreground" : "text-muted-foreground"
                }`}
              >
                {label}
              </span>
            </li>
          ))}
        </ol>
      </div>

      {/* Card */}
      <div className="surface-card p-5 sm:p-8">
        {step === 1 && (
          <Step1
            profile={profile}
            update={update}
            toggleInArray={toggleInArray}
          />
        )}
        {step === 2 && (
          <Step2 categorySlug={categorySlug} onPick={setCategorySlug} />
        )}
        {step === 3 && (
          <Step3 needs={needs} onToggle={toggleNeed} />
        )}
        {step === 4 && categorySlug && (
          <Step4
            categorySlug={categorySlug}
            answers={providerAnswers}
            updateAnswer={updateAnswer}
          />
        )}
      </div>

      {/* Nav — sticks to the bottom of the screen on mobile so "continue" is always in reach */}
      <div className="sticky bottom-0 z-20 -mx-4 mt-5 border-t border-border bg-background/95 px-4 py-3 backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:px-0 sm:py-0 sm:backdrop-blur-none">
        <div className="flex items-center justify-between gap-3">
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={goBack}
            disabled={step === 1}
            className="px-5"
          >
            <ChevronRight className="h-4 w-4" />
            חזרה
          </Button>

          {step < TOTAL_STEPS ? (
            <Button type="button" variant="cta" size="lg" onClick={goNext} className="min-w-[150px] flex-1 sm:flex-none">
              המשך
              <ChevronLeft className="h-4 w-4" />
            </Button>
          ) : (
            <Button
              type="button"
              variant="cta"
              size="lg"
              onClick={handleSubmit}
              disabled={submitting}
              className="min-w-[180px] flex-1 sm:flex-none"
            >
              <PawPrint className="h-4 w-4" />
              {submitting ? "שומר..." : "הראו לי התאמות"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

// ───────────────────────────────────────────────
// Step 1
// ───────────────────────────────────────────────

interface Step1Props {
  profile: Partial<DogProfile>;
  update: <K extends keyof DogProfile>(key: K, value: DogProfile[K]) => void;
  toggleInArray: <K extends "stranger_behavior" | "dog_behavior" | "sensitivities">(
    key: K,
    value: string,
  ) => void;
}

const Step1 = ({ profile, update, toggleInArray }: Step1Props) => (
  <div className="space-y-7">
    <header>
      <h2 className="mb-1.5 font-display text-2xl font-bold text-foreground sm:text-[1.7rem]">קודם כל — ספרו לנו על הכלב</h2>
      <p className="text-base leading-7 text-muted-foreground">
        כמה פרטים בסיסיים שיעזרו לנו למצוא את הספק המתאים בדיוק לכלב שלכם
      </p>
    </header>

    {/* Basics */}
    <div className="grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2">
      <div>
        <label htmlFor="wiz-dog-name" className={labelCls}>שם הכלב *</label>
        <input
          id="wiz-dog-name"
          value={profile.dogName ?? ""}
          onChange={(e) => update("dogName", e.target.value)}
          className={inputCls}
          placeholder="למשל: סאמר"
        />
      </div>
      <div>
        <label htmlFor="wiz-city" className={labelCls}>עיר</label>
        <input
          id="wiz-city"
          value={profile.city ?? ""}
          onChange={(e) => update("city", e.target.value)}
          className={inputCls}
          placeholder="למשל: תל אביב"
        />
      </div>
      <div>
        <label htmlFor="wiz-breed" className={labelCls}>גזע</label>
        <input
          id="wiz-breed"
          value={profile.breed ?? ""}
          onChange={(e) => update("breed", e.target.value)}
          className={inputCls}
          placeholder="למשל: גולדן רטריבר"
        />
        <label className="mt-2 flex min-h-11 cursor-pointer items-center gap-2.5 text-sm text-muted-foreground">
          <input
            type="checkbox"
            checked={profile.mixedOrUnknown ?? false}
            onChange={(e) => update("mixedOrUnknown", e.target.checked)}
            className="h-5 w-5 rounded border-input accent-[hsl(var(--leaf-deep))]"
          />
          מעורב / לא יודע
        </label>
      </div>
      <div>
        <label htmlFor="wiz-age" className={labelCls}>גיל</label>
        <input
          id="wiz-age"
          value={profile.age ?? ""}
          onChange={(e) => update("age", e.target.value)}
          className={inputCls}
          placeholder="למשל: 3 שנים"
        />
      </div>
      <div>
        <label htmlFor="wiz-weight" className={labelCls}>משקל (ק״ג) — אופציונלי</label>
        <input
          id="wiz-weight"
          type="number"
          min={0}
          value={profile.weight ?? ""}
          onChange={(e) =>
            update("weight", e.target.value === "" ? undefined : Number(e.target.value))
          }
          className={inputCls}
          placeholder="למשל: 18"
        />
      </div>
    </div>

    {/* Size */}
    <div role="group" aria-labelledby="wiz-size-label">
      <p id="wiz-size-label" className={labelCls}>גודל *</p>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {sizeOptions.map((opt) => {
          const active = profile.size === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => update("size", opt.value)}
              aria-pressed={active}
              className={`min-h-[4.25rem] rounded-2xl border-2 p-3 text-center transition-colors ${
                active
                  ? "border-leaf-deep bg-accent"
                  : "border-border bg-card hover:border-input"
              }`}
            >
              <div className={`font-display text-base font-semibold ${active ? "text-accent-foreground" : "text-foreground"}`}>{opt.label}</div>
              <div className={`mt-0.5 text-sm ${active ? "text-accent-foreground" : "text-muted-foreground"}`}>{opt.hint}</div>
            </button>
          );
        })}
      </div>
    </div>

    {/* Energy */}
    <ChipGroup label="רמת אנרגיה">
        {energyOptions.map((opt) => (
          <Chip
            key={opt.value}
            active={profile.energy_level === opt.value}
            onClick={() => update("energy_level", opt.value)}
            size="lg"
          >
            {opt.label}
          </Chip>
        ))}
    </ChipGroup>

    {/* Sleep place */}
    <ChipGroup label="איפה הכלב ישן?">
        {sleepOptions.map((opt) => (
          <Chip
            key={opt.value}
            active={profile.sleep_place === opt.value}
            onClick={() => update("sleep_place", opt.value)}
            size="lg"
          >
            {opt.label}
          </Chip>
        ))}
    </ChipGroup>

    {/* Stranger behavior */}
    <ChipGroup label="איך הוא מגיב לזרים?" hint="אפשר לבחור כמה">
        {strangerOptions.map((opt) => (
          <Chip
            key={opt.value}
            active={(profile.stranger_behavior ?? []).includes(opt.value)}
            onClick={() => toggleInArray("stranger_behavior", opt.value)}
            size="lg"
          >
            {opt.label}
          </Chip>
        ))}
    </ChipGroup>

    {/* Dog behavior */}
    <ChipGroup label="איך הוא מתנהג עם כלבים אחרים?" hint="אפשר לבחור כמה">
        {dogBehaviorOptions.map((opt) => (
          <Chip
            key={opt.value}
            active={(profile.dog_behavior ?? []).includes(opt.value)}
            onClick={() => toggleInArray("dog_behavior", opt.value)}
            size="lg"
          >
            {opt.label}
          </Chip>
        ))}
    </ChipGroup>

    {/* Sensitivities */}
    <ChipGroup label="יש לו רגישויות?" hint="אפשר לבחור כמה">
        {sensitivityOptions.map((opt) => (
          <Chip
            key={opt.value}
            active={(profile.sensitivities ?? []).includes(opt.value)}
            onClick={() => toggleInArray("sensitivities", opt.value)}
            size="lg"
          >
            {opt.label}
          </Chip>
        ))}
    </ChipGroup>

    {/* Main problem */}
    <ChipGroup label="אם תצטרכו לבחור — מה הבעיה העיקרית?">
        {mainProblemOptions.map((opt) => (
          <Chip
            key={opt.value}
            active={profile.main_problem === opt.value}
            onClick={() =>
              update(
                "main_problem",
                profile.main_problem === opt.value ? undefined : opt.value,
              )
            }
            size="lg"
          >
            {opt.label}
          </Chip>
        ))}
    </ChipGroup>
  </div>
);

// ───────────────────────────────────────────────
// Step 2
// ───────────────────────────────────────────────

interface Step2Props {
  categorySlug: string | null;
  onPick: (slug: string) => void;
}

const Step2 = ({ categorySlug, onPick }: Step2Props) => (
  <div className="space-y-7">
    <header>
      <h2 className="mb-1.5 font-display text-2xl font-bold text-foreground sm:text-[1.7rem]">איזה שירות אתם מחפשים?</h2>
      <p className="text-base leading-7 text-muted-foreground">בחרו את הקטגוריה שמתאימה לצורך הנוכחי שלכם</p>
    </header>

    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
      {categoryCards.map((cat) => {
        const active = categorySlug === cat.slug;
        const Icon = cat.icon;
        return (
          <button
            key={cat.slug}
            type="button"
            onClick={() => onPick(cat.slug)}
            aria-pressed={active}
            className={`flex min-h-[4.5rem] items-center gap-3 rounded-2xl border-2 p-3.5 text-right transition-colors ${
              active
                ? "border-leaf-deep bg-accent"
                : "border-border bg-card hover:border-input"
            }`}
          >
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                active ? "bg-leaf-deep text-white" : "bg-leaf-soft text-leaf-text"
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <div className={`font-display text-base font-semibold ${active ? "text-accent-foreground" : "text-foreground"}`}>{cat.name}</div>
              <div className={`mt-0.5 text-sm leading-snug ${active ? "text-accent-foreground" : "text-muted-foreground"}`}>
                {cat.description}
              </div>
            </div>
            {active && <Check className="h-5 w-5 shrink-0 text-accent-foreground" aria-hidden="true" />}
          </button>
        );
      })}
    </div>
  </div>
);

// ───────────────────────────────────────────────
// Step 3
// ───────────────────────────────────────────────

interface Step3Props {
  needs: string[];
  onToggle: (v: string) => void;
}

const Step3 = ({ needs, onToggle }: Step3Props) => (
  <div className="space-y-7">
    <header>
      <h2 className="mb-1.5 font-display text-2xl font-bold text-foreground sm:text-[1.7rem]">מה הכי חשוב לך כרגע?</h2>
      <p className="text-base leading-7 text-muted-foreground">
        בחרו את כל מה שרלוונטי — נשתמש בזה כדי לדרג את הספקים בשבילכם
      </p>
    </header>

    <div className="flex flex-wrap gap-2" role="group" aria-label="צרכים">
      {needOptions.map((opt) => (
        <Chip key={opt.value} active={needs.includes(opt.value)} onClick={() => onToggle(opt.value)} size="lg">
          {opt.label}
        </Chip>
      ))}
    </div>

    {needs.length === 0 && (
      <p className="rounded-xl bg-secondary/60 px-4 py-3 text-sm text-muted-foreground">
        אפשר גם להמשיך בלי לבחור — אנחנו נדרג לפי שאר הפרטים
      </p>
    )}
  </div>
);

// ───────────────────────────────────────────────
// Step 4 — category-specific
// ───────────────────────────────────────────────

interface Step4Props {
  categorySlug: string;
  answers: ProviderAnswers;
  updateAnswer: <K extends keyof ProviderAnswers>(key: K, value: ProviderAnswers[K]) => void;
}

const Step4 = ({ categorySlug, answers, updateAnswer }: Step4Props) => {
  const categoryName = categoryCards.find((c) => c.slug === categorySlug)?.name ?? "";

  return (
    <div className="space-y-6">
      <header>
        <h2 className="mb-1.5 font-display text-2xl font-bold text-foreground sm:text-[1.7rem]">כמה פרטים אחרונים</h2>
        <p className="text-base leading-7 text-muted-foreground">שאלות ספציפיות ל{categoryName}</p>
      </header>

      <div className="divide-y divide-border rounded-2xl border border-border bg-background/60 px-4 py-1 sm:px-5">
        {categorySlug === "boarding" && (
          <>
            <YesNoField
              label="מסורס / עוקרה?"
              value={answers.neutered}
              onChange={(v) => updateAnswer("neutered", v)}
            />
            <YesNoField
              label="רגוע בכלוב?"
              value={answers.calmInCrate}
              onChange={(v) => updateAnswer("calmInCrate", v)}
            />
            <YesNoField
              label="מסתדר עם כלבים אחרים?"
              value={answers.withOtherDogs}
              onChange={(v) => updateAnswer("withOtherDogs", v)}
            />
            <YesNoField
              label="צריך תרופות?"
              value={answers.needsMedication}
              onChange={(v) => updateAnswer("needsMedication", v)}
            />
            <YesNoField
              label="רגיש לאוכל?"
              value={answers.foodSensitive}
              onChange={(v) => updateAnswer("foodSensitive", v)}
            />
            <YesNoField
              label="חרדה כשהבעלים לא בבית?"
              value={answers.anxietyOnAbsence}
              onChange={(v) => updateAnswer("anxietyOnAbsence", v)}
            />
          </>
        )}

        {categorySlug === "training" && (
          <>
            <YesNoField
              label="גור חדש?"
              value={answers.newPuppy}
              onChange={(v) => updateAnswer("newPuppy", v)}
            />
            <YesNoField
              label="הכנסת כלב חדש לבית?"
              value={answers.introducingDog}
              onChange={(v) => updateAnswer("introducingDog", v)}
            />
            <YesNoField
              label="קונפליקט עם חיות אחרות?"
              value={answers.animalConflict}
              onChange={(v) => updateAnswer("animalConflict", v)}
            />
            <div className="py-3">
              <label htmlFor="wiz-training-goal" className={labelCls}>מה המטרה העיקרית של האילוף?</label>
              <textarea
                id="wiz-training-goal"
                value={answers.trainingGoal ?? ""}
                onChange={(e) => updateAnswer("trainingGoal", e.target.value)}
                className={`${inputCls} h-auto min-h-[96px] py-3`}
                placeholder="למשל: סוציאליזציה, פתרון משיכה ברצועה, פיקוד יסודי..."
              />
            </div>
          </>
        )}

        {categorySlug === "walker" && (
          <>
            <YesNoField
              label="מסתדר עם כלבים אחרים?"
              value={answers.getsAlongOtherDogs}
              onChange={(v) => updateAnswer("getsAlongOtherDogs", v)}
            />
            <YesNoField
              label="מושך ברצועה?"
              value={answers.pulls}
              onChange={(v) => updateAnswer("pulls", v)}
            />
            <YesNoField
              label="ריאקטיבי לכלבים?"
              value={answers.reactiveToDogs}
              onChange={(v) => updateAnswer("reactiveToDogs", v)}
            />
            <YesNoField
              label="ריאקטיבי לאנשים?"
              value={answers.reactiveToPeople}
              onChange={(v) => updateAnswer("reactiveToPeople", v)}
            />
            <YesNoField
              label="ריאקטיבי לרכבים?"
              value={answers.reactiveToVehicles}
              onChange={(v) => updateAnswer("reactiveToVehicles", v)}
            />
            <div className="py-3">
              <p className={labelCls}>אורך טיול מועדף</p>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { value: "short", label: "קצר (עד 30 ד׳)" },
                    { value: "medium", label: "בינוני (30-60 ד׳)" },
                    { value: "long", label: "ארוך (60+ ד׳)" },
                  ] as const
                ).map((opt) => (
                  <Chip
                    key={opt.value}
                    active={answers.walkLength === opt.value}
                    onClick={() => updateAnswer("walkLength", opt.value)}
                    size="lg"
                  >
                    {opt.label}
                  </Chip>
                ))}
              </div>
            </div>
          </>
        )}

        {categorySlug === "grooming" && (
          <>
            <YesNoField
              label="מרשה מגע?"
              value={answers.allowsTouch}
              onChange={(v) => updateAnswer("allowsTouch", v)}
            />
            <div className="py-3">
              <label htmlFor="wiz-sensitive-areas" className={labelCls}>אזורים רגישים? (אופציונלי)</label>
              <input
                id="wiz-sensitive-areas"
                value={answers.sensitiveAreas ?? ""}
                onChange={(e) => updateAnswer("sensitiveAreas", e.target.value)}
                className={inputCls}
                placeholder="למשל: אוזניים, רגליים, זנב..."
              />
            </div>
            <YesNoField
              label="פוחד מאמבטיה / מייבש?"
              value={answers.fearsBathDryer}
              onChange={(v) => updateAnswer("fearsBathDryer", v)}
            />
            <YesNoField
              label="תוקפני בזמן טיפוח?"
              value={answers.aggressiveDuringGrooming}
              onChange={(v) => updateAnswer("aggressiveDuringGrooming", v)}
            />
          </>
        )}

        {categorySlug === "pet-sitter" && (
          <>
            <YesNoField
              label="זרים יכולים להיכנס לבית בלי בעיה?"
              value={answers.strangersWelcome}
              onChange={(v) => updateAnswer("strangersWelcome", v)}
            />
            <YesNoField
              label="נובח לאורחים?"
              value={answers.barksAtGuests}
              onChange={(v) => updateAnswer("barksAtGuests", v)}
            />
            <YesNoField
              label="צריך תרופות?"
              value={answers.needsMedication}
              onChange={(v) => updateAnswer("needsMedication", v)}
            />
            <YesNoField
              label="יכול להישאר לבד לכמה שעות?"
              value={answers.canStayAlone}
              onChange={(v) => updateAnswer("canStayAlone", v)}
            />
          </>
        )}

        {(categorySlug === "health-rehab" ||
          categorySlug === "sport" ||
          categorySlug === "exhibitions") && (
          <div className="py-3">
            <label htmlFor="wiz-notes" className={labelCls}>הערות נוספות לספק</label>
            <textarea
              id="wiz-notes"
              value={answers.additionalNotes ?? ""}
              onChange={(e) => updateAnswer("additionalNotes", e.target.value)}
              className={`${inputCls} h-auto min-h-[120px] py-3`}
              placeholder="ספרו לנו כל מה שחשוב שהספק ידע מראש"
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default MatchingWizard;
