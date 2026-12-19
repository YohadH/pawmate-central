import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { CheckCircle } from "lucide-react";
import Layout from "@/components/Layout";
import ScrollReveal from "@/components/ScrollReveal";
import { Button } from "@/components/ui/button";
import { PageZoneRenderer } from "@/components/page-builder/PageZoneRenderer";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/contexts/CartContext";
import { addOrder } from "@/lib/userData";

const OrderSuccessPage = () => {
  const { items, totalPrice, clearCart } = useCart();
  const { isAuthenticated } = useAuth();
  const savedRef = useRef(false);

  useEffect(() => {
    if (items.length === 0 || savedRef.current) return;

    savedRef.current = true;

    const orderItems = items.map((item) => ({
      slug: item.slug,
      title: item.title,
      price: item.price,
      image: item.image,
      quantity: item.quantity,
    }));

    const persistOrder = isAuthenticated ? addOrder(orderItems, totalPrice) : Promise.resolve();
    persistOrder.finally(() => {
      clearCart();
    });
  }, [clearCart, isAuthenticated, items, totalPrice]);

  return (
    <Layout>
      <PageZoneRenderer pageId="order_success" zone="before" />
      <section className="section-padding">
        <div className="container-main max-w-lg text-center">
          <ScrollReveal>
            <CheckCircle className="w-20 h-20 text-leaf-text mx-auto mb-6" />
            <h1 className="font-display font-bold text-3xl sm:text-4xl text-foreground mb-3">ההזמנה בוצעה!</h1>
            <p className="text-muted-foreground leading-relaxed mb-2">תודה רבה על הרכישה. ההזמנה שלכם נשמרה בהצלחה.</p>
            <p className="text-muted-foreground leading-relaxed mb-8">
              {isAuthenticated ? "אפשר לראות את ההזמנה באזור האישי." : "להיסטוריית הזמנות מלאה מומלץ להתחבר לפני הרכישה."}
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Button variant="cta" size="lg" asChild>
                <Link to="/shop">להמשיך לקנות</Link>
              </Button>
              <Button variant="warm" size="lg" asChild>
                <Link to="/profile">צפייה בהזמנות</Link>
              </Button>
              <Button variant="outline" size="lg" asChild>
                <Link to="/">לעמוד הראשי</Link>
              </Button>
            </div>
          </ScrollReveal>
        </div>
      </section>
      <PageZoneRenderer pageId="order_success" zone="after" />
    </Layout>
  );
};

export default OrderSuccessPage;
