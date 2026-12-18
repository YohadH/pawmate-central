import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import defaultLogo from "@/assets/pawmate-logo.png";
import { getFooterSettings, getNavSettings, type FooterSettings } from "@/lib/componentStyles";

const defaultQuickLinks = [
  { label: "חנות", path: "/shop" },
  { label: "שירותים", path: "/services" },
  { label: "בלוג", path: "/blog" },
];

const defaultInfoLinks = [
  { label: "אודות", path: "/about" },
  { label: "צור קשר", path: "/contact" },
  { label: "מידע לחירום", path: "/emergency" },
];

const defaultComingSoon = [
  "גני כלבים לפי אזור",
  "לוח אירועים קהילתי",
  "כלי התאמה לבעלי כלבים",
  "תוכן והדרכות נוספות",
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
  const copyright = footer.copyrightText || "© 2026 PAWMATE. כל הזכויות שמורות.";
  const displayBrand = footer.brandName || brandName;

  return (
    <footer className="mt-16 border-t border-border bg-card text-foreground">
      <div className="container-main section-padding">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="mb-4 flex items-center gap-2">
              <img src={logoUrl || defaultLogo} alt={displayBrand} className="h-10 w-10 object-contain" />
              <span className="font-display text-lg font-bold">{displayBrand}</span>
            </div>
            <p className="text-sm leading-relaxed text-muted-foreground">{tagline}</p>
          </div>

          <div>
            <h4 className="mb-3 font-display font-semibold">ניווט מהיר</h4>
            <div className="space-y-2">
              {quickLinks.map((link, index) => (
                <Link key={`${link.path}-${index}`} to={link.path} className="block text-sm text-muted-foreground transition-colors hover:text-foreground">
                  {link.label}
                </Link>
              ))}
              {/* PAW-SEO-1: always-on internal link to the /find landing index (not CMS-overridable). */}
              <Link to="/find" className="block text-sm text-muted-foreground transition-colors hover:text-foreground">
                נותני שירות לפי עיר
              </Link>
            </div>
          </div>

          <div>
            <h4 className="mb-3 font-display font-semibold">מידע</h4>
            <div className="space-y-2">
              {infoLinks.map((link, index) => (
                <Link key={`${link.path}-${index}`} to={link.path} className="block text-sm text-muted-foreground transition-colors hover:text-foreground">
                  {link.label}
                </Link>
              ))}
            </div>
          </div>

          <div>
            <h4 className="mb-3 font-display font-semibold">בקרוב</h4>
            <div className="space-y-2 text-sm text-muted-foreground">
              {comingSoon.map((item, index) => (
                <p key={`${item}-${index}`}>{item}</p>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-10 border-t border-border pt-6 text-center text-sm text-muted-foreground">
          <p>{copyright}</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
