import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Save, Layout as LayoutIcon, Navigation, FootprintsIcon, Settings, ShoppingBag, FileText, Users, Image as ImageIcon, Palette, Tag, FolderOpen, Mail, CreditCard } from "lucide-react";

import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ImageUploadField } from "@/components/admin/ImageUploadField";
import ProvidersAdmin from "@/components/admin/ProvidersAdmin";
import FeaturesAdmin from "@/components/admin/FeaturesAdmin";
import TagsAdmin from "@/components/admin/TagsAdmin";
import CategoriesAdmin from "@/components/admin/CategoriesAdmin";
import UniversalBlocksAdmin from "@/components/admin/UniversalBlocksAdmin";
import SubscriptionPlansAdmin from "@/components/admin/SubscriptionPlansAdmin";
import ContactSubmissionsAdmin from "@/components/admin/ContactSubmissionsAdmin";
import { useCMS } from "@/contexts/CMSContext";
import { ContentTab, ProductsTab, BlogTab, ImagesTab, StylingTab } from "./CMSPage";
import {
  hexToHsl,
  getNavSettings, setNavSettings as saveNavSettings, type NavSettings,
  getFooterSettings, setFooterSettings as saveFooterSettings, type FooterSettings,
  getTemplateSettings, setTemplateSettings as saveTemplateSettings, type TemplateSettings,
  applyTemplateOverrides,
} from "@/lib/componentStyles";

const inputCls = "w-full rounded-lg border border-input bg-background p-2.5 text-sm text-foreground";
const labelCls = "block text-xs font-display font-medium text-foreground mb-1";

const defaultNavTabs = [
  { label: "ראשי", path: "/" },
  { label: "חנות", path: "/shop" },
  { label: "בלוג", path: "/blog" },
  { label: "שירותים", path: "/services" },
  { label: "אודות", path: "/about" },
  { label: "צור קשר", path: "/contact" },
];

const TemplateTab = () => {
  const [settings, setSettings] = useState<TemplateSettings>({});

  useEffect(() => {
    getTemplateSettings().then(setSettings);
  }, []);

  const save = async () => {
    await saveTemplateSettings(settings);
    await applyTemplateOverrides();
    toast.success("התבנית נשמרה!");
  };

  const reset = async () => {
    await saveTemplateSettings({});
    document.documentElement.style.removeProperty("--background");
    setSettings({});
    toast.success("התבנית אופסה");
  };

  return (
    <div className="space-y-6">
      <div className="bg-card rounded-xl border border-border p-6">
        <h3 className="font-display font-semibold text-lg text-foreground mb-4">צבע רקע כללי</h3>
        <p className="text-sm text-muted-foreground mb-4">הגדירו את צבע הרקע הגלובלי של האתר</p>
        <div className="flex items-center gap-4">
          <input
            type="color"
            value={settings.bgColor || "#F5F0E1"}
            onChange={(event) => {
              setSettings({ ...settings, bgColor: event.target.value });
              document.documentElement.style.setProperty("--background", hexToHsl(event.target.value));
            }}
            className="w-16 h-16 rounded-xl border-2 border-input cursor-pointer"
          />
          <div>
            <p className="text-sm font-medium text-foreground">צבע רקע נוכחי</p>
            <p className="text-xs text-muted-foreground font-mono">{settings.bgColor || "ברירת מחדל"}</p>
          </div>
        </div>
        <div className="mt-4 flex gap-2">
          <Button onClick={save}><Save className="w-4 h-4" />שמירה</Button>
          <Button variant="outline" onClick={reset}>איפוס</Button>
        </div>
      </div>
    </div>
  );
};

const NavigationTab = () => {
  const [nav, setNav] = useState<NavSettings>({});

  useEffect(() => {
    void (async () => {
      const saved = await getNavSettings();
      setNav({
        bgColor: saved.bgColor || "",
        textColor: saved.textColor || "",
        activeTabBgColor: saved.activeTabBgColor || "",
        activeTabTextColor: saved.activeTabTextColor || "",
        logoUrl: saved.logoUrl || "",
        brandName: saved.brandName || "PAWMATE",
        visibleTabs: saved.visibleTabs || defaultNavTabs.map((tab) => tab.path),
      });
    })();
  }, []);

  const toggleTab = (path: string) => {
    const visible = nav.visibleTabs || defaultNavTabs.map((tab) => tab.path);
    setNav({
      ...nav,
      visibleTabs: visible.includes(path)
        ? visible.filter((currentPath) => currentPath !== path)
        : [...visible, path],
    });
  };

  const save = async () => {
    await saveNavSettings(nav);
    toast.success("הניווט נשמר. רעננו את הדף כדי לראות שינויים.");
    window.location.reload();
  };

  const colorField = (label: string, key: keyof NavSettings, fallback: string) => (
    <div className="flex items-center gap-3 rounded-lg border border-border bg-background p-3">
      <input
        type="color"
        value={(nav[key] as string) || fallback}
        onChange={(event) => setNav({ ...nav, [key]: event.target.value })}
        className="h-10 w-10 shrink-0 cursor-pointer rounded-lg border border-input"
      />
      <div>
        <p className="text-sm font-medium text-foreground">{label}</p>
        <p className="font-mono text-xs text-muted-foreground">{(nav[key] as string) || "ברירת מחדל"}</p>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="bg-card rounded-xl border border-border p-6">
        <h3 className="font-display font-semibold text-lg text-foreground mb-4">לוגו</h3>
        <ImageUploadField
          label="Logo URL"
          value={nav.logoUrl || ""}
          folder="branding"
          placeholder="https://example.com/logo.png"
          onChange={(logoUrl) => setNav({ ...nav, logoUrl })}
        />
        <div className="mt-4">
          <label className={labelCls}>שם מותג</label>
          <input value={nav.brandName || ""} onChange={(event) => setNav({ ...nav, brandName: event.target.value })} className={inputCls} />
        </div>
      </div>

      <div className="bg-card rounded-xl border border-border p-6">
        <h3 className="font-display font-semibold text-lg text-foreground mb-4">צבעי ניווט</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {colorField("רקע ניווט", "bgColor", "#F5F0E1")}
          {colorField("צבע טקסט", "textColor", "#2B2B2B")}
          {colorField("רקע טאב פעיל", "activeTabBgColor", "#8B6E4E")}
          {colorField("טקסט טאב פעיל", "activeTabTextColor", "#F5F0E1")}
        </div>
      </div>

      <div className="bg-card rounded-xl border border-border p-6">
        <h3 className="font-display font-semibold text-lg text-foreground mb-4">טאבים גלויים</h3>
        <p className="text-sm text-muted-foreground mb-3">בחרו אילו עמודים להציג בניווט</p>
        <div className="space-y-2">
          {defaultNavTabs.map((tab) => (
            <label key={tab.path} className="flex cursor-pointer items-center gap-3 rounded-lg border border-border bg-background p-3 hover:bg-muted/50 transition-colors">
              <input
                type="checkbox"
                checked={(nav.visibleTabs || []).includes(tab.path)}
                onChange={() => toggleTab(tab.path)}
                className="h-4 w-4 rounded accent-primary"
              />
              <span className="text-sm font-medium text-foreground">{tab.label}</span>
              <span className="font-mono text-xs text-muted-foreground">{tab.path}</span>
            </label>
          ))}
        </div>
      </div>

      <Button variant="cta" onClick={save}><Save className="w-4 h-4" />שמירת ניווט</Button>
    </div>
  );
};

const FooterTab = () => {
  const [footer, setFooter] = useState<FooterSettings>({});

  useEffect(() => {
    void (async () => {
      const saved = await getFooterSettings();
      setFooter({
        bgColor: saved.bgColor || "",
        textColor: saved.textColor || "",
        brandName: saved.brandName || "PAWMATE",
        tagline: saved.tagline || "בשבילם, בשבילכם, במקום אחד.",
        copyrightText: saved.copyrightText || "© 2026 PAWMATE. כל הזכויות שמורות.",
        quickLinks: saved.quickLinks || [
          { label: "חנות", path: "/shop" },
          { label: "שירותים", path: "/services" },
          { label: "בלוג", path: "/blog" },
        ],
        infoLinks: saved.infoLinks || [
          { label: "אודות", path: "/about" },
          { label: "צור קשר", path: "/contact" },
        ],
        comingSoon: saved.comingSoon || [
          "גני כלבים לפי אזור",
          "לוח אירועים קהילתי",
          "דירוגים וביקורות",
          "קורסים אונליין",
        ],
      });
    })();
  }, []);

  const save = async () => {
    await saveFooterSettings(footer);
    toast.success("הפוטר נשמר. רעננו את הדף כדי לראות שינויים.");
    window.location.reload();
  };

  const updateQuickLink = (index: number, field: "label" | "path", value: string) => {
    const links = [...(footer.quickLinks || [])];
    links[index] = { ...links[index], [field]: value };
    setFooter({ ...footer, quickLinks: links });
  };

  const updateInfoLink = (index: number, field: "label" | "path", value: string) => {
    const links = [...(footer.infoLinks || [])];
    links[index] = { ...links[index], [field]: value };
    setFooter({ ...footer, infoLinks: links });
  };

  const updateComingSoon = (index: number, value: string) => {
    const items = [...(footer.comingSoon || [])];
    items[index] = value;
    setFooter({ ...footer, comingSoon: items });
  };

  return (
    <div className="space-y-6">
      <div className="bg-card rounded-xl border border-border p-6">
        <h3 className="font-display font-semibold text-lg text-foreground mb-4">צבעי פוטר</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex items-center gap-3 rounded-lg border border-border bg-background p-3">
            <input type="color" value={footer.bgColor || "#8B6E4E"} onChange={(event) => setFooter({ ...footer, bgColor: event.target.value })} className="h-10 w-10 shrink-0 cursor-pointer rounded-lg border border-input" />
            <div><p className="text-sm font-medium text-foreground">רקע פוטר</p></div>
          </div>
          <div className="flex items-center gap-3 rounded-lg border border-border bg-background p-3">
            <input type="color" value={footer.textColor || "#F5F0E1"} onChange={(event) => setFooter({ ...footer, textColor: event.target.value })} className="h-10 w-10 shrink-0 cursor-pointer rounded-lg border border-input" />
            <div><p className="text-sm font-medium text-foreground">צבע טקסט</p></div>
          </div>
        </div>
      </div>

      <div className="bg-card rounded-xl border border-border p-6 space-y-3">
        <h3 className="font-display font-semibold text-lg text-foreground mb-2">טקסטים</h3>
        <div><label className={labelCls}>שם מותג</label><input value={footer.brandName || ""} onChange={(event) => setFooter({ ...footer, brandName: event.target.value })} className={inputCls} /></div>
        <div><label className={labelCls}>סלוגן</label><input value={footer.tagline || ""} onChange={(event) => setFooter({ ...footer, tagline: event.target.value })} className={inputCls} /></div>
        <div><label className={labelCls}>טקסט זכויות יוצרים</label><input value={footer.copyrightText || ""} onChange={(event) => setFooter({ ...footer, copyrightText: event.target.value })} className={inputCls} /></div>
      </div>

      <div className="bg-card rounded-xl border border-border p-6 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-semibold text-lg text-foreground">ניווט מהיר</h3>
          <Button variant="ghost" size="sm" onClick={() => setFooter({ ...footer, quickLinks: [...(footer.quickLinks || []), { label: "", path: "" }] })}>הוספה</Button>
        </div>
        {(footer.quickLinks || []).map((link, index) => (
          <div key={index} className="flex items-center gap-2">
            <input value={link.label} onChange={(event) => updateQuickLink(index, "label", event.target.value)} className={inputCls} placeholder="תווית" />
            <input value={link.path} onChange={(event) => updateQuickLink(index, "path", event.target.value)} className={inputCls} placeholder="/path" dir="ltr" />
            <Button variant="ghost" size="sm" onClick={() => setFooter({ ...footer, quickLinks: (footer.quickLinks || []).filter((_, currentIndex) => currentIndex !== index) })}>מחיקה</Button>
          </div>
        ))}
      </div>

      <div className="bg-card rounded-xl border border-border p-6 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-semibold text-lg text-foreground">מידע</h3>
          <Button variant="ghost" size="sm" onClick={() => setFooter({ ...footer, infoLinks: [...(footer.infoLinks || []), { label: "", path: "" }] })}>הוספה</Button>
        </div>
        {(footer.infoLinks || []).map((link, index) => (
          <div key={index} className="flex items-center gap-2">
            <input value={link.label} onChange={(event) => updateInfoLink(index, "label", event.target.value)} className={inputCls} placeholder="תווית" />
            <input value={link.path} onChange={(event) => updateInfoLink(index, "path", event.target.value)} className={inputCls} placeholder="/path" dir="ltr" />
            <Button variant="ghost" size="sm" onClick={() => setFooter({ ...footer, infoLinks: (footer.infoLinks || []).filter((_, currentIndex) => currentIndex !== index) })}>מחיקה</Button>
          </div>
        ))}
      </div>

      <div className="bg-card rounded-xl border border-border p-6 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-semibold text-lg text-foreground">בקרוב</h3>
          <Button variant="ghost" size="sm" onClick={() => setFooter({ ...footer, comingSoon: [...(footer.comingSoon || []), ""] })}>הוספה</Button>
        </div>
        {(footer.comingSoon || []).map((item, index) => (
          <div key={index} className="flex items-center gap-2">
            <input value={item} onChange={(event) => updateComingSoon(index, event.target.value)} className={inputCls} />
            <Button variant="ghost" size="sm" onClick={() => setFooter({ ...footer, comingSoon: (footer.comingSoon || []).filter((_, currentIndex) => currentIndex !== index) })}>מחיקה</Button>
          </div>
        ))}
      </div>

      <Button variant="cta" onClick={save}><Save className="w-4 h-4" />שמירת פוטר</Button>
    </div>
  );
};

const DashboardSettingsTab = () => {
  const { content, setContent, refreshContent } = useCMS();
  const [newPw, setNewPw] = useState("");
  const [confirm, setConfirm] = useState("");

  const savePw = () => {
    if (newPw.length < 8) {
      toast.error("לסיסמה מאובטחת מומלץ לפחות 8 תווים");
      return;
    }
    if (newPw !== confirm) {
      toast.error("הסיסמאות לא תואמות");
      return;
    }
    toast.info("סיסמת admin מנוהלת דרך Supabase Auth. עדכנו אותה דרך Supabase או מסך איפוס הסיסמה.");
    setNewPw("");
    setConfirm("");
  };

  return (
    <div className="space-y-4">
      <div className="bg-card rounded-xl border border-border p-6">
        <h3 className="font-display font-semibold text-lg text-foreground mb-4">שינוי סיסמת מנהל</h3>
        <p className="text-sm text-muted-foreground mb-3">אימות מנהלים מתבצע דרך Supabase Auth ולא דרך local storage.</p>
        <div className="space-y-3 max-w-sm">
          <input type="password" placeholder="סיסמה חדשה" value={newPw} onChange={(event) => setNewPw(event.target.value)} className={inputCls} />
          <input type="password" placeholder="אימות סיסמה" value={confirm} onChange={(event) => setConfirm(event.target.value)} className={inputCls} />
          <Button variant="warm" onClick={savePw}>שמירת סיסמה</Button>
        </div>
      </div>

      <div className="bg-card rounded-xl border border-border p-6">
        <h3 className="font-display font-semibold text-lg text-foreground mb-2">ייצוא / ייבוא</h3>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => {
            const blob = new Blob([JSON.stringify(content, null, 2)], { type: "application/json" });
            const url = URL.createObjectURL(blob);
            const anchor = document.createElement("a");
            anchor.href = url;
            anchor.download = "pawmate-content.json";
            anchor.click();
            URL.revokeObjectURL(url);
            toast.success("יוצא בהצלחה");
          }}>ייצוא JSON</Button>
          <Button variant="outline" onClick={() => {
            const input = document.createElement("input");
            input.type = "file";
            input.accept = ".json";
            input.onchange = async (event) => {
              const file = (event.target as HTMLInputElement).files?.[0];
              if (!file) return;
              try {
                const data = JSON.parse(await file.text());
                for (const [key, value] of Object.entries(data)) {
                  await setContent(key, value);
                }
                await refreshContent();
                toast.success("יובא בהצלחה!");
              } catch {
                toast.error("קובץ לא תקין");
              }
            };
            input.click();
          }}>ייבוא JSON</Button>
        </div>
      </div>
    </div>
  );
};

const AdminPage = () => {
  const { isAdmin } = useCMS();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAdmin) {
      navigate("/admin/login");
    }
  }, [isAdmin, navigate]);

  if (!isAdmin) return null;

  return (
    <Layout>
      <section className="section-padding">
        <div className="container-main">
          <div className="mb-8">
            <h1 className="font-display text-3xl font-bold text-foreground">לוח בקרה</h1>
            <p className="mt-1 text-sm text-muted-foreground">ניהול תוכן, ניווט, פוטר, מוצרים, שירותים ועיצוב מתוך מסך אחד</p>
          </div>

          <Tabs defaultValue="universal" dir="rtl">
            <TabsList className="mb-6 flex-wrap h-auto gap-1">
              <TabsTrigger value="universal" className="gap-1.5"><LayoutIcon className="w-4 h-4" />Universal Builder</TabsTrigger>
              <TabsTrigger value="template" className="gap-1.5"><LayoutIcon className="w-4 h-4" />תבנית</TabsTrigger>
              <TabsTrigger value="navigation" className="gap-1.5"><Navigation className="w-4 h-4" />ניווט</TabsTrigger>
              <TabsTrigger value="footer" className="gap-1.5"><FootprintsIcon className="w-4 h-4" />פוטר</TabsTrigger>
              <TabsTrigger value="dashboard" className="gap-1.5"><Settings className="w-4 h-4" />הגדרות</TabsTrigger>
              <TabsTrigger value="content" className="gap-1.5"><LayoutIcon className="w-4 h-4" />תוכן</TabsTrigger>
              <TabsTrigger value="products" className="gap-1.5"><ShoppingBag className="w-4 h-4" />מוצרים</TabsTrigger>
              <TabsTrigger value="blog" className="gap-1.5"><FileText className="w-4 h-4" />בלוג</TabsTrigger>
              <TabsTrigger value="providers" className="gap-1.5"><Users className="w-4 h-4" />נותני שירות</TabsTrigger>
              <TabsTrigger value="plans" className="gap-1.5"><CreditCard className="w-4 h-4" />מנויים</TabsTrigger>
              <TabsTrigger value="submissions" className="gap-1.5"><Mail className="w-4 h-4" />פניות</TabsTrigger>
              <TabsTrigger value="features" className="gap-1.5"><Settings className="w-4 h-4" />תכונות</TabsTrigger>
              <TabsTrigger value="categories" className="gap-1.5"><FolderOpen className="w-4 h-4" />קטגוריות</TabsTrigger>
              <TabsTrigger value="tags" className="gap-1.5"><Tag className="w-4 h-4" />תגיות</TabsTrigger>
              <TabsTrigger value="images" className="gap-1.5"><ImageIcon className="w-4 h-4" />תמונות</TabsTrigger>
              <TabsTrigger value="styling" className="gap-1.5"><Palette className="w-4 h-4" />עיצוב רכיבים</TabsTrigger>
            </TabsList>

            <TabsContent value="universal"><UniversalBlocksAdmin /></TabsContent>
            <TabsContent value="template"><TemplateTab /></TabsContent>
            <TabsContent value="navigation"><NavigationTab /></TabsContent>
            <TabsContent value="footer"><FooterTab /></TabsContent>
            <TabsContent value="dashboard"><DashboardSettingsTab /></TabsContent>
            <TabsContent value="content"><ContentTab /></TabsContent>
            <TabsContent value="products"><ProductsTab /></TabsContent>
            <TabsContent value="blog"><BlogTab /></TabsContent>
            <TabsContent value="providers"><ProvidersAdmin /></TabsContent>
            <TabsContent value="plans"><SubscriptionPlansAdmin /></TabsContent>
            <TabsContent value="submissions"><ContactSubmissionsAdmin /></TabsContent>
            <TabsContent value="features"><FeaturesAdmin /></TabsContent>
            <TabsContent value="categories"><CategoriesAdmin /></TabsContent>
            <TabsContent value="tags"><TagsAdmin /></TabsContent>
            <TabsContent value="images"><ImagesTab /></TabsContent>
            <TabsContent value="styling"><StylingTab /></TabsContent>
          </Tabs>
        </div>
      </section>
    </Layout>
  );
};

export default AdminPage;

