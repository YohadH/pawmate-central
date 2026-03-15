import Layout from "@/components/Layout";
import SEOHead from "@/components/SEOHead";
import ScrollReveal from "@/components/ScrollReveal";
import EditableText from "@/components/EditableText";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { toast } from "sonner";

const ContactPage = () => {
  const [form, setForm] = useState({
    name: "", business: "", phone: "", email: "", serviceType: "", message: "",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    toast.success("ההודעה נשלחה בהצלחה! נחזור אליכם בהקדם 🐾");
    setForm({ name: "", business: "", phone: "", email: "", serviceType: "", message: "" });
  };

  return (
    <Layout>
      <SEOHead title="צור קשר" description="צרו קשר עם PAWMATE — נשמח לשמוע מכם ולעזור בכל שאלה." canonical="/contact" />
      <section className="section-padding">
        <div className="container-main max-w-2xl">
          <ScrollReveal>
            <div className="text-center mb-10">
              <EditableText contentKey="contact_title" fallback="צור קשר 📬" as="h1" className="font-display font-bold text-3xl sm:text-4xl text-foreground mb-2" />
              <EditableText
                contentKey="contact_subtitle"
                fallback="רוצים להצטרף למדריך השירותים? מעוניינים לפרסם? מלאו את הטופס ונחזור אליכם!"
                as="p"
                className="text-muted-foreground"
                multiline
              />
            </div>
          </ScrollReveal>

          <ScrollReveal delay={0.1}>
            <form onSubmit={handleSubmit} className="bg-card rounded-xl p-6 sm:p-8 border border-border shadow-sm space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-display font-medium text-foreground mb-1.5">שם מלא</label>
                  <input type="text" required maxLength={100} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-4 py-2.5 rounded-lg border border-border bg-background text-foreground text-sm outline-none focus:ring-2 focus:ring-ring" />
                </div>
                <div>
                  <label className="block text-sm font-display font-medium text-foreground mb-1.5">עסק / חברה</label>
                  <input type="text" maxLength={100} value={form.business} onChange={(e) => setForm({ ...form, business: e.target.value })} className="w-full px-4 py-2.5 rounded-lg border border-border bg-background text-foreground text-sm outline-none focus:ring-2 focus:ring-ring" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-display font-medium text-foreground mb-1.5">טלפון</label>
                  <input type="tel" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-4 py-2.5 rounded-lg border border-border bg-background text-foreground text-sm outline-none focus:ring-2 focus:ring-ring" />
                </div>
                <div>
                  <label className="block text-sm font-display font-medium text-foreground mb-1.5">אימייל</label>
                  <input type="email" required maxLength={255} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-4 py-2.5 rounded-lg border border-border bg-background text-foreground text-sm outline-none focus:ring-2 focus:ring-ring" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-display font-medium text-foreground mb-1.5">סוג שירות</label>
                <select value={form.serviceType} onChange={(e) => setForm({ ...form, serviceType: e.target.value })} className="w-full px-4 py-2.5 rounded-lg border border-border bg-background text-foreground text-sm outline-none focus:ring-2 focus:ring-ring">
                  <option value="">בחרו סוג</option>
                  <option value="service-provider">נותן שירות — רוצה להצטרף למדריך</option>
                  <option value="advertiser">מפרסם — רוצה לפרסם באתר</option>
                  <option value="other">אחר</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-display font-medium text-foreground mb-1.5">הודעה</label>
                <textarea required maxLength={1000} rows={4} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="w-full px-4 py-2.5 rounded-lg border border-border bg-background text-foreground text-sm outline-none focus:ring-2 focus:ring-ring resize-none" />
              </div>
              <Button type="submit" variant="cta" size="lg" className="w-full">
                <EditableText contentKey="contact_button_text" fallback="שלחו הודעה 🐾" />
              </Button>
            </form>
          </ScrollReveal>
        </div>
      </section>
    </Layout>
  );
};

export default ContactPage;
