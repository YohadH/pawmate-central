import { Link } from "react-router-dom";
import logo from "@/assets/pawmate-logo.png";

const Footer = () => {
  return (
    <footer className="bg-primary text-primary-foreground">
      <div className="container-main section-padding">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <img src={logo} alt="PAWMATE" className="h-8 w-8 brightness-200" />
              <span className="font-display font-bold text-lg">PAWMATE</span>
            </div>
            <p className="text-primary-foreground/80 text-sm leading-relaxed">
              בשבילם, בשבילכם, במקום אחד.
            </p>
          </div>

          <div>
            <h4 className="font-display font-semibold mb-3">ניווט מהיר</h4>
            <div className="space-y-2">
              <Link to="/shop" className="block text-sm text-primary-foreground/80 hover:text-primary-foreground transition-colors">חנות</Link>
              <Link to="/services" className="block text-sm text-primary-foreground/80 hover:text-primary-foreground transition-colors">שירותים</Link>
              <Link to="/blog" className="block text-sm text-primary-foreground/80 hover:text-primary-foreground transition-colors">בלוג</Link>
            </div>
          </div>

          <div>
            <h4 className="font-display font-semibold mb-3">מידע</h4>
            <div className="space-y-2">
              <Link to="/about" className="block text-sm text-primary-foreground/80 hover:text-primary-foreground transition-colors">אודות</Link>
              <Link to="/contact" className="block text-sm text-primary-foreground/80 hover:text-primary-foreground transition-colors">צור קשר</Link>
            </div>
          </div>

          <div>
            <h4 className="font-display font-semibold mb-3">בקרוב</h4>
            <div className="space-y-2 text-sm text-primary-foreground/60">
              <p>🐾 גני כלבים לפי אזור</p>
              <p>📅 לוח אירועים קהילתי</p>
              <p>⭐ דירוגים וביקורות</p>
              <p>🎓 קורסים אונליין</p>
            </div>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-primary-foreground/20 text-center text-sm text-primary-foreground/60">
          <p>© 2026 PAWMATE. כל הזכויות שמורות. 🐶</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
