import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";

const GDPR_KEY = "pawmate_gdpr_consent";

const GDPRBanner = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem(GDPR_KEY);
    if (!consent) setVisible(true);
  }, []);

  const accept = () => {
    localStorage.setItem(GDPR_KEY, "accepted");
    setVisible(false);
  };

  const decline = () => {
    localStorage.setItem(GDPR_KEY, "declined");
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:max-w-sm z-50 animate-in slide-in-from-bottom-4 fade-in duration-500">
      <div className="bg-card border border-border rounded-xl shadow-lg p-5">
        <div className="flex items-start justify-between gap-2 mb-3">
          <h3 className="font-display font-semibold text-foreground text-sm">🍪 פרטיות ועוגיות</h3>
          <button onClick={decline} className="text-muted-foreground hover:text-foreground transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-muted-foreground text-xs leading-relaxed mb-4">
          אנחנו משתמשים בעוגיות כדי לשפר את חוויית הגלישה שלכם. בלחיצה על "אישור" אתם מסכימים לשימוש בעוגיות בהתאם ל<Link to="/privacy" className="text-leaf-text underline hover:text-leaf-text/80">מדיניות הפרטיות</Link> שלנו.
        </p>
        <div className="flex gap-2">
          <Button variant="cta" size="sm" onClick={accept} className="flex-1 text-xs">
            אישור
          </Button>
          <Button variant="outline" size="sm" onClick={decline} className="flex-1 text-xs">
            דחייה
          </Button>
        </div>
      </div>
    </div>
  );
};

export default GDPRBanner;
