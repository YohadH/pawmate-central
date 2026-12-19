import { Link } from "react-router-dom";
import { useCallback, useEffect, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { AlertTriangle, ArrowLeft, Check, MapPin, PawPrint, Search, Sparkles } from "lucide-react";

import ScrollReveal from "@/components/ScrollReveal";
import ProductCard from "@/components/ProductCard";
import BlogCard from "@/components/BlogCard";
import { Button } from "@/components/ui/button";
import type { Product } from "@/data/products";
import type { BlogArticle } from "@/data/blogArticles";
import type {
  CategoriesSectionProps,
  HeroSectionProps,
  HomePageSection,
  HowItWorksSectionProps,
  MatchTrustSectionProps,
} from "@/lib/homePageBuilder";
import { serviceCategoryCards } from "@/lib/serviceCategoryCards";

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
      <button onClick={() => emblaApi?.scrollNext()} disabled={!canScrollNext} className="absolute top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-all hover:bg-primary/85 disabled:cursor-not-allowed disabled:opacity-30 -right-3 sm:-right-6" aria-label="הבא">
        <PawPrint className="h-4 w-4 rotate-[30deg]" />
      </button>
      <button onClick={() => emblaApi?.scrollPrev()} disabled={!canScrollPrev} className="absolute top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-all hover:bg-primary/85 disabled:cursor-not-allowed disabled:opacity-30 -left-3 sm:-left-6" aria-label="הקודם">
        <PawPrint className="h-4 w-4 -scale-x-100 -rotate-[30deg]" />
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
      <div className="overflow-hidden" ref={emblaRef}>
        <div className="flex gap-4">
          {products.map((product) => (
            <div key={product.slug} className="min-w-0 flex-[0_0_100%] md:flex-[0_0_50%] xl:flex-[0_0_33.333%]">
              <ProductCard {...product} />
            </div>
          ))}
        </div>
      </div>
      <button onClick={() => emblaApi?.scrollNext()} disabled={!canScrollNext} className="absolute top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-all hover:bg-primary/85 disabled:cursor-not-allowed disabled:opacity-30 -right-4 sm:-right-5" aria-label="הבא">
        <PawPrint className="h-4 w-4 rotate-[30deg]" />
      </button>
      <button onClick={() => emblaApi?.scrollPrev()} disabled={!canScrollPrev} className="absolute top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-all hover:bg-primary/85 disabled:cursor-not-allowed disabled:opacity-30 -left-4 sm:-left-5" aria-label="הקודם">
        <PawPrint className="h-4 w-4 -scale-x-100 -rotate-[30deg]" />
      </button>
    </div>
  );
};

interface HomePageSectionsProps {
  sections: HomePageSection[];
  articles: BlogArticle[];
  products: Product[];
}

const MATCH_PATH = "/dog-profile";

const SectionHeader = ({ eyebrow, title, subtitle, center = false }: { eyebrow?: string; title: string; subtitle?: string; center?: boolean }) => (
  <div className={center ? "mx-auto mb-10 max-w-2xl text-center" : "mb-10 max-w-2xl"}>
    {eyebrow && (
      <p className="eyebrow mb-3">
        <PawPrint className="h-4 w-4" aria-hidden="true" />
        {eyebrow}
      </p>
    )}
    <h2 className="section-title">{title}</h2>
    {subtitle && <p className={`section-lead ${center ? "mx-auto" : ""}`}>{subtitle}</p>}
  </div>
);

/** Illustrative "why this match" chip on the hero photo — labelled as an example. */
const HeroMatchChip = () => (
  <div className="w-[min(18rem,calc(100vw-4rem))] rounded-2xl border border-border bg-card/95 p-4 text-right shadow-lift backdrop-blur">
    <div className="mb-2 flex items-center justify-between gap-3">
      <span className="text-xs font-medium text-muted-foreground">דוגמה להתאמה</span>
      <span dir="ltr" className="rounded-full bg-accent px-2.5 py-0.5 font-brand text-sm font-bold text-accent-foreground">
        92<span className="text-[10px] font-semibold opacity-80">/100</span>
      </span>
    </div>
    <p className="mb-2 font-display text-sm font-semibold text-foreground">למה זה מתאים?</p>
    <ul className="space-y-1.5 text-[13px] leading-5 text-foreground">
      <li className="flex items-start gap-2"><Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-leaf" aria-hidden="true" />עובדת עם כלבים שחוששים מרעשים</li>
      <li className="flex items-start gap-2"><Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-leaf" aria-hidden="true" />מקבלת כלבים גדולים</li>
    </ul>
  </div>
);

const HeroSection = ({ props }: { props: HeroSectionProps }) => {
  const headline = props.headline?.trim() || props.title;
  const matchCta = props.matchCtaText?.trim() || "התחילו את שאלון ההתאמה";
  return (
    <section className="relative overflow-hidden px-4 pb-14 pt-8 sm:px-6 sm:pt-12 lg:px-8 lg:pb-20 lg:pt-16">
      <div className="container-main grid items-center gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-14">
        <ScrollReveal>
          <div className="max-w-xl">
            {props.subtitle && (
              <p className="eyebrow mb-4 rounded-full bg-leaf-soft px-3 py-1.5">
                <PawPrint className="h-4 w-4" aria-hidden="true" />
                {props.subtitle}
              </p>
            )}
            <h1 className="font-display text-[2.15rem] font-bold leading-[1.15] text-foreground sm:text-5xl lg:text-[3.4rem]">
              {headline}
            </h1>
            {props.description && (
              <p className="mt-5 text-lg leading-8 text-muted-foreground sm:text-xl sm:leading-9">{props.description}</p>
            )}
            <div className="mt-8 flex flex-col items-stretch gap-4 sm:flex-row sm:items-center">
              <Button variant="cta" size="xl" asChild>
                <Link to={MATCH_PATH}>
                  {matchCta}
                  <ArrowLeft className="!size-5" aria-hidden="true" />
                </Link>
              </Button>
              {props.ctaText && props.ctaLink && (
                <Link
                  to={props.ctaLink}
                  className="text-center text-sm font-semibold text-primary underline decoration-primary/30 underline-offset-4 hover:decoration-primary sm:text-right"
                >
                  {props.ctaText}
                </Link>
              )}
            </div>
            <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
              <li className="inline-flex items-center gap-1.5"><Check className="h-4 w-4 text-leaf" aria-hidden="true" />4 שלבים קצרים</li>
              <li className="inline-flex items-center gap-1.5"><Check className="h-4 w-4 text-leaf" aria-hidden="true" />בלי הרשמה</li>
              <li className="inline-flex items-center gap-1.5"><Check className="h-4 w-4 text-leaf" aria-hidden="true" />קשר ישיר ב-WhatsApp</li>
            </ul>
          </div>
        </ScrollReveal>

        <ScrollReveal delay={0.08}>
          <div className="relative mx-auto w-full max-w-md lg:max-w-none">
            <div className="absolute -inset-3 -z-10 rotate-[-3deg] rounded-[2.75rem] bg-leaf-soft" aria-hidden="true" />
            <div className="overflow-hidden rounded-[2.5rem] border border-border bg-secondary shadow-lift">
              {props.imageUrl ? (
                <img src={props.imageUrl} alt="" className="aspect-[4/3.4] w-full object-cover sm:aspect-[4/3.6]" />
              ) : (
                <div className="flex aspect-[4/3.4] items-center justify-center bg-secondary">
                  <PawPrint className="h-24 w-24 text-leaf/50" aria-hidden="true" />
                </div>
              )}
            </div>
            <div className="absolute -bottom-6 left-3 sm:-left-6 sm:bottom-8">
              <HeroMatchChip />
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
};

const HowItWorksSection = ({ props }: { props: HowItWorksSectionProps }) => (
  <section className="section-padding">
    <div className="container-main">
      <ScrollReveal>
        <SectionHeader eyebrow="3 צעדים" title={props.title} subtitle={props.subtitle} />
      </ScrollReveal>
      <ol className="grid gap-4 md:grid-cols-3 md:gap-6">
        {props.steps.map((step, index) => (
          <li key={`${step.title}-${index}`}>
            <ScrollReveal delay={index * 0.06}>
              <div className="surface-card flex h-full gap-4 p-5 sm:p-7 md:block">
                <span
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary font-brand text-lg font-bold text-primary-foreground md:mb-5"
                  aria-hidden="true"
                >
                  {index + 1}
                </span>
                <div>
                  <h3 className="font-display text-xl font-semibold text-foreground">{step.title}</h3>
                  <p className="mt-1.5 text-base leading-7 text-muted-foreground md:mt-2">{step.text}</p>
                </div>
              </div>
            </ScrollReveal>
          </li>
        ))}
      </ol>
      {props.buttonText && (
        <div className="mt-8">
          <Button variant="cta" size="lg" asChild>
            <Link to={MATCH_PATH}>
              {props.buttonText}
              <ArrowLeft aria-hidden="true" />
            </Link>
          </Button>
        </div>
      )}
    </div>
  </section>
);

const CategoriesSection = ({ props }: { props: CategoriesSectionProps }) => (
  <section className="section-padding bg-secondary/60">
    <div className="container-main">
      <ScrollReveal>
        <SectionHeader eyebrow="שירותים" title={props.title} subtitle={props.subtitle} />
      </ScrollReveal>
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {serviceCategoryCards.map((category) => {
          const Icon = category.icon;
          return (
            <li key={category.slug}>
              <Link
                to={`${MATCH_PATH}?category=${encodeURIComponent(category.slug)}`}
                className="group flex h-full min-h-[8.5rem] flex-col rounded-3xl border border-border bg-card p-4 shadow-soft transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-leaf/50 hover:shadow-lift sm:p-5"
              >
                <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-leaf-soft text-leaf-text transition-colors group-hover:bg-accent">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="font-display text-base font-semibold leading-snug text-foreground sm:text-lg">{category.name}</span>
                <span className="mt-1 hidden text-sm leading-6 text-muted-foreground sm:block">{category.description}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  </section>
);

const MatchTrustSection = ({ props }: { props: MatchTrustSectionProps }) => (
  <section className="section-padding">
    <div className="container-main">
      <ScrollReveal>
        <SectionHeader eyebrow="אמון" title={props.title} subtitle={props.subtitle} />
      </ScrollReveal>
      <div className="grid gap-6 lg:grid-cols-2">
        <ScrollReveal>
          <article className="surface-card h-full p-6 sm:p-8" aria-label="דוגמה לכרטיס התאמה">
            <p className="mb-4 inline-flex rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-muted-foreground">
              דוגמה · כלב גדול, סלקטיבי עם כלבים, חושש מרעשים
            </p>
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <p className="font-display text-xl font-bold text-foreground">מאלפת לכלבים רגישים</p>
                <p className="mt-1 inline-flex items-center gap-1 text-sm text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  פועלת באזור שלכם
                </p>
              </div>
              <div className="text-center">
                <span className="block rounded-2xl bg-accent px-3 py-1.5 font-brand text-xl font-bold text-accent-foreground">88</span>
                <span className="mt-1 block text-[11px] font-medium text-muted-foreground">התאמה גבוהה</span>
              </div>
            </div>
            <div className="rounded-2xl bg-leaf-soft p-4">
              <p className="mb-2 flex items-center gap-2 font-display text-sm font-semibold text-leaf-text">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                למה זה מתאים?
              </p>
              <ul className="space-y-2 text-sm leading-6 text-foreground">
                <li className="flex items-start gap-2"><Check className="mt-1 h-4 w-4 shrink-0 text-leaf" aria-hidden="true" />ניסיון עם כלבים חרדתיים — עבודה בקצב של הכלב</li>
                <li className="flex items-start gap-2"><Check className="mt-1 h-4 w-4 shrink-0 text-leaf" aria-hidden="true" />מקבלת כלבים גדולים</li>
                <li className="flex items-start gap-2"><Check className="mt-1 h-4 w-4 shrink-0 text-leaf" aria-hidden="true" />שיעורים בבית — בלי מפגש עם כלבים זרים</li>
              </ul>
            </div>
            <div className="mt-3 flex items-start gap-2 rounded-2xl border border-warning-border bg-warning p-4 text-sm leading-6 text-warning-foreground">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>כדאי לדעת: לא עובדת עם כלבים שתוקפים אנשים.</span>
            </div>
          </article>
        </ScrollReveal>

        <ScrollReveal delay={0.06}>
          <article className="flex h-full flex-col overflow-hidden rounded-3xl bg-primary text-primary-foreground shadow-lift">
            {props.storyImageUrl ? (
              <img src={props.storyImageUrl} alt="" className="aspect-[16/9] w-full object-cover" />
            ) : null}
            <div className="flex flex-1 flex-col p-6 sm:p-8">
              <PawPrint className="mb-4 h-8 w-8 text-leaf-soft" aria-hidden="true" />
              <h3 className="font-display text-2xl font-bold">{props.storyTitle}</h3>
              <p className="mt-3 flex-1 text-base leading-8 text-primary-foreground/90">{props.storyText}</p>
              {props.storyLinkText && props.storyLinkHref && (
                <Link
                  to={props.storyLinkHref}
                  className="mt-6 inline-flex w-fit items-center gap-2 rounded-xl bg-primary-foreground px-5 py-3 text-sm font-semibold text-primary transition-colors hover:bg-secondary"
                >
                  {props.storyLinkText}
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                </Link>
              )}
            </div>
          </article>
        </ScrollReveal>
      </div>
    </div>
  </section>
);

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
            return <HeroSection key={section.id} props={section.props} />;
          case "how_it_works":
            return <HowItWorksSection key={section.id} props={section.props} />;
          case "categories":
            return <CategoriesSection key={section.id} props={section.props} />;
          case "match_trust":
            return <MatchTrustSection key={section.id} props={section.props} />;
          case "blog": {
            const selectedArticles = getArticlesForSection(section.props.articleSlugs);
            if (selectedArticles.length === 0) return null;
            return (
              <section key={section.id} className="section-padding">
                <div className="container-main">
                  <ScrollReveal>
                    <SectionHeader eyebrow="מהבלוג" title={section.props.title} subtitle={section.props.subtitle} />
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
                    <SectionHeader eyebrow="נבחר בקפידה" title={section.props.title} subtitle={section.props.subtitle} />
                  </ScrollReveal>
                  <ShopCarousel products={selectedProducts} />
                  <ScrollReveal>
                    <div className="mt-8">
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
                    <div className="grid items-center gap-6 rounded-3xl border border-border bg-card p-6 shadow-soft sm:p-8 lg:grid-cols-[1fr_minmax(0,28rem)] lg:p-10">
                      <div>
                        <h2 className="section-title">{section.props.title}</h2>
                        <p className="section-lead">{section.props.subtitle}</p>
                      </div>
                      <div className="space-y-3">
                        <Link
                          to="/services"
                          className="flex min-h-[64px] items-center gap-3 rounded-2xl border border-input bg-background px-4 transition-colors hover:border-primary"
                        >
                          <Search className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                          <span className="flex-1 text-right">
                            <span className="block text-sm text-muted-foreground">{section.props.placeholder}</span>
                            <span className="block font-display text-base font-semibold text-foreground">לחיפוש חופשי בכל נותני השירות</span>
                          </span>
                        </Link>
                        <Button variant="outline" size="lg" className="w-full" asChild>
                          <Link to={section.props.buttonLink}>{section.props.buttonText}</Link>
                        </Button>
                      </div>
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
                    <div className="rounded-3xl bg-leaf-soft px-6 py-10 sm:px-12 sm:py-14">
                      <PawPrint className="mx-auto mb-4 h-8 w-8 text-leaf" aria-hidden="true" />
                      <p className="mx-auto max-w-2xl font-display text-2xl font-bold text-foreground sm:text-3xl">{section.props.title}</p>
                      <p className="mx-auto mt-3 max-w-lg text-base leading-7 text-muted-foreground">{section.props.subtitle}</p>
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
                    <div className="rounded-3xl border border-dashed border-input p-6 sm:p-8">
                      <p className="font-display font-semibold text-foreground">{section.props.title}</p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        <Link to={section.props.linkHref} className="font-semibold text-primary underline underline-offset-4">{section.props.linkText}</Link>{" "}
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
