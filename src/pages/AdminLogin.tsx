import { useState } from "react";
import { useCMS } from "@/contexts/CMSContext";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import logo from "@/assets/pawmate-logo.png";

const AdminLogin = () => {
  const [password, setPassword] = useState("");
  const { login } = useCMS();
  const navigate = useNavigate();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (login(password)) {
      toast.success("התחברת בהצלחה!");
      navigate("/admin");
    } else {
      toast.error("סיסמה שגויה");
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="bg-card rounded-2xl border border-border shadow-lg p-8 w-full max-w-sm text-center">
        <img src={logo} alt="PAWMATE" className="h-16 w-16 mx-auto mb-4" />
        <h1 className="font-display font-bold text-2xl text-foreground mb-1">כניסת מנהל</h1>
        <p className="text-muted-foreground text-sm mb-6">הזינו סיסמה כדי לגשת לממשק הניהול</p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            type="password"
            placeholder="סיסמה"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="text-center"
          />
          <Button type="submit" variant="cta" className="w-full">
            כניסה 🔐
          </Button>
        </form>
        <p className="text-xs text-muted-foreground mt-4">ברירת מחדל: pawmate2026</p>
      </div>
    </div>
  );
};

export default AdminLogin;
