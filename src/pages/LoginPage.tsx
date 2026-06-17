import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { PawPrint } from "lucide-react";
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
  const [resending, setResending] = useState(false);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const [socialSubmitting, setSocialSubmitting] = useState<"google" | "instagram" | null>(null);
  const { login, signup, signInWithGoogle, resendConfirmation } = useAuth();
  const { getContent } = useCMS();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || "/profile";

  // Supabase redirects failed email confirmations back with an error in the URL
  // hash (e.g. #error=access_denied&error_code=otp_expired). Detect it, tell the
  // user plainly, and offer to resend instead of leaving them stuck.
  useEffect(() => {
    const hash = window.location.hash.startsWith("#") ? window.location.hash.slice(1) : "";
    if (!hash) return;

    const params = new URLSearchParams(hash);
    const errorCode = params.get("error_code");
    if (!params.get("error") && !errorCode) return;

    if (errorCode === "otp_expired") {
      toast.error("קישור האישור פג תוקף או כבר נוצל. אפשר לשלוח מייל אישור חדש.");
      setNeedsConfirmation(true);
    } else {
      const description = params.get("error_description");
      toast.error(description ? decodeURIComponent(description.replace(/\+/g, " ")) : "אירעה שגיאה באימות המייל.");
    }

    // Clear the hash so the message does not re-fire on refresh.
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
  }, []);

  const handleResendConfirmation = async () => {
    if (!email.trim()) {
      toast.error("יש להזין כתובת מייל כדי לשלוח אישור מחדש.");
      return;
    }

    setResending(true);
    const result = await resendConfirmation(email);
    setResending(false);

    if (result.success) {
      toast.success(result.message || "שלחנו מייל אישור חדש.");
      return;
    }

    toast.error(result.message || "לא הצלחנו לשלוח מייל אישור.");
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);

    if (mode === "signup") {
      const result = await signup(email, password, firstName);
      setSubmitting(false);

      if (result.success) {
        if (result.requiresConfirmation) {
          toast.success(result.message || "החשבון נוצר. בדקו את המייל כדי לאשר את ההרשמה.");
          setMode("login");
          setPassword("");
          return;
        }

        toast.success("ברוכים הבאים ללהקה של PAWMATE.");
        navigate(from, { replace: true });
        return;
      }

      toast.error(result.message || "לא הצלחנו ליצור את החשבון.");
      return;
    }

    const result = await login(email, password);
    setSubmitting(false);

    if (result.success) {
      setNeedsConfirmation(false);
      toast.success(getContent("login_success_msg", "Logged in successfully."));
      navigate(from, { replace: true });
      return;
    }

    if (result.needsConfirmation) {
      setNeedsConfirmation(true);
      toast.error(result.message || "המייל עדיין לא אומת.");
      return;
    }

    toast.error(getContent("login_error_msg", "Invalid email or password."));
  };

  const handleGoogleSignIn = async () => {
    setSocialSubmitting("google");
    const result = await signInWithGoogle(from);
    setSocialSubmitting(null);

    if (!result.success) {
      toast.error(result.message || "ההתחברות עם Google לא זמינה כרגע.");
    }
  };

  const handleInstagramSignIn = () => {
    toast.info("התחברות עם Instagram תגיע בהמשך. כרגע אפשר להתחבר עם מייל וסיסמה או עם Google אחרי הפעלה ב-Supabase.");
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
              contentKey={mode === "login" ? "login_title" : "signup_title"}
              fallback={mode === "login" ? "התחברות" : "הצטרפות"}
              as="h1"
              className="font-display font-bold text-3xl text-foreground"
            />
            <EditableText
              contentKey={mode === "login" ? "login_subtitle" : "signup_subtitle"}
              fallback={mode === "login" ? "התחברות לחשבונך" : "צרו חשבון עם מייל, שם פרטי וסיסמה"}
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
            <div className="space-y-3">
              <Button type="button" variant="outline" className="w-full" onClick={handleGoogleSignIn} disabled={socialSubmitting !== null}>
                {socialSubmitting === "google" ? "מתחברים ל-Google..." : "המשיכו עם Google"}
              </Button>
              <Button type="button" variant="outline" className="w-full" onClick={handleInstagramSignIn} disabled={socialSubmitting !== null}>
                המשיכו עם Instagram (בקרוב)
              </Button>
            </div>

            <div className="relative py-1">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center text-xs uppercase tracking-[0.2em] text-muted-foreground">
                <span className="bg-card px-3">או</span>
              </div>
            </div>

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
            <Button type="submit" variant="cta" className="w-full" disabled={submitting}>
              {submitting
                ? mode === "login"
                  ? "Signing in..."
                  : "Creating account..."
                : mode === "login"
                  ? getContent("login_button", "Login")
                  : "Create account"}
            </Button>
            {mode === "login" && needsConfirmation ? (
              <Button
                type="button"
                variant="ghost"
                className="w-full"
                onClick={handleResendConfirmation}
                disabled={resending}
              >
                {resending ? "שולחים מייל אישור..." : "שליחת מייל אישור מחדש"}
              </Button>
            ) : null}
          </form>
        </div>
      </section>
      <PageZoneRenderer pageId="login" zone="after" />
    </Layout>
  );
};

export default LoginPage;
