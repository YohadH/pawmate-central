import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Code2, Columns2, Image as ImageIcon, Mail, MousePointer2, Newspaper, Package2, PanelTop, Pilcrow, Sparkles, Type } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import ProductCard from "@/components/ProductCard";
import BlogCard from "@/components/BlogCard";
import SmartImage from "@/components/ui/smart-image";
import { getProducts } from "@/lib/cmsData";
import { getArticles } from "@/lib/cmsData";
import type { Product } from "@/data/products";
import type { BlogArticle } from "@/data/blogArticles";
import type { GenericBlock } from "@/lib/universalBlocks";

function alignClass(align: "left" | "center" | "right"): string {
  if (align === "left") return "text-left items-start";
  if (align === "right") return "text-right items-end";
  return "text-center items-center";
}

function radiusClass(radius: GenericBlock["ui"]["borderRadius"]): string {
  switch (radius) {
    case "none":
      return "rounded-none";
    case "sm":
      return "rounded-sm";
    case "md":
      return "rounded-md";
    case "lg":
      return "rounded-lg";
    case "xl":
      return "rounded-xl";
    case "3xl":
      return "rounded-[2rem]";
    default:
      return "rounded-2xl";
  }
}

function blockHeightClass(height: GenericBlock["ui"]["heightPreset"], fallback: string): string {
  switch (height) {
    case "sm":
      return "h-[220px]";
    case "md":
      return "h-[320px]";
    case "lg":
      return "h-[420px]";
    case "xl":
      return "h-[520px]";
    case "full":
      return "min-h-screen";
    default:
      return fallback;
  }
}

function BuilderBadge({
  visible,
  icon,
  label,
}: {
  visible: boolean;
  icon: React.ReactNode;
  label: string;
}) {
  if (!visible) return null;

  return (
    <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/12 px-3 py-1 text-sm font-medium backdrop-blur-sm">
      {icon}
      {label}
    </div>
  );
}

function EmbedCodePreview({ code }: { code: string }) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    container.innerHTML = code || "";

    const scripts = Array.from(container.querySelectorAll("script"));
    scripts.forEach((script) => {
      const replacement = document.createElement("script");
      Array.from(script.attributes).forEach((attribute) => replacement.setAttribute(attribute.name, attribute.value));
      replacement.text = script.text;
      script.parentNode?.replaceChild(replacement, script);
    });
  }, [code]);

  return <div ref={containerRef} className="w-full overflow-x-auto" />;
}

export function GenericBlocksRenderer({ blocks }: { blocks: GenericBlock[] }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [articles, setArticles] = useState<BlogArticle[]>([]);
  const [contactForm, setContactForm] = useState({
    name: "",
    business: "",
    phone: "",
    email: "",
    serviceType: "",
    message: "",
  });

  useEffect(() => {
    void getProducts().then(setProducts);
    void getArticles().then(setArticles);
  }, []);

  return (
    <>
      {blocks.filter((block) => block.enabled).map((block) => {
        const blockRadius = radiusClass(block.ui.borderRadius);

        if (block.type === "hero_banner") {
          const heightClass =
            block.props.heightPreset === "small"
              ? "min-h-[42vh]"
              : block.props.heightPreset === "full"
                ? "min-h-[100vh]"
                : "min-h-[70vh]";
          const positionClass =
            block.props.textPosition === "center"
              ? "justify-center"
              : block.props.textPosition === "right"
                ? "justify-end"
                : "justify-start";
          const contentClass =
            block.props.textPosition === "center"
              ? "mx-auto text-center items-center"
              : block.props.textPosition === "right"
                ? "ml-auto text-right items-end"
                : "text-left items-start";

          return (
            <section key={block.id} className="relative overflow-hidden">
              <div className="absolute inset-0">
                {block.props.imageUrl ? (
                  <SmartImage
                    src={block.props.imageUrl}
                    alt={block.props.imageAlt || block.props.title}
                    wrapperClassName="h-full w-full"
                  />
                ) : (
                  <div className="h-full w-full bg-gradient-to-br from-accent/40 via-accent/20 to-foreground/20" />
                )}
                <div className={`absolute inset-0 ${
                  block.props.textPosition === "center"
                    ? "bg-foreground/55"
                    : block.props.textPosition === "right"
                      ? "bg-gradient-to-r from-foreground/70 via-foreground/45 to-transparent"
                      : "bg-gradient-to-l from-foreground/70 via-foreground/45 to-transparent"
                }`} />
              </div>
              <div className={`relative container-main section-padding flex items-center ${heightClass} ${positionClass}`}>
                <div className={`flex max-w-lg flex-col text-primary-foreground ${contentClass}`}>
                  <BuilderBadge visible={block.ui.showBlockLabel} icon={<Sparkles className="h-4 w-4" />} label="Hero Banner" />
                  <h1 className="mb-4 font-display text-4xl font-extrabold leading-tight drop-shadow-lg sm:text-5xl lg:text-6xl">
                    {block.props.title}
                  </h1>
                  <p className="mb-2 font-display text-xl font-medium drop-shadow-md sm:text-2xl">
                    {block.props.subtitle}
                  </p>
                  <p
                    className="mb-8 whitespace-pre-wrap text-base leading-relaxed opacity-90 sm:text-lg"
                    style={{ direction: "rtl" }}
                  >
                    {block.props.description}
                  </p>
                  {block.props.buttonText ? (
                    <Button variant="cta" size="lg" asChild>
                      <Link to={block.props.buttonLink || "/"}>
                        <MousePointer2 className="h-4 w-4" />
                        {block.props.buttonText}
                      </Link>
                    </Button>
                  ) : null}
                </div>
              </div>
            </section>
          );
        }

        if (block.type === "headline") {
          return (
            <section key={block.id} className={`container-main flex flex-col ${alignClass(block.props.align)} py-6`}>
              <div className="flex items-center gap-2 text-accent">
                <Type className="h-4 w-4" />
                <h2 className="font-display text-3xl font-bold text-foreground sm:text-4xl">{block.props.text}</h2>
              </div>
            </section>
          );
        }

        if (block.type === "subheadline") {
          return (
            <section key={block.id} className={`container-main flex flex-col ${alignClass(block.props.align)} py-4`}>
              <p className="max-w-3xl font-display text-lg font-medium text-muted-foreground">{block.props.text}</p>
            </section>
          );
        }

        if (block.type === "rich_text") {
          return (
            <section key={block.id} className={`container-main flex flex-col ${alignClass(block.props.align)} py-4`}>
              <div className="flex items-center gap-2 text-accent">
                <Pilcrow className="h-4 w-4" />
                <p className="max-w-3xl whitespace-pre-wrap leading-relaxed text-muted-foreground">{block.props.text}</p>
              </div>
            </section>
          );
        }

        if (block.type === "image") {
          const imageHeightClass = blockHeightClass(block.ui.heightPreset, "min-h-[320px]");

          return (
            <section key={block.id} className="container-main py-6">
              <div className={`overflow-hidden border border-border bg-card shadow-sm ${blockRadius}`}>
                {block.props.imageUrl ? (
                  <SmartImage
                    src={block.props.imageUrl}
                    alt={block.props.alt || "Builder image"}
                    wrapperClassName={`w-full ${imageHeightClass}`}
                  />
                ) : (
                  <div className={`flex items-center justify-center gap-2 bg-muted/40 text-muted-foreground ${imageHeightClass}`}>
                    <ImageIcon className="h-5 w-5" />
                    No image selected
                  </div>
                )}
              </div>
              {block.props.caption ? <p className="mt-3 text-center text-sm text-muted-foreground">{block.props.caption}</p> : null}
            </section>
          );
        }

        if (block.type === "button") {
          return (
            <section key={block.id} className={`container-main flex flex-col ${alignClass(block.props.align)} py-4`}>
              <Button variant={block.props.variant} asChild>
                <Link to={block.props.href || "/"}>
                  <MousePointer2 className="h-4 w-4" />
                  {block.props.text}
                </Link>
              </Button>
            </section>
          );
        }

        if (block.type === "featured_articles") {
          const selectedArticles = block.props.articleSlugs.length > 0
            ? articles.filter((article) => block.props.articleSlugs.includes(article.slug))
            : articles.slice(0, 3);

          if (selectedArticles.length === 0) return null;

          return (
            <section key={block.id} className="container-main py-8">
              <div className={`border border-border bg-card p-6 shadow-sm sm:p-8 ${blockRadius}`}>
                <div className="mb-6 text-center">
                  <div className="mx-auto">
                    <BuilderBadge visible={block.ui.showBlockLabel} icon={<Newspaper className="h-4 w-4" />} label="Featured Articles" />
                  </div>
                  <h2 className="font-display text-2xl font-bold text-foreground sm:text-3xl">{block.props.title}</h2>
                  <p className="mx-auto mt-2 max-w-2xl text-muted-foreground">{block.props.subtitle}</p>
                </div>
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                  {selectedArticles.map((article) => (
                    <BlogCard key={`${block.id}-${article.slug}`} {...article} />
                  ))}
                </div>
                {block.props.buttonText ? (
                  <div className="mt-6 flex justify-center">
                    <Button variant="outline" asChild>
                      <Link to={block.props.buttonLink || "/blog"}>
                        <MousePointer2 className="h-4 w-4" />
                        {block.props.buttonText}
                      </Link>
                    </Button>
                  </div>
                ) : null}
              </div>
            </section>
          );
        }

        if (block.type === "split_layout") {
          const splitHeightClass = blockHeightClass(block.ui.heightPreset, "min-h-[360px]");
          const imageMarkup = (
            <div className={`overflow-hidden border border-border bg-card shadow-sm ${blockRadius}`}>
              {block.props.imageUrl ? (
                <SmartImage
                  src={block.props.imageUrl}
                  alt={block.props.imageAlt || block.props.title}
                  wrapperClassName={`h-full w-full ${splitHeightClass}`}
                />
              ) : (
                <div className={`flex items-center justify-center gap-2 bg-muted/40 text-muted-foreground ${splitHeightClass}`}>
                  <ImageIcon className="h-5 w-5" />
                  No image selected
                </div>
              )}
            </div>
          );

          const contentMarkup = (
            <div className={`flex h-full flex-col justify-center overflow-hidden border border-border bg-card p-6 shadow-sm sm:p-8 ${blockRadius} ${splitHeightClass}`}>
              <BuilderBadge visible={block.ui.showBlockLabel} icon={<Columns2 className="h-4 w-4" />} label="Split Layout" />
              <h2 className="font-display text-2xl font-bold text-foreground sm:text-3xl">{block.props.title}</h2>
              <p className="mt-3 whitespace-pre-wrap leading-relaxed text-muted-foreground">{block.props.text}</p>
              {block.props.buttonText ? (
                <div className="mt-6">
                  <Button variant="cta" asChild>
                    <Link to={block.props.buttonLink || "/"}>
                      <MousePointer2 className="h-4 w-4" />
                      {block.props.buttonText}
                    </Link>
                  </Button>
                </div>
              ) : null}
            </div>
          );

          return (
            <section key={block.id} className="container-main py-8">
              <div className="grid items-stretch gap-6 lg:grid-cols-2">
                {block.props.imageSide === "right" ? (
                  <>
                    {contentMarkup}
                    {imageMarkup}
                  </>
                ) : (
                  <>
                    {imageMarkup}
                    {contentMarkup}
                  </>
                )}
              </div>
            </section>
          );
        }

        if (block.type === "icon_cards") {
          return (
            <section key={block.id} className="container-main py-8">
              <div className="text-center">
                <h2 className="font-display text-2xl font-bold text-foreground sm:text-3xl">{block.props.title}</h2>
                {block.props.subtitle ? <p className="mx-auto mt-2 max-w-2xl text-muted-foreground">{block.props.subtitle}</p> : null}
              </div>
              <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                {block.props.cards.map((card, index) => (
                  <div key={`${block.id}-${card.title}-${index}`} className={`border border-border bg-card p-6 text-center shadow-sm ${blockRadius}`}>
                    <div className="mb-3 text-4xl">{card.emoji}</div>
                    <h3 className="font-display text-lg font-semibold text-foreground">{card.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{card.text}</p>
                  </div>
                ))}
              </div>
            </section>
          );
        }

        if (block.type === "contact_form") {
          return (
            <section key={block.id} className="container-main py-8">
              <div className={`mx-auto max-w-2xl border border-border bg-card p-6 shadow-sm sm:p-8 ${blockRadius}`}>
                <div className="mb-6 text-center">
                  <div className="mx-auto">
                    <BuilderBadge visible={block.ui.showBlockLabel} icon={<Mail className="h-4 w-4" />} label="Contact Form" />
                  </div>
                  <h2 className="font-display text-2xl font-bold text-foreground">{block.props.title}</h2>
                  <p className="mt-2 text-sm text-muted-foreground">{block.props.subtitle}</p>
                </div>
                <form
                  className="space-y-5"
                  onSubmit={(event) => {
                    event.preventDefault();
                    toast.success("ההודעה נשלחה בהצלחה");
                    setContactForm({ name: "", business: "", phone: "", email: "", serviceType: "", message: "" });
                  }}
                >
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <input className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm text-foreground outline-none" placeholder="שם מלא" required value={contactForm.name} onChange={(event) => setContactForm((current) => ({ ...current, name: event.target.value }))} />
                    <input className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm text-foreground outline-none" placeholder="עסק / חברה" value={contactForm.business} onChange={(event) => setContactForm((current) => ({ ...current, business: event.target.value }))} />
                  </div>
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <input className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm text-foreground outline-none" placeholder="טלפון" required value={contactForm.phone} onChange={(event) => setContactForm((current) => ({ ...current, phone: event.target.value }))} />
                    <input className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm text-foreground outline-none" type="email" placeholder="אימייל" required value={contactForm.email} onChange={(event) => setContactForm((current) => ({ ...current, email: event.target.value }))} />
                  </div>
                  <select className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm text-foreground outline-none" value={contactForm.serviceType} onChange={(event) => setContactForm((current) => ({ ...current, serviceType: event.target.value }))}>
                    <option value="">בחרו סוג</option>
                    <option value="service-provider">נותן שירות</option>
                    <option value="advertiser">מפרסם</option>
                    <option value="other">אחר</option>
                  </select>
                  <textarea className="min-h-[140px] w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm text-foreground outline-none" placeholder="הודעה" required value={contactForm.message} onChange={(event) => setContactForm((current) => ({ ...current, message: event.target.value }))} />
                  <Button type="submit" variant="cta" className="w-full">
                    {block.props.buttonText}
                  </Button>
                </form>
              </div>
            </section>
          );
        }

        if (block.type === "custom_product_ads") {
          const selectedProducts = block.props.productSlugs.length > 0
            ? products.filter((product) => block.props.productSlugs.includes(product.slug))
            : products.slice(0, 3);

          return (
            <section key={block.id} className="container-main py-8">
              <div className={`border border-accent/20 bg-gradient-to-br from-card via-secondary/20 to-card p-6 shadow-sm sm:p-8 ${blockRadius}`}>
                <div className="mb-6 flex flex-col gap-3 text-center">
                  <div className="mx-auto">
                    <BuilderBadge visible={block.ui.showBlockLabel} icon={<Package2 className="h-4 w-4" />} label="Custom Product Ads" />
                  </div>
                  <h2 className="font-display text-2xl font-bold text-foreground sm:text-3xl">{block.props.title}</h2>
                  <p className="mx-auto max-w-2xl text-muted-foreground">{block.props.subtitle}</p>
                </div>

                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                  {selectedProducts.map((product) => (
                    <ProductCard
                      key={`${block.id}-${product.slug}`}
                      image={product.image}
                      title={product.title}
                      description={product.description}
                      price={product.price}
                      slug={product.slug}
                    />
                  ))}
                </div>

                {block.props.buttonText ? (
                  <div className="mt-6 flex justify-center">
                    <Button variant="cta" asChild>
                      <Link to={block.props.buttonLink || "/shop"}>
                        <MousePointer2 className="h-4 w-4" />
                        {block.props.buttonText}
                      </Link>
                    </Button>
                  </div>
                ) : null}
              </div>
            </section>
          );
        }

        if (block.type === "embed_code") {
          return (
            <section key={block.id} className="container-main py-8">
              <div className={`border border-border bg-card p-6 shadow-sm ${blockRadius}`}>
                <div className="mb-4 flex items-start gap-3">
                  <div className="rounded-full bg-accent/10 p-2 text-accent">
                    <PanelTop className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="font-display text-xl font-semibold text-foreground">{block.props.title}</h2>
                    {block.props.description ? <p className="text-sm text-muted-foreground">{block.props.description}</p> : null}
                  </div>
                </div>
                <EmbedCodePreview code={block.props.embedCode} />
              </div>
            </section>
          );
        }

        if (block.type === "spacer") {
          const sizeClass = block.props.size === "sm" ? "h-6" : block.props.size === "lg" ? "h-20" : "h-12";
          return <div key={block.id} className={sizeClass} aria-hidden="true" />;
        }

        return (
          <section key={block.id} className="container-main py-2">
            <div className="rounded-xl border border-dashed border-border bg-card/50 p-4">
              <div className="mb-2 flex items-center gap-2 text-sm font-medium text-foreground">
                <Code2 className="h-4 w-4" />
                Custom CSS
              </div>
              <style>{block.props.css}</style>
              <pre className="overflow-x-auto whitespace-pre-wrap text-xs text-muted-foreground">{block.props.css}</pre>
            </div>
          </section>
        );
      })}
    </>
  );
}
