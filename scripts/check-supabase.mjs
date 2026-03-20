import { createClient } from "@supabase/supabase-js";
import fs from "node:fs";
import path from "node:path";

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

const supabase = createClient(url, anonKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
    detectSessionInUrl: false,
  },
});

async function checkRead(table, query) {
  const { error } = await query;
  return {
    name: `read ${table}`,
    ok: !error,
    details: error ? `${error.code || "error"}: ${error.message}` : "ok",
  };
}

async function checkBlockedWrite(name, operation) {
  const { error } = await operation;
  const blocked = Boolean(error);
  return {
    name,
    ok: blocked,
    details: blocked ? `blocked as expected: ${error.code || "error"}: ${error.message}` : "unexpectedly allowed",
  };
}

const checks = [
  async () => {
    const { error } = await supabase.auth.getSession();
    return {
      name: "auth getSession",
      ok: !error,
      details: error ? `${error.code || "error"}: ${error.message}` : "ok",
    };
  },
  () => checkRead("site_content", supabase.from("site_content").select("key", { count: "exact", head: true })),
  () => checkRead("products", supabase.from("products").select("slug", { count: "exact", head: true })),
  () => checkRead("blog_articles", supabase.from("blog_articles").select("slug", { count: "exact", head: true })),
  () => checkRead("marketplace_features", supabase.from("marketplace_features").select("id", { count: "exact", head: true })),
  () => checkRead("marketplace_tags", supabase.from("marketplace_tags").select("id", { count: "exact", head: true })),
  () => checkRead("marketplace_behavior_tags", supabase.from("marketplace_behavior_tags").select("id", { count: "exact", head: true })),
  () => checkRead("marketplace_categories", supabase.from("marketplace_categories").select("id", { count: "exact", head: true })),
  () => checkRead("marketplace_providers", supabase.from("marketplace_providers").select("id", { count: "exact", head: true })),
  () => checkRead("marketplace_reviews", supabase.from("marketplace_reviews").select("id", { count: "exact", head: true })),
  () => checkRead("analytics_events", supabase.from("analytics_events").select("id", { count: "exact", head: true })),
  () =>
    checkBlockedWrite(
      "anon blocked from writing site_content",
      supabase.from("site_content").upsert({
        key: "__probe__",
        value: { test: true },
      }),
    ),
  () =>
    checkBlockedWrite(
      "anon blocked from creating user_profiles",
      supabase.from("user_profiles").insert({
        user_id: "00000000-0000-0000-0000-000000000000",
        name: "probe",
      }),
    ),
  () =>
    checkBlockedWrite(
      "anon blocked from creating orders",
      supabase.from("orders").insert({
        user_id: "00000000-0000-0000-0000-000000000000",
        total_price: 1,
      }),
    ),
];

const results = [];
for (const runCheck of checks) {
  results.push(await runCheck());
}

const failed = results.filter((result) => !result.ok);

for (const result of results) {
  const mark = result.ok ? "PASS" : "FAIL";
  console.log(`${mark} ${result.name} - ${result.details}`);
}

if (failed.length > 0) {
  process.exitCode = 1;
}
