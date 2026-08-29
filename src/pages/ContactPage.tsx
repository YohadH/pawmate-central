import { useMemo, useState } from "react";
import { toast } from "sonner";

import Layout from "@/components/Layout";
import SEOHead from "@/components/SEOHead";
import ScrollReveal from "@/components/ScrollReveal";
import { GenericBlocksRenderer } from "@/components/page-builder/GenericBlocksRenderer";
import { PageZoneRenderer } from "@/components/page-builder/PageZoneRenderer";
import { Button } from "@/components/ui/button";
import { useCMS } from "@/contexts/CMSContext";
import { submitContactSubmission } from "@/lib/contactSubmissions";
import { CONTACT_PAGE_SECTIONS_KEY, getDefaultContactSections, normalizeContactSections, type ContactFormSection } from "@/lib/marketingPageSections";
import { fullPageContentKey, normalizeGenericBlocks } from "@/lib/universalBlocks";
import { logger } from "@/lib/logger";

const baseInputClass = "w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring";
const typeOptions = [
  { value: "provider", label: "נותן שירות" },
  { value: "advertiser", label: "מפרסם" },
  { value: "customer", label: "לקוח/ת" },
  { value: "other", label: "אחר" },
] as const;

const ContactPage = () => {
  const { getContent } = useCMS();
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    contactType: "provider" as "provider" | "advertiser" | "customer" | "other",
    fullName: "",
    businessName: "",
    phone: "",
    email: "",
    providerType: "",
    area: "",
    advertiserBudget: "",
    dogName: "",
    dogNeeds: "",
    message: "",
    website: "",
    audience: "",
  });

  const sections = normalizeContactSections(getContent(CONTACT_PAGE_SECTIONS_KEY, null), {
    title: getContent("contact_title", "צור קשר"),
    subtitle: getContent("contact_subtitle", "רוצים להצטרף, לפרסם או לקבל מידע נוסף? מלאו את הטופס ונחזור אליכם."),
    buttonText: getContent("contact_button_text", "שלחו הודעה"),
  });
  const universalBlocks = normalizeGenericBlocks(getContent(fullPageContentKey("contact"), null));

  const isFormSection = (section: { type: string }): section is ContactFormSection => section.type === "form";
  const formSection: ContactFormSection =
    sections.find((section) => isFormSection(section) && section.enabled) as ContactFormSection | undefined ||
    (getDefaultContactSections().find(isFormSection) as ContactFormSection);
  const selectedType = useMemo(() => typeOptions.find((option) => option.value === form.contactType), [form.contactType]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      await submitContactSubmission({
        contactType: form.contactType,
        fullName: form.fullName,
        businessName: form.businessName,
        email: form.email,
        phone: form.phone,
        area: form.area,
        providerType: form.providerType,
        advertiserBudget: form.advertiserBudget,
        dogName: form.dogName,
        dogNeeds: form.dogNeeds,
        message: form.message,
        extraDetails: {
          website: form.website,
          audience: form.audience,
        },
      });
      toast.success("הפנייה נשלחה בהצלחה. נחזור אליכם בהקדם.");
      setForm({
        contactType: "provider",
        fullName: "",
        businessName: "",
        phone: "",
        email: "",
        providerType: "",
        area: "",
        advertiserBudget: "",
        dogName: "",
        dogNeeds: "",
        message: "",
        website: "",
        audience: "",
      });
    } catch (error) {
      logger.error("ContactPage.handleSubmit", "Failed to submit contact form", {
        error,
        contactType: form.contactType,
      });
      toast.error("לא הצלחנו לשלוח את הפנייה. נסו שוב.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Layout>
      <SEOHead title="צור קשר" description="צור קשר עם PAWMATE - להצטרפות, פרסום או קבלת מידע נוסף." canonical="/contact" />
      {universalBlocks.length > 0 ? (
        <GenericBlocksRenderer blocks={universalBlocks} />
      ) : (
        <>
          <PageZoneRenderer pageId="contact" zone="before" />
          <section className="section-padding">
            <div className="container-main max-w-3xl">
              {sections.filter((section) => section.enabled && section.type === "hero").map((section) => (
                <ScrollReveal key={section.id}>
                  <div className="mb-10 text-center">
                    <h1 className="mb-2 font-display text-3xl font-bold text-foreground sm:text-4xl">{section.props.title}</h1>
                    <p className="text-muted-foreground">{section.props.subtitle}</p>
                  </div>
                </ScrollReveal>
              ))}

              <ScrollReveal delay={0.1}>
                <form onSubmit={handleSubmit} className="space-y-5 rounded-xl border border-border bg-card p-6 shadow-sm sm:p-8">
                  <div className="text-center">
                    <h2 className="mb-2 font-display text-xl font-semibold text-foreground">{formSection.props.title}</h2>
                    <p className="text-sm text-muted-foreground">{formSection.props.subtitle}</p>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-display font-medium text-foreground">אני פונה בתור</label>
                    <select value={form.contactType} onChange={(e) => setForm({ ...form, contactType: e.target.value as typeof form.contactType })} className={baseInputClass}>
                      {typeOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-sm font-display font-medium text-foreground">שם מלא</label>
                      <input required maxLength={100} value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className={baseInputClass} />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-sm font-display font-medium text-foreground">אימייל</label>
                      <input required type="email" maxLength={255} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={baseInputClass} />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-sm font-display font-medium text-foreground">טלפון</label>
                      <input required type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={baseInputClass} />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-sm font-display font-medium text-foreground">אזור / מיקום</label>
                      <input value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} className={baseInputClass} />
                    </div>
                  </div>

                  {(form.contactType === "provider" || form.contactType === "advertiser") && (
                    <div>
                      <label className="mb-1.5 block text-sm font-display font-medium text-foreground">עסק / מותג</label>
                      <input value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} className={baseInputClass} />
                    </div>
                  )}

                  {form.contactType === "provider" && (
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-sm font-display font-medium text-foreground">סוג נותן שירות</label>
                        <input value={form.providerType} onChange={(e) => setForm({ ...form, providerType: e.target.value })} className={baseInputClass} placeholder="מאלף / וטרינר / פנסיון..." />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-sm font-display font-medium text-foreground">אתר / אינסטגרם</label>
                        <input value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} className={baseInputClass} dir="ltr" />
                      </div>
                    </div>
                  )}

                  {form.contactType === "advertiser" && (
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-sm font-display font-medium text-foreground">טווח תקציב משוער</label>
                        <input value={form.advertiserBudget} onChange={(e) => setForm({ ...form, advertiserBudget: e.target.value })} className={baseInputClass} placeholder="למשל: 1,500-3,000 ₪" />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-sm font-display font-medium text-foreground">קהל יעד</label>
                        <input value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value })} className={baseInputClass} placeholder="בעלי כלבים, מאלפים..." />
                      </div>
                    </div>
                  )}

                  {form.contactType === "customer" && (
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-sm font-display font-medium text-foreground">שם הכלב</label>
                        <input value={form.dogName} onChange={(e) => setForm({ ...form, dogName: e.target.value })} className={baseInputClass} />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-sm font-display font-medium text-foreground">מה צריך עבורו</label>
                        <input value={form.dogNeeds} onChange={(e) => setForm({ ...form, dogNeeds: e.target.value })} className={baseInputClass} placeholder="אילוף / טיפול / פנסיון..." />
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="mb-1.5 block text-sm font-display font-medium text-foreground">פרטים נוספים ל{selectedType?.label || "פנייה"}</label>
                    <textarea required maxLength={1500} rows={5} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="w-full resize-none rounded-lg border border-border bg-background px-4 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring" />
                  </div>

                  <Button type="submit" variant="cta" size="lg" className="w-full" disabled={submitting}>
                    {submitting ? "שולח..." : formSection.props.buttonText}
                  </Button>
                </form>
              </ScrollReveal>
            </div>
          </section>
          <PageZoneRenderer pageId="contact" zone="after" />
        </>
      )}
    </Layout>
  );
};

export default ContactPage;
