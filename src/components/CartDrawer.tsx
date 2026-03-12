import { Link } from "react-router-dom";
import { useCart } from "@/contexts/CartContext";
import { X, Plus, Minus, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";

const CartDrawer = () => {
  const { items, isCartOpen, setIsCartOpen, removeItem, updateQuantity, totalItems, totalPrice } = useCart();

  if (!isCartOpen) return null;

  return (
    <>
      {/* Overlay */}
      <div className="fixed inset-0 bg-foreground/40 z-50" onClick={() => setIsCartOpen(false)} />

      {/* Drawer */}
      <div className="fixed top-0 left-0 h-full w-full max-w-md bg-card border-r border-border shadow-xl z-50 flex flex-col animate-slide-in-right" style={{ direction: "rtl" }}>
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h2 className="font-display font-bold text-lg text-foreground">🛒 העגלה שלי ({totalItems})</h2>
          <button onClick={() => setIsCartOpen(false)} className="p-2 rounded-lg hover:bg-muted transition-colors">
            <X className="w-5 h-5 text-foreground" />
          </button>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {items.length === 0 ? (
            <div className="text-center py-12">
              <ShoppingBag className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground font-display">העגלה ריקה 🐾</p>
              <p className="text-sm text-muted-foreground mt-1">הוסיפו מוצרים מהחנות!</p>
            </div>
          ) : (
            items.map((item) => (
              <div key={item.slug} className="flex gap-3 bg-background rounded-xl p-3 border border-border">
                <img src={item.image} alt={item.title} className="w-20 h-20 object-cover rounded-lg flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <h3 className="font-display font-semibold text-foreground text-sm truncate">{item.title}</h3>
                  <p className="text-accent font-display font-bold text-sm mt-1">{item.price}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <button
                      onClick={() => updateQuantity(item.slug, item.quantity - 1)}
                      className="w-7 h-7 rounded-lg bg-muted flex items-center justify-center hover:bg-border transition-colors"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-sm font-display font-medium text-foreground w-6 text-center">{item.quantity}</span>
                    <button
                      onClick={() => updateQuantity(item.slug, item.quantity + 1)}
                      className="w-7 h-7 rounded-lg bg-muted flex items-center justify-center hover:bg-border transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => removeItem(item.slug)}
                      className="mr-auto text-xs text-muted-foreground hover:text-destructive transition-colors"
                    >
                      הסר
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t border-border p-4 space-y-3">
            <div className="flex justify-between items-center">
              <span className="font-display font-medium text-foreground">סה״כ</span>
              <span className="font-display font-bold text-accent text-xl">₪{totalPrice}</span>
            </div>
            <Button variant="cta" size="lg" className="w-full" asChild>
              <Link to="/checkout" onClick={() => setIsCartOpen(false)}>לתשלום 🐾</Link>
            </Button>
          </div>
        )}
      </div>
    </>
  );
};

export default CartDrawer;
