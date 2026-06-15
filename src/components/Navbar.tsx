import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, PawPrint, ShoppingCart, User, X } from "lucide-react";

import defaultLogo from "@/assets/pawmate-logo.png";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/contexts/CartContext";
import { useWishlist } from "@/contexts/WishlistContext";
import { getNavSettings, type NavSettings } from "@/lib/componentStyles";

const defaultNavItems = [
  { label: "ראשי", path: "/" },
  { label: "חנות", path: "/shop" },
  { label: "בלוג", path: "/blog" },
  { label: "שירותים", path: "/services" },
  { label: "אודות", path: "/about" },
  { label: "צור קשר", path: "/contact" },
];

const Navbar = () => {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [nav, setNav] = useState<NavSettings>({});
  const { totalItems, setIsCartOpen } = useCart();
  const { totalWishlist } = useWishlist();
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    void getNavSettings().then((saved) => {
      setNav({
        logoUrl: saved.logoUrl || "",
        brandName: saved.brandName || "PAWMATE",
        visibleTabs: saved.visibleTabs || defaultNavItems.map((item) => item.path),
      });
    });
  }, []);

  const visiblePaths = nav.visibleTabs || defaultNavItems.map((item) => item.path);
  const navItems = defaultNavItems.filter((item) => visiblePaths.includes(item.path));
  const logoSrc = nav.logoUrl || defaultLogo;
  const brandName = nav.brandName || "PAWMATE";
  const profileLink = isAuthenticated ? "/profile" : "/login";
  const favoritesLink = isAuthenticated ? "/favorites" : "/login";

  const tabClass = (isActive: boolean) =>
    `rounded-full px-4 py-2 text-sm font-medium transition-colors ${
      isActive
        ? "bg-[var(--button-type-1-bg)] text-[var(--button-type-1-text)]"
        : "text-foreground hover:bg-muted"
    }`;

  const iconButtonClass = "relative rounded-full p-2.5 text-foreground transition-colors hover:bg-muted";

  return (
    <nav className="sticky top-0 z-50 border-b border-border bg-card/95 shadow-sm backdrop-blur-sm">
      <div className="relative flex h-16 w-full items-center justify-between px-4 sm:px-6 lg:px-10">
        <Link to="/" className="flex min-w-[76px] items-center justify-start gap-2">
          <img src={logoSrc} alt={brandName} className="h-[60px] w-[60px] object-contain" />
          <span className="hidden font-display text-sm font-semibold text-foreground lg:inline">{brandName}</span>
        </Link>

        <div className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-1 md:flex">
          {navItems.map((item) => (
            <Link key={item.path} to={item.path} className={tabClass(location.pathname === item.path)}>
              {item.label}
            </Link>
          ))}
        </div>

        <div className="hidden items-center gap-1 md:flex">
          <Link
            to="/join-as-provider"
            className="mx-1 rounded-full border border-[hsl(var(--warm-brown))]/25 bg-[hsl(var(--sage))] px-4 py-2 text-sm font-medium text-[hsl(var(--warm-brown))] transition-colors hover:bg-[hsl(var(--warm-brown))] hover:text-[hsl(var(--cream))]"
          >
            הצטרפו כספק
          </Link>
          <Link to={favoritesLink} className={iconButtonClass} title="מועדפים">
            <PawPrint className="h-5 w-5" />
            {totalWishlist > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--button-type-1-bg)] text-xs font-bold text-[var(--button-type-1-text)]">
                {totalWishlist}
              </span>
            )}
          </Link>
          <Link to={profileLink} className={iconButtonClass} title="פרופיל">
            <User className="h-5 w-5" />
          </Link>
          <button onClick={() => setIsCartOpen(true)} className={iconButtonClass} aria-label="פתח סל קניות">
            <ShoppingCart className="h-5 w-5" />
            {totalItems > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--button-type-1-bg)] text-xs font-bold text-[var(--button-type-1-text)]">
                {totalItems}
              </span>
            )}
          </button>
        </div>

        <div className="flex flex-1 items-center justify-center gap-1 md:hidden">
          <Link to={favoritesLink} className={iconButtonClass} title="מועדפים">
            <PawPrint className="h-5 w-5" />
            {totalWishlist > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--button-type-1-bg)] text-xs font-bold text-[var(--button-type-1-text)]">
                {totalWishlist}
              </span>
            )}
          </Link>
          <Link to={profileLink} className={iconButtonClass} title="פרופיל">
            <User className="h-5 w-5" />
          </Link>
          <button onClick={() => setIsCartOpen(true)} className={iconButtonClass} aria-label="פתח סל קניות">
            <ShoppingCart className="h-5 w-5" />
            {totalItems > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--button-type-1-bg)] text-xs font-bold text-[var(--button-type-1-text)]">
                {totalItems}
              </span>
            )}
          </button>
        </div>

        <button
          className="min-w-[40px] rounded-full p-2 text-foreground transition-colors hover:bg-muted md:hidden"
          onClick={() => setMobileOpen((open) => !open)}
          aria-label={mobileOpen ? "סגור תפריט" : "פתח תפריט"}
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="space-y-1 border-t border-border bg-card px-4 py-3 md:hidden">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => setMobileOpen(false)}
              className={`block ${tabClass(location.pathname === item.path)}`}
            >
              {item.label}
            </Link>
          ))}
          <Link
            to="/join-as-provider"
            onClick={() => setMobileOpen(false)}
            className="mt-2 block rounded-full border border-[hsl(var(--warm-brown))]/25 bg-[hsl(var(--sage))] px-4 py-2 text-center text-sm font-medium text-[hsl(var(--warm-brown))]"
          >
            הצטרפו כספק
          </Link>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
