import { useState, useEffect } from "react";
import { useCMS } from "@/contexts/CMSContext";
import { useNavigate } from "react-router-dom";
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";

import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Save, Trash2, Plus, ShoppingBag, FileText, Settings, Layout as LayoutIcon, Users, Image as ImageIcon, Pencil, X, Palette } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import {
  getProducts, addProduct, updateProduct, deleteProduct,
  getArticles, addArticle, updateArticle, deleteArticle,
  getServices, addService, updateService, deleteService,
  type ServiceProvider,
} from "@/lib/cmsData";
import type { Product } from "@/data/products";
import type { BlogArticle } from "@/data/blogArticles";

// ── Shared form input styles ──
const inputCls = "w-full rounded-lg border border-input bg-background p-2.5 text-sm text-foreground";
const labelCls = "block text-xs font-display font-medium text-foreground mb-1";

// ── Content sections organized by page ──
interface ContentSection { key: string; label: string; type: "text" | "textarea"; fallback: string; }

const contentByPage: { page: string; icon: string; sections: ContentSection[] }[] = [
  {
    page: "דף הבית", icon: "🏠",
    sections: [
      { key: "hero_title", label: "כותרת Hero", type: "text", fallback: "PAWMATE" },
      { key: "hero_subtitle", label: "תת כותרת", type: "text", fallback: "בשבילם, בשבילכם, במקום אחד." },
      { key: "hero_description", label: "תיאור Hero", type: "textarea", fallback: "הבית של כל מה שבעלי כלבים צריכים — מוצרים, שירותים, ידע וקהילה." },
      { key: "hero_cta", label: "כפתור CTA", type: "text", fallback: "🐾 לגלות את העולם הכלבי" },
      { key: "blog_section_title", label: "כותרת סקציית בלוג", type: "text", fallback: "הבלוג של סאמר 🐕" },
      { key: "blog_section_subtitle", label: "תת כותרת סקציית בלוג", type: "text", fallback: "טיפים, סיפורים ועצות מהכלבה הכי חכמה בשכונה" },
      { key: "shop_section_title", label: "כותרת סקציית חנות", type: "text", fallback: "החנות שלנו 🛒" },
      { key: "shop_section_subtitle", label: "תת כותרת סקציית חנות", type: "text", fallback: "מוצרים נבחרים שכל כלב (ובעליו) יאהבו" },
      { key: "services_title", label: "כותרת סקציית שירותים", type: "text", fallback: "מחפשים איש מקצוע? 🔍" },
      { key: "services_subtitle", label: "תת כותרת סקציית שירותים", type: "textarea", fallback: "מאלפים, וטרינרים, פנסיונים, מטפחים ועוד — הכל במקום אחד" },
      { key: "community_title", label: "כותרת קהילה", type: "text", fallback: "🐾 נבחנו כבר מעל 500 כלבים ומצאו חבר לחיים" },
      { key: "community_subtitle", label: "תת כותרת קהילה", type: "textarea", fallback: "הקהילה שלנו גדלה כל יום. הצטרפו למאות בעלי כלבים שכבר מצאו את הכל במקום אחד." },
    ],
  },
  {
    page: "חנות", icon: "🛒",
    sections: [
      { key: "shop_page_title", label: "כותרת דף חנות", type: "text", fallback: "החנות של PAWMATE 🛒" },
      { key: "shop_page_subtitle", label: "תת כותרת דף חנות", type: "text", fallback: "מוצרים שנבחרו בקפידה על ידי הכלבים שלנו" },
    ],
  },
  {
    page: "בלוג", icon: "📝",
    sections: [
      { key: "blog_page_title", label: "כותרת דף בלוג", type: "text", fallback: "הבלוג של סאמר 🐕" },
      { key: "blog_page_subtitle", label: "תת כותרת דף בלוג", type: "text", fallback: "מאמרים, טיפים וסיפורים — הכל מנקודת המבט הכלבית" },
    ],
  },
  {
    page: "שירותים", icon: "🔍",
    sections: [
      { key: "services_page_title", label: "כותרת דף שירותים", type: "text", fallback: "מדריך השירותים 🔍" },
      { key: "services_page_subtitle", label: "תת כותרת דף שירותים", type: "text", fallback: "מצאו את אנשי המקצוע הטובים ביותר לכלב שלכם" },
      { key: "services_empty_state", label: "הודעה כשאין תוצאות", type: "text", fallback: "🐾 לא נמצאו תוצאות. נסו לשנות את הסינון." },
    ],
  },
  {
    page: "אודות", icon: "💛",
    sections: [
      { key: "about_title", label: "כותרת אודות", type: "text", fallback: "הסיפור שלנו 💛" },
      { key: "about_subtitle", label: "תת כותרת אודות", type: "text", fallback: "איך שלושה כלבים ובחורה אחת יצרו קהילה" },
      { key: "about_founder_title", label: "כותרת מייסדת", type: "text", fallback: "טל — המייסדת" },
      { key: "about_founder_desc", label: "תיאור מייסדת", type: "textarea", fallback: "טל היא בעלת כלבים מושבעת..." },
      { key: "about_dog_summer_name", label: "שם — סאמר", type: "text", fallback: "סאמר" },
      { key: "about_dog_summer_desc", label: "תיאור סאמר", type: "textarea", fallback: "גולדן רטריבר עם לב ענק..." },
      { key: "about_dog_rocket_name", label: "שם — רוקט", type: "text", fallback: "רוקט" },
      { key: "about_dog_rocket_desc", label: "תיאור רוקט", type: "textarea", fallback: "בורדר קולי עם אנרגיה אינסופית..." },
      { key: "about_dog_milo_name", label: "שם — מילו", type: "text", fallback: "מילו" },
      { key: "about_dog_milo_desc", label: "תיאור מילו", type: "textarea", fallback: "דקסהונד קטן עם אישיות גדולה..." },
      { key: "about_mission_title", label: "כותרת משימה", type: "text", fallback: "המשימה שלנו 🎯" },
      { key: "about_mission_desc", label: "תיאור משימה", type: "textarea", fallback: "ליצור מקום מרכזי לכל מה שבעלי כלבים צריכים..." },
    ],
  },
  {
    page: "צור קשר", icon: "📬",
    sections: [
      { key: "contact_title", label: "כותרת צור קשר", type: "text", fallback: "צור קשר 📬" },
      { key: "contact_subtitle", label: "תת כותרת צור קשר", type: "textarea", fallback: "רוצים להצטרף למדריך השירותים? מעוניינים לפרסם? מלאו את הטופס ונחזור אליכם!" },
      { key: "contact_button_text", label: "טקסט כפתור שליחה", type: "text", fallback: "שלחו הודעה 🐾" },
    ],
  },
];

const allSections = contentByPage.flatMap((p) => p.sections);

// ══════════════════════════════════════════════
// ADMIN PAGE
// ══════════════════════════════════════════════
const AdminPage = () => {
  const { isAdmin } = useCMS();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAdmin) navigate("/admin/login");
  }, [isAdmin, navigate]);

  if (!isAdmin) return null;

  return (
    <Layout>
      <section className="section-padding">
        <div className="container-main">
          <div className="mb-8">
            <h1 className="font-display font-bold text-3xl text-foreground">ניהול האתר ⚙️</h1>
            <p className="text-muted-foreground text-sm mt-1">ערכו תוכן, מוצרים, בלוג, שירותים ותמונות</p>
          </div>

          <Tabs defaultValue="content" dir="rtl">
            <TabsList className="mb-6 flex-wrap h-auto gap-1">
              <TabsTrigger value="content" className="gap-1.5"><LayoutIcon className="w-4 h-4" />תוכן</TabsTrigger>
              <TabsTrigger value="products" className="gap-1.5"><ShoppingBag className="w-4 h-4" />מוצרים</TabsTrigger>
              <TabsTrigger value="blog" className="gap-1.5"><FileText className="w-4 h-4" />בלוג</TabsTrigger>
              <TabsTrigger value="services" className="gap-1.5"><Users className="w-4 h-4" />שירותים</TabsTrigger>
              <TabsTrigger value="images" className="gap-1.5"><ImageIcon className="w-4 h-4" />תמונות</TabsTrigger>
              <TabsTrigger value="colors" className="gap-1.5"><Palette className="w-4 h-4" />צבעים</TabsTrigger>
              <TabsTrigger value="shopify" className="gap-1.5"><ShoppingBag className="w-4 h-4" />Shopify</TabsTrigger>
              <TabsTrigger value="settings" className="gap-1.5"><Settings className="w-4 h-4" />הגדרות</TabsTrigger>
            </TabsList>

            <TabsContent value="content"><ContentTab /></TabsContent>
            <TabsContent value="products"><ProductsTab /></TabsContent>
            <TabsContent value="blog"><BlogTab /></TabsContent>
            <TabsContent value="services"><ServicesTab /></TabsContent>
            <TabsContent value="images"><ImagesTab /></TabsContent>
            <TabsContent value="colors"><ColorsTab /></TabsContent>
            <TabsContent value="shopify"><ShopifyTab /></TabsContent>
            <TabsContent value="settings"><SettingsTab /></TabsContent>
          </Tabs>
        </div>
      </section>
    </Layout>
  );
};

// ══════════════════════════════════════════════
// CONTENT TAB — organized by page with accordion
// ══════════════════════════════════════════════
const ContentTab = () => {
  const { getContent, setContent } = useCMS();
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    const d: Record<string, string> = {};
    allSections.forEach((s) => { d[s.key] = getContent(s.key, s.fallback); });
    setDrafts(d);
  }, [getContent]);

  const saveAll = async () => {
    for (const s of allSections) {
      await setContent(s.key, drafts[s.key] || s.fallback);
    }
    toast.success("כל השינויים נשמרו!");
  };

  const savePage = async (sections: ContentSection[]) => {
    for (const s of sections) {
      await setContent(s.key, drafts[s.key] || s.fallback);
    }
    toast.success("הדף נשמר!");
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end mb-2">
        <Button variant="cta" onClick={saveAll}><Save className="w-4 h-4" />שמירת הכל</Button>
      </div>

      <Accordion type="multiple" defaultValue={["דף הבית"]} className="space-y-2">
        {contentByPage.map((page) => (
          <AccordionItem key={page.page} value={page.page} className="bg-card rounded-xl border border-border overflow-hidden">
            <AccordionTrigger className="px-5 py-3 hover:no-underline">
              <span className="font-display font-semibold text-foreground flex items-center gap-2">
                <span>{page.icon}</span> {page.page}
                <span className="text-xs text-muted-foreground font-normal">({page.sections.length} שדות)</span>
              </span>
            </AccordionTrigger>
            <AccordionContent className="px-5 pb-4">
              <div className="space-y-3">
                {page.sections.map((section) => (
                  <div key={section.key}>
                    <label className={labelCls}>{section.label}</label>
                    {section.type === "textarea" ? (
                      <textarea value={drafts[section.key] || ""} onChange={(e) => setDrafts((p) => ({ ...p, [section.key]: e.target.value }))} className={`${inputCls} resize-y min-h-[80px]`} />
                    ) : (
                      <input value={drafts[section.key] || ""} onChange={(e) => setDrafts((p) => ({ ...p, [section.key]: e.target.value }))} className={inputCls} />
                    )}
                  </div>
                ))}
                <div className="pt-2">
                  <Button variant="warm" size="sm" onClick={() => savePage(page.sections)}><Save className="w-3.5 h-3.5" />שמירת {page.page}</Button>
                </div>
              </div>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
};

// ══════════════════════════════════════════════
// PRODUCTS TAB
// ══════════════════════════════════════════════
const emptyProduct: Omit<Product, "reviews"> = { image: "", title: "", description: "", price: "", slug: "", category: "", longDescription: "", features: [] };

const ProductsTab = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<any>(emptyProduct);
  const [isNew, setIsNew] = useState(false);

  useEffect(() => { getProducts().then(setProducts); }, []);

  const startNew = () => {
    setDraft({ ...emptyProduct, features: [] });
    setIsNew(true);
    setEditing("__new__");
  };

  const startEdit = (product: Product) => {
    setDraft({ ...product, features: product.features || [] });
    setIsNew(false);
    setEditing(product.slug);
  };

  const cancel = () => { setEditing(null); setIsNew(false); };

  const save = async () => {
    if (!draft.title || !draft.slug) { toast.error("שם ו-slug חובה"); return; }
    const featuresArr = typeof draft.features === "string" ? draft.features.split("\n").filter(Boolean) : draft.features;
    const data = { ...draft, features: featuresArr, reviews: draft.reviews || [] };
    if (isNew) {
      await addProduct(data);
    } else {
      await updateProduct(editing!, data);
    }
    setProducts(await getProducts());
    cancel();
    toast.success("מוצר נשמר!");
  };

  const remove = async (slug: string) => {
    await deleteProduct(slug);
    setProducts(await getProducts());
    toast.success("מוצר נמחק");
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-display font-semibold text-lg text-foreground">מוצרים ({products.length})</h3>
        <Button variant="cta" size="sm" onClick={startNew}><Plus className="w-4 h-4" />מוצר חדש</Button>
      </div>

      {editing && (
        <div className="bg-card rounded-xl border-2 border-accent p-5 mb-4 space-y-3">
          <h4 className="font-display font-semibold text-foreground">{isNew ? "מוצר חדש" : "עריכת מוצר"}</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label className={labelCls}>שם מוצר</label><input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} className={inputCls} /></div>
            <div><label className={labelCls}>Slug (אנגלית, ללא רווחים)</label><input value={draft.slug} onChange={(e) => setDraft({ ...draft, slug: e.target.value })} className={inputCls} dir="ltr" /></div>
            <div><label className={labelCls}>מחיר</label><input value={draft.price} onChange={(e) => setDraft({ ...draft, price: e.target.value })} className={inputCls} /></div>
            <div><label className={labelCls}>קטגוריה</label><input value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })} className={inputCls} placeholder="צעצועים / מזון / ציוד / מתנות" /></div>
            <div className="sm:col-span-2"><label className={labelCls}>URL תמונה</label><input value={draft.image} onChange={(e) => setDraft({ ...draft, image: e.target.value })} className={inputCls} dir="ltr" placeholder="https://... או /assets/..." /></div>
          </div>
          <div><label className={labelCls}>תיאור קצר</label><textarea value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} className={`${inputCls} min-h-[60px]`} /></div>
          <div><label className={labelCls}>תיאור מלא</label><textarea value={draft.longDescription} onChange={(e) => setDraft({ ...draft, longDescription: e.target.value })} className={`${inputCls} min-h-[100px]`} /></div>
          <div><label className={labelCls}>תכונות (שורה לכל תכונה)</label><textarea value={Array.isArray(draft.features) ? draft.features.join("\n") : draft.features} onChange={(e) => setDraft({ ...draft, features: e.target.value.split("\n") })} className={`${inputCls} min-h-[80px]`} /></div>
          {draft.image && (
            <div className="flex gap-2 items-center">
              <span className={labelCls}>תצוגה מקדימה:</span>
              <img src={draft.image} alt="preview" className="h-16 w-16 rounded-lg object-cover border border-border" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
            </div>
          )}
          <div className="flex gap-2">
            <Button variant="cta" onClick={save}><Save className="w-4 h-4" />שמירה</Button>
            <Button variant="outline" onClick={cancel}><X className="w-4 h-4" />ביטול</Button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {products.map((p) => (
          <div key={p.slug} className="bg-card rounded-lg border border-border p-3 flex items-center gap-3">
            <img src={p.image} alt={p.title} className="h-12 w-12 rounded-lg object-cover border border-border flex-shrink-0" onError={(e) => { (e.target as HTMLImageElement).src = '/placeholder.svg'; }} />
            <div className="flex-1 min-w-0">
              <p className="font-display font-medium text-foreground text-sm truncate">{p.title}</p>
              <p className="text-xs text-muted-foreground">{p.price} · {p.category}</p>
            </div>
            <div className="flex gap-1 flex-shrink-0">
              <Button variant="ghost" size="sm" onClick={() => startEdit(p)}><Pencil className="w-3.5 h-3.5" /></Button>
              <Button variant="ghost" size="sm" onClick={() => remove(p.slug)}><Trash2 className="w-3.5 h-3.5 text-destructive" /></Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ══════════════════════════════════════════════
// BLOG TAB
// ══════════════════════════════════════════════
const emptyArticle: BlogArticle = { image: "", title: "", excerpt: "", slug: "", readTime: "", author: "", authorEmoji: "", content: [] };

const BlogTab = () => {
  const [articles, setArticles] = useState<BlogArticle[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<any>(emptyArticle);
  const [isNew, setIsNew] = useState(false);

  useEffect(() => { getArticles().then(setArticles); }, []);

  const startNew = () => { setDraft({ ...emptyArticle, content: [] }); setIsNew(true); setEditing("__new__"); };
  const startEdit = (a: BlogArticle) => { setDraft({ ...a }); setIsNew(false); setEditing(a.slug); };
  const cancel = () => { setEditing(null); setIsNew(false); };

  const save = async () => {
    if (!draft.title || !draft.slug) { toast.error("כותרת ו-slug חובה"); return; }
    const contentArr = typeof draft.content === "string" ? draft.content.split("\n---\n") : draft.content;
    const data = { ...draft, content: contentArr };
    if (isNew) await addArticle(data);
    else await updateArticle(editing!, data);
    setArticles(await getArticles());
    cancel();
    toast.success("מאמר נשמר!");
  };

  const remove = async (slug: string) => {
    await deleteArticle(slug);
    setArticles(await getArticles());
    toast.success("מאמר נמחק");
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-display font-semibold text-lg text-foreground">מאמרים ({articles.length})</h3>
        <Button variant="cta" size="sm" onClick={startNew}><Plus className="w-4 h-4" />מאמר חדש</Button>
      </div>

      {editing && (
        <div className="bg-card rounded-xl border-2 border-accent p-5 mb-4 space-y-3">
          <h4 className="font-display font-semibold text-foreground">{isNew ? "מאמר חדש" : "עריכת מאמר"}</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label className={labelCls}>כותרת</label><input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} className={inputCls} /></div>
            <div><label className={labelCls}>Slug</label><input value={draft.slug} onChange={(e) => setDraft({ ...draft, slug: e.target.value })} className={inputCls} dir="ltr" /></div>
            <div><label className={labelCls}>מחבר</label><input value={draft.author} onChange={(e) => setDraft({ ...draft, author: e.target.value })} className={inputCls} /></div>
            <div><label className={labelCls}>אמוג׳י מחבר</label><input value={draft.authorEmoji} onChange={(e) => setDraft({ ...draft, authorEmoji: e.target.value })} className={inputCls} /></div>
            <div><label className={labelCls}>זמן קריאה</label><input value={draft.readTime} onChange={(e) => setDraft({ ...draft, readTime: e.target.value })} className={inputCls} placeholder="5 דקות קריאה" /></div>
            <div><label className={labelCls}>URL תמונה</label><input value={draft.image} onChange={(e) => setDraft({ ...draft, image: e.target.value })} className={inputCls} dir="ltr" /></div>
          </div>
          <div><label className={labelCls}>תקציר</label><textarea value={draft.excerpt} onChange={(e) => setDraft({ ...draft, excerpt: e.target.value })} className={`${inputCls} min-h-[60px]`} /></div>
          <div>
            <label className={labelCls}>תוכן (הפרידו פסקאות עם ---)</label>
            <textarea
              value={Array.isArray(draft.content) ? draft.content.join("\n---\n") : draft.content}
              onChange={(e) => setDraft({ ...draft, content: e.target.value })}
              className={`${inputCls} min-h-[200px] font-mono text-xs`}
              dir="rtl"
            />
          </div>
          <div className="flex gap-2">
            <Button variant="cta" onClick={save}><Save className="w-4 h-4" />שמירה</Button>
            <Button variant="outline" onClick={cancel}><X className="w-4 h-4" />ביטול</Button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {articles.map((a) => (
          <div key={a.slug} className="bg-card rounded-lg border border-border p-3 flex items-center gap-3">
            <img src={a.image} alt={a.title} className="h-12 w-16 rounded-lg object-cover border border-border flex-shrink-0" onError={(e) => { (e.target as HTMLImageElement).src = '/placeholder.svg'; }} />
            <div className="flex-1 min-w-0">
              <p className="font-display font-medium text-foreground text-sm truncate">{a.title}</p>
              <p className="text-xs text-muted-foreground">{a.author} {a.authorEmoji} · {a.readTime}</p>
            </div>
            <div className="flex gap-1 flex-shrink-0">
              <Button variant="ghost" size="sm" onClick={() => startEdit(a)}><Pencil className="w-3.5 h-3.5" /></Button>
              <Button variant="ghost" size="sm" onClick={() => remove(a.slug)}><Trash2 className="w-3.5 h-3.5 text-destructive" /></Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ══════════════════════════════════════════════
// SERVICES TAB
// ══════════════════════════════════════════════
const emptyService: Omit<ServiceProvider, "id"> = { name: "", profession: "", location: "", phone: "", whatsapp: "", description: "" };
const professionOptions = ["מאלף כלבים", "פנסיון / מלון כלבים", "צלם חיות מחמד", "דוג ווקר", "מטפח כלבים", "וטרינר", "מוסד לימודי"];

const ServicesTab = () => {
  const [services, setServicesState] = useState<ServiceProvider[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<any>(emptyService);
  const [isNew, setIsNew] = useState(false);

  useEffect(() => { getServices().then(setServicesState); }, []);

  const startNew = () => { setDraft({ ...emptyService }); setIsNew(true); setEditing("__new__"); };
  const startEdit = (s: ServiceProvider) => { setDraft({ ...s }); setIsNew(false); setEditing(s.id); };
  const cancel = () => { setEditing(null); setIsNew(false); };

  const save = async () => {
    if (!draft.name || !draft.profession) { toast.error("שם ומקצוע חובה"); return; }
    if (isNew) await addService(draft);
    else await updateService(editing!, draft);
    setServicesState(await getServices());
    cancel();
    toast.success("שירות נשמר!");
  };

  const remove = async (id: string) => {
    await deleteService(id);
    setServicesState(await getServices());
    toast.success("שירות נמחק");
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-display font-semibold text-lg text-foreground">נותני שירות ({services.length})</h3>
        <Button variant="cta" size="sm" onClick={startNew}><Plus className="w-4 h-4" />שירות חדש</Button>
      </div>

      {editing && (
        <div className="bg-card rounded-xl border-2 border-accent p-5 mb-4 space-y-3">
          <h4 className="font-display font-semibold text-foreground">{isNew ? "שירות חדש" : "עריכת שירות"}</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label className={labelCls}>שם</label><input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className={inputCls} /></div>
            <div>
              <label className={labelCls}>מקצוע</label>
              <select value={draft.profession} onChange={(e) => setDraft({ ...draft, profession: e.target.value })} className={inputCls}>
                <option value="">בחרו מקצוע</option>
                {professionOptions.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div><label className={labelCls}>מיקום</label><input value={draft.location} onChange={(e) => setDraft({ ...draft, location: e.target.value })} className={inputCls} /></div>
            <div><label className={labelCls}>טלפון</label><input value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} className={inputCls} dir="ltr" /></div>
            <div><label className={labelCls}>WhatsApp (אופציונלי)</label><input value={draft.whatsapp || ""} onChange={(e) => setDraft({ ...draft, whatsapp: e.target.value })} className={inputCls} dir="ltr" placeholder="972501234567" /></div>
          </div>
          <div><label className={labelCls}>תיאור</label><textarea value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} className={`${inputCls} min-h-[80px]`} /></div>
          <div className="flex gap-2">
            <Button variant="cta" onClick={save}><Save className="w-4 h-4" />שמירה</Button>
            <Button variant="outline" onClick={cancel}><X className="w-4 h-4" />ביטול</Button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {services.map((s) => (
          <div key={s.id} className="bg-card rounded-lg border border-border p-3 flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-accent/20 flex items-center justify-center flex-shrink-0">
              <Users className="w-5 h-5 text-accent" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-display font-medium text-foreground text-sm truncate">{s.name}</p>
              <p className="text-xs text-muted-foreground">{s.profession} · {s.location}</p>
            </div>
            <div className="flex gap-1 flex-shrink-0">
              <Button variant="ghost" size="sm" onClick={() => startEdit(s)}><Pencil className="w-3.5 h-3.5" /></Button>
              <Button variant="ghost" size="sm" onClick={() => remove(s.id)}><Trash2 className="w-3.5 h-3.5 text-destructive" /></Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ══════════════════════════════════════════════
// IMAGES TAB
// ══════════════════════════════════════════════
const imageSlots = [
  { key: "hero_image", label: "תמונת Hero ראשית" },
  { key: "about_team_image", label: "תמונת צוות (אודות)" },
  { key: "blog_default_image", label: "תמונת ברירת מחדל לבלוג" },
  { key: "shop_banner_image", label: "באנר חנות" },
];

const ImagesTab = () => {
  const { getContent, setContent } = useCMS();
  const [urls, setUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    const u: Record<string, string> = {};
    imageSlots.forEach((s) => { u[s.key] = getContent(s.key, ""); });
    setUrls(u);
  }, [getContent]);

  const saveImage = async (key: string) => {
    await setContent(key, urls[key]);
    toast.success("תמונה נשמרה!");
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground mb-2">הזינו URL של תמונה כדי להחליף את ברירת המחדל. השאירו ריק כדי לשמור את התמונה המקורית.</p>
      {imageSlots.map((slot) => (
        <div key={slot.key} className="bg-card rounded-xl border border-border p-4">
          <label className={labelCls}>{slot.label}</label>
          <div className="flex gap-2 items-end">
            <div className="flex-1">
              <input
                value={urls[slot.key] || ""}
                onChange={(e) => setUrls((p) => ({ ...p, [slot.key]: e.target.value }))}
                className={inputCls}
                dir="ltr"
                placeholder="https://example.com/image.jpg"
              />
            </div>
            <Button variant="warm" size="sm" onClick={() => saveImage(slot.key)}><Save className="w-4 h-4" /></Button>
          </div>
          {urls[slot.key] && (
            <img src={urls[slot.key]} alt={slot.label} className="mt-2 h-24 rounded-lg object-cover border border-border" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
          )}
        </div>
      ))}
    </div>
  );
};

// ══════════════════════════════════════════════
// SHOPIFY TAB
// ══════════════════════════════════════════════
const ShopifyTab = () => {
  const { settings, updateSettings } = useCMS();
  const [domain, setDomain] = useState(settings.shopifyDomain);
  const [token, setToken] = useState(settings.shopifyAccessToken);

  useEffect(() => { setDomain(settings.shopifyDomain); setToken(settings.shopifyAccessToken); }, [settings]);

  const save = async () => {
    await updateSettings({ shopifyDomain: domain, shopifyAccessToken: token });
  };

  return (
    <div className="bg-card rounded-xl border border-border p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-display font-semibold text-lg text-foreground">Shopify Integration</h3>
          <p className="text-muted-foreground text-sm">חברו את חנות ה-Shopify שלכם</p>
        </div>
        <Switch checked={settings.shopifyEnabled} onCheckedChange={(checked) => updateSettings({ shopifyEnabled: checked })} />
      </div>
      {settings.shopifyEnabled && (
        <div className="space-y-4 pt-4 border-t border-border">
          <div><label className={labelCls}>Shopify Domain</label><input value={domain} onChange={(e) => setDomain(e.target.value)} className={inputCls} dir="ltr" placeholder="your-store.myshopify.com" /></div>
          <div><label className={labelCls}>Storefront Access Token</label><input value={token} onChange={(e) => setToken(e.target.value)} className={inputCls} dir="ltr" type="password" placeholder="shpat_xxxxxxxxxxxxx" /></div>
          <Button variant="cta" onClick={save}><Save className="w-4 h-4" />שמירה</Button>
          <div className="bg-muted rounded-lg p-4 text-sm text-muted-foreground">
            <p className="font-display font-medium text-foreground mb-2">📋 הוראות חיבור:</p>
            <ol className="list-decimal list-inside space-y-1 text-xs">
              <li>היכנסו ל-Shopify Admin</li>
              <li>Settings → Apps → Develop apps</li>
              <li>צרו Custom App חדש</li>
              <li>הגדירו Storefront API scopes</li>
              <li>העתיקו את ה-Access Token</li>
              <li>הדביקו כאן ולחצו שמירה</li>
            </ol>
          </div>
        </div>
      )}
    </div>
  );
};

// ══════════════════════════════════════════════
// SETTINGS TAB
// ══════════════════════════════════════════════
const SettingsTab = () => {
  const { content, setContent, refreshContent } = useCMS();
  const [newPw, setNewPw] = useState("");
  const [confirm, setConfirm] = useState("");

  const savePw = () => {
    if (newPw.length < 4) { toast.error("סיסמה חייבת להיות לפחות 4 תווים"); return; }
    if (newPw !== confirm) { toast.error("הסיסמאות לא תואמות"); return; }
    localStorage.setItem("pawmate_admin_password", newPw);
    toast.success("סיסמה שונתה!");
    setNewPw(""); setConfirm("");
  };

  return (
    <div className="space-y-4">
      <div className="bg-card rounded-xl border border-border p-6">
        <h3 className="font-display font-semibold text-lg text-foreground mb-4">שינוי סיסמת מנהל</h3>
        <div className="space-y-3 max-w-sm">
          <input type="password" placeholder="סיסמה חדשה" value={newPw} onChange={(e) => setNewPw(e.target.value)} className={inputCls} />
          <input type="password" placeholder="אימות סיסמה" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={inputCls} />
          <Button variant="warm" onClick={savePw}>שמירת סיסמה</Button>
        </div>
      </div>

      <div className="bg-card rounded-xl border border-border p-6">
        <h3 className="font-display font-semibold text-lg text-foreground mb-2">מידע על המערכת</h3>
        <div className="text-sm text-muted-foreground space-y-1">
          <p>🗄️ אחסון: <strong>localStorage</strong></p>
          <p>🔄 למעבר ל-Supabase: ערכו <code className="bg-muted px-1 rounded text-xs">src/lib/contentStore.ts</code></p>
          <p>📦 תכנים שמורים: <strong>{Object.keys(content).length}</strong></p>
        </div>
      </div>

      <div className="bg-card rounded-xl border border-border p-6">
        <h3 className="font-display font-semibold text-lg text-foreground mb-2">ייצוא / ייבוא</h3>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => {
            const blob = new Blob([JSON.stringify(content, null, 2)], { type: "application/json" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url; a.download = "pawmate-content.json"; a.click();
            URL.revokeObjectURL(url);
            toast.success("יוצא בהצלחה");
          }}>ייצוא JSON</Button>
          <Button variant="outline" onClick={() => {
            const input = document.createElement("input");
            input.type = "file"; input.accept = ".json";
            input.onchange = async (e) => {
              const file = (e.target as HTMLInputElement).files?.[0];
              if (!file) return;
              try {
                const data = JSON.parse(await file.text());
                for (const [k, v] of Object.entries(data)) await setContent(k, v);
                await refreshContent();
                toast.success("יובא בהצלחה!");
              } catch { toast.error("קובץ לא תקין"); }
            };
            input.click();
          }}>ייבוא JSON</Button>
        </div>
      </div>
    </div>
  );
};

// ══════════════════════════════════════════════
// COLORS TAB
// ══════════════════════════════════════════════
const COLOR_VARS_KEY = "cms_color_overrides";

interface ColorDef {
  key: string;
  label: string;
  group: string;
}

const colorDefs: ColorDef[] = [
  // Main
  { key: "--background", label: "רקע", group: "ראשי" },
  { key: "--foreground", label: "טקסט", group: "ראשי" },
  { key: "--primary", label: "ראשי (כפתורים)", group: "ראשי" },
  { key: "--primary-foreground", label: "טקסט כפתור ראשי", group: "ראשי" },
  { key: "--secondary", label: "משני", group: "ראשי" },
  { key: "--secondary-foreground", label: "טקסט משני", group: "ראשי" },
  { key: "--accent", label: "אקסנט", group: "ראשי" },
  { key: "--accent-foreground", label: "טקסט אקסנט", group: "ראשי" },
  // UI
  { key: "--card", label: "כרטיס", group: "ממשק" },
  { key: "--card-foreground", label: "טקסט כרטיס", group: "ממשק" },
  { key: "--muted", label: "Muted", group: "ממשק" },
  { key: "--muted-foreground", label: "טקסט Muted", group: "ממשק" },
  { key: "--border", label: "גבול", group: "ממשק" },
  { key: "--input", label: "שדה קלט", group: "ממשק" },
  { key: "--ring", label: "טבעת פוקוס", group: "ממשק" },
  // Brand
  { key: "--cta", label: "CTA", group: "מותג" },
  { key: "--cta-foreground", label: "טקסט CTA", group: "מותג" },
  { key: "--warm-brown", label: "חום חם", group: "מותג" },
  { key: "--sage", label: "ירוק מרווה", group: "מותג" },
  { key: "--cream", label: "שמנת", group: "מותג" },
  { key: "--destructive", label: "הרסני", group: "מותג" },
  { key: "--destructive-foreground", label: "טקסט הרסני", group: "מותג" },
];

// HSL string "H S% L%" <-> hex conversion helpers
function hslToHex(hsl: string): string {
  const parts = hsl.trim().split(/\s+/);
  const h = parseFloat(parts[0]) || 0;
  const s = (parseFloat(parts[1]) || 0) / 100;
  const l = (parseFloat(parts[2]) || 0) / 100;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color).toString(16).padStart(2, "0");
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

function hexToHsl(hex: string): string {
  let r = 0, g = 0, b = 0;
  if (hex.length === 4) {
    r = parseInt(hex[1] + hex[1], 16); g = parseInt(hex[2] + hex[2], 16); b = parseInt(hex[3] + hex[3], 16);
  } else if (hex.length === 7) {
    r = parseInt(hex.slice(1, 3), 16); g = parseInt(hex.slice(3, 5), 16); b = parseInt(hex.slice(5, 7), 16);
  }
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
    else if (max === g) h = ((b - r) / d + 2) * 60;
    else h = ((r - g) / d + 4) * 60;
  }
  return `${Math.round(h)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

// Get current CSS var value from :root
function getCurrentHsl(varName: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
}

// Apply color overrides to :root
export function applyColorOverrides() {
  const raw = localStorage.getItem(COLOR_VARS_KEY);
  if (!raw) return;
  try {
    const overrides: Record<string, string> = JSON.parse(raw);
    Object.entries(overrides).forEach(([k, v]) => {
      document.documentElement.style.setProperty(k, v);
    });
  } catch { /* ignore */ }
}

const ColorsTab = () => {
  const [colors, setColors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState<Record<string, string>>({});

  useEffect(() => {
    // Load saved overrides, then fill current values
    const raw = localStorage.getItem(COLOR_VARS_KEY);
    const overrides: Record<string, string> = raw ? JSON.parse(raw) : {};
    const c: Record<string, string> = {};
    colorDefs.forEach((d) => {
      c[d.key] = overrides[d.key] || getCurrentHsl(d.key);
    });
    setColors(c);
    setSaved(overrides);
  }, []);

  const setColor = (key: string, hex: string) => {
    const hsl = hexToHsl(hex);
    setColors((prev) => ({ ...prev, [key]: hsl }));
    // Live preview
    document.documentElement.style.setProperty(key, hsl);
  };

  const saveColors = () => {
    // Only save non-default overrides
    const overrides: Record<string, string> = {};
    colorDefs.forEach((d) => {
      if (colors[d.key]) overrides[d.key] = colors[d.key];
    });
    localStorage.setItem(COLOR_VARS_KEY, JSON.stringify(overrides));
    setSaved(overrides);
    toast.success("צבעים נשמרו!");
  };

  const resetColors = () => {
    localStorage.removeItem(COLOR_VARS_KEY);
    colorDefs.forEach((d) => {
      document.documentElement.style.removeProperty(d.key);
    });
    const c: Record<string, string> = {};
    colorDefs.forEach((d) => { c[d.key] = getCurrentHsl(d.key); });
    setColors(c);
    setSaved({});
    toast.success("הצבעים אופסו לברירת המחדל");
  };

  const groups = Array.from(new Set(colorDefs.map((d) => d.group)));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-display font-bold text-xl text-foreground">🎨 עריכת צבעי האתר</h2>
        <div className="flex gap-2">
          <Button variant="outline" onClick={resetColors} className="gap-1.5">
            <X className="w-4 h-4" />
            איפוס
          </Button>
          <Button onClick={saveColors} className="gap-1.5">
            <Save className="w-4 h-4" />
            שמירה
          </Button>
        </div>
      </div>

      <p className="text-sm text-muted-foreground">
        שנו צבעים בזמן אמת — התצוגה מתעדכנת מיידית. לחצו שמירה כדי לשמור לצמיתות.
      </p>

      <Accordion type="multiple" defaultValue={groups} className="space-y-3">
        {groups.map((group) => (
          <AccordionItem key={group} value={group} className="bg-card rounded-xl border border-border px-5">
            <AccordionTrigger className="font-display font-semibold text-base">{group}</AccordionTrigger>
            <AccordionContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 py-2">
                {colorDefs.filter((d) => d.group === group).map((d) => (
                  <div key={d.key} className="flex items-center gap-3 bg-background rounded-lg p-3 border border-border">
                    <input
                      type="color"
                      value={hslToHex(colors[d.key] || "0 0% 0%")}
                      onChange={(e) => setColor(d.key, e.target.value)}
                      className="w-10 h-10 rounded-lg border border-input cursor-pointer shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-foreground">{d.label}</div>
                      <div className="text-xs text-muted-foreground font-mono truncate">{colors[d.key] || ""}</div>
                    </div>
                  </div>
                ))}
              </div>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>

      {/* Preview */}
      <div className="bg-card rounded-xl border border-border p-6 space-y-4">
        <h3 className="font-display font-semibold text-foreground">תצוגה מקדימה</h3>
        <div className="flex flex-wrap gap-3">
          <Button>כפתור ראשי</Button>
          <Button variant="secondary">כפתור משני</Button>
          <Button variant="cta">כפתור CTA</Button>
          <Button variant="warm">כפתור חם</Button>
          <Button variant="destructive">מחיקה</Button>
          <Button variant="outline">קו מתאר</Button>
        </div>
        <div className="flex gap-3">
          <div className="w-20 h-20 rounded-lg bg-primary flex items-center justify-center text-primary-foreground text-xs font-medium">ראשי</div>
          <div className="w-20 h-20 rounded-lg bg-secondary flex items-center justify-center text-secondary-foreground text-xs font-medium">משני</div>
          <div className="w-20 h-20 rounded-lg bg-accent flex items-center justify-center text-accent-foreground text-xs font-medium">אקסנט</div>
          <div className="w-20 h-20 rounded-lg bg-muted flex items-center justify-center text-muted-foreground text-xs font-medium">Muted</div>
          <div className="w-20 h-20 rounded-lg bg-cta flex items-center justify-center text-cta-foreground text-xs font-medium">CTA</div>
        </div>
        <p className="text-sm text-muted-foreground">טקסט Muted לדוגמה על רקע הדף</p>
      </div>
    </div>
  );
};

export default AdminPage;
