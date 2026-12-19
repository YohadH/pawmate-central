import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, PawPrint, ShoppingCart, User, X } from "lucide-react";

import BrandLogo from "@/components/BrandLogo";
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

const MATCH_PATH = "/dog-profile";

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

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const visiblePaths = nav.visibleTabs || defaultNavItems.map((item) => item.path);
  const navItems = defaultNavItems.filter((item) => visiblePaths.includes(item.path));
  const brandName = nav.brandName || "PAWMATE";
  const profileLink = isAuthenticated ? "/profile" : "/login";
  const favoritesLink = isAuthenticated ? "/favorites" : "/login";
  const onMatchFlow = location.pathname === MATCH_PATH;

  const tabClass = (isActive: boolean) =>
    `relative rounded-full px-3.5 py-2 text-[15px] font-medium transition-colors ${
      isActive ? "bg-secondary text-foreground" : "text-muted-foreground hover:bg-secondary/70 hover:text-foreground"
    }`;

  const iconButtonClass =
    "relative inline-flex h-11 w-11 items-center justify-center rounded-full text-foreground transition-colors hover:bg-secondary";

  const countBadge = (count: number) =>
    count > 0 ? (
      <span className="absolute right-0.5 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-bold text-primary-foreground">
        {count}
      </span>
    ) : null;

  const logo = nav.logoUrl ? (
    <img src={nav.logoUrl} alt={brandName} className="h-12 w-auto object-contain" />
  ) : (
    <BrandLogo size={21} />
  );

  return (
    <nav className="sticky top-0 z-50 border-b border-border/80 bg-background/90 backdrop-blur-md" aria-label="ניווט ראשי">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-3 px-4 sm:px-6 lg:h-[72px] lg:px-8">
        <Link to="/" className="flex shrink-0 items-center rounded-lg" aria-label={`${brandName} — דף הבית`}>
          {logo}
        </Link>

        <div className="mx-auto hidden items-center gap-0.5 lg:flex">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={tabClass(location.pathname === item.path)}
              aria-current={location.pathname === item.path ? "page" : undefined}
            >
              {item.label}
            </Link>
          ))}
        </div>

        <div className="ms-auto flex items-center gap-1 lg:ms-0">
          <Link
            to="/join-as-provider"
            className="hidden rounded-full px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground xl:inline-flex"
          >
            הצטרפו כספק
          </Link>
          <Link to={favoritesLink} className={`${iconButtonClass} hidden sm:inline-flex`} title="מועדפים" aria-label="מועדפים">
            <PawPrint className="h-5 w-5" />
            {countBadge(totalWishlist)}
          </Link>
          <Link to={profileLink} className={`${iconButtonClass} hidden sm:inline-flex`} title="פרופיל" aria-label="פרופיל">
            <User className="h-5 w-5" />
          </Link>
          <button onClick={() => setIsCartOpen(true)} className={iconButtonClass} aria-label="פתח סל קניות">
            <ShoppingCart className="h-5 w-5" />
            {countBadge(totalItems)}
          </button>
          {!onMatchFlow && (
            <Link
              to={MATCH_PATH}
              className="ms-1 inline-flex h-10 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-brown-deep sm:h-11 sm:px-5"
            >
              <PawPrint className="h-4 w-4" aria-hidden="true" />
              <span className="sm:hidden">התאמה לכלב</span>
              <span className="hidden sm:inline">שאלון התאמה לכלב</span>
            </Link>
          )}
          <button
            className={`${iconButtonClass} lg:hidden`}
            onClick={() => setMobileOpen((open) => !open)}
            aria-label={mobileOpen ? "סגור תפריט" : "פתח תפריט"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-border bg-background px-4 pb-5 pt-3 shadow-soft lg:hidden">
          <div className="grid gap-1">
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setMobileOpen(false)}
                className={`flex min-h-11 items-center ${tabClass(location.pathname === item.path)}`}
                aria-current={location.pathname === item.path ? "page" : undefined}
              >
                {item.label}
              </Link>
            ))}
            <Link to={favoritesLink} onClick={() => setMobileOpen(false)} className={`flex min-h-11 items-center gap-2 sm:hidden ${tabClass(false)}`}>
              <PawPrint className="h-4 w-4" /> מועדפים{totalWishlist > 0 ? ` (${totalWishlist})` : ""}
            </Link>
            <Link to={profileLink} onClick={() => setMobileOpen(false)} className={`flex min-h-11 items-center gap-2 sm:hidden ${tabClass(false)}`}>
              <User className="h-4 w-4" /> פרופיל
            </Link>
          </div>
          <Link
            to="/join-as-provider"
            onClick={() => setMobileOpen(false)}
            className="mt-3 flex min-h-11 items-center justify-center rounded-full border border-input bg-card px-4 text-sm font-semibold text-foreground"
          >
            נותני שירות? הצטרפו ל-PawMate
          </Link>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
