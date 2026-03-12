import { useState, useEffect } from "react";
import { useCMS } from "@/contexts/CMSContext";
import { useNavigate } from "react-router-dom";
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Save, Trash2, Plus, Eye, ShoppingBag, FileText, Settings, Layout as LayoutIcon } from "lucide-react";

interface ContentSection {
  key: string;
  label: string;
  type: "text" | "textarea";
  fallback: string;
}

const homeSections: ContentSection[] = [
  { key: "hero_title", label: "כותרת ראשית (Hero)", type: "text", fallback: "PAWMATE" },
  { key: "hero_subtitle", label: "תת כותרת", type: "text", fallback: "בשבילם, בשבילכם, במקום אחד." },
  { key: "hero_description", label: "תיאור Hero", type: "textarea", fallback: "הבית של כל מה שבעלי כלבים צריכים — מוצרים, שירותים, ידע וקהילה." },
  { key: "hero_cta", label: "טקסט כפתור CTA", type: "text", fallback: "🐾 לגלות את העולם הכלבי" },
  { key: "blog_section_title", label: "כותרת בלוג", type: "text", fallback: "הבלוג של סאמר 🐕" },
  { key: "blog_section_subtitle", label: "תת כותרת בלוג", type: "text", fallback: "טיפים, סיפורים ועצות מהכלבה הכי חכמה בשכונה" },
  { key: "shop_section_title", label: "כותרת חנות", type: "text", fallback: "החנות שלנו 🛒" },
  { key: "shop_section_subtitle", label: "תת כותרת חנות", type: "text", fallback: "מוצרים נבחרים שכל כלב (ובעליו) יאהבו" },
  { key: "services_title", label: "כותרת שירותים", type: "text", fallback: "מחפשים איש מקצוע? 🔍" },
  { key: "services_subtitle", label: "תת כותרת שירותים", type: "textarea", fallback: "מאלפים, וטרינרים, פנסיונים, מטפחים ועוד — הכל במקום אחד" },
  { key: "community_title", label: "כותרת קהילה", type: "text", fallback: "🐾 נבחנו כבר מעל 500 כלבים ומצאו חבר לחיים" },
  { key: "community_subtitle", label: "תת כותרת קהילה", type: "textarea", fallback: "הקהילה שלנו גדלה כל יום. הצטרפו למאות בעלי כלבים שכבר מצאו את הכל במקום אחד." },
];

const AdminPage = () => {
  const { isAdmin, content, getContent, setContent, settings, updateSettings, refreshContent } = useCMS();
  const navigate = useNavigate();
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [shopifyDomain, setShopifyDomain] = useState(settings.shopifyDomain);
  const [shopifyToken, setShopifyToken] = useState(settings.shopifyAccessToken);

  useEffect(() => {
    if (!isAdmin) {
      navigate("/admin/login");
      return;
    }
    // Initialize drafts from content
    const d: Record<string, string> = {};
    homeSections.forEach((s) => {
      d[s.key] = getContent(s.key, s.fallback);
    });
    setDrafts(d);
  }, [isAdmin, navigate, content, getContent]);

  useEffect(() => {
    setShopifyDomain(settings.shopifyDomain);
    setShopifyToken(settings.shopifyAccessToken);
  }, [settings]);

  const saveSection = async (key: string) => {
    await setContent(key, drafts[key]);
    toast.success("נשמר!");
  };

  const saveAllSections = async () => {
    for (const s of homeSections) {
      await setContent(s.key, drafts[s.key] || s.fallback);
    }
    toast.success("כל השינויים נשמרו!");
  };

  const resetSection = async (key: string) => {
    const section = homeSections.find((s) => s.key === key);
    if (section) {
      setDrafts((prev) => ({ ...prev, [key]: section.fallback }));
      await setContent(key, section.fallback);
      toast.info("אופס לברירת מחדל");
    }
  };

  const saveShopifySettings = async () => {
    await updateSettings({
      shopifyDomain: shopifyDomain,
      shopifyAccessToken: shopifyToken,
    });
  };

  if (!isAdmin) return null;

  return (
    <Layout>
      <section className="section-padding">
        <div className="container-main">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="font-display font-bold text-3xl text-foreground">ניהול האתר ⚙️</h1>
              <p className="text-muted-foreground text-sm mt-1">ערכו תוכן, הגדרות ואינטגרציות</p>
            </div>
            <Button variant="cta" onClick={saveAllSections}>
              <Save className="w-4 h-4" />
              שמירת הכל
            </Button>
          </div>

          <Tabs defaultValue="content" dir="rtl">
            <TabsList className="mb-6">
              <TabsTrigger value="content" className="gap-1.5">
                <LayoutIcon className="w-4 h-4" />
                תוכן
              </TabsTrigger>
              <TabsTrigger value="shopify" className="gap-1.5">
                <ShoppingBag className="w-4 h-4" />
                Shopify
              </TabsTrigger>
              <TabsTrigger value="settings" className="gap-1.5">
                <Settings className="w-4 h-4" />
                הגדרות
              </TabsTrigger>
            </TabsList>

            {/* Content Tab */}
            <TabsContent value="content">
              <div className="space-y-4">
                {homeSections.map((section) => (
                  <div key={section.key} className="bg-card rounded-xl border border-border p-4">
                    <div className="flex items-center justify-between mb-2">
                      <label className="font-display font-medium text-sm text-foreground">{section.label}</label>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="sm" onClick={() => saveSection(section.key)}>
                          <Save className="w-3.5 h-3.5" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => resetSection(section.key)}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                    {section.type === "textarea" ? (
                      <textarea
                        value={drafts[section.key] || ""}
                        onChange={(e) => setDrafts((prev) => ({ ...prev, [section.key]: e.target.value }))}
                        className="w-full rounded-lg border border-input bg-background p-3 text-sm text-foreground resize-y min-h-[80px]"
                      />
                    ) : (
                      <Input
                        value={drafts[section.key] || ""}
                        onChange={(e) => setDrafts((prev) => ({ ...prev, [section.key]: e.target.value }))}
                      />
                    )}
                  </div>
                ))}
              </div>
            </TabsContent>

            {/* Shopify Tab */}
            <TabsContent value="shopify">
              <div className="bg-card rounded-xl border border-border p-6 space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-display font-semibold text-lg text-foreground">Shopify Integration</h3>
                    <p className="text-muted-foreground text-sm">חברו את חנות ה-Shopify שלכם למערכת</p>
                  </div>
                  <Switch
                    checked={settings.shopifyEnabled}
                    onCheckedChange={(checked) => updateSettings({ shopifyEnabled: checked })}
                  />
                </div>

                {settings.shopifyEnabled && (
                  <div className="space-y-4 pt-4 border-t border-border">
                    <div>
                      <label className="font-display font-medium text-sm text-foreground block mb-1.5">
                        Shopify Domain
                      </label>
                      <Input
                        placeholder="your-store.myshopify.com"
                        value={shopifyDomain}
                        onChange={(e) => setShopifyDomain(e.target.value)}
                        dir="ltr"
                      />
                      <p className="text-xs text-muted-foreground mt-1">הכתובת של החנות ב-Shopify</p>
                    </div>
                    <div>
                      <label className="font-display font-medium text-sm text-foreground block mb-1.5">
                        Storefront Access Token
                      </label>
                      <Input
                        placeholder="shpat_xxxxxxxxxxxxx"
                        value={shopifyToken}
                        onChange={(e) => setShopifyToken(e.target.value)}
                        type="password"
                        dir="ltr"
                      />
                      <p className="text-xs text-muted-foreground mt-1">
                        ניתן למצוא ב-Shopify Admin → Settings → Apps → Develop apps
                      </p>
                    </div>
                    <Button variant="cta" onClick={saveShopifySettings}>
                      <Save className="w-4 h-4" />
                      שמירת הגדרות Shopify
                    </Button>

                    <div className="bg-muted rounded-lg p-4 text-sm text-muted-foreground">
                      <p className="font-display font-medium text-foreground mb-2">📋 הוראות חיבור:</p>
                      <ol className="list-decimal list-inside space-y-1 text-xs" dir="rtl">
                        <li>היכנסו ל-Shopify Admin שלכם</li>
                        <li>לכו ל-Settings → Apps and sales channels → Develop apps</li>
                        <li>צרו Custom App חדש</li>
                        <li>הגדירו Storefront API scopes (products, collections, checkouts)</li>
                        <li>העתיקו את ה-Storefront Access Token</li>
                        <li>הדביקו כאן ולחצו שמירה</li>
                      </ol>
                    </div>
                  </div>
                )}
              </div>
            </TabsContent>

            {/* Settings Tab */}
            <TabsContent value="settings">
              <div className="space-y-4">
                <div className="bg-card rounded-xl border border-border p-6">
                  <h3 className="font-display font-semibold text-lg text-foreground mb-4">שינוי סיסמת מנהל</h3>
                  <ChangePasswordForm />
                </div>

                <div className="bg-card rounded-xl border border-border p-6">
                  <h3 className="font-display font-semibold text-lg text-foreground mb-2">מידע על המערכת</h3>
                  <div className="text-sm text-muted-foreground space-y-1">
                    <p>🗄️ אחסון נוכחי: <strong>localStorage</strong></p>
                    <p>🔄 למעבר ל-Supabase: ערכו את <code className="bg-muted px-1 rounded text-xs">src/lib/contentStore.ts</code></p>
                    <p>📦 מספר תכנים שמורים: <strong>{Object.keys(content).length}</strong></p>
                  </div>
                </div>

                <div className="bg-card rounded-xl border border-border p-6">
                  <h3 className="font-display font-semibold text-lg text-foreground mb-2">ייצוא/ייבוא תוכן</h3>
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={() => {
                      const blob = new Blob([JSON.stringify(content, null, 2)], { type: "application/json" });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = "pawmate-content.json";
                      a.click();
                      URL.revokeObjectURL(url);
                      toast.success("התוכן יוצא בהצלחה");
                    }}>
                      ייצוא JSON
                    </Button>
                    <Button variant="outline" onClick={() => {
                      const input = document.createElement("input");
                      input.type = "file";
                      input.accept = ".json";
                      input.onchange = async (e) => {
                        const file = (e.target as HTMLInputElement).files?.[0];
                        if (!file) return;
                        const text = await file.text();
                        try {
                          const data = JSON.parse(text);
                          for (const [key, value] of Object.entries(data)) {
                            await setContent(key, value);
                          }
                          await refreshContent();
                          toast.success("התוכן יובא בהצלחה!");
                        } catch {
                          toast.error("קובץ JSON לא תקין");
                        }
                      };
                      input.click();
                    }}>
                      ייבוא JSON
                    </Button>
                  </div>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </section>
    </Layout>
  );
};

const ChangePasswordForm = () => {
  const [newPw, setNewPw] = useState("");
  const [confirm, setConfirm] = useState("");

  const save = () => {
    if (newPw.length < 4) {
      toast.error("סיסמה חייבת להיות לפחות 4 תווים");
      return;
    }
    if (newPw !== confirm) {
      toast.error("הסיסמאות לא תואמות");
      return;
    }
    localStorage.setItem("pawmate_admin_password", newPw);
    toast.success("סיסמה שונתה!");
    setNewPw("");
    setConfirm("");
  };

  return (
    <div className="space-y-3">
      <Input type="password" placeholder="סיסמה חדשה" value={newPw} onChange={(e) => setNewPw(e.target.value)} />
      <Input type="password" placeholder="אימות סיסמה" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      <Button variant="warm" onClick={save}>שמירת סיסמה</Button>
    </div>
  );
};

export default AdminPage;
