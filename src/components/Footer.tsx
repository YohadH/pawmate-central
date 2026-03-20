import { Link } from "react-router-dom";
import defaultLogo from "@/assets/pawmate-logo.png";
import { useState, useEffect } from "react";
import { getFooterSettings, getNavSettings, type FooterSettings } from "@/lib/componentStyles";

const defaultQuickLinks = [
  { label: "חנות", path: "/shop" },
  { label: "שירותים", path: "/services" },
  { label: "בלוג", path: "/blog" },
];

const defaultInfoLinks = [
  { label: "אודות", path: "/about" },
  { label: "צור קשר", path: "/contact" },
];

const defaultComingSoon = [
  "🐾 גני כלבים לפי אזור",
  "📅 לוח אירועים קהילתי",
  "⭐ דירוגים וביקורות",
  "🎓 קורסים אונליין",
];

const Footer = () => {
  const [footer, setFooter] = useState<FooterSettings>({});
  const [logoUrl, setLogoUrl] = useState("");
  const [brandName, setBrandName] = useState("PAWMATE");

  useEffect(() => {
    void (async () => {
      setFooter(await getFooterSettings());
      const nav = await getNavSettings();
      setLogoUrl(nav.logoUrl || "");
      setBrandName(nav.brandName || "PAWMATE");
    })();
  }, []);

  const quickLinks = footer.quickLinks?.length ? footer.quickLinks : defaultQuickLinks;
  const infoLinks = footer.infoLinks?.length ? footer.infoLinks : defaultInfoLinks;
  const comingSoon = footer.comingSoon?.length ? footer.comingSoon : defaultComingSoon;
  const tagline = footer.tagline || "בשבילם, בשבילכם, במקום אחד.";
  const copyright = footer.copyrightText || "© 2026 PAWMATE. כל הזכויות שמורות. 🐶";
  const displayBrand = footer.brandName || brandName;

  const footerStyle: React.CSSProperties = {};
  if (footer.bgColor) footerStyle.backgroundColor = footer.bgColor;
  if (footer.textColor) footerStyle.color = footer.textColor;

  const textOpacity80 = footer.textColor
    ? { color: footer.textColor, opacity: 0.8 }
    : {};
  const textOpacity60 = footer.textColor
    ? { color: footer.textColor, opacity: 0.6 }
    : {};

  return (
    <footer className={footer.bgColor ? "" : "bg-primary text-primary-foreground"} style={footerStyle}>
      <div className="container-main section-padding">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <img src={logoUrl || defaultLogo} alt={displayBrand} className="h-8 w-8 brightness-200 object-contain" />
              <span className="font-display font-bold text-lg">{displayBrand}</span>
            </div>
            <p className="text-sm leading-relaxed" style={textOpacity80}>{tagline}</p>
          </div>

          <div>
            <h4 className="font-display font-semibold mb-3">ניווט מהיר</h4>
            <div className="space-y-2">
              {quickLinks.map((link, i) => (
                <Link key={i} to={link.path} className="block text-sm hover:opacity-100 transition-colors" style={textOpacity80}>{link.label}</Link>
              ))}
            </div>
          </div>

          <div>
            <h4 className="font-display font-semibold mb-3">מידע</h4>
            <div className="space-y-2">
              {infoLinks.map((link, i) => (
                <Link key={i} to={link.path} className="block text-sm hover:opacity-100 transition-colors" style={textOpacity80}>{link.label}</Link>
              ))}
            </div>
          </div>

          <div>
            <h4 className="font-display font-semibold mb-3">בקרוב</h4>
            <div className="space-y-2 text-sm" style={textOpacity60}>
              {comingSoon.map((item, i) => (
                <p key={i}>{item}</p>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t text-center text-sm" style={{ borderColor: footer.textColor ? `${footer.textColor}33` : undefined, ...(textOpacity60) }}>
          <p>{copyright}</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
