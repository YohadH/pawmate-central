import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useCMS } from "@/contexts/CMSContext";
import EditableText from "@/components/EditableText";
import { toast } from "sonner";
import { LogIn, PawPrint } from "lucide-react";

const inputCls = "w-full rounded-lg border border-input bg-background p-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring";

const LoginPage = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const { login } = useAuth();
  const { getContent } = useCMS();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as any)?.from || "/profile";

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (login(username, password)) {
      toast.success(getContent("login_success_msg", "התחברת בהצלחה! 🐾"));
      navigate(from, { replace: true });
    } else {
      toast.error(getContent("login_error_msg", "שם משתמש או סיסמה שגויים"));
    }
  };

  return (
    <Layout>
      <section className="section-padding">
        <div className="container-main max-w-md">
          <div className="text-center mb-8">
            <div className="w-20 h-20 bg-accent/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <PawPrint className="w-10 h-10 text-accent" />
            </div>
            <EditableText contentKey="login_title" fallback="התחברות" as="h1" className="font-display font-bold text-3xl text-foreground" />
            <EditableText contentKey="login_subtitle" fallback="היכנסו לחשבון שלכם כדי להמשיך" as="p" className="text-muted-foreground mt-1" />
          </div>

          <form onSubmit={handleSubmit} className="bg-card rounded-xl border border-border p-6 space-y-4">
            <div>
              <EditableText contentKey="login_username_label" fallback="שם משתמש" as="label" className="block text-sm font-display font-medium text-foreground mb-1" />
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className={inputCls}
                placeholder={getContent("login_username_label", "שם משתמש")}
                autoFocus
              />
            </div>
            <div>
              <EditableText contentKey="login_password_label" fallback="סיסמה" as="label" className="block text-sm font-display font-medium text-foreground mb-1" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputCls}
                placeholder={getContent("login_password_label", "סיסמה")}
              />
            </div>
            <Button type="submit" variant="cta" className="w-full gap-2">
              <LogIn className="w-4 h-4" />
              {getContent("login_button", "התחברות")}
            </Button>
          </form>
        </div>
      </section>
    </Layout>
  );
};

export default LoginPage;