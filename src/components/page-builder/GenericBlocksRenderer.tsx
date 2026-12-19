import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { Link, useNavigate } from "react-router-dom";
import useEmblaCarousel from "embla-carousel-react";
import { Code2, Columns2, Image as ImageIcon, Mail, Newspaper, Package2, PanelTop, PawPrint, Search, Sparkles } from "lucide-react";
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

function responsiveFontSizeStyle(mobile: number, desktop: number): CSSProperties {
  return {
    fontSize: `clamp(${mobile}px, calc(${mobile}px + (${desktop} - ${mobile}) * ((100vw - 390px) / 1050)), ${desktop}px)`,
  };
}

function blockSectionStyle(ui: GenericBlock["ui"]): CSSProperties {
  return {
    marginTop: ui.marginTop || undefined,
    marginRight: ui.marginRight || undefined,
    marginBottom: ui.marginBottom || undefined,
    marginLeft: ui.marginLeft || undefined,
  };
}

function blockSurfaceStyle(ui: GenericBlock["ui"]): CSSProperties {
  return {
    color: ui.textColor || undefined,
    backgroundColor: ui.backgroundColor || undefined,
    minHeight: ui.generalHeight > 0 ? `${ui.generalHeight}px` : undefined,
  };
}

function blockImageStyle(ui: GenericBlock["ui"]): CSSProperties {
  return {
    minHeight: ui.imageHeight > 0 ? `${ui.imageHeight}px` : undefined,
    height: ui.imageHeight > 0 ? `${ui.imageHeight}px` : undefined,
  };
}

function textBlockClass(align: "left" | "center" | "right"): string {
  if (align === "left") return "mr-auto text-left";
  if (align === "right") return "ml-auto text-right";
  return "mx-auto text-center";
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

function blockPaddingClass(padding: GenericBlock["ui"]["padding"]): string {
  switch (padding) {
    case "sm":
      return "p-3 sm:p-4";
    case "md":
      return "p-5 sm:p-6";
    case "lg":
      return "p-6 sm:p-8";
    case "xl":
      return "p-8 sm:p-10";
    default:
      return "p-[5px]";
  }
}

function heroJustifyClass(position: GenericBlock extends infer T ? T extends { type: "hero_banner"; props: { textPosition: infer P } } ? P : never : never): string {
  if (position === "top_left" || position === "center_left" || position === "bottom_left") return "justify-start";
  if (position === "top_right" || position === "center_right" || position === "bottom_right") return "justify-end";
  return "justify-center";
}

function heroItemsClass(position: GenericBlock extends infer T ? T extends { type: "hero_banner"; props: { textPosition: infer P } } ? P : never : never): string {
  if (position === "top_left" || position === "top_center" || position === "top_right") return "items-start";
  if (position === "bottom_left" || position === "bottom_center" || position === "bottom_right") return "items-end";
  return "items-center";
}

function heroContentClass(position: GenericBlock extends infer T ? T extends { type: "hero_banner"; props: { textPosition: infer P } } ? P : never : never): string {
  if (position === "top_center" || position === "center" || position === "bottom_center") {
    return "w-full max-w-lg text-center items-center";
  }
  if (position === "top_right" || position === "center_right" || position === "bottom_right") {
    return "w-[calc(100%-0.5rem)] max-w-full sm:w-full sm:max-w-lg text-right items-end";
  }
  return "w-[calc(100%-0.5rem)] max-w-full sm:w-full sm:max-w-lg text-left items-start";
}

function heroTextAlignClass(align: "left" | "center" | "right"): string {
  if (align === "center") return "text-center";
  if (align === "right") return "text-right";
  return "text-left";
}

function heroImagePosition(x: "left" | "center" | "right", y: "top" | "center" | "bottom"): string {
  const xPos = x === "left" ? "left" : x === "right" ? "right" : "center";
  const yPos = y === "top" ? "top" : y === "bottom" ? "bottom" : "center";
  return `${xPos} ${yPos}`;
}

function heroTitleSizeClass(size: "sm" | "md" | "lg" | "xl"): string {
  switch (size) {
    case "sm":
      return "text-4xl sm:text-5xl lg:text-6xl";
    case "md":
      return "text-4xl sm:text-5xl lg:text-7xl";
    case "xl":
      return "text-4xl sm:text-6xl lg:text-7xl xl:text-8xl";
    default:
      return "text-4xl sm:text-5xl lg:text-6xl xl:text-7xl";
  }
}

function heroSubtitleSizeClass(size: "sm" | "md" | "lg" | "xl"): string {
  switch (size) {
    case "sm":
      return "text-lg sm:text-xl lg:text-2xl";
    case "md":
      return "text-xl sm:text-2xl lg:text-3xl";
    case "xl":
      return "text-xl sm:text-2xl lg:text-3xl xl:text-4xl";
    default:
      return "text-xl sm:text-2xl lg:text-[2rem]";
  }
}

function heroDescriptionSizeClass(size: "sm" | "md" | "lg" | "xl"): string {
  switch (size) {
    case "sm":
      return "text-base sm:text-lg lg:text-xl";
    case "md":
      return "text-base sm:text-lg lg:text-[1.35rem]";
    case "xl":
      return "text-base sm:text-xl lg:text-[1.45rem] xl:text-2xl";
    default:
      return "text-base sm:text-lg lg:text-xl xl:text-[1.35rem]";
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

function PawCarousel({
  items,
  renderItem,
  slideClassName,
  arrowSize = "md",
}: {
  items: readonly string[] | readonly number[] | readonly Product[] | readonly BlogArticle[];
  renderItem: (index: number) => React.ReactNode;
  slideClassName: string;
  arrowSize?: "sm" | "md";
}) {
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

  if (items.length === 0) return null;
  if (items.length === 1) {
    return <div className="mx-auto max-w-md">{renderItem(0)}</div>;
  }

  const buttonClassName =
    arrowSize === "sm"
      ? "h-10 w-10"
      : "h-11 w-11";
  const pawClassName = arrowSize === "sm" ? "h-4 w-4" : "h-5 w-5";

  return (
    <div className="relative">
      <div className="overflow-hidden px-10 sm:px-12 md:px-0" ref={emblaRef}>
        <div className="-ml-4 flex">
          {items.map((_, index) => (
            <div key={index} className={`min-w-0 pl-4 ${slideClassName}`}>
              {renderItem(index)}
            </div>
          ))}
        </div>
      </div>
      <button
        onClick={() => emblaApi?.scrollNext()}
        disabled={!canScrollPrev}
        className={`absolute left-0 top-1/2 z-10 flex -translate-y-1/2 items-center justify-center rounded-full transition-all hover:-translate-y-1/2 disabled:cursor-not-allowed disabled:opacity-35 ${buttonClassName}`}
        style={{ color: "hsl(var(--primary))" }}
        aria-label="Previous slide"
      >
        <PawPrint className={`${pawClassName} -scale-x-100 -rotate-[30deg]`} />
      </button>
      <button
        onClick={() => emblaApi?.scrollPrev()}
        disabled={!canScrollNext}
        className={`absolute right-0 top-1/2 z-10 flex -translate-y-1/2 items-center justify-center rounded-full transition-all hover:-translate-y-1/2 disabled:cursor-not-allowed disabled:opacity-35 ${buttonClassName}`}
        style={{ color: "hsl(var(--primary))" }}
        aria-label="Next slide"
      >
        <PawPrint className={`${pawClassName} rotate-[30deg]`} />
      </button>
    </div>
  );
}

export function GenericBlocksRenderer({ blocks }: { blocks: GenericBlock[] }) {
  const navigate = useNavigate();
  const [heroSearchQuery, setHeroSearchQuery] = useState("");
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
        const blockPadding = blockPaddingClass(block.ui.padding);
        const sharedAlign = block.ui.align;
        const sectionStyle = blockSectionStyle(block.ui);
        const surfaceStyle = blockSurfaceStyle(block.ui);
        const imageStyle = blockImageStyle(block.ui);

        if (block.type === "hero_banner") {
          const heightClass =
            block.props.heightPreset === "small"
              ? "min-h-[42vh]"
              : block.props.heightPreset === "full"
                ? "min-h-[100vh]"
                : "min-h-[70vh]";
          const justifyClass = heroJustifyClass(block.props.textPosition);
          const itemsClass = heroItemsClass(block.props.textPosition);
          const contentClass = heroContentClass(block.props.textPosition);

          return (
            <section key={block.id} className="relative overflow-hidden" style={sectionStyle}>
              <div className="absolute inset-0">
                {block.props.imageUrl ? (
                  <SmartImage
                    src={block.props.imageUrl}
                    alt={block.props.imageAlt || block.props.title}
                    wrapperClassName="h-full w-full"
                    wrapperStyle={imageStyle}
                    imageStyle={{ objectPosition: heroImagePosition(block.props.imageFocusX, block.props.imageFocusY) }}
                  />
                ) : (
                  <div className="h-full w-full bg-gradient-to-br from-accent/40 via-accent/20 to-foreground/20" />
                )}
                <div className={`absolute inset-0 ${
                  block.props.textPosition === "top_center" || block.props.textPosition === "center" || block.props.textPosition === "bottom_center"
                    ? "bg-foreground/55"
                    : block.props.textPosition === "top_right" || block.props.textPosition === "center_right" || block.props.textPosition === "bottom_right"
                      ? "bg-gradient-to-r from-foreground/70 via-foreground/45 to-transparent"
                      : "bg-gradient-to-l from-foreground/70 via-foreground/45 to-transparent"
                }`} />
              </div>
              <div
                className={`relative container-main flex px-2 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20 ${itemsClass} ${justifyClass} ${heightClass}`}
                style={{ direction: "ltr" }}
              >
                <div className={`flex flex-col text-primary-foreground ${contentClass} ${blockPadding}`} style={surfaceStyle}>
                  <BuilderBadge visible={block.ui.showBlockLabel} icon={<Sparkles className="h-4 w-4" />} label="Hero Banner" />
                  <h1
                    dir="ltr"
                    className={`mb-4 w-full font-display font-extrabold leading-tight drop-shadow-lg ${heroTitleSizeClass(block.props.desktopTextSize)} ${heroTextAlignClass(sharedAlign)}`}
                    style={responsiveFontSizeStyle(block.ui.titleTextMobile, block.ui.titleTextDesktop)}
                  >
                    {block.props.title}
                  </h1>
                  <p
                    dir="rtl"
                    className={`mb-2 w-full font-display font-medium drop-shadow-md ${heroSubtitleSizeClass(block.props.desktopTextSize)} ${heroTextAlignClass(sharedAlign)}`}
                    style={responsiveFontSizeStyle(block.ui.subtitleTextMobile, block.ui.subtitleTextDesktop)}
                  >
                    {block.props.subtitle}
                  </p>
                  <p
                    dir="rtl"
                    className={`mb-8 w-full whitespace-pre-wrap leading-relaxed opacity-90 ${heroDescriptionSizeClass(block.props.desktopTextSize)} ${heroTextAlignClass(sharedAlign)}`}
                    style={responsiveFontSizeStyle(block.ui.bodyTextMobile, block.ui.bodyTextDesktop)}
                  >
                    {block.props.description}
                  </p>
                  <form
                    dir="rtl"
                    className="mt-2 mb-6 flex w-full gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      navigate(`/services?q=${encodeURIComponent(heroSearchQuery.trim())}`);
                    }}
                  >
                    <input
                      type="search"
                      value={heroSearchQuery}
                      onChange={(e) => setHeroSearchQuery(e.target.value)}
                      placeholder="חפשו מטפל לכלב שלכם..."
                      className="flex-1 rounded-xl border border-white/20 bg-white/15 px-4 py-3 text-sm text-primary-foreground placeholder:text-primary-foreground/60 backdrop-blur-sm outline-none focus:bg-white/20"
                      dir="rtl"
                    />
                    <Button type="submit" variant="cta" size="lg">
                      <Search className="h-5 w-5" />
                    </Button>
                  </form>
                  {block.props.buttonText ? (
                    <Button variant="cta" size="lg" asChild>
                      <Link to={block.props.buttonLink || "/"} style={responsiveFontSizeStyle(block.ui.buttonTextMobile, block.ui.buttonTextDesktop)}>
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
            <section key={block.id} className={`container-main flex flex-col ${alignClass(sharedAlign)} px-[10px] py-6 sm:px-0`} style={sectionStyle}>
              <div className={`w-full max-w-4xl ${blockPadding} ${textBlockClass(sharedAlign)}`} style={surfaceStyle}>
                <h2 className="font-display font-bold text-foreground" style={responsiveFontSizeStyle(block.ui.titleTextMobile, block.ui.titleTextDesktop)}>{block.props.text}</h2>
              </div>
            </section>
          );
        }

        if (block.type === "subheadline") {
          return (
            <section key={block.id} className={`container-main flex flex-col ${alignClass(sharedAlign)} px-[10px] py-4 sm:px-0`} style={sectionStyle}>
              <div className={`w-full max-w-4xl ${blockPadding} ${textBlockClass(sharedAlign)}`} style={surfaceStyle}>
                <p className="font-display font-medium leading-relaxed text-muted-foreground" style={responsiveFontSizeStyle(block.ui.subtitleTextMobile, block.ui.subtitleTextDesktop)}>{block.props.text}</p>
              </div>
            </section>
          );
        }

        if (block.type === "rich_text") {
          return (
            <section key={block.id} className={`container-main flex flex-col ${alignClass(sharedAlign)} px-[10px] py-4 sm:px-0`} style={sectionStyle}>
              <div className={`w-full max-w-4xl ${blockPadding} ${textBlockClass(sharedAlign)}`} style={surfaceStyle}>
                <p className="whitespace-pre-wrap leading-relaxed text-muted-foreground" style={responsiveFontSizeStyle(block.ui.bodyTextMobile, block.ui.bodyTextDesktop)}>{block.props.text}</p>
              </div>
            </section>
          );
        }

        if (block.type === "image") {
          const imageHeightClass = blockHeightClass(block.ui.heightPreset, "min-h-[320px]");

          return (
            <section key={block.id} className="container-main px-[10px] py-6 sm:px-0" style={sectionStyle}>
              <div className={`overflow-hidden border border-border bg-card shadow-sm ${blockRadius}`} style={surfaceStyle}>
                {block.props.imageUrl ? (
                  <SmartImage
                    src={block.props.imageUrl}
                    alt={block.props.alt || "Builder image"}
                    wrapperClassName={`w-full ${imageHeightClass}`}
                    wrapperStyle={imageStyle}
                  />
                ) : (
                  <div className={`flex items-center justify-center gap-2 bg-muted/40 text-muted-foreground ${imageHeightClass}`}>
                    <ImageIcon className="h-5 w-5" />
                    No image selected
                  </div>
                )}
              </div>
              {block.props.caption ? <p className={`mt-3 ${heroTextAlignClass(sharedAlign)} text-muted-foreground`} style={responsiveFontSizeStyle(block.ui.bodyTextMobile, block.ui.bodyTextDesktop)}>{block.props.caption}</p> : null}
            </section>
          );
        }

        if (block.type === "button") {
          return (
            <section key={block.id} className={`container-main flex flex-col ${alignClass(sharedAlign)} px-[10px] py-4 sm:px-0`} style={sectionStyle}>
              <div className={blockPadding} style={surfaceStyle}>
                <Button variant={block.props.variant} asChild>
                  <Link
                    to={block.props.href || "/"}
                    style={responsiveFontSizeStyle(block.ui.buttonTextMobile, block.ui.buttonTextDesktop)}
                  >
                    {block.props.text}
                  </Link>
                </Button>
              </div>
            </section>
          );
        }

        if (block.type === "featured_articles") {
          const selectedArticles = block.props.articleSlugs.length > 0
            ? articles.filter((article) => block.props.articleSlugs.includes(article.slug))
            : articles.slice(0, 3);

          if (selectedArticles.length === 0) return null;

          return (
            <section key={block.id} className="container-main px-[10px] py-8 sm:px-0" style={sectionStyle}>
              <div className={blockPadding} style={surfaceStyle}>
                <div className={`mb-6 ${textBlockClass(sharedAlign)}`}>
                  <div className={sharedAlign === "center" ? "mx-auto" : sharedAlign === "right" ? "ml-auto" : "mr-auto"}>
                    <BuilderBadge visible={block.ui.showBlockLabel} icon={<Newspaper className="h-4 w-4" />} label="Featured Articles" />
                  </div>
                  <h2 className="font-display font-bold text-foreground" style={responsiveFontSizeStyle(block.ui.titleTextMobile, block.ui.titleTextDesktop)}>{block.props.title}</h2>
                  <p className={`mt-2 max-w-2xl text-muted-foreground ${sharedAlign === "center" ? "mx-auto" : sharedAlign === "right" ? "ml-auto" : "mr-auto"}`} style={responsiveFontSizeStyle(block.ui.subtitleTextMobile, block.ui.subtitleTextDesktop)}>{block.props.subtitle}</p>
                </div>
                <PawCarousel
                  items={selectedArticles}
                  slideClassName="flex-[0_0_88%] sm:flex-[0_0_78%] md:flex-[0_0_52%] xl:flex-[0_0_36%] 2xl:flex-[0_0_34%]"
                  arrowSize="sm"
                  renderItem={(index) => (
                    <BlogCard {...selectedArticles[index]} />
                  )}
                />
                {block.props.buttonText ? (
                  <div className={`mb-4 mt-6 flex ${sharedAlign === "center" ? "justify-center" : sharedAlign === "right" ? "justify-end" : "justify-start"}`}>
                    <Button variant="outline" asChild>
                      <Link to={block.props.buttonLink || "/blog"} style={responsiveFontSizeStyle(block.ui.buttonTextMobile, block.ui.buttonTextDesktop)}>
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
            <div className={`overflow-hidden border border-border bg-card shadow-sm ${blockRadius}`} style={surfaceStyle}>
              {block.props.imageUrl ? (
                <SmartImage
                  src={block.props.imageUrl}
                  alt={block.props.imageAlt || block.props.title}
                  wrapperClassName={`h-full w-full ${splitHeightClass}`}
                  wrapperStyle={imageStyle}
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
            <div className={`flex h-full flex-col justify-center overflow-hidden border border-border bg-card shadow-sm ${blockRadius} ${splitHeightClass} ${blockPadding} ${heroTextAlignClass(sharedAlign)}`} style={surfaceStyle}>
              <BuilderBadge visible={block.ui.showBlockLabel} icon={<Columns2 className="h-4 w-4" />} label="Split Layout" />
              <h2 className={`font-display font-bold text-foreground ${heroTextAlignClass(sharedAlign)}`} style={responsiveFontSizeStyle(block.ui.titleTextMobile, block.ui.titleTextDesktop)}>{block.props.title}</h2>
              <p className={`mt-3 whitespace-pre-wrap leading-relaxed text-muted-foreground ${heroTextAlignClass(sharedAlign)}`} style={responsiveFontSizeStyle(block.ui.bodyTextMobile, block.ui.bodyTextDesktop)}>{block.props.text}</p>
              {block.props.buttonText ? (
                <div className={`mt-6 flex ${sharedAlign === "center" ? "justify-center" : sharedAlign === "right" ? "justify-end" : "justify-start"}`}>
                  <Button variant="cta" asChild>
                    <Link to={block.props.buttonLink || "/"} style={responsiveFontSizeStyle(block.ui.buttonTextMobile, block.ui.buttonTextDesktop)}>
                      {block.props.buttonText}
                    </Link>
                  </Button>
                </div>
              ) : null}
            </div>
          );

          return (
            <section key={block.id} className="container-main px-[10px] py-8 sm:px-0" style={sectionStyle}>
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
            <section key={block.id} className="container-main px-[10px] py-8 sm:px-0" style={sectionStyle}>
              <div className={`px-[10px] sm:px-0 ${textBlockClass(sharedAlign)}`} style={surfaceStyle}>
                <h2 className="font-display font-bold text-foreground" style={responsiveFontSizeStyle(block.ui.titleTextMobile, block.ui.titleTextDesktop)}>{block.props.title}</h2>
                {block.props.subtitle ? <p className={`mt-2 max-w-2xl text-muted-foreground ${sharedAlign === "center" ? "mx-auto" : sharedAlign === "right" ? "ml-auto" : "mr-auto"}`} style={responsiveFontSizeStyle(block.ui.subtitleTextMobile, block.ui.subtitleTextDesktop)}>{block.props.subtitle}</p> : null}
              </div>
              <div className="mt-6 px-[10px] sm:px-0">
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                  {block.props.cards.map((card, index) => (
                    <div key={`${block.id}-${card.title}-${index}`} className={`border border-border bg-card shadow-sm ${blockRadius} ${blockPadding} ${heroTextAlignClass(sharedAlign)}`} style={surfaceStyle}>
                      <div className="mb-3 text-4xl">{card.emoji}</div>
                      <h3 className="font-display font-semibold text-foreground" style={responsiveFontSizeStyle(block.ui.titleTextMobile, block.ui.titleTextDesktop)}>{card.title}</h3>
                      <p className="mt-2 leading-relaxed text-muted-foreground" style={responsiveFontSizeStyle(block.ui.bodyTextMobile, block.ui.bodyTextDesktop)}>{card.text}</p>
                      {card.buttonText ? (
                        <div className={`mt-5 flex ${sharedAlign === "center" ? "justify-center" : sharedAlign === "right" ? "justify-end" : "justify-start"}`}>
                          <Button variant="outline" asChild>
                            <Link to={card.buttonLink || "/"} style={responsiveFontSizeStyle(block.ui.buttonTextMobile, block.ui.buttonTextDesktop)}>
                              {card.buttonText}
                            </Link>
                          </Button>
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>
            </section>
          );
        }

        if (block.type === "contact_form") {
          return (
            <section key={block.id} className="container-main px-[10px] py-8 sm:px-0" style={sectionStyle}>
              <div className={`mx-auto max-w-2xl border border-border bg-card shadow-sm ${blockRadius} ${blockPadding}`} style={surfaceStyle}>
                <div className={`mb-6 ${textBlockClass(sharedAlign)}`}>
                  <div className={sharedAlign === "center" ? "mx-auto" : sharedAlign === "right" ? "ml-auto" : "mr-auto"}>
                    <BuilderBadge visible={block.ui.showBlockLabel} icon={<Mail className="h-4 w-4" />} label="Contact Form" />
                  </div>
                  <h2 className="font-display font-bold text-foreground" style={responsiveFontSizeStyle(block.ui.titleTextMobile, block.ui.titleTextDesktop)}>{block.props.title}</h2>
                  <p className="mt-2 text-sm text-muted-foreground" style={responsiveFontSizeStyle(block.ui.subtitleTextMobile, block.ui.subtitleTextDesktop)}>{block.props.subtitle}</p>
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
                  <Button type="submit" variant="cta" className="w-full" style={responsiveFontSizeStyle(block.ui.buttonTextMobile, block.ui.buttonTextDesktop)}>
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
            <section key={block.id} className="container-main px-[10px] py-8 sm:px-0" style={sectionStyle}>
              <div className={blockPadding} style={surfaceStyle}>
                <div className={`mb-6 flex flex-col gap-3 ${textBlockClass(sharedAlign)}`}>
                  <div className={sharedAlign === "center" ? "mx-auto" : sharedAlign === "right" ? "ml-auto" : "mr-auto"}>
                    <BuilderBadge visible={block.ui.showBlockLabel} icon={<Package2 className="h-4 w-4" />} label="Featured Products Carousel" />
                  </div>
                  <h2 className="font-display font-bold text-foreground" style={responsiveFontSizeStyle(block.ui.titleTextMobile, block.ui.titleTextDesktop)}>{block.props.title}</h2>
                  <p className={`max-w-2xl text-muted-foreground ${sharedAlign === "center" ? "mx-auto" : sharedAlign === "right" ? "ml-auto" : "mr-auto"}`} style={responsiveFontSizeStyle(block.ui.subtitleTextMobile, block.ui.subtitleTextDesktop)}>{block.props.subtitle}</p>
                </div>

                <PawCarousel
                  items={selectedProducts}
                  slideClassName="flex-[0_0_88%] sm:flex-[0_0_78%] md:flex-[0_0_52%] xl:flex-[0_0_36%] 2xl:flex-[0_0_34%]"
                  arrowSize="md"
                  renderItem={(index) => {
                    const product = selectedProducts[index];
                    return (
                      <ProductCard
                        image={product.image}
                        title={product.title}
                        description={product.description}
                        price={product.price}
                        slug={product.slug}
                      />
                    );
                  }}
                />

                {block.props.buttonText ? (
                  <div className={`mb-4 mt-6 flex ${sharedAlign === "center" ? "justify-center" : sharedAlign === "right" ? "justify-end" : "justify-start"}`}>
                    <Button variant="cta" asChild>
                      <Link to={block.props.buttonLink || "/shop"} style={responsiveFontSizeStyle(block.ui.buttonTextMobile, block.ui.buttonTextDesktop)}>
                        {block.props.buttonText}
                      </Link>
                    </Button>
                  </div>
                ) : null}
              </div>
            </section>
          );
        }

        if (block.type === "featured_products_cards") {
          const selectedProducts = block.props.productSlugs.length > 0
            ? products.filter((product) => block.props.productSlugs.includes(product.slug))
            : products.slice(0, 3);

          return (
            <section key={block.id} className="container-main px-[10px] py-8 sm:px-0" style={sectionStyle}>
              <div className={blockPadding} style={surfaceStyle}>
                <div className={`mb-6 flex flex-col gap-3 ${textBlockClass(sharedAlign)}`}>
                  <div className={sharedAlign === "center" ? "mx-auto" : sharedAlign === "right" ? "ml-auto" : "mr-auto"}>
                    <BuilderBadge visible={block.ui.showBlockLabel} icon={<Package2 className="h-4 w-4" />} label="Featured Products Cards" />
                  </div>
                  <h2 className="font-display font-bold text-foreground" style={responsiveFontSizeStyle(block.ui.titleTextMobile, block.ui.titleTextDesktop)}>{block.props.title}</h2>
                  <p className={`max-w-2xl text-muted-foreground ${sharedAlign === "center" ? "mx-auto" : sharedAlign === "right" ? "ml-auto" : "mr-auto"}`} style={responsiveFontSizeStyle(block.ui.subtitleTextMobile, block.ui.subtitleTextDesktop)}>{block.props.subtitle}</p>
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
                  <div className={`mb-4 mt-6 flex ${sharedAlign === "center" ? "justify-center" : sharedAlign === "right" ? "justify-end" : "justify-start"}`}>
                    <Button variant="cta" asChild>
                      <Link to={block.props.buttonLink || "/shop"} style={responsiveFontSizeStyle(block.ui.buttonTextMobile, block.ui.buttonTextDesktop)}>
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
            <section key={block.id} className="container-main px-[10px] py-8 sm:px-0" style={sectionStyle}>
              <div className={`border border-border bg-card shadow-sm ${blockRadius} ${blockPadding}`} style={surfaceStyle}>
                <div className="mb-4 flex items-start gap-3">
                  <div className="rounded-full bg-accent/10 p-2 text-leaf-text">
                    <PanelTop className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="font-display font-semibold text-foreground" style={responsiveFontSizeStyle(block.ui.titleTextMobile, block.ui.titleTextDesktop)}>{block.props.title}</h2>
                    {block.props.description ? <p className="text-sm text-muted-foreground" style={responsiveFontSizeStyle(block.ui.bodyTextMobile, block.ui.bodyTextDesktop)}>{block.props.description}</p> : null}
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
          <section key={block.id} className="container-main px-[10px] py-2 sm:px-0" style={sectionStyle}>
            <div className={`rounded-xl border border-dashed border-border bg-card/50 ${blockPadding}`} style={surfaceStyle}>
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
