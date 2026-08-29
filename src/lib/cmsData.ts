import { contentStore } from "./contentStore";
import { isSupabaseConfigured, supabase } from "./supabase";
import { resolveAssetUrl } from "./resolveAssetUrl";
import { logger } from "./logger";
import type { Json } from "./supabase";
import type { Product, ProductReview } from "@/data/products";
import type { BlogArticle } from "@/data/blogArticles";

// The Supabase `reviews` column is typed as `Json`. The app models it with the
// richer `ProductReview[]` shape, which lacks the string index signature `Json`
// requires. Cast at the write boundary (the value is JSON-serializable at
// runtime) — mirrors the `toJson` helper in marketplace/legacy.ts.
const toJson = (value: unknown): Json => value as Json;
import { allProducts as defaultProducts } from "@/data/products";
import { articles as defaultArticles } from "@/data/blogArticles";

export interface ServiceProvider {
  id: string;
  name: string;
  profession: string;
  location: string;
  phone: string;
  whatsapp?: string;
  description: string;
}

export interface SiteImage {
  key: string;
  label: string;
  url: string;
}

const PRODUCTS_KEY = "cms_products";
const ARTICLES_KEY = "cms_articles";
const SERVICES_KEY = "cms_services";
const IMAGES_KEY = "cms_images";

const defaultServices: ServiceProvider[] = [
  { id: "1", name: "דני המאמן", profession: "מאלף כלבים", location: "מרכז", phone: "050-1234567", whatsapp: "972501234567", description: "מאלף מוסמך עם 10 שנות ניסיון. מתמחה באילוף חיובי והתאמה אישית לכל כלב." },
  { id: "2", name: "פנסיון גן עדן", profession: "פנסיון / מלון לכלבים", location: "צפון", phone: "052-9876543", whatsapp: "972529876543", description: "פנסיון איכותי עם צוות חם ואוהב, משחקים יומיים והשגחה מסביב לשעון." },
  { id: "3", name: "ד\"ר שרה וטרינרית", profession: "וטרינרית", location: "תל אביב", phone: "03-5551234", whatsapp: "97235551234", description: "וטרינרית מקצועית ומנוסה עם גישה רגועה לכלבים ולבעלים." },
  { id: "5", name: "ספא לכלבים - ברבי", profession: "מספרת כלבים", location: "ירושלים", phone: "050-3334455", whatsapp: "972503334455", description: "טיפוח, רחצה ותספורות בהתאמה אישית. מקום נעים ורגוע לכלבים." },
  { id: "6", name: "בית הכלב - מוסד לימודי", profession: "מוסד לימודי", location: "נתניה", phone: "09-8887766", description: "קורסים וסדנאות לאילוף כלבים, כולל ליווי מקצועי ותמיכה להמשך הדרך." },
  { id: "7", name: "דוג ווקר תל אביב", profession: "דוג ווקר", location: "תל אביב", phone: "052-1112233", whatsapp: "972521112233", description: "טיולים קבועים וגמישים לכלבים בעיר, עם עדכונים שוטפים לבעלים." },
];

const defaultImages: SiteImage[] = [
  { key: "hero", label: "תמונת Hero ראשית", url: "" },
  { key: "about_team", label: "תמונת צוות - אודות", url: "" },
];

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function mapProductRow(row: {
  image: string;
  title: string;
  description: string;
  price: string;
  slug: string;
  category: string;
  long_description: string;
  features: string[];
  reviews: unknown;
}): Product {
  return {
    image: resolveAssetUrl(row.image),
    title: row.title,
    description: row.description,
    price: row.price,
    slug: row.slug,
    category: row.category,
    longDescription: row.long_description,
    features: row.features ?? [],
    reviews: Array.isArray(row.reviews) ? (row.reviews as ProductReview[]) : [],
  };
}

function mapArticleRow(row: {
  image: string;
  title: string;
  excerpt: string;
  slug: string;
  read_time: string;
  author: string;
  author_emoji: string;
  content: string[];
  content_html?: string | null;
  checklist_enabled?: boolean;
  checklist_label?: string | null;
  checklist_file_url?: string | null;
}): BlogArticle {
  return {
    image: resolveAssetUrl(row.image),
    title: row.title,
    excerpt: row.excerpt,
    slug: row.slug,
    readTime: row.read_time,
    author: row.author,
    authorEmoji: row.author_emoji,
    content: row.content ?? [],
    contentHtml: row.content_html ?? undefined,
    checklistEnabled: row.checklist_enabled ?? false,
    checklistLabel: row.checklist_label ?? undefined,
    checklistFileUrl: row.checklist_file_url ?? undefined,
  };
}

export async function getProducts(): Promise<Product[]> {
  if (!isSupabaseConfigured || !supabase) {
    const stored = await contentStore.get<Product[]>(PRODUCTS_KEY);
    return stored || defaultProducts;
  }

  const { data, error } = await supabase.from("products").select("*").order("created_at", { ascending: true });
  if (error) {
    logger.error("cmsData.getProducts", "Failed to load products", error);
    return [];
  }
  if (!data || data.length === 0) return [];
  return data.map(mapProductRow);
}

export async function saveProducts(products: Product[]): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    await contentStore.set(PRODUCTS_KEY, products);
    return;
  }

  await supabase.from("products").delete().neq("slug", "__none__");
  const { error } = await supabase.from("products").insert(
    products.map((product) => ({
      slug: product.slug,
      image: product.image,
      title: product.title,
      description: product.description,
      price: product.price,
      category: product.category,
      long_description: product.longDescription,
      features: product.features,
      reviews: toJson(product.reviews),
    })),
  );
  if (error) throw error;
}

export async function addProduct(product: Omit<Product, "reviews"> & { reviews?: ProductReview[] }): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const products = await getProducts();
    products.push({ ...product, reviews: product.reviews || [] });
    await saveProducts(products);
    return;
  }

  const { error } = await supabase.from("products").insert({
    slug: product.slug,
    image: product.image,
    title: product.title,
    description: product.description,
    price: product.price,
    category: product.category,
    long_description: product.longDescription,
    features: product.features,
    reviews: toJson(product.reviews || []),
  });
  if (error) throw error;
}

export async function updateProduct(slug: string, updates: Partial<Product>): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const products = await getProducts();
    const idx = products.findIndex((p) => p.slug === slug);
    if (idx !== -1) {
      products[idx] = { ...products[idx], ...updates };
      await saveProducts(products);
    }
    return;
  }

  const payload: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };
  if (updates.image !== undefined) payload.image = updates.image;
  if (updates.title !== undefined) payload.title = updates.title;
  if (updates.description !== undefined) payload.description = updates.description;
  if (updates.price !== undefined) payload.price = updates.price;
  if (updates.slug !== undefined) payload.slug = updates.slug;
  if (updates.category !== undefined) payload.category = updates.category;
  if (updates.longDescription !== undefined) payload.long_description = updates.longDescription;
  if (updates.features !== undefined) payload.features = updates.features;
  if (updates.reviews !== undefined) payload.reviews = updates.reviews;

  const { error } = await supabase.from("products").update(payload).eq("slug", slug);
  if (error) throw error;
}

export async function deleteProduct(slug: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const products = await getProducts();
    await saveProducts(products.filter((p) => p.slug !== slug));
    return;
  }

  const { error } = await supabase.from("products").delete().eq("slug", slug);
  if (error) throw error;
}

// PAW-SEO-SLUGS: reject keyword-stuffed comma/space slugs so they can never recur.
// A URL-safe slug never contains a comma or whitespace. Single-word non-ASCII
// (e.g. Hebrew "וטרינר") is allowed; the multi-topic comma/space pattern is not.
const SLUG_INVALID_CHARS = /[,\s]/;

export function validateBlogSlug(slug: string): string | null {
  const value = (slug ?? "").trim();
  if (!value) return "יש להזין slug";
  if (SLUG_INVALID_CHARS.test(value)) {
    return "ה-slug לא יכול להכיל פסיקים או רווחים — יש להשתמש ב-slug קצר בנושא אחד (למשל dog-boarding)";
  }
  return null;
}

function assertValidBlogSlug(slug: string): void {
  const err = validateBlogSlug(slug);
  if (err) throw new Error(err);
}

export async function getArticles(): Promise<BlogArticle[]> {
  if (!isSupabaseConfigured || !supabase) {
    const stored = await contentStore.get<BlogArticle[]>(ARTICLES_KEY);
    return stored || defaultArticles;
  }

  const { data, error } = await supabase.from("blog_articles").select("*").order("created_at", { ascending: true });
  if (error) {
    logger.error("cmsData.getArticles", "Failed to load articles", error);
    return [];
  }
  if (!data || data.length === 0) return [];
  return data.map(mapArticleRow);
}

export async function saveArticles(articles: BlogArticle[]): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    await contentStore.set(ARTICLES_KEY, articles);
    return;
  }

  await supabase.from("blog_articles").delete().neq("slug", "__none__");
  const { error } = await supabase.from("blog_articles").insert(
    articles.map((article) => ({
      slug: article.slug,
      image: article.image,
      title: article.title,
      excerpt: article.excerpt,
      read_time: article.readTime,
      author: article.author,
      author_emoji: article.authorEmoji,
      content: article.content,
      content_html: article.contentHtml || null,
      checklist_enabled: article.checklistEnabled || false,
      checklist_label: article.checklistLabel || null,
      checklist_file_url: article.checklistFileUrl || null,
    })),
  );
  if (error) throw error;
}

export async function addArticle(article: BlogArticle): Promise<void> {
  assertValidBlogSlug(article.slug);
  if (!isSupabaseConfigured || !supabase) {
    const articles = await getArticles();
    articles.push(article);
    await saveArticles(articles);
    return;
  }

  const { error } = await supabase.from("blog_articles").insert({
    slug: article.slug,
    image: article.image,
    title: article.title,
    excerpt: article.excerpt,
    read_time: article.readTime,
    author: article.author,
    author_emoji: article.authorEmoji,
    content: article.content,
    content_html: article.contentHtml || null,
    checklist_enabled: article.checklistEnabled || false,
    checklist_label: article.checklistLabel || null,
    checklist_file_url: article.checklistFileUrl || null,
  });
  if (error) throw error;
}

export async function updateArticle(slug: string, updates: Partial<BlogArticle>): Promise<void> {
  if (updates.slug !== undefined) assertValidBlogSlug(updates.slug);
  if (!isSupabaseConfigured || !supabase) {
    const articles = await getArticles();
    const idx = articles.findIndex((a) => a.slug === slug);
    if (idx !== -1) {
      articles[idx] = { ...articles[idx], ...updates };
      await saveArticles(articles);
    }
    return;
  }

  const payload: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };
  if (updates.image !== undefined) payload.image = updates.image;
  if (updates.title !== undefined) payload.title = updates.title;
  if (updates.excerpt !== undefined) payload.excerpt = updates.excerpt;
  if (updates.slug !== undefined) payload.slug = updates.slug;
  if (updates.readTime !== undefined) payload.read_time = updates.readTime;
  if (updates.author !== undefined) payload.author = updates.author;
  if (updates.authorEmoji !== undefined) payload.author_emoji = updates.authorEmoji;
  if (updates.content !== undefined) payload.content = updates.content;
  if (updates.contentHtml !== undefined) payload.content_html = updates.contentHtml || null;
  if (updates.checklistEnabled !== undefined) payload.checklist_enabled = updates.checklistEnabled;
  if (updates.checklistLabel !== undefined) payload.checklist_label = updates.checklistLabel || null;
  if (updates.checklistFileUrl !== undefined) payload.checklist_file_url = updates.checklistFileUrl || null;

  const { error } = await supabase.from("blog_articles").update(payload).eq("slug", slug);
  if (error) throw error;
}

export async function deleteArticle(slug: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const articles = await getArticles();
    await saveArticles(articles.filter((a) => a.slug !== slug));
    return;
  }

  const { error } = await supabase.from("blog_articles").delete().eq("slug", slug);
  if (error) throw error;
}

export async function getServices(): Promise<ServiceProvider[]> {
  const stored = await contentStore.get<ServiceProvider[]>(SERVICES_KEY);
  if (isSupabaseConfigured && supabase) {
    return stored || [];
  }
  return stored || defaultServices;
}

export async function saveServices(services: ServiceProvider[]): Promise<void> {
  await contentStore.set(SERVICES_KEY, services);
}

export async function addService(service: Omit<ServiceProvider, "id">): Promise<void> {
  const services = await getServices();
  services.push({ ...service, id: generateId() });
  await saveServices(services);
}

export async function updateService(id: string, updates: Partial<ServiceProvider>): Promise<void> {
  const services = await getServices();
  const idx = services.findIndex((service) => service.id === id);
  if (idx !== -1) {
    services[idx] = { ...services[idx], ...updates };
    await saveServices(services);
  }
}

export async function deleteService(id: string): Promise<void> {
  const services = await getServices();
  await saveServices(services.filter((service) => service.id !== id));
}

export async function getSiteImages(): Promise<SiteImage[]> {
  const stored = await contentStore.get<SiteImage[]>(IMAGES_KEY);
  if (isSupabaseConfigured && supabase) {
    return stored || [];
  }
  return stored || defaultImages;
}

export async function saveSiteImages(images: SiteImage[]): Promise<void> {
  await contentStore.set(IMAGES_KEY, images);
}

export async function updateSiteImage(key: string, url: string): Promise<void> {
  const images = await getSiteImages();
  const idx = images.findIndex((image) => image.key === key);
  if (idx !== -1) {
    images[idx].url = url;
  } else {
    images.push({ key, label: key, url });
  }
  await saveSiteImages(images);
}
