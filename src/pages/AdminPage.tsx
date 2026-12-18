import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  Activity,
  CreditCard,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  Inbox,
  Layout as LayoutIcon,
  Mail,
  Navigation,
  Palette,
  Save,
  Settings,
  ShoppingBag,
  Tag,
  UserCheck,
  Users,
} from "lucide-react";

import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ImageUploadField } from "@/components/admin/ImageUploadField";
import ProvidersAdmin from "@/components/admin/ProvidersAdmin";
import FeaturesAdmin from "@/components/admin/FeaturesAdmin";
import TagsAdmin from "@/components/admin/TagsAdmin";
import CategoriesAdmin from "@/components/admin/CategoriesAdmin";
import UniversalBlocksAdmin from "@/components/admin/UniversalBlocksAdmin";
import SubscriptionPlansAdmin from "@/components/admin/SubscriptionPlansAdmin";
import ContactSubmissionsAdmin from "@/components/admin/ContactSubmissionsAdmin";
import ClaimsAdmin from "@/components/admin/ClaimsAdmin";
import LeadsAdmin from "@/components/admin/LeadsAdmin";
import SiteLogsAdmin from "@/components/admin/SiteLogsAdmin";
import { useCMS } from "@/contexts/CMSContext";
import { ContentTab, ProductsTab, BlogTab, ImagesTab } from "./CMSPage";
import { clearStoredLogs, downloadStoredLogs, getStoredLogs, logger } from "@/lib/logger";
import {
  applySiteThemeSettings,
  getFooterSettings,
  getNavSettings,
  getSiteThemeSettings,
  setFooterSettings,
  setNavSettings,
  setSiteThemeSettings,
  type FooterSettings,
  type NavSettings,
  type SiteThemeSettings,
} from "@/lib/componentStyles";

const inputCls = "w-full rounded-lg border border-input bg-background p-2.5 text-sm text-foreground";
const labelCls = "mb-1 block text-xs font-display font-medium text-foreground";

const defaultNavTabs = [
  { label: "ראשי", path: "/" },
  { label: "חנות", path: "/shop" },
  { label: "בלוג", path: "/blog" },
  { label: "שירותים", path: "/services" },
  { label: "אודות", path: "/about" },
  { label: "צור קשר", path: "/contact" },
];

const defaultSiteTheme: SiteThemeSettings = {
  backgroundColor: "#F5F0E1",
  surfaceColor: "#FCF8F1",
  textColor: "#2B2B2B",
  mutedTextColor: "#6B6259",
  buttonType1: {
    bgColor: "#8B6E4E",
    textColor: "#FFF9F2",
    borderColor: "#8B6E4E",
    hoverBgColor: "#755B40",
  },
  buttonType2: {
    bgColor: "#FFF9F2",
    textColor: "#2B2B2B",
    borderColor: "#D7C6AA",
    hoverBgColor: "#F0E5D3",
  },
  buttonType3: {
    bgColor: "#EFE4D0",
    textColor: "#2B2B2B",
    borderColor: "#D7C6AA",
    hoverBgColor: "#E5D6BE",
  },
};

const colorField = (
  label: string,
  value: string | undefined,
  onChange: (value: string) => void,
) => (
  <label className="flex items-center gap-3 rounded-lg border border-border bg-background p-3">
    <input
      type="color"
      value={value || "#ffffff"}
      onChange={(event) => onChange(event.target.value)}
      className="h-10 w-10 cursor-pointer rounded-lg border border-input"
    />
    <div>
      <p className="text-sm font-medium text-foreground">{label}</p>
      <p className="font-mono text-xs text-muted-foreground">{value || "ברירת מחדל"}</p>
    </div>
  </label>
);

const SiteThemeTab = () => {
  const [theme, setTheme] = useState<SiteThemeSettings>(defaultSiteTheme);

  useEffect(() => {
    void getSiteThemeSettings().then((saved) => {
      setTheme({
        ...defaultSiteTheme,
        ...saved,
        buttonType1: { ...defaultSiteTheme.buttonType1, ...(saved.buttonType1 || {}) },
        buttonType2: { ...defaultSiteTheme.buttonType2, ...(saved.buttonType2 || {}) },
        buttonType3: { ...defaultSiteTheme.buttonType3, ...(saved.buttonType3 || {}) },
      });
    });
  }, []);

  const renderButtonCard = (
    title: string,
    description: string,
    key: "buttonType1" | "buttonType2" | "buttonType3",
    variant: "type1" | "type2" | "type3",
  ) => {
    const current = theme[key] || {};
    const update = (
      field: "bgColor" | "textColor" | "borderColor" | "hoverBgColor",
      value: string,
    ) =>
      setTheme((prev) => ({
        ...prev,
        [key]: { ...(prev[key] || {}), [field]: value },
      }));

    return (
      <div className="rounded-xl border border-border bg-card p-4">
        <div className="mb-3 flex items-center justify-between gap-4">
          <div>
            <h4 className="font-display text-base font-semibold text-foreground">{title}</h4>
            <p className="text-xs text-muted-foreground">{description}</p>
          </div>
          <Button variant={variant}>דוגמת כפתור</Button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {colorField("רקע", current.bgColor, (value) => update("bgColor", value))}
          {colorField("טקסט", current.textColor, (value) => update("textColor", value))}
          {colorField("מסגרת", current.borderColor, (value) => update("borderColor", value))}
          {colorField("מרחף", current.hoverBgColor, (value) => update("hoverBgColor", value))}
        </div>
      </div>
    );
  };

  const save = async () => {
    await setSiteThemeSettings(theme);
    await applySiteThemeSettings();
    toast.success("ערכת הנושא נשמרה.");
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border bg-card p-6">
        <h3 className="mb-2 font-display text-lg font-semibold text-foreground">ערכת נושא מרכזית</h3>
        <p className="mb-4 text-sm text-muted-foreground">
          זה המקום היחיד שמנהל את צבעי הרקע, הטקסט ושלושת סוגי הכפתורים לכל האתר.
          הגדרות צבע ישנות פוזרו בעבר בין כמה מסכים, וכעת הן בוטלו לטובת ניהול מרכזי אחד.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          {colorField("רקע האתר", theme.backgroundColor, (value) => setTheme((prev) => ({ ...prev, backgroundColor: value })))}
          {colorField("רקע משטחים", theme.surfaceColor, (value) => setTheme((prev) => ({ ...prev, surfaceColor: value })))}
          {colorField("טקסט ראשי", theme.textColor, (value) => setTheme((prev) => ({ ...prev, textColor: value })))}
          {colorField("טקסט משני", theme.mutedTextColor, (value) => setTheme((prev) => ({ ...prev, mutedTextColor: value })))}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-5">
          <h4 className="font-display text-base font-semibold text-foreground">מבנה הכפתורים</h4>
          <p className="mt-2 text-sm text-muted-foreground">
            סוג כפתור 1 מיועד לפעולות ראשיות, סוג 2 לפעולות משניות, וסוג 3 לאזורים רכים
            ומודגשים פחות.
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <h4 className="font-display text-base font-semibold text-foreground">היקף ההשפעה</h4>
          <p className="mt-2 text-sm text-muted-foreground">
            השינויים כאן חלים על כל עמודי האתר, כולל הניווט, הפוטר, הקריאות לפעולה והבלוקים
            החדשים בבילדר.
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <h4 className="font-display text-base font-semibold text-foreground">מה הוסר</h4>
          <p className="mt-2 text-sm text-muted-foreground">
            פקדי צבע כפולים מהניווט, מהפוטר ומהמסך הישן של עיצוב רכיבים הוסרו כדי לשמור על
            מערכת אחת עקבית.
          </p>
        </div>
      </div>

      {renderButtonCard("Button Type 1", "פעולות ראשיות כמו שמירה, קנייה ושליחה.", "buttonType1", "type1")}
      {renderButtonCard("Button Type 2", "פעולות משניות כמו הוספה, עריכה או ניווט משלים.", "buttonType2", "type2")}
      {renderButtonCard("Button Type 3", "כפתורים רכים ותומכים בתוך כרטיסים ואזורים משניים.", "buttonType3", "type3")}

      <Button variant="type1" onClick={save}>
        <Save className="h-4 w-4" />
        שמירת ערכת נושא
      </Button>
    </div>
  );
};

const NavigationTab = () => {
  const [nav, setNav] = useState<NavSettings>({
    brandName: "PAWMATE",
    visibleTabs: defaultNavTabs.map((tab) => tab.path),
  });

  useEffect(() => {
    void getNavSettings().then((saved) => {
      setNav({
        logoUrl: saved.logoUrl || "",
        brandName: saved.brandName || "PAWMATE",
        visibleTabs: saved.visibleTabs || defaultNavTabs.map((tab) => tab.path),
      });
    });
  }, []);

  const toggleTab = (path: string) => {
    const visible = nav.visibleTabs || defaultNavTabs.map((tab) => tab.path);
    setNav((current) => ({
      ...current,
      visibleTabs: visible.includes(path)
        ? visible.filter((currentPath) => currentPath !== path)
        : [...visible, path],
    }));
  };

  const save = async () => {
    await setNavSettings({
      logoUrl: nav.logoUrl,
      brandName: nav.brandName,
      visibleTabs: nav.visibleTabs,
    });
    toast.success("הניווט נשמר.");
    window.location.reload();
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border bg-card p-6">
        <h3 className="mb-4 font-display text-lg font-semibold text-foreground">לוגו וניווט</h3>
        <p className="mb-4 text-sm text-muted-foreground">
          עיצוב הצבעים של ההדר מנוהל דרך ערכת הנושא המרכזית. כאן מנהלים רק את התוכן והמבנה.
        </p>
        <ImageUploadField
          label="לוגו"
          value={nav.logoUrl || ""}
          folder="branding"
          placeholder="https://example.com/logo.png"
          onChange={(logoUrl) => setNav((current) => ({ ...current, logoUrl }))}
        />
        <div className="mt-4">
          <label className={labelCls}>שם המותג</label>
          <input
            value={nav.brandName || ""}
            onChange={(event) => setNav((current) => ({ ...current, brandName: event.target.value }))}
            className={inputCls}
          />
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-6">
        <h3 className="mb-3 font-display text-lg font-semibold text-foreground">טאבים גלויים</h3>
        <p className="mb-3 text-sm text-muted-foreground">בחרו אילו עמודים יוצגו בניווט הראשי.</p>
        <div className="space-y-2">
          {defaultNavTabs.map((tab) => (
            <label
              key={tab.path}
              className="flex cursor-pointer items-center gap-3 rounded-lg border border-border bg-background p-3 transition-colors hover:bg-muted/50"
            >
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

      <Button variant="type1" onClick={save}>
        <Save className="h-4 w-4" />
        שמירת ניווט
      </Button>
    </div>
  );
};

const FooterTab = () => {
  const [footer, setFooter] = useState<FooterSettings>({});

  useEffect(() => {
    void getFooterSettings().then((saved) => {
      setFooter({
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
          "תוכן והדרכות",
          "כלים לבעלי מקצוע",
        ],
      });
    });
  }, []);

  const updateQuickLink = (index: number, field: "label" | "path", value: string) => {
    const links = [...(footer.quickLinks || [])];
    links[index] = { ...links[index], [field]: value };
    setFooter((current) => ({ ...current, quickLinks: links }));
  };

  const updateInfoLink = (index: number, field: "label" | "path", value: string) => {
    const links = [...(footer.infoLinks || [])];
    links[index] = { ...links[index], [field]: value };
    setFooter((current) => ({ ...current, infoLinks: links }));
  };

  const updateComingSoon = (index: number, value: string) => {
    const items = [...(footer.comingSoon || [])];
    items[index] = value;
    setFooter((current) => ({ ...current, comingSoon: items }));
  };

  const save = async () => {
    await setFooterSettings({
      brandName: footer.brandName,
      tagline: footer.tagline,
      copyrightText: footer.copyrightText,
      quickLinks: footer.quickLinks,
      infoLinks: footer.infoLinks,
      comingSoon: footer.comingSoon,
    });
    toast.success("הפוטר נשמר.");
    window.location.reload();
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border bg-card p-6 space-y-3">
        <h3 className="font-display text-lg font-semibold text-foreground">תוכן הפוטר</h3>
        <p className="text-sm text-muted-foreground">
          צבעי הפוטר מגיעים מערך הנושא המרכזי. כאן מנהלים רק טקסטים, קישורים ורשימות.
        </p>
        <div>
          <label className={labelCls}>שם מותג</label>
          <input
            value={footer.brandName || ""}
            onChange={(event) => setFooter((current) => ({ ...current, brandName: event.target.value }))}
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>סלוגן</label>
          <input
            value={footer.tagline || ""}
            onChange={(event) => setFooter((current) => ({ ...current, tagline: event.target.value }))}
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>טקסט זכויות יוצרים</label>
          <input
            value={footer.copyrightText || ""}
            onChange={(event) => setFooter((current) => ({ ...current, copyrightText: event.target.value }))}
            className={inputCls}
          />
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-6 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-semibold text-foreground">ניווט מהיר</h3>
          <Button
            variant="type2"
            size="sm"
            onClick={() => setFooter((current) => ({ ...current, quickLinks: [...(current.quickLinks || []), { label: "", path: "" }] }))}
          >
            הוספה
          </Button>
        </div>
        {(footer.quickLinks || []).map((link, index) => (
          <div key={index} className="flex items-center gap-2">
            <input value={link.label} onChange={(event) => updateQuickLink(index, "label", event.target.value)} className={inputCls} placeholder="תווית" />
            <input value={link.path} onChange={(event) => updateQuickLink(index, "path", event.target.value)} className={inputCls} placeholder="/path" dir="ltr" />
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setFooter((current) => ({ ...current, quickLinks: (current.quickLinks || []).filter((_, currentIndex) => currentIndex !== index) }))}
            >
              מחיקה
            </Button>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-border bg-card p-6 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-semibold text-foreground">מידע</h3>
          <Button
            variant="type2"
            size="sm"
            onClick={() => setFooter((current) => ({ ...current, infoLinks: [...(current.infoLinks || []), { label: "", path: "" }] }))}
          >
            הוספה
          </Button>
        </div>
        {(footer.infoLinks || []).map((link, index) => (
          <div key={index} className="flex items-center gap-2">
            <input value={link.label} onChange={(event) => updateInfoLink(index, "label", event.target.value)} className={inputCls} placeholder="תווית" />
            <input value={link.path} onChange={(event) => updateInfoLink(index, "path", event.target.value)} className={inputCls} placeholder="/path" dir="ltr" />
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setFooter((current) => ({ ...current, infoLinks: (current.infoLinks || []).filter((_, currentIndex) => currentIndex !== index) }))}
            >
              מחיקה
            </Button>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-border bg-card p-6 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-semibold text-foreground">בקרוב</h3>
          <Button
            variant="type2"
            size="sm"
            onClick={() => setFooter((current) => ({ ...current, comingSoon: [...(current.comingSoon || []), ""] }))}
          >
            הוספה
          </Button>
        </div>
        {(footer.comingSoon || []).map((item, index) => (
          <div key={index} className="flex items-center gap-2">
            <input value={item} onChange={(event) => updateComingSoon(index, event.target.value)} className={inputCls} />
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setFooter((current) => ({ ...current, comingSoon: (current.comingSoon || []).filter((_, currentIndex) => currentIndex !== index) }))}
            >
              מחיקה
            </Button>
          </div>
        ))}
      </div>

      <Button variant="type1" onClick={save}>
        <Save className="h-4 w-4" />
        שמירת פוטר
      </Button>
    </div>
  );
};

const DashboardSettingsTab = () => {
  const { content, setContent, refreshContent } = useCMS();
  const [newPw, setNewPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [logCount, setLogCount] = useState(0);

  useEffect(() => {
    setLogCount(getStoredLogs().length);
  }, []);

  const savePw = () => {
    if (newPw.length < 8) {
      toast.error("לסיסמה מאובטחת מומלץ לפחות 8 תווים");
      return;
    }
    if (newPw !== confirm) {
      toast.error("הסיסמאות לא תואמות");
      return;
    }
    toast.info("סיסמת מנהל מנוהלת דרך Supabase Auth. עדכנו אותה דרך Supabase או מסך איפוס הסיסמה.");
    setNewPw("");
    setConfirm("");
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-border bg-card p-6">
        <h3 className="mb-4 font-display text-lg font-semibold text-foreground">שינוי סיסמת מנהל</h3>
        <p className="mb-3 text-sm text-muted-foreground">אימות מנהלים מתבצע דרך Supabase Auth ולא דרך local storage.</p>
        <div className="max-w-sm space-y-3">
          <input type="password" placeholder="סיסמה חדשה" value={newPw} onChange={(event) => setNewPw(event.target.value)} className={inputCls} />
          <input type="password" placeholder="אימות סיסמה" value={confirm} onChange={(event) => setConfirm(event.target.value)} className={inputCls} />
          <Button variant="type2" onClick={savePw}>שמירת סיסמה</Button>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-6">
        <h3 className="mb-2 font-display text-lg font-semibold text-foreground">ייצוא / ייבוא</h3>
        <div className="flex gap-2">
          <Button
            variant="type2"
            onClick={() => {
              const blob = new Blob([JSON.stringify(content, null, 2)], { type: "application/json" });
              const url = URL.createObjectURL(blob);
              const anchor = document.createElement("a");
              anchor.href = url;
              anchor.download = "pawmate-content.json";
              anchor.click();
              URL.revokeObjectURL(url);
              toast.success("יוצא בהצלחה");
            }}
          >
            ייצוא JSON
          </Button>
          <Button
            variant="type2"
            onClick={() => {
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
            }}
          >
            ייבוא JSON
          </Button>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-6">
        <h3 className="mb-2 font-display text-lg font-semibold text-foreground">לוגים ושגיאות</h3>
        <p className="mb-4 text-sm text-muted-foreground">
          המערכת שומרת לוגים של שגיאות, הבטחות שלא נתפסו ושגיאות רנדר בדפדפן. כרגע שמורים
          {` ${logCount} `}רשומות.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="type2"
            onClick={() => {
              logger.info("AdminPage", "Runtime logs exported by admin user");
              downloadStoredLogs();
              setLogCount(getStoredLogs().length);
              toast.success("קובץ לוגים הורד.");
            }}
          >
            הורדת לוגים
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              clearStoredLogs();
              setLogCount(0);
              toast.success("הלוגים נמחקו מהדפדפן הנוכחי.");
            }}
          >
            ניקוי לוגים
          </Button>
        </div>
      </div>
    </div>
  );
};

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
            <h1 className="font-display text-3xl font-bold text-foreground">לוח בקרה</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              ניהול תוכן, ניווט, פוטר, עיצוב מרכזי, מוצרים, שירותים ופניות מתוך מסך אחד.
            </p>
          </div>

          <Tabs defaultValue="universal" dir="rtl">
            <TabsList className="mb-6 h-auto flex-wrap gap-1">
              <TabsTrigger value="universal" className="gap-1.5"><LayoutIcon className="h-4 w-4" />בנאי דפים</TabsTrigger>
              <TabsTrigger value="theme" className="gap-1.5"><Palette className="h-4 w-4" />ערכת נושא</TabsTrigger>
              <TabsTrigger value="navigation" className="gap-1.5"><Navigation className="h-4 w-4" />ניווט</TabsTrigger>
              <TabsTrigger value="footer" className="gap-1.5"><LayoutIcon className="h-4 w-4" />פוטר</TabsTrigger>
              <span className="mx-1 text-muted-foreground/40 select-none">|</span>
              <TabsTrigger value="content" className="gap-1.5"><LayoutIcon className="h-4 w-4" />תוכן</TabsTrigger>
              <TabsTrigger value="products" className="gap-1.5"><ShoppingBag className="h-4 w-4" />מוצרים</TabsTrigger>
              <TabsTrigger value="blog" className="gap-1.5"><FileText className="h-4 w-4" />בלוג</TabsTrigger>
              <TabsTrigger value="providers" className="gap-1.5"><Users className="h-4 w-4" />נותני שירות</TabsTrigger>
              <TabsTrigger value="claims" className="gap-1.5"><UserCheck className="h-4 w-4" />אישור בקשות</TabsTrigger>
              <TabsTrigger value="leads" className="gap-1.5"><Inbox className="h-4 w-4" />לידים</TabsTrigger>
              <TabsTrigger value="tags" className="gap-1.5"><Tag className="h-4 w-4" />תגיות</TabsTrigger>
              <TabsTrigger value="categories" className="gap-1.5"><FolderOpen className="h-4 w-4" />קטגוריות</TabsTrigger>
              <TabsTrigger value="images" className="gap-1.5"><ImageIcon className="h-4 w-4" />תמונות</TabsTrigger>
              <span className="mx-1 text-muted-foreground/40 select-none">|</span>
              <TabsTrigger value="dashboard" className="gap-1.5"><Settings className="h-4 w-4" />הגדרות</TabsTrigger>
              <TabsTrigger value="plans" className="gap-1.5"><CreditCard className="h-4 w-4" />מנויים</TabsTrigger>
              <TabsTrigger value="features" className="gap-1.5"><Settings className="h-4 w-4" />תכונות</TabsTrigger>
              <TabsTrigger value="submissions" className="gap-1.5"><Mail className="h-4 w-4" />פניות</TabsTrigger>
              <TabsTrigger value="logs" className="gap-1.5"><Activity className="h-4 w-4" />לוגים</TabsTrigger>
            </TabsList>

            <TabsContent value="universal"><UniversalBlocksAdmin /></TabsContent>
            <TabsContent value="theme"><SiteThemeTab /></TabsContent>
            <TabsContent value="navigation"><NavigationTab /></TabsContent>
            <TabsContent value="footer"><FooterTab /></TabsContent>
            <TabsContent value="dashboard"><DashboardSettingsTab /></TabsContent>
            <TabsContent value="content"><ContentTab /></TabsContent>
            <TabsContent value="products"><ProductsTab /></TabsContent>
            <TabsContent value="blog"><BlogTab /></TabsContent>
            <TabsContent value="providers"><ProvidersAdmin /></TabsContent>
            <TabsContent value="claims"><ClaimsAdmin /></TabsContent>
            <TabsContent value="leads"><LeadsAdmin /></TabsContent>
            <TabsContent value="plans"><SubscriptionPlansAdmin /></TabsContent>
            <TabsContent value="submissions"><ContactSubmissionsAdmin /></TabsContent>
            <TabsContent value="logs"><SiteLogsAdmin /></TabsContent>
            <TabsContent value="features"><FeaturesAdmin /></TabsContent>
            <TabsContent value="categories"><CategoriesAdmin /></TabsContent>
            <TabsContent value="tags"><TagsAdmin /></TabsContent>
            <TabsContent value="images"><ImagesTab /></TabsContent>
          </Tabs>
        </div>
      </section>
    </Layout>
  );
};

export default AdminPage;
