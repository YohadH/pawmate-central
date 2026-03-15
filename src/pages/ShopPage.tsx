import Layout from "@/components/Layout";
import SEOHead from "@/components/SEOHead";
import ProductCard from "@/components/ProductCard";
import ScrollReveal from "@/components/ScrollReveal";
import EditableText from "@/components/EditableText";
import { useState, useEffect } from "react";
import { getProducts } from "@/lib/cmsData";
import type { Product } from "@/data/products";

const categories = ["הכל", "צעצועים", "מזון", "ציוד", "מתנות"];

const ShopPage = () => {
  const [activeCategory, setActiveCategory] = useState("הכל");
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => { getProducts().then(setProducts); }, []);

  const filtered = activeCategory === "הכל"
    ? products
    : products.filter((p) => p.category === activeCategory);

  return (
    <Layout>
      <SEOHead title="חנות" description="חנות PAWMATE — מוצרים שנבחרו בקפידה לכלבים: צעצועים, מזון, ציוד ומתנות." canonical="/shop" />
      <section className="section-padding">
        <div className="container-main">
          <ScrollReveal>
            <div className="text-center mb-10">
              <EditableText contentKey="shop_page_title" fallback="החנות של PAWMATE 🛒" as="h1" className="font-display font-bold text-3xl sm:text-4xl text-foreground mb-2" />
              <EditableText contentKey="shop_page_subtitle" fallback="מוצרים שנבחרו בקפידה על ידי הכלבים שלנו" as="p" className="text-muted-foreground" />
            </div>

            <div className="flex flex-wrap justify-center gap-2 mb-8">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`px-4 py-2 rounded-full text-sm font-display font-medium transition-colors ${
                    activeCategory === cat
                      ? "bg-primary text-primary-foreground"
                      : "bg-card text-foreground border border-border hover:bg-muted"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </ScrollReveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((product, i) => (
              <ScrollReveal key={product.slug} delay={i * 0.06}>
                <ProductCard {...product} />
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default ShopPage;
