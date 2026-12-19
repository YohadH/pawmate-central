import { useParams, Link } from "react-router-dom";
import { useState, useEffect } from "react";
import Layout from "@/components/Layout";
import SEOHead from "@/components/SEOHead";
import ProductCard from "@/components/ProductCard";
import ScrollReveal from "@/components/ScrollReveal";
import { Button } from "@/components/ui/button";
import { getProducts } from "@/lib/cmsData";
import type { Product } from "@/data/products";
import { useCart } from "@/contexts/CartContext";
import { ArrowRight, Star } from "lucide-react";

const ProductDetailPage = () => {
  const { slug } = useParams<{ slug: string }>();
  const { addItem } = useCart();
  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getProducts().then((products) => {
      const found = products.find((p) => p.slug === slug) || null;
      setProduct(found);
      if (found) {
        const same = products.filter((p) => p.slug !== slug && p.category === found.category);
        const others = products.filter((p) => p.slug !== slug && p.category !== found.category);
        setRelated([...same, ...others].slice(0, 3));
      }
      setLoading(false);
    });
  }, [slug]);

  if (loading) return <Layout><div className="section-padding container-main text-center"><p className="text-muted-foreground">טוען...</p></div></Layout>;

  if (!product) {
    return (
      <Layout>
        <div className="section-padding container-main text-center">
          <h1 className="font-display font-bold text-2xl text-foreground mb-4">המוצר לא נמצא 🐾</h1>
          <Link to="/shop" className="text-leaf-text hover:underline font-display">חזרה לחנות</Link>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <SEOHead
        title={product.title}
        description={product.description}
        canonical={`/shop/${product.slug}`}
        type="product"
        image={product.image}
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "Product",
          name: product.title,
          description: product.description,
          image: product.image,
          ...(product.price ? { offers: { "@type": "Offer", priceCurrency: "ILS", price: product.price.replace(/[^\d.]/g, ""), availability: "https://schema.org/InStock" } } : {}),
        }}
      />
      <div className="container-main pt-6">
        <ScrollReveal>
          <Link to="/shop" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground font-display transition-colors">
            <ArrowRight className="w-4 h-4" /> חזרה לחנות
          </Link>
        </ScrollReveal>
      </div>

      <section className="section-padding pt-6">
        <div className="container-main">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
            <ScrollReveal direction="right">
              <div className="aspect-square rounded-2xl overflow-hidden shadow-md bg-card border border-border">
                <img src={product.image} alt={product.title} className="w-full h-full object-cover" />
              </div>
            </ScrollReveal>

            <ScrollReveal direction="left" delay={0.1}>
              <div className="flex flex-col justify-center">
                <span className="text-sm font-display font-medium text-muted-foreground mb-2">{product.category}</span>
                <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-foreground mb-3">{product.title}</h1>
                <p className="font-display font-bold text-leaf-text text-3xl mb-4">{product.price}</p>
                <p className="text-muted-foreground leading-relaxed mb-6">{product.longDescription}</p>

                <div className="mb-6">
                  <h3 className="font-display font-semibold text-foreground mb-3">מה כולל? ✨</h3>
                  <ul className="space-y-2">
                    {product.features.map((feature, i) => (
                      <li key={i} className="flex items-center gap-2 text-sm text-muted-foreground">
                        <span className="text-leaf-text">🐾</span> {feature}
                      </li>
                    ))}
                  </ul>
                </div>

                <Button variant="cta" size="lg" className="w-full sm:w-auto" onClick={() => addItem({ slug: product.slug, title: product.title, price: product.price, image: product.image })}>
                  הוסף לעגלה 🛒
                </Button>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {product.reviews?.length > 0 && (
        <section className="section-padding bg-cream">
          <div className="container-main">
            <ScrollReveal>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-foreground text-center mb-8">מה הכלבים אומרים? 🗣️</h2>
            </ScrollReveal>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
              {product.reviews.map((review, i) => (
                <ScrollReveal key={review.author} delay={i * 0.1}>
                  <div className="bg-card rounded-xl p-6 border border-border shadow-sm h-full flex flex-col">
                    <div className="flex items-center gap-2 mb-3">
                      <span className="text-2xl">{review.emoji}</span>
                      <span className="font-display font-bold text-foreground">{review.author}</span>
                    </div>
                    <div className="flex gap-0.5 mb-3">
                      {Array.from({ length: 5 }).map((_, j) => (
                        <Star key={j} className={`w-4 h-4 ${j < review.rating ? "text-leaf-text fill-accent" : "text-border"}`} />
                      ))}
                    </div>
                    <p className="text-muted-foreground text-sm leading-relaxed flex-1">{review.text}</p>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {related.length > 0 && (
        <section className="section-padding">
          <div className="container-main">
            <ScrollReveal>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-foreground text-center mb-8">מוצרים שאולי תאהבו 🐾</h2>
            </ScrollReveal>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {related.map((p, i) => (
                <ScrollReveal key={p.slug} delay={i * 0.1}>
                  <ProductCard {...p} />
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>
      )}
    </Layout>
  );
};

export default ProductDetailPage;
