import { createClient } from "@supabase/supabase-js";
import fs from "node:fs";
import path from "node:path";

const DEFAULT_CITY = "אשקלון";
const DEFAULT_REGION = "דרום";

const providers = [
  {
    name: "דניאל פורמן - פנסיון ביתי ואילוף",
    contactName: "דניאל פורמן",
    categoryId: "trainer",
    city: DEFAULT_CITY,
    region: DEFAULT_REGION,
    phone: "054-721-1733",
    shortDescription: "מאלף בעל תעודות בינלאומיות המציע אילוף לכל מטרה ופנסיון ביתי.",
    fullDescription:
      "דניאל פורמן הוא מאלף בעל תעודות בינלאומיות המציע אילוף לכל מטרה, כולל חינוך גורים, פתרון בעיות צרכים ושיקום בעיות התנהגות. ניתן לבצע את האילוף גם במסגרת פנסיון ביתי.",
    tags: ["puppies", "home_boarding", "rehabilitation"],
    serviceTypes: ["אילוף לכל מטרה", "חינוך גורים", "פתרון בעיות צרכים", "שיקום בעיות התנהגות", "פנסיון ביתי"],
  },
  {
    name: "טל - מאלפת כלבים",
    contactName: "טל",
    categoryId: "trainer",
    city: DEFAULT_CITY,
    region: DEFAULT_REGION,
    phone: "054-896-1126",
    shortDescription: "מאלפת כלבים המתמחה בחינוך גורים ובטיפול בבעיות התנהגות.",
    fullDescription:
      "טל מתמחה בחינוך גורים, מניעה וטיפול בבעיות התנהגות, ומציעה גם שירותי טיפול בחתולים בבית הלקוח.",
    tags: ["puppies"],
    serviceTypes: ["חינוך גורים", "מניעה וטיפול בבעיות התנהגות", "טיפול בחתולים בבית הלקוח"],
  },
  {
    name: "עמית קוזוקרו אילוף כלבים",
    contactName: "עמית קוזוקרו",
    categoryId: "trainer",
    city: DEFAULT_CITY,
    region: DEFAULT_REGION,
    phone: "050-229-9921",
    shortDescription: "אילוף כלבי בית עם דגש על קשר בריא בין הבעלים לכלב.",
    fullDescription:
      "עמית קוזוקרו מתמקד ביצירת קשר בריא בין הבעלים לכלב, אילוף כלבי בית ופתרון בעיות התנהגות.",
    tags: [],
    serviceTypes: ["אילוף כלבי בית", "פתרון בעיות התנהגות", "ליווי בעלים"],
  },
  {
    name: "אחיה אילוף כלבים",
    contactName: "אחיה",
    categoryId: "trainer",
    city: DEFAULT_CITY,
    region: DEFAULT_REGION,
    phone: "052-633-9690",
    shortDescription: "אילוף עם יחס אישי, חינוך גורים ופנסיון ביתי.",
    fullDescription:
      "אחיה אילוף כלבים מציע פנסיון ביתי, חינוך גורים, ומשמעת בסיסית ומתקדמת עם דגש על יחס אישי.",
    tags: ["puppies", "home_boarding"],
    serviceTypes: ["פנסיון ביתי", "חינוך גורים", "משמעת בסיסית", "משמעת מתקדמת"],
  },
  {
    name: "שיר אלקיים",
    contactName: "שיר אלקיים",
    categoryId: "trainer",
    city: DEFAULT_CITY,
    region: DEFAULT_REGION,
    phone: "",
    shortDescription: "מאלפת ומטפלת התנהגותית עם קבוצות אילוף ושירותים משלימים.",
    fullDescription:
      "שיר אלקיים היא מאלפת ומטפלת התנהגותית המציעה קבוצות אילוף, שירותי דוג-ווקר וליווי כלבים לאירועים מיוחדים.",
    tags: [],
    serviceTypes: ["קבוצות אילוף", "טיפול התנהגותי", "דוג-ווקר", "ליווי כלבים לאירועים"],
  },
  {
    name: "חברים על ארבע",
    contactName: "חברים על ארבע",
    categoryId: "trainer",
    city: "אשקלון",
    region: "דרום",
    phone: "050-443-4333",
    shortDescription: "מרכז אילוף וכלבנות טיפולית באשקלון.",
    fullDescription:
      "חברים על ארבע הוא מרכז המתמחה באילוף וכלבנות טיפולית, המסייע בשיפור הביטחון העצמי ומיומנויות חברתיות דרך עבודה עם כלבים. הכתובת: הנביאים 58/2, אשקלון.",
    tags: [],
    serviceTypes: ["אילוף כלבים", "כלבנות טיפולית", "ליווי תהליכים רגשיים וחברתיים"],
  },
];

function loadEnv(filePath) {
  const env = {};
  const raw = fs.readFileSync(filePath, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    env[key] = value;
  }
  return env;
}

function slugify(text) {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^\w\u0590-\u05FF\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

function toWhatsapp(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (!digits) return null;
  if (digits.startsWith("972")) return digits;
  if (digits.startsWith("0")) return `972${digits.slice(1)}`;
  return digits;
}

function buildPayload(provider) {
  return {
    slug: slugify(provider.name),
    name: provider.name,
    business_logo: null,
    profile_image: null,
    contact_name: provider.contactName || null,
    first_name: null,
    last_name: null,
    slogan: null,
    category_id: provider.categoryId,
    city: provider.city,
    region: provider.region,
    short_description: provider.shortDescription,
    full_description: provider.fullDescription,
    phone: provider.phone,
    whatsapp: toWhatsapp(provider.phone),
    first_meeting_price: null,
    price_range_label: null,
    pricing_options: [],
    cover_image: null,
    gallery_images: [],
    tags: provider.tags,
    client_tags: [],
    service_types: provider.serviceTypes,
    features: {
      reviews: {
        featureId: "reviews",
        enabled: true,
      },
    },
    embedded_videos: [],
    feature_access: {},
    plan_key: "pilot-free",
    pilot_free_until: null,
    hide_availability: true,
    is_verified: false,
    is_featured: false,
    is_recommended_in_city: false,
    is_published: true,
    instagram_embed: null,
    youtube_embed: null,
    recommended_order: null,
  };
}

async function main() {
  const [, , email, password] = process.argv;
  if (!email || !password) {
    console.error("Usage: node scripts/seed-supabase-services-from-list.mjs <admin-email> <admin-password>");
    process.exit(1);
  }

  const envPath = path.resolve(".env");
  if (!fs.existsSync(envPath)) {
    console.error("Missing .env file");
    process.exit(1);
  }

  const env = loadEnv(envPath);
  const url = env.VITE_SUPABASE_URL;
  const anonKey = env.VITE_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    console.error("Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY in .env");
    process.exit(1);
  }

  const anonClient = createClient(url, anonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });

  const signIn = await anonClient.auth.signInWithPassword({ email, password });
  if (signIn.error || !signIn.data.session || !signIn.data.user) {
    console.error("Failed to sign in:", signIn.error?.message || "unknown error");
    process.exit(1);
  }

  const client = createClient(url, anonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
    global: {
      headers: {
        Authorization: `Bearer ${signIn.data.session.access_token}`,
      },
    },
  });

  const profile = await client
    .from("profiles")
    .select("role, username, email")
    .eq("id", signIn.data.user.id)
    .single();

  if (profile.error) {
    console.error("Failed to load profile:", profile.error.message);
    process.exit(1);
  }

  if (profile.data.role !== "admin") {
    console.error(`User ${email} is not admin. Current role: ${profile.data.role}`);
    process.exit(1);
  }

  for (const provider of providers) {
    const payload = buildPayload(provider);

    const existing = await client
      .from("marketplace_providers")
      .select("id, slug, name")
      .eq("slug", payload.slug)
      .maybeSingle();

    if (existing.error) {
      console.error(`Failed checking provider "${provider.name}":`, existing.error.message);
      process.exit(1);
    }

    if (existing.data?.id) {
      const update = await client
        .from("marketplace_providers")
        .update({
          ...payload,
          updated_at: new Date().toISOString(),
        })
        .eq("id", existing.data.id);

      if (update.error) {
        console.error(`Failed updating "${provider.name}":`, update.error.message);
        process.exit(1);
      }

      console.log(`Updated: ${provider.name}`);
      continue;
    }

    const insert = await client.from("marketplace_providers").insert(payload);
    if (insert.error) {
      console.error(`Failed inserting "${provider.name}":`, insert.error.message);
      process.exit(1);
    }

    console.log(`Inserted: ${provider.name}`);
  }

  console.log("");
  console.log(`Done. Default location used where not provided: ${DEFAULT_CITY}, ${DEFAULT_REGION}`);
  console.log("Review שיר אלקיים after import because no phone number was supplied in the source list.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
