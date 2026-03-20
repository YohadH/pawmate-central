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
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    env[key] = value;
  }
  return env;
}

function extractArray(source, variableName) {
  const pattern = new RegExp(`const ${variableName}[^=]*= (\\[[\\s\\S]*?\\n\\]);`);
  const match = source.match(pattern);
  if (!match) {
    throw new Error(`Could not extract array for ${variableName}`);
  }
  return match[1];
}

function evaluateArray(arrayLiteral, scope = {}) {
  const names = Object.keys(scope);
  const values = Object.values(scope);
  return new Function(...names, `return ${arrayLiteral};`)(...values);
}

async function main() {
  const [, , email, password] = process.argv;
  if (!email || !password) {
    console.error("Usage: node scripts/seed-supabase-site-content.mjs <email> <password>");
    process.exit(1);
  }

  const env = loadEnv(path.resolve(".env"));
  const url = env.VITE_SUPABASE_URL;
  const anonKey = env.VITE_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    console.error("Missing Supabase env vars");
    process.exit(1);
  }

  const anonClient = createClient(url, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });

  const signIn = await anonClient.auth.signInWithPassword({ email, password });
  if (signIn.error || !signIn.data.session || !signIn.data.user) {
    console.error("Failed to sign in:", signIn.error?.message || "unknown error");
    process.exit(1);
  }

  const client = createClient(url, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    global: { headers: { Authorization: `Bearer ${signIn.data.session.access_token}` } },
  });

  const profile = await client.from("profiles").select("role").eq("id", signIn.data.user.id).single();
  if (profile.error) {
    console.error("Failed to load profile:", profile.error.message);
    process.exit(1);
  }
  if (profile.data.role !== "admin") {
    console.error(`User ${email} is not admin. Current role: ${profile.data.role}`);
    process.exit(1);
  }

  const cmsPageSource = fs.readFileSync(path.resolve("src/pages/CMSPage.tsx"), "utf8");
  const cmsDataSource = fs.readFileSync(path.resolve("src/lib/cmsData.ts"), "utf8");
  const blogSource = fs.readFileSync(path.resolve("src/data/blogArticles.ts"), "utf8");

  const contentByPage = evaluateArray(extractArray(cmsPageSource, "contentByPage"));
  const defaultServices = evaluateArray(extractArray(cmsDataSource, "defaultServices"));
  const defaultImages = evaluateArray(extractArray(cmsDataSource, "defaultImages"));
  const articles = evaluateArray(extractArray(blogSource, "articles"), {
    blogSummer: "https://images.unsplash.com/photo-1518717758536-85ae29035b6d?auto=format&fit=crop&w=1200&q=80",
    blogRocket: "https://images.unsplash.com/photo-1507146426996-ef05306b995a?auto=format&fit=crop&w=1200&q=80",
    blogMilo: "https://images.unsplash.com/photo-1518020382113-a7e8fc38eac9?auto=format&fit=crop&w=1200&q=80",
  });

  const entries = [];
  for (const page of contentByPage) {
    for (const section of page.sections) {
      entries.push({ key: section.key, value: section.fallback });
    }
  }

  entries.push({ key: "homepage_article_slugs", value: articles.slice(0, 3).map((article) => article.slug) });
  entries.push({ key: "cms_settings", value: { shopifyEnabled: false, shopifyDomain: "", shopifyAccessToken: "" } });
  entries.push({ key: "cms_services", value: defaultServices });
  entries.push({ key: "cms_images", value: defaultImages });
  entries.push({ key: "cms_component_styles", value: {} });
  entries.push({ key: "cms_nav_settings", value: {} });
  entries.push({ key: "cms_footer_settings", value: {} });
  entries.push({ key: "cms_template_settings", value: {} });
  entries.push({ key: "hero_image", value: "" });
  entries.push({ key: "about_team_image", value: "" });
  entries.push({ key: "blog_default_image", value: "" });
  entries.push({ key: "shop_banner_image", value: "" });

  const payload = entries.map((entry) => ({
    key: entry.key,
    value: entry.value,
    updated_by: signIn.data.user.id,
    updated_at: new Date().toISOString(),
  }));

  const { error } = await client.from("site_content").upsert(payload, { onConflict: "key" });
  if (error) {
    console.error("Failed to seed site_content:", error.message);
    process.exit(1);
  }

  console.log(`Seeded ${payload.length} site_content entries.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});




