import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { contentStore } from "@/lib/contentStore";
import { toast } from "sonner";

interface CMSSettings {
  shopifyEnabled: boolean;
  shopifyDomain: string;
  shopifyAccessToken: string;
}

interface CMSContextType {
  // Editor mode
  isEditorMode: boolean;
  setIsEditorMode: (v: boolean) => void;
  isAdmin: boolean;
  login: (password: string) => boolean;
  logout: () => void;

  // Content
  content: Record<string, any>;
  getContent: <T = string>(key: string, fallback: T) => T;
  setContent: (key: string, value: any) => Promise<void>;
  refreshContent: () => Promise<void>;

  // Settings
  settings: CMSSettings;
  updateSettings: (s: Partial<CMSSettings>) => Promise<void>;
}

const CMSContext = createContext<CMSContextType | null>(null);

const ADMIN_PASSWORD_KEY = "pawmate_admin_password";
const DEFAULT_PASSWORD = "pawmate2026";
const SETTINGS_KEY = "cms_settings";

export const CMSProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isEditorMode, setIsEditorMode] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [content, setContentState] = useState<Record<string, any>>({});
  const [settings, setSettings] = useState<CMSSettings>({
    shopifyEnabled: false,
    shopifyDomain: "",
    shopifyAccessToken: "",
  });

  // Load content + settings on mount
  const refreshContent = useCallback(async () => {
    const all = await contentStore.getAll();
    setContentState(all);
    const s = all[SETTINGS_KEY];
    if (s) setSettings(s);
  }, []);

  useEffect(() => {
    refreshContent();
    // Check if already logged in
    const session = sessionStorage.getItem("pawmate_admin_session");
    if (session === "true") setIsAdmin(true);
  }, [refreshContent]);

  const getContent = useCallback(<T = string,>(key: string, fallback: T): T => {
    return content[key] !== undefined && content[key] !== null ? content[key] : fallback;
  }, [content]);

  const setContent = useCallback(async (key: string, value: any) => {
    await contentStore.set(key, value);
    setContentState((prev) => ({ ...prev, [key]: value }));
  }, []);

  const updateSettings = useCallback(async (partial: Partial<CMSSettings>) => {
    const next = { ...settings, ...partial };
    setSettings(next);
    await contentStore.set(SETTINGS_KEY, next);
    toast.success("הגדרות נשמרו");
  }, [settings]);

  const login = useCallback((password: string): boolean => {
    const storedPw = localStorage.getItem(ADMIN_PASSWORD_KEY) || DEFAULT_PASSWORD;
    if (password === storedPw) {
      setIsAdmin(true);
      sessionStorage.setItem("pawmate_admin_session", "true");
      return true;
    }
    return false;
  }, []);

  const logout = useCallback(() => {
    setIsAdmin(false);
    setIsEditorMode(false);
    sessionStorage.removeItem("pawmate_admin_session");
  }, []);

  return (
    <CMSContext.Provider value={{
      isEditorMode, setIsEditorMode,
      isAdmin, login, logout,
      content, getContent, setContent, refreshContent,
      settings, updateSettings,
    }}>
      {children}
    </CMSContext.Provider>
  );
};

export const useCMS = () => {
  const ctx = useContext(CMSContext);
  if (!ctx) throw new Error("useCMS must be used within CMSProvider");
  return ctx;
};
