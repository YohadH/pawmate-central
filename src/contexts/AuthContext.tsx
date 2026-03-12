import { createContext, useContext, useState, useEffect, type ReactNode } from "react";
import { contentStore } from "@/lib/contentStore";

interface AuthUser {
  username: string;
}

interface AuthContextType {
  user: AuthUser | null;
  login: (username: string, password: string) => boolean;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

const AUTH_KEY = "auth_user";

// Dummy users
const USERS: Record<string, string> = {
  asd: "123",
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    contentStore.get<AuthUser>(AUTH_KEY).then((u) => {
      if (u) setUser(u);
    });
  }, []);

  const login = (username: string, password: string): boolean => {
    if (USERS[username] && USERS[username] === password) {
      const authUser = { username };
      setUser(authUser);
      contentStore.set(AUTH_KEY, authUser);
      return true;
    }
    return false;
  };

  const logout = () => {
    setUser(null);
    contentStore.set(AUTH_KEY, null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be inside AuthProvider");
  return ctx;
};
