import { useEffect, useMemo, useState } from "react";
import {
  CreditCard,
  Dog,
  Eye,
  EyeOff,
  GripVertical,
  PawPrint,
  Home,
  Image as ImageIcon,
  Info,
  LayoutTemplate,
  LogIn,
  Mail,
  Megaphone,
  Newspaper,
  Plus,
  Receipt,
  Save,
  Search,
  Shield,
  ShoppingBag,
  Sparkles,
  Trash2,
  User,
  Users,
} from "lucide-react";
import { toast } from "sonner";

import { ImageUploadField } from "@/components/admin/ImageUploadField";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCMS } from "@/contexts/CMSContext";
import type { BlogArticle } from "@/data/blogArticles";
import type { Product } from "@/data/products";
import { getArticles, getProducts } from "@/lib/cmsData";
import {
  HOME_PAGE_SECTIONS_KEY,
  convertHomeSectionsToGenericBlocks,
  createHomePageSection,
  getDefaultHomePageSections,
  normalizeHomePageSections,
  type HomePageSection,
  type HomePageSectionType,
} from "@/lib/homePageBuilder";
import {
  ABOUT_PAGE_SECTIONS_KEY,
  CONTACT_PAGE_SECTIONS_KEY,
  SERVICES_PAGE_SECTIONS_KEY,
  convertAboutSectionsToGenericBlocks,
  convertContactSectionsToGenericBlocks,
  createAboutSection,
  createContactSection,
  createServicesSection,
  getDefaultAboutSections,
  getDefaultContactSections,
  getDefaultServicesSections,
  normalizeAboutSections,
  normalizeContactSections,
  normalizeServicesSections,
  type AboutSection,
  type AboutSectionType,
  type ContactSection,
  type ContactSectionType,
  type ServicesMarketingSection,
  type ServicesSectionType,
} from "@/lib/marketingPageSections";
import {
  aboutBuilderRegistry,
  contactBuilderRegistry,
  homeBuilderRegistry,
  isManagedBuilderPage,
  servicesBuilderRegistry,
  sitePageRegistry,
  type BuilderBlockDefinition,
  type ManagedBuilderPageId,
  type RegistryIcon,
  type SitePageDefinition,
  type SitePageId,
} from "@/lib/pageBuilderRegistry";
import { fullPageContentKey, normalizeGenericBlocks } from "@/lib/universalBlocks";

const inputCls = "w-full rounded-lg border border-input bg-background p-2.5 text-sm text-foreground";
const labelCls = "mb-1 block text-xs font-display font-medium text-foreground";
const cardCls = "rounded-xl border border-border bg-card p-5";
const badgeCls = "inline-flex items-center gap-1 rounded-full border border-border bg-background px-2.5 py-1 text-[11px] font-medium text-muted-foreground";

// Immutably patch the `props` of the one section whose id matches `id`, keeping
// the array's element (discriminated-union) type intact. Spreading a union
// member inline (`{ ...item, props: { ...item.props, ... } }`) widens `props`
// so TS can no longer see it as a valid union variant; doing the merge behind
// this generic keeps the discriminant and stays type-safe for callers.
function patchSectionProps<T extends { id: string; props: object }>(
  sections: T[],
  id: string,
  patch: (props: T["props"]) => Partial<T["props"]>,
): T[] {
  return sections.map((item) =>
    item.id === id ? ({ ...item, props: { ...item.props, ...patch(item.props) } } as T) : item,
  );
}

type BuilderPage = SitePageId;
type BuilderSectionState = HomePageSection[] | AboutSection[] | ServicesMarketingSection[] | ContactSection[];

const pageLabels: Record<BuilderPage, string> = Object.fromEntries(sitePageRegistry.map((page) => [page.id, page.displayName])) as Record<BuilderPage, string>;

function RegistryIconView({ icon, className = "h-4 w-4" }: { icon: RegistryIcon; className?: string }) {
  switch (icon) {
    case "home":
      return <Home className={className} />;
    case "sparkles":
      return <Sparkles className={className} />;
    case "newspaper":
      return <Newspaper className={className} />;
    case "shopping-bag":
      return <ShoppingBag className={className} />;
    case "search":
      return <Search className={className} />;
    case "users":
      return <Users className={className} />;
    case "megaphone":
      return <Megaphone className={className} />;
    case "info":
      return <Info className={className} />;
    case "image":
      return <ImageIcon className={className} />;
    case "heart":
      return <PawPrint className={className} />;
    case "mail":
      return <Mail className={className} />;
    case "dog":
      return <Dog className={className} />;
    case "user":
      return <User className={className} />;
    case "log-in":
      return <LogIn className={className} />;
    case "credit-card":
      return <CreditCard className={className} />;
    case "receipt":
      return <Receipt className={className} />;
    case "shield":
      return <Shield className={className} />;
  }
}

function Field({
  label,
  value,
  onChange,
  textarea = false,
  dir,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  textarea?: boolean;
  dir?: "ltr" | "rtl";
}) {
  return (
    <div>
      <label className={labelCls}>{label}</label>
      {textarea ? (
        <textarea value={value} onChange={(event) => onChange(event.target.value)} className={`${inputCls} min-h-[110px]`} dir={dir} />
      ) : (
        <input value={value} onChange={(event) => onChange(event.target.value)} className={inputCls} dir={dir} />
      )}
    </div>
  );
}

function moveByDrag<T extends { id: string }>(items: T[], draggedId: string, targetId: string) {
  const from = items.findIndex((item) => item.id === draggedId);
  const to = items.findIndex((item) => item.id === targetId);
  if (from < 0 || to < 0 || from === to) return items;
  const copy = [...items];
  const [moved] = copy.splice(from, 1);
  copy.splice(to, 0, moved);
  return copy;
}

function PageInfoCard({ page }: { page: SitePageDefinition }) {
  return (
    <div className={cardCls}>
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className={badgeCls}>
            <RegistryIconView icon={page.icon} className="h-3.5 w-3.5" />
            {page.displayName}
          </span>
          <span className={badgeCls}>{page.category}</span>
          <span className={badgeCls}>{page.route}</span>
          <span className={badgeCls}>{page.builderEnabled ? "Builder Ready" : "Structured Page"}</span>
        </div>
        <div>
          <h3 className="font-display text-xl font-semibold text-foreground">{page.displayName}</h3>
          <p className="mt-1 max-w-3xl text-sm text-muted-foreground">{page.description}</p>
        </div>
        <div className="rounded-xl border border-dashed border-border bg-muted/30 p-4 text-sm text-muted-foreground">
          <p className="font-medium text-foreground">How this page is managed</p>
          <p className="mt-1">{page.managementHint}</p>
        </div>
      </div>
    </div>
  );
}

export default function HomePageBuilderTab() {
  const { getContent, setContent } = useCMS();
  const [activePage, setActivePage] = useState<BuilderPage>("home");
  const [draggedSectionId, setDraggedSectionId] = useState<string | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [articles, setArticles] = useState<BlogArticle[]>([]);
  const [homeSections, setHomeSections] = useState<HomePageSection[]>([]);
  const [aboutSections, setAboutSections] = useState<AboutSection[]>([]);
  const [servicesSections, setServicesSections] = useState<ServicesMarketingSection[]>([]);
  const [contactSections, setContactSections] = useState<ContactSection[]>([]);
  const [newHomeType, setNewHomeType] = useState<HomePageSectionType>("hero");
  const [newAboutType, setNewAboutType] = useState<AboutSectionType>("hero");
  const [newServicesType, setNewServicesType] = useState<ServicesSectionType>("hero");
  const [newContactType, setNewContactType] = useState<ContactSectionType>("hero");

  const homeLegacy = {
    heroTitle: getContent("hero_title", "PAWMATE"),
    heroSubtitle: getContent("hero_subtitle", "בשבילם, בשבילכם, במקום אחד."),
    heroDescription: getContent("hero_description", "הבית של כל מה שבעלי כלבים צריכים - מוצרים, שירותים, ידע וקהילה."),
    heroCta: getContent("hero_cta", "לגלות את העולם הכלבי"),
    heroImage: getContent("hero_image", ""),
    blogTitle: getContent("blog_section_title", "הבלוג של סאמר"),
    blogSubtitle: getContent("blog_section_subtitle", "טיפים, סיפורים ועצות מהכלבה הכי חכמה בשכונה"),
    shopTitle: getContent("shop_section_title", "החנות שלנו"),
    shopSubtitle: getContent("shop_section_subtitle", "מוצרים נבחרים שכל כלב (ובעליו) יאהבו"),
    servicesTitle: getContent("services_title", "מחפשים איש מקצוע?"),
    servicesSubtitle: getContent("services_subtitle", "מאלפים, וטרינרים, פנסיונים, מטפחים ועוד - הכל במקום אחד"),
    communityTitle: getContent("community_title", "נבחנו כבר מעל 500 כלבים ומצאו חבר לחיים"),
    communitySubtitle: getContent("community_subtitle", "הקהילה שלנו גדלה כל יום. הצטרפו למאות בעלי כלבים שכבר מצאו את הכל במקום אחד."),
  };

  const aboutLegacy = {
    title: getContent("about_title", "הסיפור שלנו"),
    subtitle: getContent("about_subtitle", "איך שלושה כלבים ובחורה אחת יצרו קהילה"),
    storyTitle: getContent("about_founder_title", "טל - המייסדת"),
    storyDescription: getContent("about_founder_desc", "טל היא בעלת כלבים מושבעת שגילתה שאין מקום אחד שמרכז את הכל."),
    imageUrl: getContent("about_team_image", ""),
    missionTitle: getContent("about_mission_title", "המשימה שלנו"),
    missionDescription: getContent("about_mission_desc", "ליצור מקום מרכזי לכל מה שבעלי כלבים צריכים."),
    dogs: [
      { emoji: "🌞", name: getContent("about_dog_summer_name", "סאמר"), description: getContent("about_dog_summer_desc", "גולדן רטריבר עם לב ענק.") },
      { emoji: "🚀", name: getContent("about_dog_rocket_name", "רוקט"), description: getContent("about_dog_rocket_desc", "בודק הצעצועים הרשמי של המותג.") },
      { emoji: "🐾", name: getContent("about_dog_milo_name", "מילו"), description: getContent("about_dog_milo_desc", "מומחה טיפוח ותזונה עם אישיות ענקית.") },
    ],
  };

  const servicesLegacy = {
    title: getContent("services_page_title", "מדריך השירותים"),
    subtitle: getContent("services_page_subtitle", "מצאו את אנשי המקצוע הטובים ביותר לכלב שלכם"),
    imageUrl: getContent("services_banner_image", ""),
  };

  const contactLegacy = {
    title: getContent("contact_title", "צור קשר"),
    subtitle: getContent("contact_subtitle", "רוצים להצטרף למדריך השירותים? מלאו את הטופס ונחזור אליכם!"),
    buttonText: getContent("contact_button_text", "שלחו הודעה"),
  };

  useEffect(() => {
    setHomeSections(normalizeHomePageSections(getContent(HOME_PAGE_SECTIONS_KEY, null), homeLegacy));
    setAboutSections(normalizeAboutSections(getContent(ABOUT_PAGE_SECTIONS_KEY, null), aboutLegacy));
    setServicesSections(normalizeServicesSections(getContent(SERVICES_PAGE_SECTIONS_KEY, null), servicesLegacy));
    setContactSections(normalizeContactSections(getContent(CONTACT_PAGE_SECTIONS_KEY, null), contactLegacy));
    void Promise.all([getProducts(), getArticles()]).then(([loadedProducts, loadedArticles]) => {
      setProducts(loadedProducts);
      setArticles(loadedArticles);
    });
  }, [getContent]);

  const pageDefinition = useMemo(
    () => sitePageRegistry.find((page) => page.id === activePage) ?? sitePageRegistry[0],
    [activePage],
  );
  const hasUniversalLayout = useMemo(
    () =>
      (activePage === "home" || activePage === "about" || activePage === "contact")
        && normalizeGenericBlocks(getContent(fullPageContentKey(activePage), null)).length > 0,
    [activePage, getContent],
  );

  const builderState: Record<ManagedBuilderPageId, BuilderSectionState> = {
    home: homeSections,
    about: aboutSections,
    services: servicesSections,
    contact: contactSections,
  };

  const setBuilderState = (page: ManagedBuilderPageId, next: BuilderSectionState) => {
    if (page === "home") setHomeSections(next as HomePageSection[]);
    if (page === "about") setAboutSections(next as AboutSection[]);
    if (page === "services") setServicesSections(next as ServicesMarketingSection[]);
    if (page === "contact") setContactSections(next as ContactSection[]);
  };

  const saveActivePage = async () => {
    if (!isManagedBuilderPage(activePage)) return;
    if (activePage === "home") await setContent(HOME_PAGE_SECTIONS_KEY, homeSections);
    if (activePage === "about") await setContent(ABOUT_PAGE_SECTIONS_KEY, aboutSections);
    if (activePage === "services") await setContent(SERVICES_PAGE_SECTIONS_KEY, servicesSections);
    if (activePage === "contact") await setContent(CONTACT_PAGE_SECTIONS_KEY, contactSections);
    toast.success(`העמוד "${pageLabels[activePage]}" נשמר`);
  };

  const resetActivePage = () => {
    if (activePage === "home") setHomeSections(getDefaultHomePageSections(homeLegacy));
    if (activePage === "about") setAboutSections(getDefaultAboutSections(aboutLegacy));
    if (activePage === "services") setServicesSections(getDefaultServicesSections(servicesLegacy));
    if (activePage === "contact") setContactSections(getDefaultContactSections(contactLegacy));
  };

  const addSection = () => {
    if (activePage === "home") setHomeSections((current) => [...current, createHomePageSection(newHomeType, homeLegacy)]);
    if (activePage === "about") setAboutSections((current) => [...current, createAboutSection(newAboutType)]);
    if (activePage === "services") setServicesSections((current) => [...current, createServicesSection(newServicesType)]);
    if (activePage === "contact") setContactSections((current) => [...current, createContactSection(newContactType)]);
  };

  const migrateActivePageToUniversal = async () => {
    if (activePage === "home") {
      await setContent(fullPageContentKey("home"), convertHomeSectionsToGenericBlocks(homeSections));
      toast.success("Homepage migrated to the universal builder");
      return;
    }
    if (activePage === "about") {
      await setContent(fullPageContentKey("about"), convertAboutSectionsToGenericBlocks(aboutSections));
      toast.success("About page migrated to the universal builder");
      return;
    }
    if (activePage === "contact") {
      await setContent(fullPageContentKey("contact"), convertContactSectionsToGenericBlocks(contactSections));
      toast.success("Contact page migrated to the universal builder");
      return;
    }
    toast.info("Services keeps its structured finder flow for now.");
  };

  const clearUniversalMigration = async () => {
    if (activePage !== "home" && activePage !== "about" && activePage !== "contact") return;
    await setContent(fullPageContentKey(activePage), []);
    toast.success("Universal page layout cleared.");
  };

  const onDrop = (targetId: string) => {
    if (!draggedSectionId || !isManagedBuilderPage(activePage)) return;
    setBuilderState(activePage, moveByDrag(builderState[activePage] as { id: string }[], draggedSectionId, targetId) as BuilderSectionState);
    setDraggedSectionId(null);
  };

  const renderHeader = (
    definition: BuilderBlockDefinition<string>,
    sectionId: string,
    enabled: boolean,
    onEnabledChange: (enabled: boolean) => void,
    onRemove: () => void,
    index: number,
  ) => (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div className="flex items-start gap-3">
        <GripVertical className="mt-1 h-5 w-5 cursor-grab text-muted-foreground" />
        <div className="space-y-2">
          <div>
            <p className="font-display text-lg font-semibold text-foreground">{index + 1}. {definition.displayName}</p>
            <p className="text-xs text-muted-foreground">{sectionId}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={badgeCls}><RegistryIconView icon={definition.icon} className="h-3.5 w-3.5" />{definition.displayName}</span>
            <span className={badgeCls}>{definition.category}</span>
            <span className={badgeCls}>id: {definition.internalId}</span>
          </div>
          <p className="max-w-2xl text-xs text-muted-foreground">{definition.description}</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <label className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-sm">
          <Switch checked={enabled} onCheckedChange={onEnabledChange} />
          {enabled ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
        </label>
        <Button variant="outline" size="sm" onClick={onRemove}><Trash2 className="h-4 w-4 text-destructive" /></Button>
      </div>
    </div>
  );

  const renderHomeEditor = () => (
    <div className="space-y-4">
      {homeSections.map((section, index) => (
        <div key={section.id} draggable onDragStart={() => setDraggedSectionId(section.id)} onDragOver={(event) => event.preventDefault()} onDrop={() => onDrop(section.id)} className={cardCls}>
          {renderHeader(homeBuilderRegistry[section.type], section.id, section.enabled, (enabled) => setHomeSections((current) => current.map((item) => item.id === section.id ? { ...item, enabled } : item)), () => setHomeSections((current) => current.filter((item) => item.id !== section.id)), index)}
          <div className="grid gap-4 sm:grid-cols-2">
            {section.type === "hero" && (
              <>
                <Field label="כותרת" value={section.props.title} onChange={(value) => setHomeSections((current) => patchSectionProps(current, section.id, () => ({ title: value })))} />
                <Field label="תת כותרת" value={section.props.subtitle} onChange={(value) => setHomeSections((current) => patchSectionProps(current, section.id, () => ({ subtitle: value })))} />
                <div className="sm:col-span-2"><Field label="תיאור" value={section.props.description} onChange={(value) => setHomeSections((current) => patchSectionProps(current, section.id, () => ({ description: value })))} textarea /></div>
                <div className="sm:col-span-2"><Field label="כותרת ראשית (H1)" value={section.props.headline} onChange={(value) => setHomeSections((current) => patchSectionProps(current, section.id, () => ({ headline: value })))} /></div>
                <div className="sm:col-span-2"><Field label="טקסט כפתור ראשי (פותח את שאלון ההתאמה)" value={section.props.matchCtaText} onChange={(value) => setHomeSections((current) => patchSectionProps(current, section.id, () => ({ matchCtaText: value })))} /></div>
                <Field label="טקסט קישור משני" value={section.props.ctaText} onChange={(value) => setHomeSections((current) => patchSectionProps(current, section.id, () => ({ ctaText: value })))} />
                <Field label="קישור משני" value={section.props.ctaLink} onChange={(value) => setHomeSections((current) => patchSectionProps(current, section.id, () => ({ ctaLink: value })))} dir="ltr" />
                <div className="sm:col-span-2"><ImageUploadField label="תמונת רקע" value={section.props.imageUrl} folder="page-builder/home" onChange={(imageUrl) => setHomeSections((current) => patchSectionProps(current, section.id, () => ({ imageUrl })))} /></div>
              </>
            )}
            {section.type === "blog" && (
              <>
                <Field label="כותרת" value={section.props.title} onChange={(value) => setHomeSections((current) => patchSectionProps(current, section.id, () => ({ title: value })))} />
                <Field label="תת כותרת" value={section.props.subtitle} onChange={(value) => setHomeSections((current) => patchSectionProps(current, section.id, () => ({ subtitle: value })))} />
                <div className="sm:col-span-2 rounded-lg border border-border bg-background p-3">
                  {articles.map((article) => (
                    <label key={article.slug} className="flex items-center gap-2 text-sm">
                      <input type="checkbox" checked={section.props.articleSlugs.includes(article.slug)} onChange={() => setHomeSections((current) => current.map((item) => item.id !== section.id || item.type !== "blog" ? item : { ...item, props: { ...item.props, articleSlugs: item.props.articleSlugs.includes(article.slug) ? item.props.articleSlugs.filter((slug) => slug !== article.slug) : [...item.props.articleSlugs, article.slug] } }))} className="h-4 w-4 accent-primary" />
                      <span>{article.title}</span>
                    </label>
                  ))}
                </div>
              </>
            )}
            {section.type === "shop" && (
              <>
                <Field label="כותרת" value={section.props.title} onChange={(value) => setHomeSections((current) => patchSectionProps(current, section.id, () => ({ title: value })))} />
                <Field label="תת כותרת" value={section.props.subtitle} onChange={(value) => setHomeSections((current) => patchSectionProps(current, section.id, () => ({ subtitle: value })))} />
                <Field label="טקסט כפתור" value={section.props.buttonText} onChange={(value) => setHomeSections((current) => patchSectionProps(current, section.id, () => ({ buttonText: value })))} />
                <Field label="קישור כפתור" value={section.props.buttonLink} onChange={(value) => setHomeSections((current) => patchSectionProps(current, section.id, () => ({ buttonLink: value })))} dir="ltr" />
                <div className="sm:col-span-2 rounded-lg border border-border bg-background p-3">
                  {products.map((product) => (
                    <label key={product.slug} className="flex items-center gap-2 text-sm">
                      <input type="checkbox" checked={section.props.productSlugs.includes(product.slug)} onChange={() => setHomeSections((current) => current.map((item) => item.id !== section.id || item.type !== "shop" ? item : { ...item, props: { ...item.props, productSlugs: item.props.productSlugs.includes(product.slug) ? item.props.productSlugs.filter((slug) => slug !== product.slug) : [...item.props.productSlugs, product.slug] } }))} className="h-4 w-4 accent-primary" />
                      <span>{product.title}</span>
                    </label>
                  ))}
                </div>
              </>
            )}
            {section.type === "services" && (
              <>
                <Field label="כותרת" value={section.props.title} onChange={(value) => setHomeSections((current) => patchSectionProps(current, section.id, () => ({ title: value })))} />
                <Field label="תת כותרת" value={section.props.subtitle} onChange={(value) => setHomeSections((current) => patchSectionProps(current, section.id, () => ({ subtitle: value })))} />
                <Field label="Placeholder חיפוש" value={section.props.placeholder} onChange={(value) => setHomeSections((current) => patchSectionProps(current, section.id, () => ({ placeholder: value })))} />
                <Field label="טקסט כפתור" value={section.props.buttonText} onChange={(value) => setHomeSections((current) => patchSectionProps(current, section.id, () => ({ buttonText: value })))} />
                <div className="sm:col-span-2"><Field label="קישור כפתור" value={section.props.buttonLink} onChange={(value) => setHomeSections((current) => patchSectionProps(current, section.id, () => ({ buttonLink: value })))} dir="ltr" /></div>
              </>
            )}
            {section.type === "community" && (
              <>
                <div className="sm:col-span-2"><Field label="כותרת" value={section.props.title} onChange={(value) => setHomeSections((current) => patchSectionProps(current, section.id, () => ({ title: value })))} /></div>
                <div className="sm:col-span-2"><Field label="תיאור" value={section.props.subtitle} onChange={(value) => setHomeSections((current) => patchSectionProps(current, section.id, () => ({ subtitle: value })))} textarea /></div>
              </>
            )}
            {section.type === "how_it_works" && (
              <>
                <Field label="כותרת" value={section.props.title} onChange={(value) => setHomeSections((current) => patchSectionProps(current, section.id, () => ({ title: value })))} />
                <Field label="תת כותרת" value={section.props.subtitle} onChange={(value) => setHomeSections((current) => patchSectionProps(current, section.id, () => ({ subtitle: value })))} />
                {section.props.steps.map((step, stepIndex) => (
                  <div key={`${section.id}-step-${stepIndex}`} className="sm:col-span-2 grid gap-3 rounded-lg border border-border bg-background p-3 sm:grid-cols-2">
                    <Field label={`שלב ${stepIndex + 1} — כותרת`} value={step.title} onChange={(value) => setHomeSections((current) => current.map((item) => item.id !== section.id || item.type !== "how_it_works" ? item : { ...item, props: { ...item.props, steps: item.props.steps.map((s, i) => i === stepIndex ? { ...s, title: value } : s) } }))} />
                    <Field label={`שלב ${stepIndex + 1} — טקסט`} value={step.text} onChange={(value) => setHomeSections((current) => current.map((item) => item.id !== section.id || item.type !== "how_it_works" ? item : { ...item, props: { ...item.props, steps: item.props.steps.map((s, i) => i === stepIndex ? { ...s, text: value } : s) } }))} />
                  </div>
                ))}
                <Field label="טקסט כפתור" value={section.props.buttonText} onChange={(value) => setHomeSections((current) => patchSectionProps(current, section.id, () => ({ buttonText: value })))} />
              </>
            )}
            {section.type === "categories" && (
              <>
                <Field label="כותרת" value={section.props.title} onChange={(value) => setHomeSections((current) => patchSectionProps(current, section.id, () => ({ title: value })))} />
                <Field label="תת כותרת" value={section.props.subtitle} onChange={(value) => setHomeSections((current) => patchSectionProps(current, section.id, () => ({ subtitle: value })))} />
              </>
            )}
            {section.type === "match_trust" && (
              <>
                <Field label="כותרת" value={section.props.title} onChange={(value) => setHomeSections((current) => patchSectionProps(current, section.id, () => ({ title: value })))} />
                <Field label="תת כותרת" value={section.props.subtitle} onChange={(value) => setHomeSections((current) => patchSectionProps(current, section.id, () => ({ subtitle: value })))} />
                <div className="sm:col-span-2"><Field label="כותרת הסיפור" value={section.props.storyTitle} onChange={(value) => setHomeSections((current) => patchSectionProps(current, section.id, () => ({ storyTitle: value })))} /></div>
                <div className="sm:col-span-2"><Field label="טקסט הסיפור" value={section.props.storyText} onChange={(value) => setHomeSections((current) => patchSectionProps(current, section.id, () => ({ storyText: value })))} textarea /></div>
                <Field label="טקסט קישור" value={section.props.storyLinkText} onChange={(value) => setHomeSections((current) => patchSectionProps(current, section.id, () => ({ storyLinkText: value })))} />
                <Field label="כתובת קישור" value={section.props.storyLinkHref} onChange={(value) => setHomeSections((current) => patchSectionProps(current, section.id, () => ({ storyLinkHref: value })))} dir="ltr" />
                <div className="sm:col-span-2"><ImageUploadField label="תמונה לסיפור (אופציונלי)" value={section.props.storyImageUrl} folder="page-builder/home" onChange={(storyImageUrl) => setHomeSections((current) => patchSectionProps(current, section.id, () => ({ storyImageUrl })))} /></div>
              </>
            )}
            {section.type === "ad" && (
              <>
                <div className="sm:col-span-2"><Field label="כותרת" value={section.props.title} onChange={(value) => setHomeSections((current) => patchSectionProps(current, section.id, () => ({ title: value })))} /></div>
                <div className="sm:col-span-2"><Field label="תיאור" value={section.props.description} onChange={(value) => setHomeSections((current) => patchSectionProps(current, section.id, () => ({ description: value })))} /></div>
                <Field label="טקסט קישור" value={section.props.linkText} onChange={(value) => setHomeSections((current) => patchSectionProps(current, section.id, () => ({ linkText: value })))} />
                <Field label="כתובת קישור" value={section.props.linkHref} onChange={(value) => setHomeSections((current) => patchSectionProps(current, section.id, () => ({ linkHref: value })))} dir="ltr" />
              </>
            )}
          </div>
        </div>
      ))}
    </div>
  );

  const renderAboutEditor = () => (
    <div className="space-y-4">
      {aboutSections.map((section, index) => (
        <div key={section.id} draggable onDragStart={() => setDraggedSectionId(section.id)} onDragOver={(event) => event.preventDefault()} onDrop={() => onDrop(section.id)} className={cardCls}>
          {renderHeader(aboutBuilderRegistry[section.type], section.id, section.enabled, (enabled) => setAboutSections((current) => current.map((item) => item.id === section.id ? { ...item, enabled } : item)), () => setAboutSections((current) => current.filter((item) => item.id !== section.id)), index)}
          <div className="grid gap-4 sm:grid-cols-2">
            {section.type === "hero" && (<><Field label="כותרת" value={section.props.title} onChange={(value) => setAboutSections((current) => patchSectionProps(current, section.id, () => ({ title: value })))} /><Field label="תת כותרת" value={section.props.subtitle} onChange={(value) => setAboutSections((current) => patchSectionProps(current, section.id, () => ({ subtitle: value })))} /></>)}
            {section.type === "story" && (<><div className="sm:col-span-2"><Field label="כותרת" value={section.props.title} onChange={(value) => setAboutSections((current) => patchSectionProps(current, section.id, () => ({ title: value })))} /></div><div className="sm:col-span-2"><Field label="תיאור" value={section.props.description} onChange={(value) => setAboutSections((current) => patchSectionProps(current, section.id, () => ({ description: value })))} textarea /></div><div className="sm:col-span-2"><ImageUploadField label="תמונה" value={section.props.imageUrl} folder="page-builder/about" onChange={(imageUrl) => setAboutSections((current) => patchSectionProps(current, section.id, () => ({ imageUrl })))} /></div></>)}
            {section.type === "dogs" && (<><div className="sm:col-span-2"><Field label="כותרת סקציה" value={section.props.title} onChange={(value) => setAboutSections((current) => patchSectionProps(current, section.id, () => ({ title: value })))} /></div>{section.props.cards.map((card, cardIndex) => <div key={`${section.id}-${cardIndex}`} className="sm:col-span-2 rounded-lg border border-border bg-background p-3"><div className="grid gap-3 sm:grid-cols-3"><Field label="אימוג'י" value={card.emoji} onChange={(value) => setAboutSections((current) => current.map((item) => item.id !== section.id || item.type !== "dogs" ? item : { ...item, props: { ...item.props, cards: item.props.cards.map((currentCard, currentIndex) => currentIndex === cardIndex ? { ...currentCard, emoji: value } : currentCard) } }))} /><Field label="שם" value={card.name} onChange={(value) => setAboutSections((current) => current.map((item) => item.id !== section.id || item.type !== "dogs" ? item : { ...item, props: { ...item.props, cards: item.props.cards.map((currentCard, currentIndex) => currentIndex === cardIndex ? { ...currentCard, name: value } : currentCard) } }))} /><div className="sm:col-span-3"><Field label="תיאור" value={card.description} onChange={(value) => setAboutSections((current) => current.map((item) => item.id !== section.id || item.type !== "dogs" ? item : { ...item, props: { ...item.props, cards: item.props.cards.map((currentCard, currentIndex) => currentIndex === cardIndex ? { ...currentCard, description: value } : currentCard) } }))} textarea /></div></div></div>)}</>)}
            {section.type === "mission" && (<><div className="sm:col-span-2"><Field label="כותרת" value={section.props.title} onChange={(value) => setAboutSections((current) => patchSectionProps(current, section.id, () => ({ title: value })))} /></div><div className="sm:col-span-2"><Field label="תיאור" value={section.props.description} onChange={(value) => setAboutSections((current) => patchSectionProps(current, section.id, () => ({ description: value })))} textarea /></div></>)}
          </div>
        </div>
      ))}
    </div>
  );

  const renderServicesEditor = () => (
    <div className="space-y-4">
      {servicesSections.map((section, index) => (
        <div key={section.id} draggable onDragStart={() => setDraggedSectionId(section.id)} onDragOver={(event) => event.preventDefault()} onDrop={() => onDrop(section.id)} className={cardCls}>
          {renderHeader(servicesBuilderRegistry[section.type], section.id, section.enabled, (enabled) => setServicesSections((current) => current.map((item) => item.id === section.id ? { ...item, enabled } : item)), () => setServicesSections((current) => current.filter((item) => item.id !== section.id)), index)}
          <div className="grid gap-4 sm:grid-cols-2">
            {section.type === "hero" && (<><Field label="כותרת" value={section.props.title} onChange={(value) => setServicesSections((current) => patchSectionProps(current, section.id, () => ({ title: value })))} /><Field label="תת כותרת" value={section.props.subtitle} onChange={(value) => setServicesSections((current) => patchSectionProps(current, section.id, () => ({ subtitle: value })))} /><div className="sm:col-span-2"><ImageUploadField label="תמונת Hero" value={section.props.imageUrl} folder="page-builder/services" onChange={(imageUrl) => setServicesSections((current) => patchSectionProps(current, section.id, () => ({ imageUrl })))} /></div></>)}
            {section.type === "login_cta" && (<><div className="sm:col-span-2"><Field label="כותרת" value={section.props.title} onChange={(value) => setServicesSections((current) => patchSectionProps(current, section.id, () => ({ title: value })))} /></div><div className="sm:col-span-2"><Field label="תיאור" value={section.props.subtitle} onChange={(value) => setServicesSections((current) => patchSectionProps(current, section.id, () => ({ subtitle: value })))} textarea /></div><Field label="טקסט כפתור" value={section.props.buttonText} onChange={(value) => setServicesSections((current) => patchSectionProps(current, section.id, () => ({ buttonText: value })))} /><Field label="קישור כפתור" value={section.props.buttonLink} onChange={(value) => setServicesSections((current) => patchSectionProps(current, section.id, () => ({ buttonLink: value })))} dir="ltr" /></>)}
          </div>
        </div>
      ))}
    </div>
  );

  const renderContactEditor = () => (
    <div className="space-y-4">
      {contactSections.map((section, index) => (
        <div key={section.id} draggable onDragStart={() => setDraggedSectionId(section.id)} onDragOver={(event) => event.preventDefault()} onDrop={() => onDrop(section.id)} className={cardCls}>
          {renderHeader(contactBuilderRegistry[section.type], section.id, section.enabled, (enabled) => setContactSections((current) => current.map((item) => item.id === section.id ? { ...item, enabled } : item)), () => setContactSections((current) => current.filter((item) => item.id !== section.id)), index)}
          <div className="grid gap-4 sm:grid-cols-2">
            {section.type === "hero" && (<><Field label="כותרת" value={section.props.title} onChange={(value) => setContactSections((current) => patchSectionProps(current, section.id, () => ({ title: value })))} /><Field label="תת כותרת" value={section.props.subtitle} onChange={(value) => setContactSections((current) => patchSectionProps(current, section.id, () => ({ subtitle: value })))} /></>)}
            {section.type === "form" && (<><div className="sm:col-span-2"><Field label="כותרת טופס" value={section.props.title} onChange={(value) => setContactSections((current) => patchSectionProps(current, section.id, () => ({ title: value })))} /></div><div className="sm:col-span-2"><Field label="תיאור טופס" value={section.props.subtitle} onChange={(value) => setContactSections((current) => patchSectionProps(current, section.id, () => ({ subtitle: value })))} textarea /></div><div className="sm:col-span-2"><Field label="טקסט כפתור" value={section.props.buttonText} onChange={(value) => setContactSections((current) => patchSectionProps(current, section.id, () => ({ buttonText: value })))} /></div></>)}
          </div>
        </div>
      ))}
    </div>
  );

  const renderAddSectionPicker = () => {
    if (activePage === "home") {
      return <select value={newHomeType} onChange={(event) => setNewHomeType(event.target.value as HomePageSectionType)} className={inputCls}>{Object.values(homeBuilderRegistry).map((block) => <option key={block.internalId} value={block.internalId}>{block.displayName} · {block.category}</option>)}</select>;
    }
    if (activePage === "about") {
      return <select value={newAboutType} onChange={(event) => setNewAboutType(event.target.value as AboutSectionType)} className={inputCls}>{Object.values(aboutBuilderRegistry).map((block) => <option key={block.internalId} value={block.internalId}>{block.displayName} · {block.category}</option>)}</select>;
    }
    if (activePage === "services") {
      return <select value={newServicesType} onChange={(event) => setNewServicesType(event.target.value as ServicesSectionType)} className={inputCls}>{Object.values(servicesBuilderRegistry).map((block) => <option key={block.internalId} value={block.internalId}>{block.displayName} · {block.category}</option>)}</select>;
    }
    return <select value={newContactType} onChange={(event) => setNewContactType(event.target.value as ContactSectionType)} className={inputCls}>{Object.values(contactBuilderRegistry).map((block) => <option key={block.internalId} value={block.internalId}>{block.displayName} · {block.category}</option>)}</select>;
  };

  return (
    <div className="space-y-6">
      <div className={cardCls}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-foreground">
              <LayoutTemplate className="h-5 w-5" />
              Site Builder
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">Browse all project pages, edit the builder pages, and see registry metadata for every section block.</p>
          </div>
          {isManagedBuilderPage(activePage) && (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => void migrateActivePageToUniversal()}>
                <Sparkles className="h-4 w-4" />
                Migrate To Universal
              </Button>
              {(activePage === "home" || activePage === "about" || activePage === "contact") && hasUniversalLayout ? (
                <Button variant="outline" onClick={() => void clearUniversalMigration()}>
                  <Trash2 className="h-4 w-4" />
                  Clear Universal
                </Button>
              ) : null}
              <Button variant="outline" onClick={resetActivePage}>איפוס עמוד</Button>
              <Button variant="cta" onClick={saveActivePage}><Save className="h-4 w-4" />שמירה</Button>
            </div>
          )}
        </div>
      </div>

      <Tabs value={activePage} onValueChange={(value) => setActivePage(value as BuilderPage)} dir="rtl">
        <TabsList className="mb-4 flex h-auto flex-wrap gap-1">
          {sitePageRegistry.map((page) => (
            <TabsTrigger key={page.id} value={page.id} className="gap-1.5">
              <RegistryIconView icon={page.icon} className="h-4 w-4" />
              {page.displayName}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <PageInfoCard page={pageDefinition} />

      {isManagedBuilderPage(activePage) ? (
        <div className={cardCls}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h4 className="font-display text-base font-semibold text-foreground">Universal Migration Status</h4>
              <p className="mt-1 text-sm text-muted-foreground">
                Home, About, and Contact can now be promoted into the universal block renderer. Services stays structured so the finder logic remains intact.
              </p>
            </div>
            <span className={badgeCls}>
              {hasUniversalLayout ? "Universal Layout Active" : "Legacy Builder Active"}
            </span>
          </div>
        </div>
      ) : null}

      {isManagedBuilderPage(activePage) && (
        <>
          <div className={cardCls}>
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
              <div>
                <label className={labelCls}>Add Component</label>
                {renderAddSectionPicker()}
              </div>
              <div className="flex items-end">
                <Button variant="warm" onClick={addSection}><Plus className="h-4 w-4" />הוספה</Button>
              </div>
            </div>
          </div>

          {activePage === "home" && renderHomeEditor()}
          {activePage === "about" && renderAboutEditor()}
          {activePage === "services" && renderServicesEditor()}
          {activePage === "contact" && renderContactEditor()}
        </>
      )}
    </div>
  );
}
