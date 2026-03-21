import { Link } from "react-router-dom";
import { useCallback, useEffect, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { PawPrint, Search, Sparkles } from "lucide-react";

import ScrollReveal from "@/components/ScrollReveal";
import ProductCard from "@/components/ProductCard";
import BlogCard from "@/components/BlogCard";
import { Button } from "@/components/ui/button";
import type { Product } from "@/data/products";
import type { BlogArticle } from "@/data/blogArticles";
import type { HomePageSection } from "@/lib/homePageBuilder";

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
    return () => {
      emblaApi.off("select", onSelect);
      emblaApi.off("reInit", onSelect);
    };
  }, [emblaApi, onSelect]);

  if (articles.length === 0) return null;

  return (
    <div className="relative">
      <div className="overflow-hidden" ref={emblaRef}>
        <div className="flex gap-6">
          {articles.map((article) => (
            <div key={article.slug} className="min-w-0 flex-[0_0_100%] md:flex-[0_0_33.333%]">
              <BlogCard {...article} />
            </div>
          ))}
        </div>
      </div>
      <button onClick={() => emblaApi?.scrollNext()} disabled={!canScrollNext} className="absolute top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-all hover:bg-primary/85 disabled:cursor-not-allowed disabled:opacity-30 sm:-right-6 -right-4" aria-label="???">
        <PawPrint className="h-3 w-3 rotate-[30deg]" />
      </button>
      <button onClick={() => emblaApi?.scrollPrev()} disabled={!canScrollPrev} className="absolute top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-all hover:bg-primary/85 disabled:cursor-not-allowed disabled:opacity-30 sm:-left-6 -left-4" aria-label="?????">
        <PawPrint className="h-3 w-3 -scale-x-100 -rotate-[30deg]" />
      </button>
    </div>
  );
};

const ShopCarousel = ({ products }: { products: Product[] }) => {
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
    return () => {
      emblaApi.off("select", onSelect);
      emblaApi.off("reInit", onSelect);
    };
  }, [emblaApi, onSelect]);

  if (products.length === 0) return null;

  return (
    <div className="relative">
      <div className="overflow-hidden md:hidden" ref={emblaRef}>
        <div className="flex gap-3">
          {products.map((product) => (
            <div key={product.slug} className="min-w-0 flex-[0_0_100%]">
              <ProductCard {...product} />
            </div>
          ))}
        </div>
      </div>
      <button onClick={() => emblaApi?.scrollNext()} disabled={!canScrollNext} className="absolute top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-all hover:bg-primary/85 disabled:cursor-not-allowed disabled:opacity-30 md:hidden -right-3" aria-label="???">
        <PawPrint className="h-3 w-3 rotate-[30deg]" />
      </button>
      <button onClick={() => emblaApi?.scrollPrev()} disabled={!canScrollPrev} className="absolute top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-all hover:bg-primary/85 disabled:cursor-not-allowed disabled:opacity-30 md:hidden -left-3" aria-label="?????">
        <PawPrint className="h-3 w-3 -scale-x-100 -rotate-[30deg]" />
      </button>
      <div className="hidden gap-4 md:grid md:grid-cols-3">
        {products.map((product, index) => (
          <ScrollReveal key={product.slug} delay={index * 0.1}>
            <ProductCard {...product} />
          </ScrollReveal>
        ))}
      </div>
    </div>
  );
};

interface HomePageSectionsProps {
  sections: HomePageSection[];
  articles: BlogArticle[];
  products: Product[];
}

export const HomePageSections = ({ sections, articles, products }: HomePageSectionsProps) => {
  const getArticlesForSection = (slugs: string[]) => slugs.length === 0
    ? articles.slice(0, 3)
    : slugs.map((slug) => articles.find((article) => article.slug === slug)).filter(Boolean) as BlogArticle[];

  const getProductsForSection = (slugs: string[]) => slugs.length === 0
    ? products.slice(0, 3)
    : slugs.map((slug) => products.find((product) => product.slug === slug)).filter(Boolean) as Product[];

  return (
    <>
      {sections.filter((section) => section.enabled).map((section) => {
        switch (section.type) {
          case "hero":
            return (
              <section key={section.id} className="section-padding">
                <div className="container-main">
                  <div className="grid items-center gap-8 rounded-[2rem] border border-border bg-card p-6 shadow-sm lg:grid-cols-[minmax(0,1.05fr)_minmax(360px,0.95fr)] lg:p-10">
                    <ScrollReveal direction="right">
                      <div className="max-w-xl">
                        <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-accent/15 px-4 py-2 text-sm font-medium text-accent">
                          <Sparkles className="h-4 w-4" />
                          ???? ?????? ?????? ???? ???? ???
                        </div>
                        <h1 className="mb-3 font-display text-4xl font-extrabold leading-tight text-foreground sm:text-5xl">
                          {section.props.title}
                        </h1>
                        <p className="mb-2 text-lg font-medium text-accent">{section.props.subtitle}</p>
                        <p className="mb-6 max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg">
                          {section.props.description}
                        </p>
                        <Link to="/services" className="mb-4 block">
                          <div className="flex min-h-[70px] items-center overflow-hidden rounded-2xl border border-border bg-background px-5 shadow-sm transition-shadow hover:shadow-md">
                            <div className="flex-1">
                              <p className="text-sm text-muted-foreground">???? ????, ??????, ?????? ?? ????? ?????? ???? ????</p>
                              <p className="mt-1 font-display text-lg font-semibold text-foreground">?????? ??? ??? ?? PAWMATE</p>
                            </div>
                            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground">
                              <Search className="h-5 w-5" />
                            </div>
                          </div>
                        </Link>
                        <div className="flex flex-wrap gap-3">
                          <Button variant="cta" size="lg" asChild>
                            <Link to="/services">????? ???????</Link>
                          </Button>
                          <Button variant="outline" size="lg" asChild>
                            <Link to={section.props.ctaLink}>{section.props.ctaText}</Link>
                          </Button>
                        </div>
                      </div>
                    </ScrollReveal>
                    <ScrollReveal delay={0.1}>
                      <div className="overflow-hidden rounded-[1.75rem] border border-border bg-background">
                        <img src={section.props.imageUrl} alt={section.props.title} className="h-[320px] w-full object-cover sm:h-[420px]" />
                      </div>
                    </ScrollReveal>
                  </div>
                </div>
              </section>
            );
          case "blog": {
            const selectedArticles = getArticlesForSection(section.props.articleSlugs);
            if (selectedArticles.length === 0) return null;
            return (
              <section key={section.id} className="section-padding">
                <div className="container-main">
                  <ScrollReveal>
                    <div className="mb-10 text-center">
                      <h2 className="mb-2 font-display text-3xl font-bold text-foreground sm:text-4xl">{section.props.title}</h2>
                      <p className="text-muted-foreground">{section.props.subtitle}</p>
                    </div>
                  </ScrollReveal>
                  <BlogCarousel articles={selectedArticles} />
                </div>
              </section>
            );
          }
          case "shop": {
            const selectedProducts = getProductsForSection(section.props.productSlugs);
            if (selectedProducts.length === 0) return null;
            return (
              <section key={section.id} className="section-padding">
                <div className="container-main">
                  <ScrollReveal>
                    <div className="mb-6 text-center">
                      <h2 className="mb-2 font-display text-3xl font-bold text-foreground sm:text-4xl">{section.props.title}</h2>
                      <p className="text-muted-foreground">{section.props.subtitle}</p>
                    </div>
                  </ScrollReveal>
                  <ShopCarousel products={selectedProducts} />
                  <ScrollReveal>
                    <div className="mt-6 text-center">
                      <Button variant="outline" size="lg" asChild>
                        <Link to={section.props.buttonLink}>{section.props.buttonText}</Link>
                      </Button>
                    </div>
                  </ScrollReveal>
                </div>
              </section>
            );
          }
          case "services":
            return (
              <section key={section.id} className="section-padding">
                <div className="container-main">
                  <ScrollReveal>
                    <div className="rounded-[2rem] border border-border bg-background p-8 text-center shadow-sm">
                      <h2 className="mb-2 font-display text-3xl font-bold text-foreground sm:text-4xl">{section.props.title}</h2>
                      <p className="mx-auto mb-8 max-w-2xl text-muted-foreground">{section.props.subtitle}</p>
                      <Link to="/services" className="mx-auto mb-6 block max-w-2xl">
                        <div className="flex min-h-[76px] items-center overflow-hidden rounded-2xl border border-border bg-card px-5 shadow-sm transition-shadow hover:shadow-md">
                          <div className="flex-1 text-right">
                            <p className="text-sm text-muted-foreground">{section.props.placeholder}</p>
                            <p className="mt-1 font-display text-xl font-semibold text-foreground">???? ?? ??? ?????? ?????? ???</p>
                          </div>
                          <div className="mr-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground">
                            <Search className="h-5 w-5" />
                          </div>
                        </div>
                      </Link>
                      <Button variant="cta" size="lg" asChild>
                        <Link to={section.props.buttonLink}>{section.props.buttonText}</Link>
                      </Button>
                    </div>
                  </ScrollReveal>
                </div>
              </section>
            );
          case "community":
            return (
              <section key={section.id} className="section-padding">
                <div className="container-main text-center">
                  <ScrollReveal>
                    <div className="rounded-2xl border border-border bg-card p-8 shadow-sm sm:p-12">
                      <p className="mb-4 font-display text-2xl font-bold text-foreground sm:text-3xl">{section.props.title}</p>
                      <p className="mx-auto max-w-lg text-muted-foreground">{section.props.subtitle}</p>
                    </div>
                  </ScrollReveal>
                </div>
              </section>
            );
          case "ad":
            return (
              <section key={section.id} className="section-padding">
                <div className="container-main text-center">
                  <ScrollReveal>
                    <div className="rounded-xl border-2 border-dashed border-border p-8">
                      <p className="font-display font-medium text-muted-foreground">{section.props.title}</p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        <Link to={section.props.linkHref} className="text-accent hover:underline">{section.props.linkText}</Link>{" "}
                        {section.props.description}
                      </p>
                    </div>
                  </ScrollReveal>
                </div>
              </section>
            );
          default:
            return null;
        }
      })}
    </>
  );
};
