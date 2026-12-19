import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Minus, Plus, ShoppingBag, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useCart } from "@/contexts/CartContext";

const CartDrawer = () => {
  const { items, isCartOpen, setIsCartOpen, removeItem, updateQuantity, totalItems, totalPrice } = useCart();
  const location = useLocation();

  // Close the drawer on any route change (in-app link, browser back/forward, or programmatic
  // navigation). The drawer + its full-page backdrop live above <Routes>, so without this the
  // backdrop stays mounted after navigation and intercepts all clicks on the new page. See
  // PAW-DEF-014.
  useEffect(() => {
    if (isCartOpen) setIsCartOpen(false);
    // Intentionally keyed only on pathname: fire when the route changes, not when the cart opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  useEffect(() => {
    if (!isCartOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsCartOpen(false);
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleEscape);
    };
  }, [isCartOpen, setIsCartOpen]);

  if (!isCartOpen) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-[90] bg-foreground/40 backdrop-blur-[1px]"
        onClick={() => setIsCartOpen(false)}
        aria-hidden="true"
      />

      <aside
        className="fixed right-0 top-0 z-[100] flex h-full w-full max-w-md flex-col border-l border-border bg-card shadow-xl animate-slide-in-right"
        style={{ direction: "rtl" }}
        aria-label="סל קניות"
      >
        <div className="flex items-center justify-between border-b border-border p-4">
          <h2 className="font-display text-lg font-bold text-foreground">העגלה שלי ({totalItems})</h2>
          <button
            onClick={() => setIsCartOpen(false)}
            className="rounded-lg p-2 transition-colors hover:bg-muted"
            aria-label="סגור סל קניות"
          >
            <X className="h-5 w-5 text-foreground" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {items.length === 0 ? (
            <div className="flex min-h-full flex-col items-center justify-center py-12 text-center">
              <ShoppingBag className="mx-auto mb-3 h-12 w-12 text-muted-foreground" />
              <p className="font-display text-muted-foreground">העגלה ריקה</p>
              <p className="mt-1 text-sm text-muted-foreground">הוסיפו מוצרים מהחנות כדי להתחיל.</p>
              <Button variant="soft" className="mt-6" onClick={() => setIsCartOpen(false)}>
                חזרה לאתר
              </Button>
            </div>
          ) : (
            items.map((item) => (
              <div key={item.slug} className="flex gap-3 rounded-xl border border-border bg-background p-3">
                <img src={item.image} alt={item.title} className="h-20 w-20 flex-shrink-0 rounded-lg object-cover" />
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-sm font-display font-semibold text-foreground">{item.title}</h3>
                  <p className="mt-1 text-sm font-display font-bold text-leaf-text">{item.price}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <button
                      onClick={() => updateQuantity(item.slug, item.quantity - 1)}
                      className="flex h-7 w-7 items-center justify-center rounded-lg bg-muted transition-colors hover:bg-border"
                      aria-label="הפחת כמות"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-6 text-center text-sm font-display font-medium text-foreground">{item.quantity}</span>
                    <button
                      onClick={() => updateQuantity(item.slug, item.quantity + 1)}
                      className="flex h-7 w-7 items-center justify-center rounded-lg bg-muted transition-colors hover:bg-border"
                      aria-label="הגדל כמות"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => removeItem(item.slug)}
                      className="mr-auto text-xs text-muted-foreground transition-colors hover:text-destructive"
                    >
                      הסר
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="space-y-3 border-t border-border p-4">
            <div className="flex items-center justify-between">
              <span className="font-display font-medium text-foreground">סה&quot;כ</span>
              <span className="text-xl font-display font-bold text-leaf-text">₪{totalPrice}</span>
            </div>
            <Button variant="cta" size="lg" className="w-full" asChild>
              <Link to="/checkout" onClick={() => setIsCartOpen(false)}>
                לתשלום
              </Link>
            </Button>
          </div>
        )}
      </aside>
    </>
  );
};

export default CartDrawer;
