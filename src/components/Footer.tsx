import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

import BrandLogo from "@/components/BrandLogo";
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

// The pre-footer CTA band is hidden where it would compete with the page's own flow.
const HIDE_CTA_ON = ["/dog-profile", "/match-results", "/checkout", "/checkout/payment"];

const linkCls =
  "block rounded py-1 text-sm text-background/75 transition-colors hover:text-background";

const Footer = () => {
  const location = useLocation();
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
  const showCta = !HIDE_CTA_ON.includes(location.pathname);

  return (
    <footer className="mt-16 text-foreground">
      {showCta && (
        <div className="px-4 sm:px-6 lg:px-8">
          <div className="container-main relative z-10 -mb-14 overflow-hidden rounded-3xl border border-leaf/30 bg-leaf-soft px-6 py-8 shadow-soft sm:px-10 sm:py-10">
            <div className="flex flex-col items-start gap-5 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="font-display text-2xl font-bold text-foreground sm:text-[1.75rem]">לא בטוחים את מי לבחור?</p>
                <p className="mt-2 max-w-xl text-base leading-7 text-muted-foreground">
                  ספרו לנו על הכלב בכמה שאלות קצרות — ונראה לכם מי מתאים לו, ולמה.
                </p>
              </div>
              <Link
                to="/dog-profile"
                className="inline-flex h-12 shrink-0 items-center gap-2 rounded-xl bg-primary px-6 text-base font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-brown-deep"
              >
                להתחלת שאלון ההתאמה
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      )}

      <div className={`bg-foreground text-background ${showCta ? "pt-14" : ""}`}>
        <div className="container-main section-padding">
          <div className="grid grid-cols-2 gap-8 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
            <div className="col-span-2 lg:col-span-1">
              <div className="mb-4 inline-flex rounded-2xl bg-background px-4 py-3">
                {logoUrl ? (
                  <img src={logoUrl} alt={displayBrand} className="h-10 w-auto object-contain" />
                ) : (
                  <BrandLogo size={24} />
                )}
              </div>
              <p className="max-w-xs text-sm leading-relaxed text-background/75">{tagline}</p>
            </div>

            <div>
              <h2 className="mb-3 font-display text-base font-semibold">ניווט מהיר</h2>
              <div className="space-y-1">
                {quickLinks.map((link, index) => (
                  <Link key={`${link.path}-${index}`} to={link.path} className={linkCls}>
                    {link.label}
                  </Link>
                ))}
                {/* PAW-SEO-1: always-on internal link to the /find landing index (not CMS-overridable). */}
                <Link to="/find" className={linkCls}>
                  נותני שירות לפי עיר
                </Link>
              </div>
            </div>

            <div>
              <h2 className="mb-3 font-display text-base font-semibold">מידע</h2>
              <div className="space-y-1">
                {infoLinks.map((link, index) => (
                  <Link key={`${link.path}-${index}`} to={link.path} className={linkCls}>
                    {link.label}
                  </Link>
                ))}
              </div>
            </div>

            <div>
              <h2 className="mb-3 font-display text-base font-semibold">בקרוב</h2>
              <div className="space-y-1 text-sm text-background/75">
                {comingSoon.map((item, index) => (
                  <p key={`${item}-${index}`} className="py-1">{item}</p>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-10 border-t border-background/15 pt-6 text-center text-sm text-background/70">
            <p>{copyright}</p>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
