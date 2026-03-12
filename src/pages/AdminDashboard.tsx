import { useState, useEffect } from "react";
import { useCMS } from "@/contexts/CMSContext";
import { useNavigate, Link } from "react-router-dom";
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { hexToHsl } from "@/lib/componentStyles";
import { Save, Layout as LayoutIcon, Navigation, FootprintsIcon, Settings, ExternalLink, Trash2, Plus, X, Upload } from "lucide-react";
import {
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

const AdminDashboard = () => {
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
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="font-display font-bold text-3xl text-foreground">לוח בקרה ⚙️</h1>
              <p className="text-muted-foreground text-sm mt-1">ניהול תבנית, ניווט, פוטר ועיצוב כללי</p>
            </div>
            <Link to="/admin/cms">
              <Button variant="cta" className="gap-2">
                <ExternalLink className="w-4 h-4" />
                מערכת ניהול תוכן (CMS)
              </Button>
            </Link>
          </div>

          <Tabs defaultValue="template" dir="rtl">
            <TabsList className="mb-6 flex-wrap h-auto gap-1">
              <TabsTrigger value="template" className="gap-1.5"><LayoutIcon className="w-4 h-4" />תבנית</TabsTrigger>
              <TabsTrigger value="navigation" className="gap-1.5"><Navigation className="w-4 h-4" />ניווט</TabsTrigger>
              <TabsTrigger value="footer" className="gap-1.5"><FootprintsIcon className="w-4 h-4" />פוטר</TabsTrigger>
              <TabsTrigger value="settings" className="gap-1.5"><Settings className="w-4 h-4" />הגדרות</TabsTrigger>
            </TabsList>

            <TabsContent value="template"><TemplateTab /></TabsContent>
            <TabsContent value="navigation"><NavigationTab /></TabsContent>
            <TabsContent value="footer"><FooterTab /></TabsContent>
            <TabsContent value="settings"><DashboardSettingsTab /></TabsContent>
          </Tabs>
        </div>
      </section>
    </Layout>
  );
};

// ── TEMPLATE TAB ──
const TemplateTab = () => {
  const [settings, setSettings] = useState<TemplateSettings>({});

  useEffect(() => {
    setSettings(getTemplateSettings());
  }, []);

  const save = () => {
    saveTemplateSettings(settings);
    applyTemplateOverrides();
    toast.success("תבנית נשמרה!");
  };

  const reset = () => {
    saveTemplateSettings({});
    document.documentElement.style.removeProperty("--background");
    setSettings({});
    toast.success("התבנית אופסה");
  };

  return (
    <div className="space-y-6">
      <div className="bg-card rounded-xl border border-border p-6">
        <h3 className="font-display font-semibold text-lg text-foreground mb-4">🎨 צבע רקע כללי</h3>
        <p className="text-sm text-muted-foreground mb-4">הגדירו את צבע הרקע הגלובלי של האתר</p>
        <div className="flex items-center gap-4">
          <input
            type="color"
            value={settings.bgColor || "#F5F0E1"}
            onChange={(e) => {
              setSettings({ ...settings, bgColor: e.target.value });
              // Live preview
              const { hexToHsl } = require("@/lib/componentStyles");
              document.documentElement.style.setProperty("--background", hexToHsl(e.target.value));
            }}
            className="w-16 h-16 rounded-xl border-2 border-input cursor-pointer"
          />
          <div>
            <p className="text-sm font-medium text-foreground">צבע רקע נוכחי</p>
            <p className="text-xs text-muted-foreground font-mono">{settings.bgColor || "ברירת מחדל"}</p>
          </div>
        </div>
        <div className="flex gap-2 mt-4">
          <Button onClick={save}><Save className="w-4 h-4" />שמירה</Button>
          <Button variant="outline" onClick={reset}><X className="w-4 h-4" />איפוס</Button>
        </div>
      </div>
    </div>
  );
};

// ── NAVIGATION TAB ──
const NavigationTab = () => {
  const [nav, setNav] = useState<NavSettings>({});

  useEffect(() => {
    const saved = getNavSettings();
    setNav({
      bgColor: saved.bgColor || "",
      textColor: saved.textColor || "",
      activeTabBgColor: saved.activeTabBgColor || "",
      activeTabTextColor: saved.activeTabTextColor || "",
      logoUrl: saved.logoUrl || "",
      brandName: saved.brandName || "PAWMATE",
      visibleTabs: saved.visibleTabs || defaultNavTabs.map(t => t.path),
    });
  }, []);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { toast.error("הקובץ גדול מדי (מקסימום 2MB)"); return; }
    const reader = new FileReader();
    reader.onload = () => {
      setNav({ ...nav, logoUrl: reader.result as string });
    };
    reader.readAsDataURL(file);
  };

  const toggleTab = (path: string) => {
    const visible = nav.visibleTabs || defaultNavTabs.map(t => t.path);
    if (visible.includes(path)) {
      setNav({ ...nav, visibleTabs: visible.filter(p => p !== path) });
    } else {
      setNav({ ...nav, visibleTabs: [...visible, path] });
    }
  };

  const save = () => {
    saveNavSettings(nav);
    toast.success("ניווט נשמר! רענו את הדף לראות שינויים.");
    window.location.reload();
  };

  const colorField = (label: string, key: keyof NavSettings, fallback: string) => (
    <div className="flex items-center gap-3 bg-background rounded-lg p-3 border border-border">
      <input
        type="color"
        value={(nav[key] as string) || fallback}
        onChange={(e) => setNav({ ...nav, [key]: e.target.value })}
        className="w-10 h-10 rounded-lg border border-input cursor-pointer shrink-0"
      />
      <div>
        <p className="text-sm font-medium text-foreground">{label}</p>
        <p className="text-xs text-muted-foreground font-mono">{(nav[key] as string) || "ברירת מחדל"}</p>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Logo */}
      <div className="bg-card rounded-xl border border-border p-6">
        <h3 className="font-display font-semibold text-lg text-foreground mb-4">🐾 לוגו</h3>
        <div className="flex items-center gap-6">
          <div className="w-20 h-20 rounded-xl border-2 border-dashed border-border flex items-center justify-center overflow-hidden bg-muted">
            {nav.logoUrl ? (
              <img src={nav.logoUrl} alt="Logo" className="w-full h-full object-contain" />
            ) : (
              <Upload className="w-6 h-6 text-muted-foreground" />
            )}
          </div>
          <div className="space-y-2">
            <label className="cursor-pointer">
              <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium cursor-pointer hover:opacity-90 transition-opacity">
                <Upload className="w-4 h-4" />
                העלאת לוגו
              </span>
            </label>
            {nav.logoUrl && (
              <Button variant="ghost" size="sm" onClick={() => setNav({ ...nav, logoUrl: "" })}>
                <Trash2 className="w-3.5 h-3.5" />הסרת לוגו
              </Button>
            )}
          </div>
        </div>
        <div className="mt-4">
          <label className={labelCls}>שם מותג</label>
          <input value={nav.brandName || ""} onChange={(e) => setNav({ ...nav, brandName: e.target.value })} className={inputCls} />
        </div>
      </div>

      {/* Colors */}
      <div className="bg-card rounded-xl border border-border p-6">
        <h3 className="font-display font-semibold text-lg text-foreground mb-4">🎨 צבעי ניווט</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {colorField("רקע ניווט", "bgColor", "#F5F0E1")}
          {colorField("צבע טקסט", "textColor", "#2B2B2B")}
          {colorField("רקע טאב פעיל", "activeTabBgColor", "#8B6E4E")}
          {colorField("טקסט טאב פעיל", "activeTabTextColor", "#F5F0E1")}
        </div>
      </div>

      {/* Visible Tabs */}
      <div className="bg-card rounded-xl border border-border p-6">
        <h3 className="font-display font-semibold text-lg text-foreground mb-4">📑 טאבים גלויים</h3>
        <p className="text-sm text-muted-foreground mb-3">בחרו אילו עמודים להציג בניווט</p>
        <div className="space-y-2">
          {defaultNavTabs.map((tab) => (
            <label key={tab.path} className="flex items-center gap-3 bg-background rounded-lg p-3 border border-border cursor-pointer hover:bg-muted/50 transition-colors">
              <input
                type="checkbox"
                checked={(nav.visibleTabs || []).includes(tab.path)}
                onChange={() => toggleTab(tab.path)}
                className="w-4 h-4 rounded accent-primary"
              />
              <span className="text-sm font-medium text-foreground">{tab.label}</span>
              <span className="text-xs text-muted-foreground font-mono">{tab.path}</span>
            </label>
          ))}
        </div>
      </div>

      <Button variant="cta" onClick={save} className="gap-1.5"><Save className="w-4 h-4" />שמירת ניווט</Button>
    </div>
  );
};

// ── FOOTER TAB ──
const FooterTab = () => {
  const [footer, setFooter] = useState<FooterSettings>({});

  useEffect(() => {
    const saved = getFooterSettings();
    setFooter({
      bgColor: saved.bgColor || "",
      textColor: saved.textColor || "",
      brandName: saved.brandName || "PAWMATE",
      tagline: saved.tagline || "בשבילם, בשבילכם, במקום אחד.",
      copyrightText: saved.copyrightText || "© 2026 PAWMATE. כל הזכויות שמורות. 🐶",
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
        "🐾 גני כלבים לפי אזור",
        "📅 לוח אירועים קהילתי",
        "⭐ דירוגים וביקורות",
        "🎓 קורסים אונליין",
      ],
    });
  }, []);

  const save = () => {
    saveFooterSettings(footer);
    toast.success("פוטר נשמר! רענו את הדף לראות שינויים.");
    window.location.reload();
  };

  const updateQuickLink = (i: number, field: "label" | "path", val: string) => {
    const links = [...(footer.quickLinks || [])];
    links[i] = { ...links[i], [field]: val };
    setFooter({ ...footer, quickLinks: links });
  };

  const updateInfoLink = (i: number, field: "label" | "path", val: string) => {
    const links = [...(footer.infoLinks || [])];
    links[i] = { ...links[i], [field]: val };
    setFooter({ ...footer, infoLinks: links });
  };

  const updateComingSoon = (i: number, val: string) => {
    const items = [...(footer.comingSoon || [])];
    items[i] = val;
    setFooter({ ...footer, comingSoon: items });
  };

  return (
    <div className="space-y-6">
      {/* Colors */}
      <div className="bg-card rounded-xl border border-border p-6">
        <h3 className="font-display font-semibold text-lg text-foreground mb-4">🎨 צבעי פוטר</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex items-center gap-3 bg-background rounded-lg p-3 border border-border">
            <input type="color" value={footer.bgColor || "#8B6E4E"} onChange={(e) => setFooter({ ...footer, bgColor: e.target.value })} className="w-10 h-10 rounded-lg border border-input cursor-pointer shrink-0" />
            <div><p className="text-sm font-medium text-foreground">רקע פוטר</p></div>
          </div>
          <div className="flex items-center gap-3 bg-background rounded-lg p-3 border border-border">
            <input type="color" value={footer.textColor || "#F5F0E1"} onChange={(e) => setFooter({ ...footer, textColor: e.target.value })} className="w-10 h-10 rounded-lg border border-input cursor-pointer shrink-0" />
            <div><p className="text-sm font-medium text-foreground">צבע טקסט</p></div>
          </div>
        </div>
      </div>

      {/* Text */}
      <div className="bg-card rounded-xl border border-border p-6 space-y-3">
        <h3 className="font-display font-semibold text-lg text-foreground mb-2">📝 טקסטים</h3>
        <div><label className={labelCls}>שם מותג</label><input value={footer.brandName || ""} onChange={(e) => setFooter({ ...footer, brandName: e.target.value })} className={inputCls} /></div>
        <div><label className={labelCls}>סלוגן</label><input value={footer.tagline || ""} onChange={(e) => setFooter({ ...footer, tagline: e.target.value })} className={inputCls} /></div>
        <div><label className={labelCls}>טקסט זכויות יוצרים</label><input value={footer.copyrightText || ""} onChange={(e) => setFooter({ ...footer, copyrightText: e.target.value })} className={inputCls} /></div>
      </div>

      {/* Quick Links */}
      <div className="bg-card rounded-xl border border-border p-6 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-semibold text-lg text-foreground">🔗 ניווט מהיר</h3>
          <Button variant="ghost" size="sm" onClick={() => setFooter({ ...footer, quickLinks: [...(footer.quickLinks || []), { label: "", path: "" }] })}><Plus className="w-4 h-4" /></Button>
        </div>
        {(footer.quickLinks || []).map((link, i) => (
          <div key={i} className="flex gap-2 items-center">
            <input value={link.label} onChange={(e) => updateQuickLink(i, "label", e.target.value)} className={inputCls} placeholder="תווית" />
            <input value={link.path} onChange={(e) => updateQuickLink(i, "path", e.target.value)} className={inputCls} placeholder="/path" dir="ltr" />
            <Button variant="ghost" size="sm" onClick={() => setFooter({ ...footer, quickLinks: (footer.quickLinks || []).filter((_, j) => j !== i) })}><Trash2 className="w-3.5 h-3.5 text-destructive" /></Button>
          </div>
        ))}
      </div>

      {/* Info Links */}
      <div className="bg-card rounded-xl border border-border p-6 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-semibold text-lg text-foreground">ℹ️ מידע</h3>
          <Button variant="ghost" size="sm" onClick={() => setFooter({ ...footer, infoLinks: [...(footer.infoLinks || []), { label: "", path: "" }] })}><Plus className="w-4 h-4" /></Button>
        </div>
        {(footer.infoLinks || []).map((link, i) => (
          <div key={i} className="flex gap-2 items-center">
            <input value={link.label} onChange={(e) => updateInfoLink(i, "label", e.target.value)} className={inputCls} placeholder="תווית" />
            <input value={link.path} onChange={(e) => updateInfoLink(i, "path", e.target.value)} className={inputCls} placeholder="/path" dir="ltr" />
            <Button variant="ghost" size="sm" onClick={() => setFooter({ ...footer, infoLinks: (footer.infoLinks || []).filter((_, j) => j !== i) })}><Trash2 className="w-3.5 h-3.5 text-destructive" /></Button>
          </div>
        ))}
      </div>

      {/* Coming Soon */}
      <div className="bg-card rounded-xl border border-border p-6 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-semibold text-lg text-foreground">🔜 בקרוב</h3>
          <Button variant="ghost" size="sm" onClick={() => setFooter({ ...footer, comingSoon: [...(footer.comingSoon || []), ""] })}><Plus className="w-4 h-4" /></Button>
        </div>
        {(footer.comingSoon || []).map((item, i) => (
          <div key={i} className="flex gap-2 items-center">
            <input value={item} onChange={(e) => updateComingSoon(i, e.target.value)} className={inputCls} />
            <Button variant="ghost" size="sm" onClick={() => setFooter({ ...footer, comingSoon: (footer.comingSoon || []).filter((_, j) => j !== i) })}><Trash2 className="w-3.5 h-3.5 text-destructive" /></Button>
          </div>
        ))}
      </div>

      <Button variant="cta" onClick={save} className="gap-1.5"><Save className="w-4 h-4" />שמירת פוטר</Button>
    </div>
  );
};

// ── SETTINGS TAB ──
const DashboardSettingsTab = () => {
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

export default AdminDashboard;
