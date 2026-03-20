import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { LogIn, PawPrint, UserPlus } from "lucide-react";
import { toast } from "sonner";

import Layout from "@/components/Layout";
import EditableText from "@/components/EditableText";
import { PageZoneRenderer } from "@/components/page-builder/PageZoneRenderer";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useCMS } from "@/contexts/CMSContext";

const inputCls =
  "w-full rounded-lg border border-input bg-background p-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring";

const LoginPage = () => {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [firstName, setFirstName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { login, signup } = useAuth();
  const { getContent } = useCMS();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || "/profile";

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);

    if (mode === "signup") {
      const result = await signup(email, password, firstName);
      setSubmitting(false);

      if (result.success) {
        if (result.requiresConfirmation) {
          toast.success(result.message || "Account created. Please confirm your email.");
          setMode("login");
          setPassword("");
          return;
        }

        toast.success("Account created successfully.");
        navigate(from, { replace: true });
        return;
      }

      toast.error(result.message || "Could not create account.");
      return;
    }

    const success = await login(email, password);
    setSubmitting(false);

    if (success) {
      toast.success(getContent("login_success_msg", "Logged in successfully."));
      navigate(from, { replace: true });
      return;
    }

    toast.error(getContent("login_error_msg", "Invalid email or password."));
  };

  return (
    <Layout>
      <PageZoneRenderer pageId="login" zone="before" />
      <section className="section-padding">
        <div className="container-main max-w-md">
          <div className="text-center mb-8">
            <div className="w-20 h-20 bg-accent/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <PawPrint className="w-10 h-10 text-accent" />
            </div>
            <EditableText
              contentKey="login_title"
              fallback={mode === "login" ? "Login" : "Create account"}
              as="h1"
              className="font-display font-bold text-3xl text-foreground"
            />
            <EditableText
              contentKey="login_subtitle"
              fallback={mode === "login" ? "Sign in to continue" : "Create your account with email, first name, and password"}
              as="p"
              className="text-muted-foreground mt-1"
            />
            <Button
              type="button"
              variant="ghost"
              className="mt-4"
              onClick={() => {
                setMode((current) => (current === "login" ? "signup" : "login"));
                setPassword("");
              }}
            >
              {mode === "login" ? "Create new account" : "Back to login"}
            </Button>
          </div>

          <form onSubmit={handleSubmit} className="bg-card rounded-xl border border-border p-6 space-y-4">
            {mode === "signup" ? (
              <div>
                <label className="block text-sm font-display font-medium text-foreground mb-1">First name</label>
                <input
                  type="text"
                  value={firstName}
                  onChange={(event) => setFirstName(event.target.value)}
                  className={inputCls}
                  placeholder="First name"
                  autoFocus
                />
              </div>
            ) : null}
            <div>
              <EditableText
                contentKey="login_username_label"
                fallback="Email"
                as="label"
                className="block text-sm font-display font-medium text-foreground mb-1"
              />
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className={inputCls}
                placeholder={getContent("login_username_label", "Email")}
                autoFocus={mode === "login"}
                dir="ltr"
              />
            </div>
            <div>
              <EditableText
                contentKey="login_password_label"
                fallback="Password"
                as="label"
                className="block text-sm font-display font-medium text-foreground mb-1"
              />
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className={inputCls}
                placeholder={getContent("login_password_label", "Password")}
              />
            </div>
            <Button type="submit" variant="cta" className="w-full gap-2" disabled={submitting}>
              {mode === "login" ? <LogIn className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
              {submitting
                ? mode === "login"
                  ? "Signing in..."
                  : "Creating account..."
                : mode === "login"
                  ? getContent("login_button", "Login")
                  : "Create account"}
            </Button>
          </form>
        </div>
      </section>
      <PageZoneRenderer pageId="login" zone="after" />
    </Layout>
  );
};

export default LoginPage;
