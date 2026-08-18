// PAW-SEO-SLUGS: migrate keyword-stuffed comma/space Hebrew blog slugs to clean
// single-topic slugs on the LIVE Supabase DB, and fix the homepage featured-slug list.
//
// Requires a SERVICE-ROLE key (anon key cannot write blog_articles — RLS admin-only).
// Set SUPABASE_SERVICE_ROLE_KEY in the environment before running.
//
//   Dry run (default, read-only):  node scripts/migrate-blog-slugs.mjs
//   Apply:                         node scripts/migrate-blog-slugs.mjs --apply
//
// The equivalent SQL (also runnable from the Supabase SQL editor) lives at
// supabase/migrations/20260818_blog_slug_cleanup_and_constraint.sql — which ALSO
// adds the recurrence-preventing CHECK constraint. This script does the data move
// only; run the SQL migration for the constraint.

import { createClient } from "@supabase/supabase-js";
import fs from "node:fs";
import path from "node:path";

function loadEnv(filePath) {
  const env = {};
  if (!fs.existsSync(filePath)) return env;
  for (const line of fs.readFileSync(filePath, "utf8").split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const eq = t.indexOf("=");
    if (eq === -1) continue;
    let v = t.slice(eq + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    env[t.slice(0, eq).trim()] = v;
  }
  return env;
}

const fileEnv = loadEnv(path.resolve(".env"));
const url = process.env.VITE_SUPABASE_URL || fileEnv.VITE_SUPABASE_URL;
const serviceKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SERVICE_KEY ||
  fileEnv.SUPABASE_SERVICE_ROLE_KEY;

const APPLY = process.argv.includes("--apply");

// old keyword-stuffed slug -> new clean single-topic slug
const SLUG_MAP = {
  "פנסיון, פנסיון אילוף, פנסיון ביתי": "dog-boarding",
  "אילוף כלבים, מאלף כלבים, מאלפת כלבים": "choosing-dog-trainer",
  "אילוף חיובי, אילוף שלילי אילוף משולב , השיטה המשולבת": "training-methods",
  "אילוף גורים, חינוך גורים, גור כלבים": "puppy-training",
  "חנות חיות": "choosing-pet-store",
};

// desired homepage featured-slug list after the rename (drops orphan 'פנסיון', dedupes)
const NEW_HOMEPAGE_SLUGS = [
  "dog-boarding",
  "choosing-dog-trainer",
  "training-methods",
  "puppy-training",
  "choosing-pet-store",
  "וטרינר",
];

if (!url) {
  console.error("Missing VITE_SUPABASE_URL");
  process.exit(1);
}
if (APPLY && !serviceKey) {
  console.error("--apply requires SUPABASE_SERVICE_ROLE_KEY in the environment (anon key cannot write blog_articles).");
  process.exit(1);
}

const key = serviceKey || fileEnv.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(url, key, {
  auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
});

console.log(`Mode: ${APPLY ? "APPLY (writes)" : "DRY-RUN (read-only)"}  key=${serviceKey ? "service-role" : "anon"}`);

const { data: rows, error: readErr } = await supabase.from("blog_articles").select("slug,title");
if (readErr) {
  console.error("Read failed:", readErr.code, readErr.message);
  process.exit(1);
}
const existing = new Set(rows.map((r) => r.slug));

for (const [oldSlug, newSlug] of Object.entries(SLUG_MAP)) {
  if (!existing.has(oldSlug)) {
    console.log(`SKIP  "${oldSlug}" (not present; already migrated?)`);
    continue;
  }
  if (existing.has(newSlug)) {
    console.error(`CONFLICT  target "${newSlug}" already exists — aborting to avoid PK collision.`);
    process.exit(1);
  }
  if (!APPLY) {
    console.log(`WOULD  "${oldSlug}"  ->  "${newSlug}"`);
    continue;
  }
  const { error } = await supabase.from("blog_articles").update({ slug: newSlug }).eq("slug", oldSlug);
  if (error) {
    console.error(`FAIL  "${oldSlug}" -> "${newSlug}":`, error.code, error.message);
    process.exit(1);
  }
  console.log(`OK    "${oldSlug}"  ->  "${newSlug}"`);
}

// homepage featured slugs
if (!APPLY) {
  console.log(`WOULD set site_content.homepage_article_slugs = ${JSON.stringify(NEW_HOMEPAGE_SLUGS)}`);
} else {
  const { error } = await supabase
    .from("site_content")
    .update({ value: NEW_HOMEPAGE_SLUGS })
    .eq("key", "homepage_article_slugs");
  if (error) {
    console.error("FAIL homepage_article_slugs:", error.code, error.message);
    process.exit(1);
  }
  console.log("OK    homepage_article_slugs updated");
}

console.log(APPLY ? "\nDone. Now apply the SQL migration for the CHECK constraint." : "\nDry-run complete. Re-run with --apply (and a service-role key) to write.");
