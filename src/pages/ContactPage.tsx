import { useState } from "react";
import { toast } from "sonner";

import Layout from "@/components/Layout";
import SEOHead from "@/components/SEOHead";
import ScrollReveal from "@/components/ScrollReveal";
import { GenericBlocksRenderer } from "@/components/page-builder/GenericBlocksRenderer";
import { PageZoneRenderer } from "@/components/page-builder/PageZoneRenderer";
import { Button } from "@/components/ui/button";
import { useCMS } from "@/contexts/CMSContext";
import { CONTACT_PAGE_SECTIONS_KEY, getDefaultContactSections, normalizeContactSections } from "@/lib/marketingPageSections";
import { fullPageContentKey, normalizeGenericBlocks } from "@/lib/universalBlocks";

const ContactPage = () => {
  const { getContent } = useCMS();
  const [form, setForm] = useState({
    name: "",
    business: "",
    phone: "",
    email: "",
    serviceType: "",
    message: "",
  });

  const sections = normalizeContactSections(getContent(CONTACT_PAGE_SECTIONS_KEY, null), {
    title: getContent("contact_title", "צור קשר"),
    subtitle: getContent("contact_subtitle", "רוצים להצטרף למדריך השירותים? מלאו את הטופס ונחזור אליכם!"),
    buttonText: getContent("contact_button_text", "שלחו הודעה"),
  });
  const universalBlocks = normalizeGenericBlocks(getContent(fullPageContentKey("contact"), null));

  const formSection = sections.find((section) => section.type === "form" && section.enabled) || getDefaultContactSections()[1];

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    toast.success("ההודעה נשלחה בהצלחה! נחזור אליכם בהקדם");
    setForm({ name: "", business: "", phone: "", email: "", serviceType: "", message: "" });
  };

  return (
    <Layout>
      <SEOHead title="צור קשר" description="צרו קשר עם PAWMATE - נשמח לשמוע מכם ולעזור בכל שאלה." canonical="/contact" />
      {universalBlocks.length > 0 ? (
        <GenericBlocksRenderer blocks={universalBlocks} />
      ) : (
        <>
          <PageZoneRenderer pageId="contact" zone="before" />
          <section className="section-padding">
            <div className="container-main max-w-2xl">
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

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-sm font-display font-medium text-foreground">שם מלא</label>
                      <input type="text" required maxLength={100} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring" />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-sm font-display font-medium text-foreground">עסק / חברה</label>
                      <input type="text" maxLength={100} value={form.business} onChange={(e) => setForm({ ...form, business: e.target.value })} className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring" />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-sm font-display font-medium text-foreground">טלפון</label>
                      <input type="tel" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring" />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-sm font-display font-medium text-foreground">אימייל</label>
                      <input type="email" required maxLength={255} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring" />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-display font-medium text-foreground">סוג שירות</label>
                    <select value={form.serviceType} onChange={(e) => setForm({ ...form, serviceType: e.target.value })} className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring">
                      <option value="">בחרו סוג</option>
                      <option value="service-provider">נותן שירות - רוצה להצטרף למדריך</option>
                      <option value="advertiser">מפרסם - רוצה לפרסם באתר</option>
                      <option value="other">אחר</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-display font-medium text-foreground">הודעה</label>
                    <textarea required maxLength={1000} rows={4} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="w-full resize-none rounded-lg border border-border bg-background px-4 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring" />
                  </div>

                  <Button type="submit" variant="cta" size="lg" className="w-full">
                    {formSection.props.buttonText}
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
