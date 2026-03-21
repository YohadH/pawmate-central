import { Link, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import { Menu, PawPrint, ShoppingCart, User, X } from "lucide-react";

import defaultLogo from "@/assets/pawmate-logo.png";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/contexts/CartContext";
import { useWishlist } from "@/contexts/WishlistContext";
import { getNavSettings, type NavSettings } from "@/lib/componentStyles";

const defaultNavItems = [
  { label: "????", path: "/" },
  { label: "????", path: "/shop" },
  { label: "????", path: "/blog" },
  { label: "???????", path: "/services" },
  { label: "?????", path: "/about" },
  { label: "??? ???", path: "/contact" },
];

const Navbar = () => {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { totalItems, setIsCartOpen } = useCart();
  const { totalWishlist } = useWishlist();
  const { isAuthenticated } = useAuth();
  const [nav, setNav] = useState<NavSettings>({});

  useEffect(() => {
    void getNavSettings().then(setNav);
  }, []);

  const visiblePaths = nav.visibleTabs || defaultNavItems.map((item) => item.path);
  const navItems = defaultNavItems.filter((item) => visiblePaths.includes(item.path));
  const logoSrc = nav.logoUrl || defaultLogo;
  const brandName = nav.brandName || "PAWMATE";
  const profileLink = isAuthenticated ? "/profile" : "/login";
  const favoritesLink = isAuthenticated ? "/favorites" : "/login";

  const getTabClass = (isActive: boolean) => {
    if (isActive && nav.activeTabBgColor) {
      return "rounded-lg px-4 py-2 text-sm font-medium transition-colors";
    }
    return `rounded-lg px-4 py-2 text-sm font-medium transition-colors ${isActive ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-muted"}`;
  };

  const getTabStyle = (isActive: boolean): React.CSSProperties => {
    if (isActive && nav.activeTabBgColor) {
      return {
        backgroundColor: nav.activeTabBgColor,
        color: nav.activeTabTextColor || "#fff",
      };
    }
    if (!isActive && nav.textColor) {
      return { color: nav.textColor };
    }
    return {};
  };

  return (
    <nav className="sticky top-0 z-50 border-b border-border shadow-sm" style={{ backdropFilter: nav.bgColor ? undefined : "blur(8px)", backgroundColor: nav.bgColor || undefined }}>
      <div className={`relative flex h-16 w-full items-center justify-between px-4 sm:px-6 lg:px-10 ${!nav.bgColor ? "bg-card/95 backdrop-blur-sm" : ""}`} style={nav.bgColor ? { backgroundColor: nav.bgColor } : {}}>
        <Link to="/" className="flex min-w-[72px] items-center justify-start">
          <img src={logoSrc} alt={brandName} className="h-[60px] w-[60px] object-contain" />
        </Link>

        <div className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-1 md:flex">
          {navItems.map((item) => (
            <Link key={item.path} to={item.path} className={getTabClass(location.pathname === item.path)} style={getTabStyle(location.pathname === item.path)}>
              {item.label}
            </Link>
          ))}
        </div>

        <div className="hidden items-center gap-1 md:flex">
          <Link to={favoritesLink} className="relative rounded-lg p-2 transition-colors hover:bg-muted" title="Favorites">
            <PawPrint className="h-5 w-5" style={nav.textColor ? { color: nav.textColor } : {}} />
            {totalWishlist > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-cta text-xs font-bold text-cta-foreground">{totalWishlist}</span>}
          </Link>
          <Link to={profileLink} className="rounded-lg p-2 transition-colors hover:bg-muted" title="Profile">
            <User className="h-5 w-5" style={nav.textColor ? { color: nav.textColor } : {}} />
          </Link>
          <button onClick={() => setIsCartOpen(true)} className="relative mr-1 rounded-lg p-2 transition-colors hover:bg-muted">
            <ShoppingCart className="h-5 w-5" style={nav.textColor ? { color: nav.textColor } : {}} />
            {totalItems > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-cta text-xs font-bold text-cta-foreground">{totalItems}</span>}
          </button>
        </div>

        <div className="flex flex-1 items-center justify-center gap-1 md:hidden">
          <Link to={favoritesLink} className="relative rounded-lg p-2 transition-colors hover:bg-muted" title="Favorites">
            <PawPrint className="h-5 w-5" style={nav.textColor ? { color: nav.textColor } : {}} />
            {totalWishlist > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-cta text-xs font-bold text-cta-foreground">{totalWishlist}</span>}
          </Link>
          <Link to={profileLink} className="rounded-lg p-2 transition-colors hover:bg-muted" title="Profile">
            <User className="h-5 w-5" style={nav.textColor ? { color: nav.textColor } : {}} />
          </Link>
          <button onClick={() => setIsCartOpen(true)} className="relative rounded-lg p-2 transition-colors hover:bg-muted">
            <ShoppingCart className="h-5 w-5" style={nav.textColor ? { color: nav.textColor } : {}} />
            {totalItems > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-cta text-xs font-bold text-cta-foreground">{totalItems}</span>}
          </button>
        </div>

        <button className="min-w-[40px] rounded-lg p-2 hover:bg-muted md:hidden" onClick={() => setMobileOpen((open) => !open)}>
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="space-y-1 border-t border-border px-4 py-3 md:hidden" style={nav.bgColor ? { backgroundColor: nav.bgColor } : {}}>
          {navItems.map((item) => (
            <Link key={item.path} to={item.path} onClick={() => setMobileOpen(false)} className={`block ${getTabClass(location.pathname === item.path)}`} style={getTabStyle(location.pathname === item.path)}>
              {item.label}
            </Link>
          ))}
        </div>
      )}
    </nav>
  );
};

export default Navbar;
