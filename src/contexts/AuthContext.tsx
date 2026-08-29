import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { contentStore } from "@/lib/contentStore";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { logger } from "@/lib/logger";

interface AuthUser {
  id: string;
  email: string;
  username: string;
  role: "user" | "admin";
}

interface LoginResult {
  success: boolean;
  needsConfirmation?: boolean;
  message?: string;
}

interface AuthContextType {
  user: AuthUser | null;
  login: (email: string, password: string) => Promise<LoginResult>;
  signup: (email: string, password: string, firstName: string) => Promise<{
    success: boolean;
    requiresConfirmation?: boolean;
    message?: string;
  }>;
  resendConfirmation: (email: string) => Promise<{ success: boolean; message?: string }>;
  signInWithGoogle: (redirectPath?: string) => Promise<{
    success: boolean;
    message?: string;
  }>;
  logout: () => Promise<void>;
  isAuthenticated: boolean;
  isAdmin: boolean;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

const AUTH_KEY = "auth_user";
const LOCAL_USERS_KEY = "auth_users";

const USERS: Record<string, { password: string; role: "user" | "admin"; username?: string }> = {
  "asd@example.com": { password: "123", role: "admin" },
};

async function loadSupabaseProfile(userId: string, email: string): Promise<AuthUser> {
  if (!supabase) {
    return {
      id: userId,
      email,
      username: email.split("@")[0],
      role: "user",
    };
  }

  const { data } = await supabase
    .from("profiles")
    .select("id, email, username, role")
    .eq("id", userId)
    .maybeSingle();

  return {
    id: userId,
    email: data?.email || email,
    username: data?.username || email.split("@")[0],
    role: data?.role || "user",
  };
}

async function ensureSupabaseUserRecords(userId: string, email: string, metadata?: Record<string, unknown>) {
  if (!supabase) return;

  const username =
    typeof metadata?.username === "string" && metadata.username.trim()
      ? metadata.username.trim()
      : typeof metadata?.first_name === "string" && metadata.first_name.trim()
        ? metadata.first_name.trim()
        : email.split("@")[0];

  await supabase.from("profiles").upsert(
    {
      id: userId,
      email,
      username,
      role: "user",
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" },
  );

  await supabase.from("user_profiles").upsert(
    {
      user_id: userId,
      name: username,
      email,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );
}

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      contentStore.get<AuthUser>(AUTH_KEY).then((storedUser) => {
        setUser(storedUser);
        setLoading(false);
      });
      return;
    }

    let active = true;

    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return;
      const sessionUser = data.session?.user;
      if (!sessionUser?.email) {
        setUser(null);
        setLoading(false);
        return;
      }

      await ensureSupabaseUserRecords(sessionUser.id, sessionUser.email, sessionUser.user_metadata);
      const authUser = await loadSupabaseProfile(sessionUser.id, sessionUser.email);
      if (!active) return;
      setUser(authUser);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const nextUser = session?.user;
      if (!nextUser?.email) {
        setUser(null);
        setLoading(false);
        return;
      }

      ensureSupabaseUserRecords(nextUser.id, nextUser.email, nextUser.user_metadata)
        .then(() => loadSupabaseProfile(nextUser.id, nextUser.email))
        .then((authUser) => {
          if (!active) return;
          setUser(authUser);
          setLoading(false);
        })
        .catch(() => {
          if (!active) return;
          setUser(null);
          setLoading(false);
        });
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const value = useMemo<AuthContextType>(
    () => ({
      user,
      isAuthenticated: !!user,
      isAdmin: user?.role === "admin",
      loading,
      login: async (email: string, password: string): Promise<LoginResult> => {
        if (!isSupabaseConfigured || !supabase) {
          const normalizedEmail = email.trim().toLowerCase();
          const storedUsers = (await contentStore.get<Record<string, { password: string; role: "user" | "admin"; username?: string }>>(LOCAL_USERS_KEY)) || {};
          const fallbackUser = storedUsers[normalizedEmail] || USERS[normalizedEmail];
          if (!fallbackUser || fallbackUser.password !== password) {
            return { success: false };
          }

          const authUser: AuthUser = {
            id: normalizedEmail,
            email: normalizedEmail,
            username: fallbackUser.username || normalizedEmail.split("@")[0],
            role: fallbackUser.role,
          };

          setUser(authUser);
          await contentStore.set(AUTH_KEY, authUser);
          return { success: true };
        }

        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password,
        });

        if (error || !data.user?.email) {
          logger.error("AuthContext.login", "Failed to sign in", error);
          // Supabase returns this when the account exists but the email was
          // never confirmed — surface it instead of a misleading "wrong password".
          if (error?.code === "email_not_confirmed" || error?.message === "Email not confirmed") {
            return {
              success: false,
              needsConfirmation: true,
              message: "המייל עדיין לא אומת. בדקו את תיבת הדואר או שלחו מייל אישור מחדש.",
            };
          }
          return { success: false };
        }

        await ensureSupabaseUserRecords(data.user.id, data.user.email, data.user.user_metadata);
        const authUser = await loadSupabaseProfile(data.user.id, data.user.email);
        setUser(authUser);
        return { success: true };
      },
      signup: async (email: string, password: string, firstName: string) => {
        const normalizedEmail = email.trim().toLowerCase();
        const normalizedFirstName = firstName.trim();

        if (!normalizedEmail || !password || !normalizedFirstName) {
          return { success: false, message: "Missing required fields." };
        }

        if (!isSupabaseConfigured || !supabase) {
          const storedUsers = (await contentStore.get<Record<string, { password: string; role: "user" | "admin"; username?: string }>>(LOCAL_USERS_KEY)) || {};
          if (storedUsers[normalizedEmail] || USERS[normalizedEmail]) {
            return { success: false, message: "User already exists." };
          }

          storedUsers[normalizedEmail] = {
            password,
            role: "user",
            username: normalizedFirstName,
          };
          await contentStore.set(LOCAL_USERS_KEY, storedUsers);
          return { success: true };
        }

        const { data, error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            emailRedirectTo: new URL("/auth/callback", window.location.origin).toString(),
            data: {
              username: normalizedFirstName,
              first_name: normalizedFirstName,
              welcome_line: "ברוכים הבאים ללהקה של PAWMATE",
            },
          },
        });

        if (error) {
          logger.error("AuthContext.signup", "Failed to sign up", error);
          return { success: false, message: error.message };
        }

        if (data.user && data.session) {
          await ensureSupabaseUserRecords(data.user.id, normalizedEmail, data.user.user_metadata);

          const authUser = await loadSupabaseProfile(data.user.id, normalizedEmail);
          setUser(authUser);
          return { success: true };
        }

        return {
          success: true,
          requiresConfirmation: true,
          message: "החשבון נוצר. שלחנו לך מייל אישור כדי להצטרף ללהקה של PAWMATE.",
        };
      },
      resendConfirmation: async (email: string) => {
        const normalizedEmail = email.trim().toLowerCase();
        if (!normalizedEmail) {
          return { success: false, message: "יש להזין כתובת מייל." };
        }

        if (!isSupabaseConfigured || !supabase) {
          return { success: false, message: "אישור מייל דורש הגדרת Supabase." };
        }

        const { error } = await supabase.auth.resend({
          type: "signup",
          email: normalizedEmail,
          options: {
            emailRedirectTo: new URL("/auth/callback", window.location.origin).toString(),
          },
        });

        if (error) {
          logger.error("AuthContext.resendConfirmation", "Failed to resend confirmation", error);
          return { success: false, message: error.message };
        }

        return {
          success: true,
          message: "שלחנו מייל אישור חדש. בדקו את תיבת הדואר (כולל ספאם).",
        };
      },
      signInWithGoogle: async (redirectPath = "/profile") => {
        if (!isSupabaseConfigured || !supabase) {
          return {
            success: false,
            message: "Google sign-in requires Supabase auth to be configured.",
          };
        }

        const normalizedPath = redirectPath.startsWith("/") ? redirectPath : `/${redirectPath}`;
        const redirectTo = new URL(normalizedPath, window.location.origin).toString();

        const { data, error } = await supabase.auth.signInWithOAuth({
          provider: "google",
          options: {
            redirectTo,
            skipBrowserRedirect: true,
          },
        });

        if (error) {
          logger.error("AuthContext.signInWithGoogle", "Failed to start Google OAuth", error);
          return { success: false, message: error.message };
        }

        if (!data?.url) {
          return {
            success: false,
            message: "Google sign-in is not available right now.",
          };
        }

        window.location.assign(data.url);
        return { success: true };
      },
      logout: async () => {
        if (!isSupabaseConfigured || !supabase) {
          setUser(null);
          await contentStore.set(AUTH_KEY, null);
          return;
        }

        await supabase.auth.signOut();
        setUser(null);
      },
    }),
    [loading, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be inside AuthProvider");
  return ctx;
};
