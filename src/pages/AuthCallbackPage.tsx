import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";

import Layout from "@/components/Layout";
import { useAuth } from "@/contexts/AuthContext";

/**
 * Landing page for Supabase email-confirmation / magic-link redirects.
 *
 * The link drops the user here with either a session in the URL hash
 * (#access_token=...) or an error (#error=...&error_code=otp_expired).
 * supabase-js parses the hash automatically (detectSessionInUrl: true), so we
 * just show a "verifying" state and route based on the outcome:
 *  - error in hash  -> forward to /login (with the hash) so it can show the
 *    message and offer a resend.
 *  - session created -> /profile.
 *  - nothing usable  -> back to /login.
 */
const AuthCallbackPage = () => {
  const navigate = useNavigate();
  const { user, loading } = useAuth();

  useEffect(() => {
    const hash = window.location.hash.startsWith("#") ? window.location.hash.slice(1) : "";
    const params = new URLSearchParams(hash);
    if (params.get("error") || params.get("error_code")) {
      navigate(`/login${window.location.hash}`, { replace: true });
    }
  }, [navigate]);

  useEffect(() => {
    if (loading) return;
    // Once auth state has settled: a session means success, otherwise the link
    // produced no session — send them back to login to try again.
    navigate(user ? "/profile" : "/login", { replace: true });
  }, [user, loading, navigate]);

  return (
    <Layout>
      <section className="section-padding">
        <div className="container-main max-w-md text-center">
          <div className="w-20 h-20 bg-accent/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <Loader2 className="w-10 h-10 text-leaf-text animate-spin" />
          </div>
          <h1 className="font-display font-bold text-2xl text-foreground">מאמתים את המייל...</h1>
          <p className="text-muted-foreground mt-1">עוד רגע ונעביר אתכם פנימה.</p>
        </div>
      </section>
    </Layout>
  );
};

export default AuthCallbackPage;
