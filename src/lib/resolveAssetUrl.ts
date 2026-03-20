import blogMilo from "@/assets/blog-milo.jpg";
import blogRocket from "@/assets/blog-rocket.jpg";
import blogSummer from "@/assets/blog-summer.jpg";
import productFood from "@/assets/product-food.jpg";
import productGear from "@/assets/product-gear.jpg";
import productToys from "@/assets/product-toys.jpg";

const legacyAssetMap: Record<string, string> = {
  "/assets/blog-milo.jpg": blogMilo,
  "/assets/blog-rocket.jpg": blogRocket,
  "/assets/blog-summer.jpg": blogSummer,
  "/assets/product-food.jpg": productFood,
  "/assets/product-gear.jpg": productGear,
  "/assets/product-toys.jpg": productToys,
};

export function resolveAssetUrl(url: string): string {
  return legacyAssetMap[url] || url;
}
