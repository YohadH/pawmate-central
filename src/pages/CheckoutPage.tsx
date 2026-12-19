import { Link } from "react-router-dom";
import Layout from "@/components/Layout";
import ScrollReveal from "@/components/ScrollReveal";
import { PageZoneRenderer } from "@/components/page-builder/PageZoneRenderer";
import { Button } from "@/components/ui/button";
import { useCart } from "@/contexts/CartContext";
import { Plus, Minus, Trash2 } from "lucide-react";

const CheckoutPage = () => {
  const { items, removeItem, updateQuantity, totalPrice, clearCart } = useCart();

  if (items.length === 0) {
    return (
      <Layout>
        <section className="section-padding">
          <div className="container-main text-center">
            <ScrollReveal>
              <h1 className="font-display font-bold text-3xl text-foreground mb-4">העגלה ריקה 🛒</h1>
              <p className="text-muted-foreground mb-6">עדיין לא הוספתם מוצרים לעגלה</p>
              <Button variant="cta" size="lg" asChild>
                <Link to="/shop">לחנות 🐾</Link>
              </Button>
            </ScrollReveal>
          </div>
        </section>
      </Layout>
    );
  }

  return (
    <Layout>
      <PageZoneRenderer pageId="checkout" zone="before" />
      <section className="section-padding">
        <div className="container-main max-w-4xl">
          <ScrollReveal>
            <h1 className="font-display font-bold text-3xl sm:text-4xl text-foreground mb-8 text-center">סיכום הזמנה 🛒</h1>
          </ScrollReveal>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Items list */}
            <div className="lg:col-span-2 space-y-4">
              {items.map((item, i) => (
                <ScrollReveal key={item.slug} delay={i * 0.05}>
                  <div className="flex gap-4 bg-card rounded-xl p-4 border border-border shadow-sm">
                    <img src={item.image} alt={item.title} className="w-24 h-24 object-cover rounded-lg flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <Link to={`/shop/${item.slug}`} className="font-display font-semibold text-foreground hover:text-leaf-text transition-colors">
                        {item.title}
                      </Link>
                      <p className="text-leaf-text font-display font-bold mt-1">{item.price}</p>
                      <div className="flex items-center gap-3 mt-3">
                        <button onClick={() => updateQuantity(item.slug, item.quantity - 1)} className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center hover:bg-border transition-colors">
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="font-display font-medium text-foreground w-6 text-center">{item.quantity}</span>
                        <button onClick={() => updateQuantity(item.slug, item.quantity + 1)} className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center hover:bg-border transition-colors">
                          <Plus className="w-4 h-4" />
                        </button>
                        <button onClick={() => removeItem(item.slug)} className="mr-auto p-2 text-muted-foreground hover:text-destructive transition-colors">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <div className="font-display font-bold text-foreground text-lg self-center">
                      ₪{(parseFloat(item.price.replace(/[^\d.]/g, "")) * item.quantity)}
                    </div>
                  </div>
                </ScrollReveal>
              ))}
            </div>

            {/* Summary */}
            <ScrollReveal delay={0.15}>
              <div className="bg-card rounded-xl p-6 border border-border shadow-sm sticky top-24 h-fit">
                <h2 className="font-display font-bold text-lg text-foreground mb-4">סיכום</h2>
                <div className="space-y-3 mb-6">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">מוצרים ({items.reduce((s, i) => s + i.quantity, 0)})</span>
                    <span className="text-foreground font-medium">₪{totalPrice}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">משלוח</span>
                    <span className="text-foreground font-medium">חינם 🎉</span>
                  </div>
                  <div className="border-t border-border pt-3 flex justify-between">
                    <span className="font-display font-bold text-foreground">סה״כ</span>
                    <span className="font-display font-bold text-leaf-text text-xl">₪{totalPrice}</span>
                  </div>
                </div>
                <Button variant="cta" size="lg" className="w-full" asChild>
                  <Link to="/checkout/payment">המשך לתשלום 💳</Link>
                </Button>
                <Link to="/shop" className="block text-center text-sm text-muted-foreground hover:text-foreground mt-3 transition-colors">
                  ← המשך לקנות
                </Link>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>
      <PageZoneRenderer pageId="checkout" zone="after" />
    </Layout>
  );
};

export default CheckoutPage;
