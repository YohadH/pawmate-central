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

interface AuthContextType {
  user: AuthUser | null;
  login: (email: string, password: string) => Promise<boolean>;
  signup: (email: string, password: string, firstName: string) => Promise<{
    success: boolean;
    requiresConfirmation?: boolean;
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

const USERS: Record<string, { password: string; role: "user" | "admin" }> = {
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

      loadSupabaseProfile(nextUser.id, nextUser.email)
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
      login: async (email: string, password: string) => {
        if (!isSupabaseConfigured || !supabase) {
          const normalizedEmail = email.trim().toLowerCase();
          const storedUsers = (await contentStore.get<Record<string, { password: string; role: "user" | "admin"; username?: string }>>(LOCAL_USERS_KEY)) || {};
          const fallbackUser = storedUsers[normalizedEmail] || USERS[normalizedEmail];
          if (!fallbackUser || fallbackUser.password !== password) {
            return false;
          }

          const authUser: AuthUser = {
            id: normalizedEmail,
            email: normalizedEmail,
            username: fallbackUser.username || normalizedEmail.split("@")[0],
            role: fallbackUser.role,
          };

          setUser(authUser);
          await contentStore.set(AUTH_KEY, authUser);
          return true;
        }

        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password,
        });

        if (error || !data.user?.email) {
          logger.error("AuthContext.login", "Failed to sign in", error);
          return false;
        }

        const authUser = await loadSupabaseProfile(data.user.id, data.user.email);
        setUser(authUser);
        return true;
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
            data: {
              username: normalizedFirstName,
              first_name: normalizedFirstName,
            },
          },
        });

        if (error) {
          logger.error("AuthContext.signup", "Failed to sign up", error);
          return { success: false, message: error.message };
        }

        if (data.user && data.session) {
          await supabase.from("user_profiles").upsert({
            user_id: data.user.id,
            name: normalizedFirstName,
            email: normalizedEmail,
          });

          const authUser = await loadSupabaseProfile(data.user.id, normalizedEmail);
          setUser(authUser);
          return { success: true };
        }

        return {
          success: true,
          requiresConfirmation: true,
          message: "Account created. Check your email to confirm your account.",
        };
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
