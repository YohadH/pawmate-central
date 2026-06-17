// Run AFTER applying supabase/seed/pawmate-categories.sql in Supabase SQL Editor.
// Usage: node scripts/seed-pawmate-providers.mjs admin@example.com password

import { createClient } from "@supabase/supabase-js";
import fs from "node:fs";
import path from "node:path";

const SEED_FILE = path.resolve("temp/providers-seed.json");

const CITY_REGION = {
  "תל אביב": "מרכז",
  "גבעתיים": "מרכז",
  "רמת גן": "מרכז",
  "פתח תקווה": "מרכז",
  "ראשון לציון": "מרכז",
  "חולון": "מרכז",
  "בת ים": "מרכז",
  "נס ציונה": "מרכז",
  "רמת השרון": "שרון",
  "הרצליה": "שרון",
  "כפר סבא": "שרון",
  "רעננה": "שרון",
  "הוד השרון": "שרון",
  "נתניה": "שרון",
  "חדרה": "שרון",
  "ירושלים": "ירושלים",
  "הרי ירושלים": "ירושלים",
  "חיפה": "צפון",
  "גליל": "צפון",
  "הגליל": "צפון",
  "עכו": "צפון",
  "מודיעין": "שפלה",
  "רחובות": "שפלה",
  "לוד": "שפלה",
  "באר שבע": "דרום",
  "אשקלון": "דרום",
  "אשדוד": "דרום",
  "זיכרון יעקב": "שרון",
};

function getRegion(city) {
  return CITY_REGION[city] || "מרכז";
}

const CAT_SERVICES = {
  training: ["אילוף כלבים", "חינוך גורים", "פתרון בעיות התנהגות"],
  boarding: ["פנסיון ביתי", "בית יום", "אירוח כלבים"],
  grooming: ["תספורת כלבים", "רחצה", "טיפוח ציפורניים"],
  walker: ["טיולים יומיים", "ליווי פעילות"],
  "pet-sitter": ["ביקורי בית", "שמירה בבית הכלב"],
};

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
    .replace(/[^\w֐-׿\s-]/g, "")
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
  const category = provider.category;
  const serviceTypes = CAT_SERVICES[category] || [];
  const acceptsSizes = provider.accepts_large_dogs
    ? ["small", "medium", "large"]
    : ["small", "medium"];

  return {
    slug: slugify(provider.name),
    name: provider.name,
    business_logo: null,
    profile_image: null,
    contact_name: null,
    first_name: null,
    last_name: null,
    slogan: null,
    category_id: category,
    city: provider.city,
    region: getRegion(provider.city),
    short_description: provider.description,
    full_description: provider.description,
    phone: provider.phone || "",
    whatsapp: toWhatsapp(provider.phone),
    first_meeting_price: null,
    price_range_label: provider.price_range || null,
    pricing_options: [],
    cover_image: null,
    gallery_images: [],
    tags: Array.isArray(provider.tags) ? provider.tags : [],
    client_tags: [],
    service_types: serviceTypes,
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
    accepts_dog_sizes: acceptsSizes,
    accepts_aggression: Boolean(provider.accepts_aggressive_dogs),
    accepts_unneutered: Boolean(provider.accepts_unneutered_dogs),
  };
}

async function main() {
  const [, , email, password] = process.argv;
  if (!email || !password) {
    console.error("Usage: node scripts/seed-pawmate-providers.mjs <admin-email> <admin-password>");
    process.exit(1);
  }

  if (!fs.existsSync(SEED_FILE)) {
    console.error(`Missing seed file: ${SEED_FILE}`);
    process.exit(1);
  }

  const providers = JSON.parse(fs.readFileSync(SEED_FILE, "utf8"));
  if (!Array.isArray(providers) || providers.length === 0) {
    console.error(`Seed file is empty or not an array: ${SEED_FILE}`);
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

  let inserted = 0;
  let updated = 0;

  for (const provider of providers) {
    if (!provider?.name || !provider?.category) {
      console.warn("Skipping provider with missing name/category:", provider);
      continue;
    }
    if (!CAT_SERVICES[provider.category]) {
      console.warn(`Skipping "${provider.name}" — unknown category "${provider.category}"`);
      continue;
    }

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
      updated += 1;
      continue;
    }

    const insert = await client.from("marketplace_providers").insert(payload);
    if (insert.error) {
      console.error(`Failed inserting "${provider.name}":`, insert.error.message);
      process.exit(1);
    }

    console.log(`Inserted: ${provider.name}`);
    inserted += 1;
  }

  console.log("");
  console.log(`Done. Inserted: ${inserted}, Updated: ${updated}, Total processed: ${inserted + updated}/${providers.length}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
