import {
  Award,
  Footprints,
  GraduationCap,
  Home,
  HousePlus,
  Scissors,
  Stethoscope,
  Trophy,
  type LucideIcon,
} from "lucide-react";

// The 8 FINAL provider categories (PRODUCT-SPEC "Provider categories"). Slugs are the
// category ids used by marketplace_categories / matchEngine. Shared by the matching
// wizard (step 2) and the home page category grid so both stay in sync.
export interface ServiceCategoryCard {
  slug: string;
  name: string;
  icon: LucideIcon;
  description: string;
}

export const serviceCategoryCards: ServiceCategoryCard[] = [
  { slug: "training", name: "אילוף וחינוך", icon: GraduationCap, description: "מאלפים מקצועיים, פתרון בעיות התנהגות" },
  { slug: "boarding", name: "פנסיון ובית יום", icon: Home, description: "אירוח יומי ולילי, פנסיון ביתי" },
  { slug: "health-rehab", name: "בריאות ושיקום", icon: Stethoscope, description: "וטרינריה, פיזיותרפיה, שיקום" },
  { slug: "sport", name: "ספורט ופעילות", icon: Trophy, description: "אג׳יליטי, ריצה, פעילות גופנית" },
  { slug: "grooming", name: "טיפוח ויופי", icon: Scissors, description: "תספורת, רחצה, ציפורניים" },
  { slug: "exhibitions", name: "תחרויות ותצוגות", icon: Award, description: "תחרויות גזע, תצוגות, ביקורת" },
  { slug: "walker", name: "טיולון", icon: Footprints, description: "טיולים יומיים, ליווי לפעילות" },
  { slug: "pet-sitter", name: "מטפל ביתי (פט סיטר)", icon: HousePlus, description: "טיפול בבית הכלב, ביקורי בית" },
];

export const isServiceCategorySlug = (value: string | null | undefined): value is string =>
  Boolean(value) && serviceCategoryCards.some((card) => card.slug === value);
