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
    console.error("Usage: node scripts/seed-supabase-mock-data.mjs <email> <password>");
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

  const profile = await client.from("profiles").select("role, username, email").eq("id", signIn.data.user.id).single();
  if (profile.error) {
    console.error("Failed to load profile:", profile.error.message);
    process.exit(1);
  }
  if (profile.data.role !== "admin") {
    console.error(`User ${email} is not admin. Current role: ${profile.data.role}`);
    process.exit(1);
  }

  const productsSource = fs.readFileSync(path.resolve("src/data/products.ts"), "utf8");
  const blogSource = fs.readFileSync(path.resolve("src/data/blogArticles.ts"), "utf8");
  const marketplaceSource = fs.readFileSync(path.resolve("src/lib/marketplaceData.ts"), "utf8");

  const products = evaluateArray(extractArray(productsSource, "allProducts"), {
    productToys: "/assets/product-toys.jpg",
    productFood: "/assets/product-food.jpg",
    productGear: "/assets/product-gear.jpg",
  });

  const articles = evaluateArray(extractArray(blogSource, "articles"), {
    blogSummer: "/assets/blog-summer.jpg",
    blogRocket: "/assets/blog-rocket.jpg",
    blogMilo: "/assets/blog-milo.jpg",
  });

  const features = evaluateArray(extractArray(marketplaceSource, "defaultFeatures"));
  const categories = evaluateArray(extractArray(marketplaceSource, "defaultCategories"));
  const tags = evaluateArray(extractArray(marketplaceSource, "defaultTags"));
  const behaviorTags = evaluateArray(extractArray(marketplaceSource, "defaultBehaviorTags"));
  const providers = evaluateArray(extractArray(marketplaceSource, "defaultProviders"));
  const reviews = evaluateArray(extractArray(marketplaceSource, "defaultReviews"));

  const operations = [
    {
      table: "products",
      rows: products.map((product) => ({
        slug: product.slug,
        image: product.image,
        title: product.title,
        description: product.description,
        price: product.price,
        category: product.category,
        long_description: product.longDescription,
        features: product.features,
        reviews: product.reviews,
      })),
      key: "slug",
    },
    {
      table: "blog_articles",
      rows: articles.map((article) => ({
        slug: article.slug,
        image: article.image,
        title: article.title,
        excerpt: article.excerpt,
        read_time: article.readTime,
        author: article.author,
        author_emoji: article.authorEmoji,
        content: article.content,
      })),
      key: "slug",
    },
    {
      table: "marketplace_features",
      rows: features.map((feature) => ({
        id: feature.id,
        name: feature.name,
        slug: feature.slug,
        description: feature.description,
        input_type: feature.inputType,
        included_in_base: feature.includedInBase,
        is_active: feature.isActive,
        display_order: feature.order,
      })),
      key: "id",
    },
    {
      table: "marketplace_tags",
      rows: tags,
      key: "id",
    },
    {
      table: "marketplace_behavior_tags",
      rows: behaviorTags,
      key: "id",
    },
    {
      table: "marketplace_categories",
      rows: categories.map((category) => ({
        id: category.id,
        name: category.name,
        slug: category.slug,
        search_mode: category.searchMode,
        parent_type: category.parentType || null,
        is_active: category.isActive,
        display_order: category.order,
      })),
      key: "id",
    },
    {
      table: "marketplace_providers",
      rows: providers.map((provider) => ({
        id: provider.id,
        slug: provider.slug,
        name: provider.name,
        category_id: provider.categoryId,
        city: provider.city,
        region: provider.region,
        short_description: provider.shortDescription,
        full_description: provider.fullDescription,
        phone: provider.phone,
        whatsapp: provider.whatsapp || null,
        cover_image: provider.coverImage || null,
        gallery_images: provider.galleryImages,
        tags: provider.tags,
        service_types: provider.serviceTypes,
        features: provider.features,
        is_verified: provider.isVerified,
        is_featured: provider.isFeatured,
        is_recommended_in_city: provider.isRecommendedInCity,
        is_published: provider.isPublished,
        instagram_embed: provider.instagramEmbed || null,
        youtube_embed: provider.youtubeEmbed || null,
        recommended_order: provider.recommendedOrder ?? null,
        created_at: provider.createdAt,
      })),
      key: "id",
    },
    {
      table: "marketplace_reviews",
      rows: reviews.map((review) => ({
        id: review.id,
        provider_id: review.providerId,
        reviewer_name: review.reviewerName,
        rating: review.rating,
        text: review.text,
        review_date: review.date,
        published: review.published,
      })),
      key: "id",
    },
  ];

  for (const operation of operations) {
    const { error } = await client.from(operation.table).upsert(operation.rows, {
      onConflict: operation.key,
    });
    if (error) {
      console.error(`Failed seeding ${operation.table}:`, error.message);
      process.exit(1);
    }
    console.log(`Seeded ${operation.rows.length} rows into ${operation.table}`);
  }

  console.log("Mock data seeded successfully.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
