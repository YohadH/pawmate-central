import { useState, useEffect } from "react";
import { useCMS } from "@/contexts/CMSContext";
import { Link, useNavigate } from "react-router-dom";
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Save, Trash2, Plus, ShoppingBag, FileText, Layout as LayoutIcon, Users, Image as ImageIcon, Pencil, X, Tag, FolderOpen, Star, Settings, ArrowRight } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import ProvidersAdmin from "@/components/admin/ProvidersAdmin";
import FeaturesAdmin from "@/components/admin/FeaturesAdmin";
import TagsAdmin from "@/components/admin/TagsAdmin";
import CategoriesAdmin from "@/components/admin/CategoriesAdmin";
import ReviewsAdmin from "@/components/admin/ReviewsAdmin";
import { ImageUploadField } from "@/components/admin/ImageUploadField";
import RichTextEditor from "@/components/admin/RichTextEditor";
import {
  getProducts, addProduct, updateProduct, deleteProduct,
  getArticles, addArticle, updateArticle, deleteArticle, validateBlogSlug,
  getServices, addService, updateService, deleteService,
  type ServiceProvider,
} from "@/lib/cmsData";
import type { Product } from "@/data/products";
import type { BlogArticle } from "@/data/blogArticles";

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
      { key: "services_listing_title", label: "כותרת דף נותני שירות", type: "text", fallback: "מצאו את האדם הנכון לכלב שלכם" },
      { key: "services_listing_subtitle", label: "תת כותרת דף נותני שירות", type: "textarea", fallback: "כל כלב הוא עולם אחר. PAWMATE עוזרת לחבר בעלי כלבים עם נותני שירות לפי ניסיון, אישיות והתאמה אמיתית - לא רק לפי מיקום." },
      { key: "services_page_badge", label: "תגית מעל הכותרת", type: "text", fallback: "אנשי מקצוע שנבחרו בקפידה" },
      { key: "services_search_placeholder", label: "טקסט בשורת החיפוש", type: "text", fallback: "חיפוש לפי שם, התמחות או גישה" },
      { key: "services_all_categories_label", label: "אפשרות כל הקטגוריות", type: "text", fallback: "כל הקטגוריות הראשיות" },
      { key: "services_filter_clear", label: "כפתור ניקוי סינון", type: "text", fallback: "ניקוי" },
      { key: "services_results_label", label: "כותרת אזור תוצאות", type: "text", fallback: "נותני שירות" },
      { key: "services_results_count_singular", label: "ספירת תוצאות - יחיד", type: "text", fallback: "איש מקצוע אמין" },
      { key: "services_results_count_plural", label: "ספירת תוצאות - רבים", type: "text", fallback: "אנשי מקצוע אמינים" },
      { key: "services_results_description", label: "טקסט ליד התוצאות", type: "textarea", fallback: "חפשו מתוך מחשבה על התאמה: למי הם עוזרים, איך הם עובדים, ואיזה כלב יכול להרגיש איתם בבית." },
      { key: "services_empty_state", label: "הודעה כשאין תוצאות", type: "text", fallback: "לא נמצאו נותני שירות מתאימים. נסו חיפוש רחב יותר או קטגוריה אחרת." },
      { key: "services_card_featured_label", label: "תגית כרטיס מודגש", type: "text", fallback: "נבחר בקפידה" },
      { key: "services_match_label", label: "כותרת התאמה בכרטיס", type: "text", fallback: "התאמה אפשרית" },
      { key: "services_card_studied_at", label: "תווית מוסד לימודים בכרטיס", type: "text", fallback: "למד/ה ב:" },
      { key: "services_card_cta", label: "כפתור בכרטיס נותן שירות", type: "text", fallback: "להכיר מקרוב" },
      { key: "services_main_category_training-behavior", label: "קטגוריה ראשית: אילוף והתנהגות", type: "text", fallback: "אילוף והתנהגות" },
      { key: "services_main_category_health-rehabilitation", label: "קטגוריה ראשית: בריאות ושיקום", type: "text", fallback: "בריאות ושיקום" },
      { key: "services_main_category_boarding-hosting", label: "קטגוריה ראשית: פנסיון ואירוח", type: "text", fallback: "פנסיון ואירוח" },
      { key: "services_main_category_grooming-beauty", label: "קטגוריה ראשית: טיפוח ויופי", type: "text", fallback: "טיפוח ויופי" },
      { key: "services_main_category_sports-activities", label: "קטגוריה ראשית: ספורט ופעילויות", type: "text", fallback: "ספורט ופעילויות" },
      { key: "services_main_category_special-services", label: "קטגוריה ראשית: שירותים מיוחדים", type: "text", fallback: "שירותים מיוחדים" },
      { key: "services_seo_title", label: "SEO כותרת", type: "text", fallback: "נותני שירות לכלבים" },
      { key: "services_seo_description", label: "SEO תיאור", type: "textarea", fallback: "מצאו נותני שירות לכלבים לפי ניסיון, אישיות והתאמה אמיתית דרך PAWMATE." },
      { key: "min_match_percentage", label: "אחוז התאמה מינימלי להמלצות (0-100)", type: "text", fallback: "0" },
    ],
  },
  {
    page: "אודות", icon: "💛",
    sections: [
      { key: "about_title", label: "כותרת אודות", type: "text", fallback: "הסיפור שמאחורי PawMate" },
      { key: "about_subtitle", label: "תת כותרת אודות", type: "text", fallback: "מתרחיש חירום, כלב אחד, וחיפוש שנגמר בלי תשובה — לפלטפורמה שרצינו שהייתה קיימת" },
      { key: "about_founder_title", label: "כותרת מייסדת", type: "text", fallback: "טל — המייסדת" },
      { key: "about_founder_desc", label: "תיאור מייסדת", type: "textarea", fallback: "אני עוסקת בכלבים כמעט כל חיי.\n\nאילפתי, עבדתי בפנסיונות, התנדבתי במקלטים, ליוויתי ווטרינרים בשגרה היומית, ועבדתי עם תכניות כלב בבתי-ספר. ראיתי כלבים בכל מצב אפשרי — חרדתיים, תגובתיים, ״קשים״ שאף אחד לא ידע איך לעזור להם. ידעתי מה הם צריכים ואיך למצוא להם את האדם הנכון.\n\nואז הגיעה אותה ערב עם סאמר.\n\nסאמר — שחורה, חזה לבן — נקלעה לצרה. ורגע לא ידעתי לאן לפנות. למרות כל הניסיון שצברתי, מצאתי את עצמי מול רשימות טלפון ישנות, דפים באינסטגרם שלא ענו, ושמות שקיבלתי בווטסאפ מאנשים שלא הכרתי. שאלתי עשרה אנשים וקיבלתי עשר תשובות שונות.\n\nברגע ההוא הבנתי שהבעיה לא הייתה שלי — היא הייתה בתוך הענף. אין מקום אחד שמאגד את כל מה שבעל כלב צריך: שירותים מאומתים, אנשי מקצוע שמתאימים לכלב הספציפי שלו, ומידע אמין שאפשר לסמוך עליו בשעת לחץ.\n\nPawMate נולדה מאותו רגע חיפוש." },
      { key: "about_dog_summer_name", label: "שם — סאמר", type: "text", fallback: "סאמר" },
      { key: "about_dog_summer_desc", label: "תיאור סאמר", type: "textarea", fallback: "שחורה, חזה לבן, ולב ענק. סאמר היא הסיבה ש-PawMate קיימת — הרגע שבו הבנו שחייב להיות מקום אחד אמין שאפשר לפנות אליו בשעת צורך." },
      { key: "about_dog_rocket_name", label: "שם — רוקט", type: "text", fallback: "רוקט" },
      { key: "about_dog_rocket_desc", label: "תיאור רוקט", type: "textarea", fallback: "לשעבר ״ליבי״, קיבל שם חדש לפני כחצי שנה. עם דחף משחק אדיר ורצון ענק לעשות — ובלי עניין מיוחד בפינוקים. מזכיר לנו שכל כלב מגיב אחרת, וכל התאמה חייבת להתחיל מהכלב עצמו." },
      { key: "about_dog_milo_name", label: "שם — מילו", type: "text", fallback: "מילו" },
      { key: "about_dog_milo_desc", label: "תיאור מילו", type: "textarea", fallback: "גדול, בררן עם כלבים אחרים, ורגיש לרעמים ופיצוצים. מטייל נפלא ברצועה ועצלן ברוב הזמן — עד שרוקט מגיע. מייצג את הכלבים ה״מורכבים״ שדורשים פרופיל מדויק, לא רק שם ועיר." },
      { key: "about_mission_title", label: "כותרת משימה", type: "text", fallback: "למה PawMate שונה" },
      { key: "about_mission_desc", label: "תיאור משימה", type: "textarea", fallback: "אנחנו לא ספר טלפונים. אנחנו שואלים שאלות — על הכלב שלכם, על האישיות שלו, על מה שמאתגר אתכם — ומוצאים את איש המקצוע שמתאים לו ספציפית. לא לפי מיקום בלבד. לפי כלב." },
    ],
  },
  {
    page: "התחברות", icon: "🔐",
    sections: [
      { key: "login_title", label: "כותרת דף התחברות", type: "text", fallback: "התחברות" },
      { key: "login_subtitle", label: "תת כותרת התחברות", type: "text", fallback: "היכנסו לחשבון שלכם כדי להמשיך" },
      { key: "login_username_label", label: "תווית שם משתמש", type: "text", fallback: "שם משתמש" },
      { key: "login_password_label", label: "תווית סיסמה", type: "text", fallback: "סיסמה" },
      { key: "login_button", label: "טקסט כפתור התחברות", type: "text", fallback: "התחברות" },
      { key: "login_success_msg", label: "הודעת הצלחה", type: "text", fallback: "התחברת בהצלחה! 🐾" },
      { key: "login_error_msg", label: "הודעת שגיאה", type: "text", fallback: "שם משתמש או סיסמה שגויים" },
    ],
  },
  {
    page: "פרופיל משתמש", icon: "👤",
    sections: [
      { key: "profile_page_title", label: "כותרת דף פרופיל", type: "text", fallback: "שלום!" },
      { key: "profile_tab_profile", label: "טאב פרופיל", type: "text", fallback: "פרופיל" },
      { key: "profile_tab_dogs", label: "טאב כלבים", type: "text", fallback: "הכלבים שלי" },
      { key: "profile_tab_wishlist", label: "טאב מועדפים", type: "text", fallback: "מועדפים" },
      { key: "profile_tab_orders", label: "טאב הזמנות", type: "text", fallback: "הזמנות" },
      { key: "profile_empty_profile", label: "הודעת פרופיל ריק", type: "text", fallback: "עדיין לא יצרתם פרופיל" },
      { key: "profile_empty_dogs", label: "הודעת כלבים ריק", type: "text", fallback: "עדיין לא הוספתם כלבים לפרופיל" },
      { key: "profile_empty_wishlist", label: "הודעת מועדפים ריק", type: "text", fallback: "עדיין לא שמרתם שירותים מועדפים" },
      { key: "profile_empty_orders", label: "הודעת הזמנות ריק", type: "text", fallback: "עדיין לא ביצעתם הזמנות" },
      { key: "profile_create_btn", label: "כפתור יצירת פרופיל", type: "text", fallback: "יצירת פרופיל" },
      { key: "profile_add_dog_btn", label: "כפתור הוספת כלב", type: "text", fallback: "הוסיפו כלב" },
      { key: "profile_section_details", label: "כותרת פרטים", type: "text", fallback: "👤 הפרטים שלי" },
      { key: "profile_section_dogs", label: "כותרת כלבים", type: "text", fallback: "🐕 הכלבים שלי" },
      { key: "profile_section_wishlist", label: "כותרת מועדפים", type: "text", fallback: "🐾 השירותים המועדפים שלי" },
      { key: "profile_logout_text", label: "טקסט התנתקות", type: "text", fallback: "התנתקות" },
    ],
  },
  {
    page: "פרופיל כלב", icon: "🐕",
    sections: [
      { key: "dog_page_title", label: "כותרת דף פרופיל כלב", type: "text", fallback: "פרופיל הכלב שלי 🐕" },
      { key: "dog_page_subtitle", label: "תת כותרת", type: "text", fallback: "צרו פרופיל לכלב שלכם כדי לקבל המלצות מותאמות אישית" },
      { key: "dog_new_title", label: "כותרת כלב חדש", type: "text", fallback: "🐾 כלב חדש" },
      { key: "dog_edit_title", label: "כותרת עריכת כלב", type: "text", fallback: "✏️ עריכת פרופיל" },
      { key: "dog_name_label", label: "תווית שם הכלב", type: "text", fallback: "שם הכלב *" },
      { key: "dog_breed_label", label: "תווית גזע", type: "text", fallback: "גזע" },
      { key: "dog_age_label", label: "תווית גיל", type: "text", fallback: "גיל" },
      { key: "dog_size_label", label: "תווית גודל", type: "text", fallback: "גודל" },
      { key: "dog_city_label", label: "תווית עיר", type: "text", fallback: "עיר" },
      { key: "dog_owner_label", label: "תווית שם הבעלים", type: "text", fallback: "שם הבעלים" },
      { key: "dog_behavior_label", label: "תווית בעיות התנהגות", type: "text", fallback: "בעיות התנהגות (בחרו את הרלוונטיות)" },
      { key: "dog_save_btn", label: "כפתור שמירה", type: "text", fallback: "שמירה" },
      { key: "dog_cancel_btn", label: "כפתור ביטול", type: "text", fallback: "ביטול" },
      { key: "dog_add_btn", label: "כפתור הוספת כלב", type: "text", fallback: "הוסיפו כלב חדש" },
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
// CMS PAGE
// ══════════════════════════════════════════════
const CMSPage = () => {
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
              <h1 className="font-display font-bold text-3xl text-foreground">ניהול תוכן (CMS) ✏️</h1>
              <p className="text-muted-foreground text-sm mt-1">ערכו תוכן, מוצרים, בלוג, שירותים ועיצוב רכיבים</p>
            </div>
            <Link to="/admin">
              <Button variant="outline" className="gap-2">
                <ArrowRight className="w-4 h-4" />
                חזרה ללוח בקרה
              </Button>
            </Link>
          </div>

          <Tabs defaultValue="content" dir="rtl">
            <TabsList className="mb-6 flex-wrap h-auto gap-1">
              <TabsTrigger value="content" className="gap-1.5"><LayoutIcon className="w-4 h-4" />תוכן</TabsTrigger>
              <TabsTrigger value="products" className="gap-1.5"><ShoppingBag className="w-4 h-4" />מוצרים</TabsTrigger>
              <TabsTrigger value="blog" className="gap-1.5"><FileText className="w-4 h-4" />בלוג</TabsTrigger>
              <TabsTrigger value="providers" className="gap-1.5"><Users className="w-4 h-4" />נותני שירות</TabsTrigger>
              <TabsTrigger value="features" className="gap-1.5"><Settings className="w-4 h-4" />תכונות</TabsTrigger>
              <TabsTrigger value="categories" className="gap-1.5"><FolderOpen className="w-4 h-4" />קטגוריות</TabsTrigger>
              <TabsTrigger value="tags" className="gap-1.5"><Tag className="w-4 h-4" />תגיות</TabsTrigger>
              <TabsTrigger value="reviews" className="gap-1.5"><Star className="w-4 h-4" />ביקורות</TabsTrigger>
              <TabsTrigger value="images" className="gap-1.5"><ImageIcon className="w-4 h-4" />תמונות</TabsTrigger>
              <TabsTrigger value="shopify" className="gap-1.5"><ShoppingBag className="w-4 h-4" />Shopify</TabsTrigger>
            </TabsList>

            <TabsContent value="content"><ContentTab /></TabsContent>
            <TabsContent value="products"><ProductsTab /></TabsContent>
            <TabsContent value="blog"><BlogTab /></TabsContent>
            <TabsContent value="providers"><ProvidersAdmin /></TabsContent>
            <TabsContent value="features"><FeaturesAdmin /></TabsContent>
            <TabsContent value="categories"><CategoriesAdmin /></TabsContent>
            <TabsContent value="tags"><TagsAdmin /></TabsContent>
            <TabsContent value="reviews"><ReviewsAdmin /></TabsContent>
            <TabsContent value="images"><ImagesTab /></TabsContent>
            <TabsContent value="shopify"><ShopifyTab /></TabsContent>
          </Tabs>
        </div>
      </section>
    </Layout>
  );
};

// ══════════════════════════════════════════════
// CONTENT TAB
// ══════════════════════════════════════════════
export const ContentTab = () => {
  const { getContent, setContent } = useCMS();
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    const d: Record<string, string> = {};
    allSections.forEach((s) => { d[s.key] = getContent(s.key, s.fallback); });
    setDrafts(d);
  }, [getContent]);

  const saveAll = async () => {
    for (const s of allSections) await setContent(s.key, drafts[s.key] || s.fallback);
    toast.success("כל השינויים נשמרו!");
  };

  const savePage = async (sections: ContentSection[]) => {
    for (const s of sections) await setContent(s.key, drafts[s.key] || s.fallback);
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
type ProductDraft = Omit<Product, "features" | "reviews"> & {
  features: string[] | string;
  reviews?: Product["reviews"];
};

const emptyProduct: ProductDraft = { image: "", title: "", description: "", price: "", slug: "", category: "", longDescription: "", features: [] };

export const ProductsTab = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<ProductDraft>(emptyProduct);
  const [isNew, setIsNew] = useState(false);

  useEffect(() => { getProducts().then(setProducts); }, []);

  const startNew = () => { setDraft({ ...emptyProduct, features: [] }); setIsNew(true); setEditing("__new__"); };
  const startEdit = (product: Product) => { setDraft({ ...product, features: product.features || [] }); setIsNew(false); setEditing(product.slug); };
  const cancel = () => { setEditing(null); setIsNew(false); };

  const save = async () => {
    if (!draft.title || !draft.slug) { toast.error("שם ו-slug חובה"); return; }
    const featuresArr = typeof draft.features === "string" ? draft.features.split("\n").filter(Boolean) : draft.features;
    const data = { ...draft, features: featuresArr, reviews: draft.reviews || [] };
    if (isNew) await addProduct(data); else await updateProduct(editing!, data);
    setProducts(await getProducts());
    cancel();
    toast.success("מוצר נשמר!");
  };

  const remove = async (slug: string) => { await deleteProduct(slug); setProducts(await getProducts()); toast.success("מוצר נמחק"); };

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
            <div><label className={labelCls}>Slug</label><input value={draft.slug} onChange={(e) => setDraft({ ...draft, slug: e.target.value })} className={inputCls} dir="ltr" /></div>
            <div><label className={labelCls}>מחיר</label><input value={draft.price} onChange={(e) => setDraft({ ...draft, price: e.target.value })} className={inputCls} /></div>
            <div><label className={labelCls}>קטגוריה</label><input value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })} className={inputCls} /></div>
                        <div className="sm:col-span-2">
              <ImageUploadField
                label="תמונת מוצר"
                value={draft.image}
                folder="products"
                onChange={(image) => setDraft({ ...draft, image })}
              />
            </div>
          </div>
          <div><label className={labelCls}>תיאור קצר</label><textarea value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} className={`${inputCls} min-h-[60px]`} /></div>
          <div><label className={labelCls}>תיאור מלא</label><textarea value={draft.longDescription} onChange={(e) => setDraft({ ...draft, longDescription: e.target.value })} className={`${inputCls} min-h-[100px]`} /></div>
          <div><label className={labelCls}>תכונות (שורה לכל תכונה)</label><textarea value={Array.isArray(draft.features) ? draft.features.join("\n") : draft.features} onChange={(e) => setDraft({ ...draft, features: e.target.value.split("\n") })} className={`${inputCls} min-h-[80px]`} /></div>
          {draft.image && <img src={draft.image} alt="preview" className="h-16 w-16 rounded-lg object-cover border border-border" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />}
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
const emptyArticle: BlogArticle = {
  image: "",
  title: "",
  excerpt: "",
  slug: "",
  readTime: "",
  author: "",
  authorEmoji: "",
  content: [],
  contentHtml: "",
  checklistEnabled: false,
  checklistLabel: "הורדת צ'קליסט",
  checklistFileUrl: "",
};

const htmlToContentBlocks = (html: string): string[] =>
  html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h1|h2|h3|h4|h5|h6)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .split("\n")
    .map((item) => item.trim())
    .filter(Boolean);

const contentBlocksToHtml = (content: string[]): string =>
  content
    .map((block) => {
      if (block.startsWith("## ")) {
        const [headingLine, ...rest] = block.split("\n");
        const heading = headingLine.replace(/^## /, "");
        const body = rest.join("\n").trim();
        return body
          ? `<h2>${heading}</h2><p>${body.replace(/\n/g, "<br />")}</p>`
          : `<h2>${heading}</h2>`;
      }
      return `<p>${block.replace(/\n/g, "<br />")}</p>`;
    })
    .join("");

export const BlogTab = () => {
  const [articles, setArticles] = useState<BlogArticle[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<BlogArticle>(emptyArticle);
  const [isNew, setIsNew] = useState(false);
  const { getContent, setContent } = useCMS();
  const [homepageSlugs, setHomepageSlugs] = useState<string[]>([]);

  useEffect(() => {
    getArticles().then(setArticles);
    const saved = getContent<string[]>("homepage_article_slugs", []);
    setHomepageSlugs(saved);
  }, [getContent]);

  const startNew = () => {
    setDraft({ ...emptyArticle, content: [], contentHtml: "" });
    setIsNew(true);
    setEditing("__new__");
  };

  const startEdit = (article: BlogArticle) => {
    setDraft({
      ...emptyArticle,
      ...article,
      contentHtml: article.contentHtml || contentBlocksToHtml(article.content),
    });
    setIsNew(false);
    setEditing(article.slug);
  };

  const cancel = () => {
    setEditing(null);
    setIsNew(false);
  };

  const save = async () => {
    if (!draft.title || !draft.slug) {
      toast.error("יש להזין גם slug וגם כותרת");
      return;
    }

    const slugError = validateBlogSlug(draft.slug);
    if (slugError) {
      toast.error(slugError);
      return;
    }

    const contentHtml = (draft.contentHtml || "").trim();
    const data = {
      ...draft,
      contentHtml,
      content: htmlToContentBlocks(contentHtml),
    };

    if (isNew) {
      await addArticle(data);
    } else {
      await updateArticle(editing!, data);
    }

    setArticles(await getArticles());
    cancel();
    toast.success("הכתבה נשמרה!");
  };

  const remove = async (slug: string) => {
    await deleteArticle(slug);
    setArticles(await getArticles());
    toast.success("הכתבה נמחקה");
  };

  const toggleHomepage = async (slug: string) => {
    const next = homepageSlugs.includes(slug)
      ? homepageSlugs.filter((currentSlug) => currentSlug !== slug)
      : [...homepageSlugs, slug];

    setHomepageSlugs(next);
    await setContent("homepage_article_slugs", next);
    toast.success("עודכן!");
  };

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h3 className="font-display text-lg font-semibold text-foreground">כתבות ({articles.length})</h3>
        <Button variant="primary" size="sm" onClick={startNew}><Plus className="w-4 h-4" />כתבה חדשה</Button>
      </div>

      <div className="mb-4 rounded-xl border border-border bg-card p-4">
        <h4 className="mb-2 text-sm font-semibold text-foreground">כתבות בדף הבית</h4>
        <p className="mb-3 text-xs text-muted-foreground">בחרו אילו כתבות יופיעו בקרוסלת הבלוג בעמוד הבית. אם לא תבחרו, יוצגו 3 הכתבות הראשונות.</p>
        <div className="space-y-1.5">
          {articles.map((article) => (
            <label key={article.slug} className="flex cursor-pointer items-center gap-3 rounded-lg border border-border bg-background p-2.5 transition-colors hover:bg-muted/50">
              <input
                type="checkbox"
                checked={homepageSlugs.includes(article.slug)}
                onChange={() => toggleHomepage(article.slug)}
                className="h-4 w-4 rounded accent-primary"
              />
              <span className="text-sm font-medium text-foreground">{article.title}</span>
              <span className="text-xs text-muted-foreground">{article.author} {article.authorEmoji}</span>
            </label>
          ))}
        </div>
      </div>

      {editing && (
        <div className="mb-4 space-y-4 rounded-xl border-2 border-accent bg-card p-5">
          <h4 className="font-display font-semibold text-foreground">{isNew ? "כתבה חדשה" : "עריכת כתבה"}</h4>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div><label className={labelCls}>כותרת</label><input value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} className={inputCls} /></div>
            <div><label className={labelCls}>Slug</label><input value={draft.slug} onChange={(event) => setDraft({ ...draft, slug: event.target.value })} className={inputCls} dir="ltr" /></div>
            <div><label className={labelCls}>מחבר</label><input value={draft.author} onChange={(event) => setDraft({ ...draft, author: event.target.value })} className={inputCls} /></div>
            <div><label className={labelCls}>אימוג'י מחבר</label><input value={draft.authorEmoji} onChange={(event) => setDraft({ ...draft, authorEmoji: event.target.value })} className={inputCls} /></div>
            <div><label className={labelCls}>זמן קריאה</label><input value={draft.readTime} onChange={(event) => setDraft({ ...draft, readTime: event.target.value })} className={inputCls} /></div>
            <div>
              <ImageUploadField
                label="תמונת כתבה"
                value={draft.image || ""}
                folder="blog"
                onChange={(image) => setDraft({ ...draft, image })}
              />
            </div>
          </div>

          <div>
            <label className={labelCls}>תקציר</label>
            <textarea value={draft.excerpt} onChange={(event) => setDraft({ ...draft, excerpt: event.target.value })} className={`${inputCls} min-h-[60px]`} />
          </div>

          <div>
            <label className={labelCls}>תוכן הכתבה</label>
            <RichTextEditor
              value={draft.contentHtml || ""}
              onChange={(contentHtml) => setDraft({ ...draft, contentHtml })}
              placeholder="כתבו כאן את תוכן הכתבה. אפשר להוסיף כותרות, רשימות, קווים מפרידים והדגשות."
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex items-center gap-3 rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground">
              <input
                type="checkbox"
                checked={Boolean(draft.checklistEnabled)}
                onChange={(event) => setDraft({ ...draft, checklistEnabled: event.target.checked })}
                className="h-4 w-4"
              />
              להציג כפתור הורדת צ'קליסט
            </label>
            <div>
              <label className={labelCls}>טקסט הכפתור</label>
              <input
                value={draft.checklistLabel || ""}
                onChange={(event) => setDraft({ ...draft, checklistLabel: event.target.value })}
                className={inputCls}
                disabled={!draft.checklistEnabled}
              />
            </div>
            <div className="sm:col-span-2">
              <ImageUploadField
                label="קובץ / תמונת צ'קליסט"
                value={draft.checklistFileUrl || ""}
                folder="blog/checklists"
                onChange={(checklistFileUrl) => setDraft({ ...draft, checklistFileUrl })}
              />
            </div>
          </div>

          <div className="flex gap-2">
            <Button variant="primary" onClick={save}><Save className="w-4 h-4" />שמירה</Button>
            <Button variant="soft" onClick={cancel}><X className="w-4 h-4" />ביטול</Button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {articles.map((article) => (
          <div key={article.slug} className="flex items-center gap-3 rounded-lg border border-border bg-card p-3">
            <img src={article.image} alt={article.title} className="h-12 w-16 rounded-lg border border-border object-cover" onError={(event) => { (event.target as HTMLImageElement).src = "/placeholder.svg"; }} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-sm font-medium text-foreground">{article.title}</p>
              <p className="text-xs text-muted-foreground">{article.author} {article.authorEmoji} ? {article.readTime}</p>
            </div>
            <div className="flex flex-shrink-0 gap-1">
              <Button variant="ghost" size="sm" onClick={() => startEdit(article)}><Pencil className="w-3.5 h-3.5" /></Button>
              <Button variant="ghost" size="sm" onClick={() => remove(article.slug)}><Trash2 className="w-3.5 h-3.5 text-destructive" /></Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// Old ServicesTab removed — replaced by ProvidersAdmin component

// ══════════════════════════════════════════════
// IMAGES TAB
// ══════════════════════════════════════════════
const imageSlots = [
  { key: "hero_image", label: "תמונת Hero ראשית" },
  { key: "about_team_image", label: "תמונת צוות (אודות)" },
  { key: "services_banner_image", label: "באנר שירותים" },
  { key: "blog_default_image", label: "תמונת ברירת מחדל לבלוג" },
  { key: "shop_banner_image", label: "באנר חנות" },
];

export const ImagesTab = () => {
  const { getContent, setContent } = useCMS();
  const [urls, setUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    const u: Record<string, string> = {};
    imageSlots.forEach((s) => { u[s.key] = getContent(s.key, ""); });
    setUrls(u);
  }, [getContent]);

  const saveImage = async (key: string) => { await setContent(key, urls[key]); toast.success("תמונה נשמרה!"); };

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground mb-2">הזינו URL של תמונה כדי להחליף את ברירת המחדל.</p>
      {imageSlots.map((slot) => (
        <div key={slot.key} className="bg-card rounded-xl border border-border p-4 space-y-3">
          <ImageUploadField
            label={slot.label}
            value={urls[slot.key] || ""}
            folder="site"
            onChange={async (url) => {
              setUrls((previous) => ({ ...previous, [slot.key]: url }));
              await setContent(slot.key, url);
            }}
          />
          <div className="flex justify-end">
            <Button variant="warm" size="sm" onClick={() => saveImage(slot.key)}><Save className="w-4 h-4" /></Button>
          </div>
        </div>
      ))}
    </div>
  );
};

// ══════════════════════════════════════════════
// SHOPIFY TAB
// ══════════════════════════════════════════════
export const ShopifyTab = () => {
  const { settings, updateSettings } = useCMS();
  const [domain, setDomain] = useState(settings.shopifyDomain);
  const [token, setToken] = useState(settings.shopifyAccessToken);

  useEffect(() => { setDomain(settings.shopifyDomain); setToken(settings.shopifyAccessToken); }, [settings]);

  const save = async () => { await updateSettings({ shopifyDomain: domain, shopifyAccessToken: token }); };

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
          <div><label className={labelCls}>Storefront Access Token</label><input value={token} onChange={(e) => setToken(e.target.value)} className={inputCls} dir="ltr" type="password" /></div>
          <Button variant="cta" onClick={save}><Save className="w-4 h-4" />שמירה</Button>
        </div>
      )}
    </div>
  );
};

export default CMSPage;



