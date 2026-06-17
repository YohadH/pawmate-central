import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  Dog,
  GraduationCap,
  Home,
  Stethoscope,
  Trophy,
  Scissors,
  Award,
  Footprints,
  HousePlus,
  ChevronRight,
  ChevronLeft,
  PawPrint,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { addDogProfile, type DogProfile } from "@/lib/marketplaceData";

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

interface CategoryCard {
  slug: string;
  name: string;
  icon: typeof Dog;
  description: string;
}

const categoryCards: CategoryCard[] = [
  { slug: "training", name: "אילוף וחינוך", icon: GraduationCap, description: "מאלפים מקצועיים, פתרון בעיות התנהגות" },
  { slug: "boarding", name: "פנסיון ובית יום", icon: Home, description: "אירוח יומי ולילי, פנסיון ביתי" },
  { slug: "health-rehab", name: "בריאות ושיקום", icon: Stethoscope, description: "וטרינריה, פיזיותרפיה, שיקום" },
  { slug: "sport", name: "ספורט ופעילות", icon: Trophy, description: "אג׳יליטי, ריצה, פעילות גופנית" },
  { slug: "grooming", name: "טיפוח ויופי", icon: Scissors, description: "תספורת, רחצה, ציפורניים" },
  { slug: "exhibitions", name: "תחרויות ותצוגות", icon: Award, description: "תחרויות גזע, תצוגות, ביקורת" },
  { slug: "walker", name: "טיולון", icon: Footprints, description: "טיולים יומיים, ליווי לפעילות" },
  { slug: "pet-sitter", name: "מטפל ביתי (פט סיטר)", icon: HousePlus, description: "טיפול בבית הכלב, ביקורי בית" },
];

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
  "w-full rounded-lg border border-input bg-background p-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring transition-shadow";
const labelCls = "block text-sm font-display font-medium text-foreground mb-2";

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
    className={`rounded-full font-medium transition-all border ${
      size === "lg" ? "px-4 py-2 text-sm" : "px-3 py-1.5 text-xs"
    } ${
      active
        ? "bg-accent text-accent-foreground border-accent shadow-sm"
        : "bg-muted text-muted-foreground border-transparent hover:bg-secondary/50 hover:border-border"
    }`}
  >
    {children}
  </button>
);

interface YesNoToggleProps {
  value: YesNo | undefined;
  onChange: (v: YesNo) => void;
}
const YesNoToggle = ({ value, onChange }: YesNoToggleProps) => (
  <div className="flex gap-2">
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
const YesNoField = ({ label, value, onChange }: YesNoFieldProps) => (
  <div className="flex items-center justify-between gap-4 py-3 border-b border-border/60 last:border-b-0">
    <span className="text-sm font-medium text-foreground">{label}</span>
    <YesNoToggle value={value} onChange={onChange} />
  </div>
);

// ───────────────────────────────────────────────
// Main wizard
// ───────────────────────────────────────────────

const TOTAL_STEPS = 4;

const MatchingWizard = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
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
  const [categorySlug, setCategorySlug] = useState<string | null>(null);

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
  const deriveReactivityLevel = (): DogProfile["reactivity_level"] => {
    if (categorySlug !== "walker") return undefined;
    const anyReactive =
      providerAnswers.reactiveToDogs === "yes" ||
      providerAnswers.reactiveToPeople === "yes" ||
      providerAnswers.reactiveToVehicles === "yes";
    if (anyReactive) return "high";
    // Only mark "low" if the user actually answered at least one question;
    // otherwise leave undefined (we can't claim "low" from no data).
    const anyAnswered =
      providerAnswers.reactiveToDogs !== undefined ||
      providerAnswers.reactiveToPeople !== undefined ||
      providerAnswers.reactiveToVehicles !== undefined;
    return anyAnswered ? "low" : undefined;
  };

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
        neutered_spayed: profile.neutered_spayed,
        reactivity_level: deriveReactivityLevel(),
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
    <div className="w-full max-w-3xl mx-auto">
      {/* Progress */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-display font-medium text-warm-brown">
            שלב {step} מתוך {TOTAL_STEPS}
          </span>
          <span className="text-xs text-muted-foreground">
            {step === 1 && "הכלב שלך"}
            {step === 2 && "סוג השירות"}
            {step === 3 && "מה הכי חשוב"}
            {step === 4 && "כמה פרטים אחרונים"}
          </span>
        </div>
        <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-l from-accent via-warm-brown to-warm-brown transition-all duration-500 ease-out rounded-full"
            style={{ width: `${(step / TOTAL_STEPS) * 100}%` }}
          />
        </div>
      </div>

      {/* Card */}
      <div className="bg-card rounded-2xl border border-border shadow-sm p-6 sm:p-8">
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

      {/* Nav */}
      <div className="mt-6 flex items-center justify-between gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={goBack}
          disabled={step === 1}
          className="min-w-[110px]"
        >
          <ChevronRight className="w-4 h-4" />
          חזרה
        </Button>

        {step < TOTAL_STEPS ? (
          <Button type="button" variant="cta" onClick={goNext} className="min-w-[140px]">
            המשך
            <ChevronLeft className="w-4 h-4" />
          </Button>
        ) : (
          <Button
            type="button"
            variant="cta"
            onClick={handleSubmit}
            disabled={submitting}
            className="min-w-[180px]"
          >
            <PawPrint className="w-4 h-4" />
            {submitting ? "שומר..." : "מצא לי ספק!"}
          </Button>
        )}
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
  <div className="space-y-6">
    <header>
      <h2 className="font-display font-bold text-2xl text-warm-brown mb-1">קודם כל — ספרו לנו על הכלב</h2>
      <p className="text-sm text-muted-foreground">
        כמה פרטים בסיסיים שיעזרו לנו למצוא את הספק המתאים בדיוק לכלב שלכם
      </p>
    </header>

    {/* Basics */}
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label className={labelCls}>שם הכלב *</label>
        <input
          value={profile.dogName ?? ""}
          onChange={(e) => update("dogName", e.target.value)}
          className={inputCls}
          placeholder="למשל: סאמר"
        />
      </div>
      <div>
        <label className={labelCls}>עיר</label>
        <input
          value={profile.city ?? ""}
          onChange={(e) => update("city", e.target.value)}
          className={inputCls}
          placeholder="למשל: תל אביב"
        />
      </div>
      <div>
        <label className={labelCls}>גזע</label>
        <input
          value={profile.breed ?? ""}
          onChange={(e) => update("breed", e.target.value)}
          className={inputCls}
          placeholder="למשל: גולדן רטריבר"
        />
        <label className="mt-2 flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
          <input
            type="checkbox"
            checked={profile.mixedOrUnknown ?? false}
            onChange={(e) => update("mixedOrUnknown", e.target.checked)}
            className="rounded border-input text-accent focus:ring-ring"
          />
          מעורב / לא יודע
        </label>
      </div>
      <div>
        <label className={labelCls}>גיל</label>
        <input
          value={profile.age ?? ""}
          onChange={(e) => update("age", e.target.value)}
          className={inputCls}
          placeholder="למשל: 3 שנים"
        />
      </div>
      <div>
        <label className={labelCls}>משקל (ק״ג) — אופציונלי</label>
        <input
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
    <div>
      <label className={labelCls}>גודל *</label>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {sizeOptions.map((opt) => {
          const active = profile.size === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => update("size", opt.value)}
              className={`rounded-xl border p-3 text-center transition-all ${
                active
                  ? "border-accent bg-accent/15 shadow-sm"
                  : "border-border bg-background hover:border-accent/60"
              }`}
            >
              <div className="font-display font-semibold text-sm text-foreground">{opt.label}</div>
              <div className="text-xs text-muted-foreground mt-0.5">{opt.hint}</div>
            </button>
          );
        })}
      </div>
    </div>

    {/* Energy */}
    <div>
      <label className={labelCls}>רמת אנרגיה</label>
      <div className="flex flex-wrap gap-2">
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
      </div>
    </div>

    {/* Sleep place */}
    <div>
      <label className={labelCls}>איפה הכלב ישן?</label>
      <div className="flex flex-wrap gap-2">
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
      </div>
    </div>

    {/* Stranger behavior */}
    <div>
      <label className={labelCls}>איך הוא מגיב לזרים? (אפשר לבחור כמה)</label>
      <div className="flex flex-wrap gap-2">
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
      </div>
    </div>

    {/* Dog behavior */}
    <div>
      <label className={labelCls}>איך הוא מתנהג עם כלבים אחרים? (אפשר לבחור כמה)</label>
      <div className="flex flex-wrap gap-2">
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
      </div>
    </div>

    {/* Sensitivities */}
    <div>
      <label className={labelCls}>יש לו רגישויות? (אפשר לבחור כמה)</label>
      <div className="flex flex-wrap gap-2">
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
      </div>
    </div>

    {/* Main problem */}
    <div>
      <label className={labelCls}>אם תצטרכו לבחור — מה הבעיה העיקרית?</label>
      <div className="flex flex-wrap gap-2">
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
      </div>
    </div>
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
  <div className="space-y-6">
    <header>
      <h2 className="font-display font-bold text-2xl text-warm-brown mb-1">איזה שירות אתם מחפשים?</h2>
      <p className="text-sm text-muted-foreground">בחרו את הקטגוריה שמתאימה לצורך הנוכחי שלכם</p>
    </header>

    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {categoryCards.map((cat) => {
        const active = categorySlug === cat.slug;
        const Icon = cat.icon;
        return (
          <button
            key={cat.slug}
            type="button"
            onClick={() => onPick(cat.slug)}
            className={`text-right rounded-2xl border-2 p-4 transition-all flex items-start gap-3 ${
              active
                ? "border-warm-brown bg-accent/10 shadow-md"
                : "border-border bg-background hover:border-accent hover:shadow-sm"
            }`}
          >
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                active ? "bg-warm-brown text-primary-foreground" : "bg-accent/20 text-warm-brown"
              }`}
            >
              <Icon className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-display font-semibold text-foreground">{cat.name}</div>
              <div className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                {cat.description}
              </div>
            </div>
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
  <div className="space-y-6">
    <header>
      <h2 className="font-display font-bold text-2xl text-warm-brown mb-1">מה הכי חשוב לך כרגע?</h2>
      <p className="text-sm text-muted-foreground">
        בחרו את כל מה שרלוונטי — נשתמש בזה כדי לדרג את הספקים בשבילכם
      </p>
    </header>

    <div className="flex flex-wrap gap-2">
      {needOptions.map((opt) => (
        <Chip key={opt.value} active={needs.includes(opt.value)} onClick={() => onToggle(opt.value)} size="lg">
          {opt.label}
        </Chip>
      ))}
    </div>

    {needs.length === 0 && (
      <p className="text-xs text-muted-foreground italic">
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
        <h2 className="font-display font-bold text-2xl text-warm-brown mb-1">כמה פרטים אחרונים</h2>
        <p className="text-sm text-muted-foreground">שאלות ספציפיות ל{categoryName}</p>
      </header>

      <div className="rounded-xl border border-border bg-background/60 px-4 py-2 divide-y divide-border/60">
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
              <label className={labelCls}>מה המטרה העיקרית של האילוף?</label>
              <textarea
                value={answers.trainingGoal ?? ""}
                onChange={(e) => updateAnswer("trainingGoal", e.target.value)}
                className={`${inputCls} min-h-[80px]`}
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
              <label className={labelCls}>אורך טיול מועדף</label>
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
              <label className={labelCls}>אזורים רגישים? (אופציונלי)</label>
              <input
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
            <label className={labelCls}>הערות נוספות לספק</label>
            <textarea
              value={answers.additionalNotes ?? ""}
              onChange={(e) => updateAnswer("additionalNotes", e.target.value)}
              className={`${inputCls} min-h-[120px]`}
              placeholder="ספרו לנו כל מה שחשוב שהספק ידע מראש"
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default MatchingWizard;
