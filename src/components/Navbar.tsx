import { Link, useLocation } from "react-router-dom";
import defaultLogo from "@/assets/pawmate-logo.png";
import { useState, useEffect } from "react";
import { Menu, X, ShoppingCart, User, PawPrint } from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import { useWishlist } from "@/contexts/WishlistContext";
import { useAuth } from "@/contexts/AuthContext";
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
  const { totalItems, setIsCartOpen } = useCart();
  const { totalWishlist } = useWishlist();
  const { isAuthenticated } = useAuth();
  const [nav, setNav] = useState<NavSettings>({});

  useEffect(() => {
    setNav(getNavSettings());
  }, []);

  const visiblePaths = nav.visibleTabs || defaultNavItems.map((i) => i.path);
  const navItems = defaultNavItems.filter((i) => visiblePaths.includes(i.path));
  const logoSrc = nav.logoUrl || defaultLogo;
  const brandName = nav.brandName || "PAWMATE";

  const navStyle: React.CSSProperties = {};
  if (nav.bgColor) navStyle.backgroundColor = nav.bgColor;
  if (nav.textColor) navStyle.color = nav.textColor;

  const getTabClass = (isActive: boolean) => {
    if (isActive && nav.activeTabBgColor) {
      return "px-4 py-2 rounded-lg text-sm font-medium transition-colors";
    }
    return `px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
      isActive ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-muted"
    }`;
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

  const profileLink = isAuthenticated ? "/profile" : "/login";

  return (
    <nav className="sticky top-0 z-50 border-b border-border shadow-sm" style={{ ...navStyle, backdropFilter: nav.bgColor ? undefined : "blur(8px)", backgroundColor: nav.bgColor || undefined }}>
      <div className={`container-main relative flex items-center justify-between px-4 sm:px-6 lg:px-8 h-16 ${!nav.bgColor ? "bg-card/95 backdrop-blur-sm" : ""}`} style={nav.bgColor ? { backgroundColor: nav.bgColor } : {}}>
        {/* Logo */}
        <Link to="/" className="flex items-center">
          <img src={logoSrc} alt={brandName} className="h-[60px] w-[60px] object-contain" />
        </Link>

        {/* Desktop nav — centered tabs */}
        <div className="hidden md:flex items-center gap-1 absolute left-1/2 -translate-x-1/2">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={getTabClass(location.pathname === item.path)}
              style={getTabStyle(location.pathname === item.path)}
            >
              {item.label}
            </Link>
          ))}
        </div>

        {/* Desktop icons */}
        <div className="hidden md:flex items-center gap-1">
          <Link to={isAuthenticated ? "/profile" : "/login"} className="relative p-2 rounded-lg hover:bg-muted transition-colors" title="מועדפים">
            <PawPrint className="w-5 h-5" style={nav.textColor ? { color: nav.textColor } : {}} />
            {totalWishlist > 0 && (
              <span className="absolute -top-0.5 -right-0.5 bg-cta text-cta-foreground text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                {totalWishlist}
              </span>
            )}
          </Link>
          <Link to={profileLink} className="p-2 rounded-lg hover:bg-muted transition-colors" title="הפרופיל שלי">
            <User className="w-5 h-5" style={nav.textColor ? { color: nav.textColor } : {}} />
          </Link>
          <button
            onClick={() => setIsCartOpen(true)}
            className="relative p-2 rounded-lg hover:bg-muted transition-colors mr-1"
          >
            <ShoppingCart className="w-5 h-5" style={nav.textColor ? { color: nav.textColor } : {}} />
            {totalItems > 0 && (
              <span className="absolute -top-0.5 -right-0.5 bg-cta text-cta-foreground text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                {totalItems}
              </span>
            )}
          </button>
        </div>

        {/* Mobile — logo left, icons centered, hamburger right */}
        <div className="md:hidden flex items-center flex-1 justify-center gap-1">
          <Link to={isAuthenticated ? "/profile" : "/login"} className="relative p-2 rounded-lg hover:bg-muted transition-colors">
            <PawPrint className="w-5 h-5" style={nav.textColor ? { color: nav.textColor } : {}} />
            {totalWishlist > 0 && (
              <span className="absolute -top-0.5 -right-0.5 bg-cta text-cta-foreground text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">{totalWishlist}</span>
            )}
          </Link>
          <Link to={profileLink} className="p-2 rounded-lg hover:bg-muted transition-colors">
            <User className="w-5 h-5" style={nav.textColor ? { color: nav.textColor } : {}} />
          </Link>
          <button onClick={() => setIsCartOpen(true)} className="relative p-2 rounded-lg hover:bg-muted transition-colors">
            <ShoppingCart className="w-5 h-5" style={nav.textColor ? { color: nav.textColor } : {}} />
            {totalItems > 0 && (
              <span className="absolute -top-0.5 -right-0.5 bg-cta text-cta-foreground text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">{totalItems}</span>
            )}
          </button>
        </div>
        <button className="md:hidden p-2 rounded-lg hover:bg-muted" onClick={() => setMobileOpen(!mobileOpen)}>
          {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile nav */}
      {mobileOpen && (
        <div className="md:hidden border-t border-border px-4 py-3 space-y-1" style={nav.bgColor ? { backgroundColor: nav.bgColor } : {}}>
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => setMobileOpen(false)}
              className={`block ${getTabClass(location.pathname === item.path)}`}
              style={getTabStyle(location.pathname === item.path)}
            >
              {item.label}
            </Link>
          ))}
        </div>
      )}
    </nav>
  );
};

export default Navbar;
