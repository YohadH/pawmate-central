// PAW-REAL-PROVIDERS-2: Seed marketplace_providers with REAL Israeli providers
// from temp/real-providers.json (the audited output of PAW-REAL-PROVIDERS-1).
//
// This script REPLACES the synthetic AI-generated seed data that is currently
// live (50 fake providers with fabricated phone numbers — users can't contact
// them). It is idempotent: it upserts by slug (derived from provider name) so
// re-running the script will UPDATE existing rows rather than duplicate.
//
// USAGE (run from D:\pawmate\pawmate-central):
//   $env:SUPABASE_URL="https://<project>.supabase.co"
//   $env:SUPABASE_SERVICE_ROLE_KEY="<service_role_key>"
//   node scripts/seed-real-providers.mjs
//
// Or pass --dry-run to see what would be inserted/updated without touching DB:
//   node scripts/seed-real-providers.mjs --dry-run
//
// REQUIREMENTS BEFORE RUN:
//   1) supabase/seed/pawmate-categories.sql has been applied (one-time)
//   2) Supabase project is live (live deployment may still be blocked on owner
//      decision as of 2026-06-19 — see memory/pawmate/cto.md)
//
// NOTES:
//   - SUPABASE_URL falls back to VITE_SUPABASE_URL in .env (URL is not secret).
//   - SUPABASE_SERVICE_ROLE_KEY must be set in env — NEVER hardcoded.
//   - Uses the service role key so the script bypasses RLS without needing an
//     admin email/password sign-in flow.
//   - JSON service_type maps to category_id:
//       walker  -> walker
//       sitter  -> pet-sitter
//       trainer -> training
//       groomer -> grooming
//       daycare -> boarding   (bית יום sits under פנסיון ובית יום in our taxonomy)

import { createClient } from "@supabase/supabase-js";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, "..");
const SEED_FILE = path.join(PROJECT_ROOT, "temp", "real-providers.json");
const ENV_FILE = path.join(PROJECT_ROOT, ".env");

const DRY_RUN = process.argv.includes("--dry-run");

// ---------- env loading ----------
function loadDotenv(filePath) {
  const env = {};
  if (!fs.existsSync(filePath)) return env;
  const raw = fs.readFileSync(filePath, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    env[key] = value;
  }
  return env;
}

// ---------- mappings ----------
// JSON service_type -> marketplace_categories.id
const SERVICE_TO_CATEGORY = {
  walker: "walker",
  sitter: "pet-sitter",
  trainer: "training",
  groomer: "grooming",
  daycare: "boarding",
};

// Service-type-specific service offerings (Hebrew labels)
const CATEGORY_SERVICES = {
  walker: ["טיולים יומיים", "ליווי פעילות"],
  "pet-sitter": ["ביקורי בית", "שמירה בבית הכלב"],
  training: ["אילוף כלבים", "חינוך גורים", "פתרון בעיות התנהגות"],
  grooming: ["תספורת כלבים", "רחצה", "טיפוח ציפורניים"],
  boarding: ["פנסיון ביתי", "בית יום", "אירוח כלבים"],
};

// City -> region (Hebrew). Includes every city present in real-providers.json
// plus the cities already mapped in the previous seed for backwards compat.
const CITY_REGION = {
  // מרכז
  "תל אביב": "מרכז",
  "תל אביב-יפו": "מרכז",
  "גבעתיים": "מרכז",
  "רמת גן": "מרכז",
  "פתח תקווה": "מרכז",
  "ראשון לציון": "מרכז",
  "חולון": "מרכז",
  "בת ים": "מרכז",
  "נס ציונה": "מרכז",
  "משמר השבעה": "מרכז",
  "מגשימים": "מרכז",
  "כפר תרומן": "מרכז",
  // שרון
  "רמת השרון": "שרון",
  "הרצליה": "שרון",
  "כפר סבא": "שרון",
  "רעננה": "שרון",
  "הוד השרון": "שרון",
  "נתניה": "שרון",
  "חדרה": "שרון",
  "זיכרון יעקב": "שרון",
  // ירושלים
  "ירושלים": "ירושלים",
  "הרי ירושלים": "ירושלים",
  // צפון
  "חיפה": "צפון",
  "קריית חיים": "צפון",
  "גליל": "צפון",
  "הגליל": "צפון",
  "עכו": "צפון",
  "אחוזת ברק": "צפון",
  // שפלה
  "מודיעין": "שפלה",
  "רחובות": "שפלה",
  "לוד": "שפלה",
  // דרום
  "באר שבע": "דרום",
  "אשקלון": "דרום",
  "אשדוד": "דרום",
};

function getRegion(city) {
  if (CITY_REGION[city]) return CITY_REGION[city];
  // Fallback: try stripping the -יפו suffix etc.
  const stripped = city.replace(/-.*$/, "").trim();
  if (CITY_REGION[stripped]) return CITY_REGION[stripped];
  console.warn(`[warn] No region mapping for city "${city}" — defaulting to מרכז`);
  return "מרכז";
}

// ---------- helpers ----------
function slugify(text) {
  return String(text)
    .trim()
    .toLowerCase()
    .replace(/[^\w֐-׿\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function toWhatsapp(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (!digits) return null;
  if (digits.startsWith("972")) return digits;
  if (digits.startsWith("0")) return `972${digits.slice(1)}`;
  return digits;
}

function buildTags(provider) {
  const tags = [];
  if (provider.verified) tags.push("מאומת");
  if (provider.website) tags.push("אתר");
  if (provider.facebook) tags.push("פייסבוק");
  if (provider.instagram) tags.push("אינסטגרם");
  return tags;
}

function buildPayload(provider, categoryId) {
  const services = CATEGORY_SERVICES[categoryId] || [];
  // Slug from English name if present, otherwise from Hebrew name.
  // English slug is more URL-friendly and stable.
  const slugSource = provider.name_en || provider.name;
  const baseSlug = slugify(slugSource);
  // Append city + service for uniqueness if name is generic.
  // (Matches the task's intent: "upsert on name+city+service_type" — we encode
  // all three into the slug so the unique-on-slug constraint enforces it.)
  const slug =
    `${baseSlug}-${slugify(provider.city)}-${categoryId}`.slice(0, 200);

  return {
    slug,
    name: provider.name,
    category_id: categoryId,
    city: provider.city,
    region: getRegion(provider.city),
    short_description: provider.description || "",
    full_description: provider.description || "",
    phone: provider.phone || "",
    whatsapp: toWhatsapp(provider.phone),
    cover_image: null,
    gallery_images: [],
    tags: buildTags(provider),
    service_types: services,
    features: {
      reviews: { featureId: "reviews", enabled: true },
    },
    is_verified: Boolean(provider.verified),
    is_featured: false,
    is_recommended_in_city: false,
    is_published: true,
    instagram_embed: null,
    youtube_embed: null,
    recommended_order: null,
    // Editor / growth fields (defaults; admin can enrich later)
    business_logo: null,
    profile_image: null,
    contact_name: null,
    first_name: null,
    last_name: null,
    slogan: null,
    first_meeting_price: null,
    price_range_label: null,
    pricing_options: [],
    client_tags: [],
    embedded_videos: [],
    feature_access: {},
    plan_key: "pilot-free",
    pilot_free_until: null,
    hide_availability: true,
    // Matching columns — leave permissive defaults; provider can tighten later
    accepts_dog_sizes: ["small", "medium", "large"],
    accepts_energy_levels: ["low", "moderate", "high"],
    accepts_reactivity_levels: ["low", "moderate"],
    accepts_aggression: false,
    accepts_puppies: true,
    accepts_unneutered: true,
    accepts_anxious_dogs: true,
    avoids_dog_types: [],
    // PAW-REMOVE-FAKES / PAW-CLAIM-MODEL provenance. Every seeded provider MUST
    // trace to a real business. `source` records the origin (audited seed list);
    // `source_ref` is the concrete reference (website / verification note) that
    // proves this is a real business. The requireSourceRef() guard below refuses
    // to insert any row where this is empty.
    source: "seed:real-providers",
    source_ref: provider.source || provider.website || null,
    claim_status: "claimed",
  };
}

// PAW-REMOVE-FAKES — SEED POLICY GUARD (OWNER DECISION 2026-08-18: NO FAKE
// PROVIDERS, ever). Every provider row inserted into marketplace_providers MUST
// carry a non-empty source_ref that traces it to a real business. This guard is
// the code-level enforcement: a payload that fails it is REFUSED, not silently
// inserted, so a placeholder / demo provider can never be seeded again.
export function requireSourceRef(payload, providerName) {
  const ref = payload.source_ref;
  if (typeof ref !== "string" || ref.trim() === "") {
    throw new Error(
      `SEED POLICY VIOLATION: provider "${providerName}" has no source_ref ` +
        `(no source/website in the seed record). Every provider must trace to a ` +
        `real business with a source reference — refusing to seed a sourceless ` +
        `(potentially fake) row. Add a "source" or "website" to the seed record.`,
    );
  }
}

// ---------- main ----------
async function main() {
  if (!fs.existsSync(SEED_FILE)) {
    console.error(`Missing seed file: ${SEED_FILE}`);
    console.error(`Run PAW-REAL-PROVIDERS-1 first.`);
    process.exit(1);
  }

  const providers = JSON.parse(fs.readFileSync(SEED_FILE, "utf8"));
  if (!Array.isArray(providers) || providers.length === 0) {
    console.error(`Seed file is empty or not an array: ${SEED_FILE}`);
    process.exit(1);
  }

  const dotenv = loadDotenv(ENV_FILE);

  // URL: prefer env, fall back to .env (URL is not secret)
  const url =
    process.env.SUPABASE_URL ||
    dotenv.SUPABASE_URL ||
    dotenv.VITE_SUPABASE_URL;
  // Service role key: env ONLY (do not read from .env to discourage commits)
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url) {
    console.error(
      "Missing SUPABASE_URL (and no VITE_SUPABASE_URL fallback in .env)",
    );
    process.exit(1);
  }
  if (!serviceKey && !DRY_RUN) {
    console.error("Missing SUPABASE_SERVICE_ROLE_KEY environment variable.");
    console.error(
      "Set it like: $env:SUPABASE_SERVICE_ROLE_KEY=\"<key>\"   (PowerShell)",
    );
    console.error(
      "      or: export SUPABASE_SERVICE_ROLE_KEY=\"<key>\"   (bash)",
    );
    console.error("Or pass --dry-run to preview the payloads without DB write.");
    process.exit(1);
  }

  console.log(`PawMate real-providers seed`);
  console.log(`---------------------------`);
  console.log(`Source file : ${SEED_FILE}`);
  console.log(`Providers   : ${providers.length}`);
  console.log(`Supabase URL: ${url}`);
  console.log(`Mode        : ${DRY_RUN ? "DRY RUN (no DB write)" : "LIVE"}`);
  console.log("");

  let client = null;
  if (!DRY_RUN) {
    client = createClient(url, serviceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
      },
    });
  }

  let inserted = 0;
  let updated = 0;
  let skipped = 0;
  let errors = 0;

  for (const provider of providers) {
    if (!provider?.name) {
      console.warn("[skip] provider missing name:", provider);
      skipped += 1;
      continue;
    }
    if (!provider?.service_type) {
      console.warn(`[skip] "${provider.name}" missing service_type`);
      skipped += 1;
      continue;
    }
    const categoryId = SERVICE_TO_CATEGORY[provider.service_type];
    if (!categoryId) {
      console.warn(
        `[skip] "${provider.name}" — unknown service_type "${provider.service_type}"`,
      );
      skipped += 1;
      continue;
    }
    if (!provider.city) {
      console.warn(`[skip] "${provider.name}" missing city`);
      skipped += 1;
      continue;
    }

    const payload = buildPayload(provider, categoryId);

    // PAW-REMOVE-FAKES: enforce the seed policy BEFORE any insert/update (applies
    // in dry-run too, so violations surface during preview). A sourceless row is
    // refused outright rather than seeded.
    try {
      requireSourceRef(payload, provider.name);
    } catch (policyError) {
      console.error(`[refused] ${policyError.message}`);
      errors += 1;
      continue;
    }

    if (DRY_RUN) {
      console.log(
        `[dry-run] would upsert: ${payload.slug}  (${provider.name} | ${categoryId} | ${provider.city})`,
      );
      inserted += 1;
      continue;
    }

    // Check existing by slug (unique key).
    const existing = await client
      .from("marketplace_providers")
      .select("id, slug, name")
      .eq("slug", payload.slug)
      .maybeSingle();

    if (existing.error) {
      console.error(
        `[error] checking "${provider.name}":`,
        existing.error.message,
      );
      errors += 1;
      continue;
    }

    if (existing.data?.id) {
      const result = await client
        .from("marketplace_providers")
        .update({
          ...payload,
          updated_at: new Date().toISOString(),
        })
        .eq("id", existing.data.id);

      if (result.error) {
        console.error(
          `[error] updating "${provider.name}":`,
          result.error.message,
        );
        errors += 1;
        continue;
      }
      console.log(`[updated] ${payload.slug}  (${provider.name})`);
      updated += 1;
    } else {
      // Generate id from slug for deterministic re-runs.
      const result = await client
        .from("marketplace_providers")
        .insert({ id: payload.slug, ...payload });

      if (result.error) {
        console.error(
          `[error] inserting "${provider.name}":`,
          result.error.message,
        );
        errors += 1;
        continue;
      }
      console.log(`[inserted] ${payload.slug}  (${provider.name})`);
      inserted += 1;
    }
  }

  console.log("");
  console.log(`Done. Inserted: ${inserted}, Updated: ${updated}, Skipped: ${skipped}, Errors: ${errors}`);
  console.log(`Total processed: ${inserted + updated}/${providers.length}`);

  if (errors > 0) process.exit(2);
}

// Only run the seeder when this file is executed directly (node scripts/...),
// NOT when it is imported (e.g. by a unit test that exercises requireSourceRef).
const INVOKED_DIRECTLY =
  process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);

if (INVOKED_DIRECTLY) {
  main().catch((error) => {
    console.error("Fatal error:", error);
    process.exit(1);
  });
}
