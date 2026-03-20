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

async function main() {
  const [, , email, password] = process.argv;
  if (!email || !password) {
    console.error("Usage: node scripts/check-site-data-flow.mjs <email> <password>");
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

  const results = [];
  const check = (name, ok, details) => {
    results.push({ name, ok, details });
    console.log(`${ok ? "PASS" : "FAIL"} ${name} - ${details}`);
  };
  const hasNoError = (result) => !result.error;

  const profile = await client.from("profiles").select("role, username, email").eq("id", signIn.data.user.id).single();
  check("admin profile", !profile.error && profile.data.role === "admin", profile.error ? profile.error.message : `role=${profile.data.role}`);

  const contentKeys = [
    "hero_title",
    "hero_subtitle",
    "services_page_title",
    "about_title",
    "login_title",
    "profile_page_title",
    "dog_page_title",
    "contact_title",
    "homepage_article_slugs",
    "cms_settings",
    "cms_services",
    "cms_images",
    "cms_nav_settings",
    "cms_footer_settings",
    "cms_template_settings",
  ];

  const siteContent = await client.from("site_content").select("key, value").in("key", contentKeys);
  const siteContentMap = new Map((siteContent.data || []).map((row) => [row.key, row.value]));
  check("site_content key coverage", !siteContent.error && contentKeys.every((key) => siteContentMap.has(key)), siteContent.error ? siteContent.error.message : `${siteContentMap.size}/${contentKeys.length} keys present`);
  check("homepage articles configured", Array.isArray(siteContentMap.get("homepage_article_slugs")) && siteContentMap.get("homepage_article_slugs").length > 0, JSON.stringify(siteContentMap.get("homepage_article_slugs")));
  check("cms settings configured", Boolean(siteContentMap.get("cms_settings")), JSON.stringify(siteContentMap.get("cms_settings")));
  check("services seeded", Array.isArray(siteContentMap.get("cms_services")) && siteContentMap.get("cms_services").length > 0, `count=${Array.isArray(siteContentMap.get("cms_services")) ? siteContentMap.get("cms_services").length : 0}`);

  const productCount = await client.from("products").select("slug", { count: "exact", head: true });
  check("products available", !productCount.error && (productCount.count || 0) > 0, productCount.error ? productCount.error.message : `count=${productCount.count}`);

  const articleCount = await client.from("blog_articles").select("slug", { count: "exact", head: true });
  check("blog articles available", !articleCount.error && (articleCount.count || 0) > 0, articleCount.error ? articleCount.error.message : `count=${articleCount.count}`);

  const providerCount = await client.from("marketplace_providers").select("id", { count: "exact", head: true });
  check("providers available", !providerCount.error && (providerCount.count || 0) > 0, providerCount.error ? providerCount.error.message : `count=${providerCount.count}`);

  const reviewCount = await client.from("marketplace_reviews").select("id", { count: "exact", head: true });
  check("reviews available", !reviewCount.error && (reviewCount.count || 0) > 0, reviewCount.error ? reviewCount.error.message : `count=${reviewCount.count}`);

  const probeKey = `__site_flow_probe_${Date.now()}`;
  const probeWrite = await client.from("site_content").upsert({ key: probeKey, value: { ok: true } });
  check("admin can write site_content", !probeWrite.error, probeWrite.error ? probeWrite.error.message : probeKey);

  const probeDelete = await client.from("site_content").delete().eq("key", probeKey);
  check("admin can delete site_content", !probeDelete.error, probeDelete.error ? probeDelete.error.message : probeKey);

  const categoryList = await client.from("marketplace_categories").select("id").limit(1);
  const existingCategoryId = categoryList.data?.[0]?.id;
  check("category available for provider CRUD", Boolean(existingCategoryId), existingCategoryId || categoryList.error?.message || "missing category");

  const productSlug = `__cms-product-${Date.now()}`;
  const productInsert = await client.from("products").upsert({
    slug: productSlug,
    image: "/test-product.jpg",
    title: "CMS Probe Product",
    description: "Created by CMS CRUD probe",
    price: "$1",
    category: "probe",
    long_description: "Initial product description",
    features: ["probe"],
    reviews: [],
  });
  check("admin can insert product", hasNoError(productInsert), productInsert.error ? productInsert.error.message : productSlug);

  const productUpdate = await client.from("products").update({ title: "CMS Probe Product Updated" }).eq("slug", productSlug);
  check("admin can update product", hasNoError(productUpdate), productUpdate.error ? productUpdate.error.message : productSlug);

  const productDelete = await client.from("products").delete().eq("slug", productSlug);
  check("admin can delete product", hasNoError(productDelete), productDelete.error ? productDelete.error.message : productSlug);

  const articleSlug = `__cms-article-${Date.now()}`;
  const articleInsert = await client.from("blog_articles").upsert({
    slug: articleSlug,
    image: "/test-article.jpg",
    title: "CMS Probe Article",
    excerpt: "Created by CMS CRUD probe",
    read_time: "1 min read",
    author: "Codex",
    author_emoji: "C",
    content: ["Paragraph 1"],
  });
  check("admin can insert article", hasNoError(articleInsert), articleInsert.error ? articleInsert.error.message : articleSlug);

  const articleUpdate = await client.from("blog_articles").update({ title: "CMS Probe Article Updated" }).eq("slug", articleSlug);
  check("admin can update article", hasNoError(articleUpdate), articleUpdate.error ? articleUpdate.error.message : articleSlug);

  const articleDelete = await client.from("blog_articles").delete().eq("slug", articleSlug);
  check("admin can delete article", hasNoError(articleDelete), articleDelete.error ? articleDelete.error.message : articleSlug);

  const featureId = `__cms-feature-${Date.now()}`;
  const featureInsert = await client.from("marketplace_features").upsert({
    id: featureId,
    name: "CMS Probe Feature",
    slug: featureId,
    description: "Created by CMS CRUD probe",
    input_type: "text",
    included_in_base: false,
    is_active: true,
    display_order: 999,
  });
  check("admin can insert feature", hasNoError(featureInsert), featureInsert.error ? featureInsert.error.message : featureId);

  const featureUpdate = await client.from("marketplace_features").update({ name: "CMS Probe Feature Updated" }).eq("id", featureId);
  check("admin can update feature", hasNoError(featureUpdate), featureUpdate.error ? featureUpdate.error.message : featureId);

  const featureDelete = await client.from("marketplace_features").delete().eq("id", featureId);
  check("admin can delete feature", hasNoError(featureDelete), featureDelete.error ? featureDelete.error.message : featureId);

  const providerId = `__cms-provider-${Date.now()}`;
  if (existingCategoryId) {
    const providerInsert = await client.from("marketplace_providers").upsert({
      id: providerId,
      slug: providerId,
      name: "CMS Probe Provider",
      category_id: existingCategoryId,
      city: "Test City",
      region: "Test Region",
      short_description: "Created by CMS CRUD probe",
      full_description: "Full provider description",
      phone: "+10000000000",
      whatsapp: "+10000000000",
      cover_image: "/test-provider.jpg",
      gallery_images: [],
      tags: [],
      service_types: [],
      features: {},
      is_verified: false,
      is_featured: false,
      is_recommended_in_city: false,
      is_published: true,
      instagram_embed: null,
      youtube_embed: null,
      recommended_order: null,
    });
    check("admin can insert provider", hasNoError(providerInsert), providerInsert.error ? providerInsert.error.message : providerId);

    const providerUpdate = await client.from("marketplace_providers").update({ name: "CMS Probe Provider Updated" }).eq("id", providerId);
    check("admin can update provider", hasNoError(providerUpdate), providerUpdate.error ? providerUpdate.error.message : providerId);

    const reviewId = `__cms-review-${Date.now()}`;
    const reviewInsert = await client.from("marketplace_reviews").upsert({
      id: reviewId,
      provider_id: providerId,
      reviewer_name: "CMS Probe",
      rating: 5,
      text: "Created by CMS CRUD probe",
      review_date: "2026-03-16",
      published: true,
    });
    check("admin can insert review", hasNoError(reviewInsert), reviewInsert.error ? reviewInsert.error.message : reviewId);

    const reviewUpdate = await client.from("marketplace_reviews").update({ text: "Updated by CMS CRUD probe" }).eq("id", reviewId);
    check("admin can update review", hasNoError(reviewUpdate), reviewUpdate.error ? reviewUpdate.error.message : reviewId);

    const reviewDelete = await client.from("marketplace_reviews").delete().eq("id", reviewId);
    check("admin can delete review", hasNoError(reviewDelete), reviewDelete.error ? reviewDelete.error.message : reviewId);

    const providerDelete = await client.from("marketplace_providers").delete().eq("id", providerId);
    check("admin can delete provider", hasNoError(providerDelete), providerDelete.error ? providerDelete.error.message : providerId);
  }

  const storageProbePath = `probes/${Date.now()}-pixel.png`;
  const pixelPng = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9W0Y5VwAAAAASUVORK5CYII=", "base64");
  const storageUpload = await client.storage.from("cms-assets").upload(storageProbePath, pixelPng, {
    contentType: "image/png",
    upsert: false,
  });
  check("admin can upload cms asset", !storageUpload.error, storageUpload.error ? storageUpload.error.message : storageProbePath);

  const publicUrl = client.storage.from("cms-assets").getPublicUrl(storageProbePath);
  check("cms asset public URL available", Boolean(publicUrl.data.publicUrl), publicUrl.data.publicUrl || "missing public URL");

  const storageDelete = await client.storage.from("cms-assets").remove([storageProbePath]);
  check("admin can delete cms asset", !storageDelete.error, storageDelete.error ? storageDelete.error.message : storageProbePath);

  const failed = results.filter((result) => !result.ok);
  if (failed.length > 0) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

