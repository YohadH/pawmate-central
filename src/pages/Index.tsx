import { Link } from "react-router-dom";
import { useState, useEffect, useCallback } from "react";
import SEOHead from "@/components/SEOHead";
import Layout from "@/components/Layout";
import ProductCard from "@/components/ProductCard";
import BlogCard from "@/components/BlogCard";
import ScrollReveal from "@/components/ScrollReveal";
import { Button } from "@/components/ui/button";
import heroImg from "@/assets/hero-summer.jpg";
import productToys from "@/assets/product-toys.jpg";
import productFood from "@/assets/product-food.jpg";
import productGear from "@/assets/product-gear.jpg";
import { Search, PawPrint } from "lucide-react";
import { getArticles } from "@/lib/cmsData";
import type { BlogArticle } from "@/data/blogArticles";
import EditableText from "@/components/EditableText";
import useEmblaCarousel from "embla-carousel-react";
import { useCMS } from "@/contexts/CMSContext";

const BlogCarousel = ({ articles }: { articles: BlogArticle[] }) => {
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true, direction: "rtl", align: "start" });
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setCanScrollPrev(emblaApi.canScrollPrev());
    setCanScrollNext(emblaApi.canScrollNext());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    onSelect();
    emblaApi.on("select", onSelect);
    emblaApi.on("reInit", onSelect);
    return () => { emblaApi.off("select", onSelect); emblaApi.off("reInit", onSelect); };
  }, [emblaApi, onSelect]);

  if (articles.length === 0) return null;

  return (
    <div className="relative">
      <div className="overflow-hidden" ref={emblaRef}>
        <div className="flex gap-6">
          {articles.map((article) => (
            <div key={article.slug} className="flex-[0_0_100%] min-w-0 md:flex-[0_0_33.333%]">
              <BlogCard {...article} />
            </div>
          ))}
        </div>
      </div>
      {/* Paw navigation arrows */}
      <button
        onClick={() => emblaApi?.scrollNext()}
        disabled={!canScrollNext}
        className="absolute top-1/2 -translate-y-1/2 -right-4 sm:-right-6 w-7 h-7 rounded-full bg-primary text-primary-foreground shadow-lg flex items-center justify-center hover:bg-primary/85 transition-all disabled:opacity-30 disabled:cursor-not-allowed z-10"
        aria-label="הבא"
      >
        <PawPrint className="w-3 h-3 rotate-[30deg]" />
      </button>
      <button
        onClick={() => emblaApi?.scrollPrev()}
        disabled={!canScrollPrev}
        className="absolute top-1/2 -translate-y-1/2 -left-4 sm:-left-6 w-7 h-7 rounded-full bg-primary text-primary-foreground shadow-lg flex items-center justify-center hover:bg-primary/85 transition-all disabled:opacity-30 disabled:cursor-not-allowed z-10"
        aria-label="הקודם"
      >
        <PawPrint className="w-3 h-3 -rotate-[30deg] -scale-x-100" />
      </button>
    </div>
  );
};

const ShopCarousel = ({ products }: { products: { image: string; title: string; description: string; price: string; slug: string }[] }) => {
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true, direction: "rtl", align: "start" });
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setCanScrollPrev(emblaApi.canScrollPrev());
    setCanScrollNext(emblaApi.canScrollNext());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    onSelect();
    emblaApi.on("select", onSelect);
    emblaApi.on("reInit", onSelect);
    return () => { emblaApi.off("select", onSelect); emblaApi.off("reInit", onSelect); };
  }, [emblaApi, onSelect]);

  return (
    <>
      {/* Mobile: carousel */}
      <div className="relative md:hidden">
        <div className="overflow-hidden" ref={emblaRef}>
          <div className="flex gap-3">
            {products.map((product) => (
              <div key={product.slug} className="flex-[0_0_100%] min-w-0">
                <ProductCard {...product} />
              </div>
            ))}
          </div>
        </div>
        <button
          onClick={() => emblaApi?.scrollNext()}
          disabled={!canScrollNext}
          className="absolute top-1/2 -translate-y-1/2 -right-3 w-7 h-7 rounded-full bg-primary text-primary-foreground shadow-lg flex items-center justify-center hover:bg-primary/85 transition-all disabled:opacity-30 disabled:cursor-not-allowed z-10"
          aria-label="הבא"
        >
          <PawPrint className="w-3 h-3 rotate-[30deg]" />
        </button>
        <button
          onClick={() => emblaApi?.scrollPrev()}
          disabled={!canScrollPrev}
          className="absolute top-1/2 -translate-y-1/2 -left-3 w-7 h-7 rounded-full bg-primary text-primary-foreground shadow-lg flex items-center justify-center hover:bg-primary/85 transition-all disabled:opacity-30 disabled:cursor-not-allowed z-10"
          aria-label="הקודם"
        >
          <PawPrint className="w-3 h-3 -rotate-[30deg] -scale-x-100" />
        </button>
      </div>
      {/* Desktop: grid */}
      <div className="hidden md:grid md:grid-cols-3 gap-4">
        {products.map((product, i) => (
          <ScrollReveal key={product.slug} delay={i * 0.1}>
            <ProductCard {...product} />
          </ScrollReveal>
        ))}
      </div>
    </>
  );
};

const Index = () => {
  const { getContent } = useCMS();
  const [latestArticles, setLatestArticles] = useState<BlogArticle[]>([]);

  useEffect(() => {
    getArticles().then((allArticles) => {
      const selectedSlugs = getContent<string[]>("homepage_article_slugs", []);
      if (selectedSlugs.length > 0) {
        const selected = selectedSlugs
          .map((slug) => allArticles.find((a) => a.slug === slug))
          .filter(Boolean) as BlogArticle[];
        setLatestArticles(selected);
      } else {
        setLatestArticles(allArticles.slice(0, 3));
      }
    });
  }, [getContent]);

  return (
    <Layout>
      <SEOHead
        title="דף הבית"
        description="PAWMATE — בשבילם, בשבילכם, במקום אחד. מוצרים, שירותים, ידע וקהילה לבעלי כלבים בישראל."
        canonical="/"
      />
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0">
          <img src={heroImg} alt="Summer the dog" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-l from-foreground/70 via-foreground/40 to-transparent" />
        </div>
        <div className="relative container-main section-padding min-h-[70vh] flex items-center">
          <ScrollReveal direction="right">
            <div className="max-w-lg text-primary-foreground">
              <EditableText
                contentKey="hero_title"
                fallback="PAWMATE"
                as="h1"
                className="font-display font-extrabold text-4xl sm:text-5xl lg:text-6xl leading-tight mb-4 drop-shadow-lg"
              />
              <EditableText
                contentKey="hero_subtitle"
                fallback="בשבילם, בשבילכם, במקום אחד."
                as="p"
                className="text-xl sm:text-2xl font-display font-medium mb-2 drop-shadow-md"
              />
              <EditableText
                contentKey="hero_description"
                fallback="הבית של כל מה שבעלי כלבים צריכים — מוצרים, שירותים, ידע וקהילה."
                as="p"
                className="text-base sm:text-lg opacity-90 mb-8 leading-relaxed"
              />
              <Button variant="cta" size="lg" asChild>
                <Link to="/shop">
                  <EditableText contentKey="hero_cta" fallback="🐾 לגלות את העולם הכלבי" />
                </Link>
              </Button>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* Blog Section */}
      <section className="section-padding bg-cream">
        <div className="container-main">
          <ScrollReveal>
            <div className="text-center mb-10">
              <EditableText
                contentKey="blog_section_title"
                fallback="הבלוג של סאמר 🐕"
                as="h2"
                className="font-display font-bold text-3xl sm:text-4xl text-foreground mb-2"
              />
              <EditableText
                contentKey="blog_section_subtitle"
                fallback="טיפים, סיפורים ועצות מהכלבה הכי חכמה בשכונה"
                as="p"
                className="text-muted-foreground"
              />
            </div>
          </ScrollReveal>
          <BlogCarousel articles={latestArticles} />
        </div>
      </section>

      {/* Featured Shop */}
      <section className="section-padding">
        <div className="container-main">
          <ScrollReveal>
            <div className="text-center mb-6">
              <EditableText
                contentKey="shop_section_title"
                fallback="החנות שלנו 🛒"
                as="h2"
                className="font-display font-bold text-3xl sm:text-4xl text-foreground mb-2"
              />
              <EditableText
                contentKey="shop_section_subtitle"
                fallback="מוצרים נבחרים שכל כלב (ובעליו) יאהבו"
                as="p"
                className="text-muted-foreground"
              />
            </div>
          </ScrollReveal>
          <ShopCarousel products={[
            { image: productToys, title: "סט צעצועים פרימיום", description: "הי, סאמר פה! הצעצועים האלה שורדים אפילו את רוקט, וזה אומר הרבה! 🎾", price: "₪89", slug: "premium-toys" },
            { image: productFood, title: "אוכל טבעי מובחר", description: "מילו ממליץ! האוכל הזה גורם לי לעשות את ריקוד הזנב המפורסם שלי 💃", price: "₪149", slug: "natural-food" },
            { image: productGear, title: "קולר ורצועה מעור", description: "סאמר אומרת: עם הקולר הזה אני מרגישה כמו מלכת הפארק! 👑", price: "₪199", slug: "leather-set" },
          ]} />
          <ScrollReveal>
            <div className="text-center mt-6">
              <Button variant="warm" size="lg" asChild>
                <Link to="/shop">לכל המוצרים →</Link>
              </Button>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* Service Finder */}
      <section className="section-padding bg-sage/20">
        <div className="container-main text-center">
          <ScrollReveal>
            <EditableText
              contentKey="services_title"
              fallback="מחפשים איש מקצוע? 🔍"
              as="h2"
              className="font-display font-bold text-3xl sm:text-4xl text-foreground mb-2"
            />
            <EditableText
              contentKey="services_subtitle"
              fallback="מאלפים, וטרינרים, פנסיונים, מטפחים ועוד — הכל במקום אחד"
              as="p"
              className="text-muted-foreground mb-8 max-w-xl mx-auto"
            />
            <div className="max-w-md mx-auto mb-6">
              <div className="flex items-center bg-card rounded-xl border border-border overflow-hidden shadow-sm">
                <input
                  type="text"
                  placeholder="חפשו שירות או מקצוע..."
                  className="flex-1 px-4 py-3 bg-transparent text-foreground placeholder:text-muted-foreground text-sm outline-none"
                />
                <div className="px-3">
                  <Search className="w-5 h-5 text-muted-foreground" />
                </div>
              </div>
            </div>
            <Button variant="cta" size="lg" asChild>
              <Link to="/services">מצא מאלף / פנסיון / וטרינר קרוב 🐾</Link>
            </Button>
          </ScrollReveal>
        </div>
      </section>

      {/* Community Statement */}
      <section className="section-padding">
        <div className="container-main text-center">
          <ScrollReveal>
            <div className="bg-card rounded-2xl p-8 sm:p-12 border border-border shadow-sm">
              <EditableText
                contentKey="community_title"
                fallback="🐾 נבחנו כבר מעל 500 כלבים ומצאו חבר לחיים"
                as="p"
                className="font-display font-bold text-2xl sm:text-3xl text-foreground mb-4"
              />
              <EditableText
                contentKey="community_subtitle"
                fallback="הקהילה שלנו גדלה כל יום. הצטרפו למאות בעלי כלבים שכבר מצאו את הכל במקום אחד."
                as="p"
                className="text-muted-foreground max-w-lg mx-auto"
              />
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* Ad Space */}
      <section className="section-padding bg-muted">
        <div className="container-main text-center">
          <ScrollReveal>
            <div className="border-2 border-dashed border-border rounded-xl p-8">
              <p className="text-muted-foreground font-display font-medium">📢 מקום לפרסום שותפים</p>
              <p className="text-sm text-muted-foreground mt-1">
                <Link to="/contact" className="text-accent hover:underline">צרו קשר</Link> לפרטים על שיתופי פעולה
              </p>
            </div>
          </ScrollReveal>
        </div>
      </section>
    </Layout>
  );
};

export default Index;
