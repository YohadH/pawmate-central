import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import Layout from "@/components/Layout";
import ScrollReveal from "@/components/ScrollReveal";
import { Button } from "@/components/ui/button";
import { useCart } from "@/contexts/CartContext";
import { toast } from "sonner";

const PaymentPage = () => {
  const { items, totalPrice, clearCart } = useCart();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    fullName: "", email: "", phone: "", address: "", city: "", zip: "",
    cardNumber: "", expiry: "", cvv: "",
  });
  const [submitting, setSubmitting] = useState(false);

  if (items.length === 0) {
    return (
      <Layout>
        <section className="section-padding">
          <div className="container-main text-center">
            <ScrollReveal>
              <h1 className="font-display font-bold text-3xl text-foreground mb-4">אין מוצרים בעגלה 🛒</h1>
              <Button variant="cta" size="lg" asChild>
                <Link to="/shop">לחנות 🐾</Link>
              </Button>
            </ScrollReveal>
          </div>
        </section>
      </Layout>
    );
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setTimeout(() => {
      clearCart();
      toast.success("ההזמנה בוצעה בהצלחה! 🎉🐾");
      navigate("/checkout/success");
    }, 1500);
  };

  const inputClass = "w-full px-4 py-2.5 rounded-lg border border-border bg-background text-foreground text-sm outline-none focus:ring-2 focus:ring-ring";

  return (
    <Layout>
      <section className="section-padding">
        <div className="container-main max-w-4xl">
          <ScrollReveal>
            <h1 className="font-display font-bold text-3xl sm:text-4xl text-foreground mb-2 text-center">תשלום 💳</h1>
            <p className="text-muted-foreground text-center mb-8">עוד צעד קטן ואתם (והכלב) מאושרים!</p>
          </ScrollReveal>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <form onSubmit={handleSubmit} className="lg:col-span-2 space-y-6">
              {/* Shipping */}
              <ScrollReveal>
                <div className="bg-card rounded-xl p-6 border border-border shadow-sm space-y-4">
                  <h2 className="font-display font-bold text-lg text-foreground">פרטי משלוח 📦</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-display font-medium text-foreground mb-1.5">שם מלא</label>
                      <input type="text" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className={inputClass} />
                    </div>
                    <div>
                      <label className="block text-sm font-display font-medium text-foreground mb-1.5">אימייל</label>
                      <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputClass} />
                    </div>
                    <div>
                      <label className="block text-sm font-display font-medium text-foreground mb-1.5">טלפון</label>
                      <input type="tel" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputClass} />
                    </div>
                    <div>
                      <label className="block text-sm font-display font-medium text-foreground mb-1.5">עיר</label>
                      <input type="text" required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className={inputClass} />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-display font-medium text-foreground mb-1.5">כתובת מלאה</label>
                    <input type="text" required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className={inputClass} />
                  </div>
                  <div className="max-w-[200px]">
                    <label className="block text-sm font-display font-medium text-foreground mb-1.5">מיקוד</label>
                    <input type="text" required value={form.zip} onChange={(e) => setForm({ ...form, zip: e.target.value })} className={inputClass} />
                  </div>
                </div>
              </ScrollReveal>

              {/* Payment */}
              <ScrollReveal delay={0.1}>
                <div className="bg-card rounded-xl p-6 border border-border shadow-sm space-y-4">
                  <h2 className="font-display font-bold text-lg text-foreground">פרטי תשלום 💳</h2>
                  <div>
                    <label className="block text-sm font-display font-medium text-foreground mb-1.5">מספר כרטיס</label>
                    <input type="text" required placeholder="0000 0000 0000 0000" maxLength={19} value={form.cardNumber} onChange={(e) => setForm({ ...form, cardNumber: e.target.value })} className={inputClass} />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-display font-medium text-foreground mb-1.5">תוקף</label>
                      <input type="text" required placeholder="MM/YY" maxLength={5} value={form.expiry} onChange={(e) => setForm({ ...form, expiry: e.target.value })} className={inputClass} />
                    </div>
                    <div>
                      <label className="block text-sm font-display font-medium text-foreground mb-1.5">CVV</label>
                      <input type="text" required placeholder="000" maxLength={4} value={form.cvv} onChange={(e) => setForm({ ...form, cvv: e.target.value })} className={inputClass} />
                    </div>
                  </div>
                </div>
              </ScrollReveal>

              <ScrollReveal delay={0.15}>
                <Button type="submit" variant="cta" size="lg" className="w-full" disabled={submitting}>
                  {submitting ? "מבצע הזמנה... 🐾" : `שלם ₪${totalPrice} 🐾`}
                </Button>
              </ScrollReveal>
            </form>

            {/* Order Summary Sidebar */}
            <ScrollReveal delay={0.1}>
              <div className="bg-card rounded-xl p-6 border border-border shadow-sm sticky top-24 h-fit">
                <h2 className="font-display font-bold text-lg text-foreground mb-4">סיכום הזמנה</h2>
                <div className="space-y-3 mb-4">
                  {items.map((item) => (
                    <div key={item.slug} className="flex justify-between text-sm">
                      <span className="text-muted-foreground truncate ml-2">{item.title} x{item.quantity}</span>
                      <span className="text-foreground font-medium flex-shrink-0">₪{parseFloat(item.price.replace(/[^\d.]/g, "")) * item.quantity}</span>
                    </div>
                  ))}
                </div>
                <div className="border-t border-border pt-3 flex justify-between">
                  <span className="font-display font-bold text-foreground">סה״כ</span>
                  <span className="font-display font-bold text-accent text-xl">₪{totalPrice}</span>
                </div>
                <Link to="/checkout" className="block text-center text-sm text-muted-foreground hover:text-foreground mt-3 transition-colors">
                  ← חזרה לעגלה
                </Link>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default PaymentPage;
