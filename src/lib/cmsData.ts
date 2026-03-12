/**
 * CMS Data Manager — manages products, blogs, services and images.
 * Uses localStorage now, swap to Supabase by replacing the store methods.
 */

import { contentStore } from "./contentStore";
import type { Product, ProductReview } from "@/data/products";
import type { BlogArticle } from "@/data/blogArticles";
import { allProducts as defaultProducts } from "@/data/products";
import { articles as defaultArticles } from "@/data/blogArticles";

// ── Service Provider type ──
export interface ServiceProvider {
  id: string;
  name: string;
  profession: string;
  location: string;
  phone: string;
  whatsapp?: string;
  description: string;
}

// ── Site Images type ──
export interface SiteImage {
  key: string;
  label: string;
  url: string;
}

const PRODUCTS_KEY = "cms_products";
const ARTICLES_KEY = "cms_articles";
const SERVICES_KEY = "cms_services";
const IMAGES_KEY = "cms_images";

// Default service providers
const defaultServices: ServiceProvider[] = [
  { id: "1", name: "דני המאלף", profession: "מאלף כלבים", location: "מרכז", phone: "050-1234567", whatsapp: "972501234567", description: "מאלף מוסמך עם 10 שנות ניסיון. מתמחה באילוף גורים ובתיקון בעיות התנהגות." },
  { id: "2", name: "פנסיון גן עדן", profession: "פנסיון / מלון כלבים", location: "צפון", phone: "052-9876543", whatsapp: "972529876543", description: "פנסיון בוטיק עם שטחי דשא ירוקים, בריכת שחייה לכלבים ומצלמות 24/7." },
  { id: "3", name: "ד״ר שרה וטרינרית", profession: "וטרינר", location: "תל אביב", phone: "03-5551234", whatsapp: "97235551234", description: "מרפאה וטרינרית מקצועית עם ציוד מתקדם. פתוח גם בשבת לשעות חירום." },
  { id: "4", name: "מיכל הדוג ווקרית", profession: "דוג ווקר", location: "רמת גן", phone: "054-7778899", description: "טיולים יומיים בקבוצות קטנות. אוהבת כלבים מעל הכל!" },
  { id: "5", name: "ספא לכלבים - ברבי", profession: "מטפח כלבים", location: "הרצליה", phone: "050-3334455", whatsapp: "972503334455", description: "טיפוח מקצועי, רחצה, תספורת וציפורניים. הכלב שלכם ייצא כמו כוכב!" },
  { id: "6", name: "לימודי אילוף - בית הכלב", profession: "מוסד לימודי", location: "מרכז", phone: "09-8887766", description: "קורסים מוסמכים לאילוף כלבים, לימודי וטרינריה וטיפול בעזרת בעלי חיים." },
  { id: "7", name: "יוסי הצלם", profession: "צלם חיות מחמד", location: "שרון", phone: "052-1112233", whatsapp: "972521112233", description: "צילומי חיות מחמד מקצועיים בסטודיו ובטבע. מומחה בלתפוס את הרגע!" },
];

// Default site images
const defaultImages: SiteImage[] = [
  { key: "hero", label: "תמונת Hero ראשית", url: "" },
  { key: "about_team", label: "תמונת צוות - אודות", url: "" },
];

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// ── Products ──
export async function getProducts(): Promise<Product[]> {
  const stored = await contentStore.get<Product[]>(PRODUCTS_KEY);
  return stored || defaultProducts;
}

export async function saveProducts(products: Product[]): Promise<void> {
  await contentStore.set(PRODUCTS_KEY, products);
}

export async function addProduct(product: Omit<Product, "reviews"> & { reviews?: ProductReview[] }): Promise<void> {
  const products = await getProducts();
  products.push({ ...product, reviews: product.reviews || [] });
  await saveProducts(products);
}

export async function updateProduct(slug: string, updates: Partial<Product>): Promise<void> {
  const products = await getProducts();
  const idx = products.findIndex((p) => p.slug === slug);
  if (idx !== -1) {
    products[idx] = { ...products[idx], ...updates };
    await saveProducts(products);
  }
}

export async function deleteProduct(slug: string): Promise<void> {
  const products = await getProducts();
  await saveProducts(products.filter((p) => p.slug !== slug));
}

// ── Articles ──
export async function getArticles(): Promise<BlogArticle[]> {
  const stored = await contentStore.get<BlogArticle[]>(ARTICLES_KEY);
  return stored || defaultArticles;
}

export async function saveArticles(articles: BlogArticle[]): Promise<void> {
  await contentStore.set(ARTICLES_KEY, articles);
}

export async function addArticle(article: BlogArticle): Promise<void> {
  const articles = await getArticles();
  articles.push(article);
  await saveArticles(articles);
}

export async function updateArticle(slug: string, updates: Partial<BlogArticle>): Promise<void> {
  const articles = await getArticles();
  const idx = articles.findIndex((a) => a.slug === slug);
  if (idx !== -1) {
    articles[idx] = { ...articles[idx], ...updates };
    await saveArticles(articles);
  }
}

export async function deleteArticle(slug: string): Promise<void> {
  const articles = await getArticles();
  await saveArticles(articles.filter((a) => a.slug !== slug));
}

// ── Services ──
export async function getServices(): Promise<ServiceProvider[]> {
  const stored = await contentStore.get<ServiceProvider[]>(SERVICES_KEY);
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
  const idx = services.findIndex((s) => s.id === id);
  if (idx !== -1) {
    services[idx] = { ...services[idx], ...updates };
    await saveServices(services);
  }
}

export async function deleteService(id: string): Promise<void> {
  const services = await getServices();
  await saveServices(services.filter((s) => s.id !== id));
}

// ── Site Images ──
export async function getSiteImages(): Promise<SiteImage[]> {
  const stored = await contentStore.get<SiteImage[]>(IMAGES_KEY);
  return stored || defaultImages;
}

export async function saveSiteImages(images: SiteImage[]): Promise<void> {
  await contentStore.set(IMAGES_KEY, images);
}

export async function updateSiteImage(key: string, url: string): Promise<void> {
  const images = await getSiteImages();
  const idx = images.findIndex((img) => img.key === key);
  if (idx !== -1) {
    images[idx].url = url;
  } else {
    images.push({ key, label: key, url });
  }
  await saveSiteImages(images);
}
