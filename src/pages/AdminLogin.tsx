import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCMS } from "@/contexts/CMSContext";
import logo from "@/assets/pawmate-logo.png";

const AdminLogin = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { login } = useCMS();
  const navigate = useNavigate();

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    const success = await login(email, password);
    setSubmitting(false);

    if (success) {
      toast.success("התחברת בהצלחה!");
      navigate("/admin");
      return;
    }

    toast.error("פרטי admin שגויים או שהמשתמש לא מוגדר כמנהל.");
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="bg-card rounded-2xl border border-border shadow-lg p-8 w-full max-w-sm text-center">
        <img src={logo} alt="PAWMATE" className="h-16 w-16 mx-auto mb-4" />
        <h1 className="font-display font-bold text-2xl text-foreground mb-1">כניסת מנהל</h1>
        <p className="text-muted-foreground text-sm mb-6">הזינו אימייל וסיסמה של משתמש admin כדי לגשת לממשק הניהול</p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            type="email"
            placeholder="אימייל"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="text-center"
            dir="ltr"
          />
          <Input
            type="password"
            placeholder="סיסמה"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="text-center"
          />
          <Button type="submit" variant="cta" className="w-full" disabled={submitting}>
            {submitting ? "מתחבר..." : "כניסה"}
          </Button>
        </form>
        <p className="text-xs text-muted-foreground mt-4">ב-Supabase יש להגדיר את המשתמש כ-`admin` בטבלת `profiles`.</p>
      </div>
    </div>
  );
};

export default AdminLogin;
