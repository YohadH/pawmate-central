import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { contentStore } from "@/lib/contentStore";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { useAuth } from "./AuthContext";

interface CMSSettings {
  shopifyEnabled: boolean;
  shopifyDomain: string;
  shopifyAccessToken: string;
}

interface CMSContextType {
  isEditorMode: boolean;
  setIsEditorMode: (value: boolean) => void;
  isAdmin: boolean;
  loading: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  content: Record<string, unknown>;
  getContent: <T = string>(key: string, fallback: T) => T;
  setContent: (key: string, value: unknown) => Promise<void>;
  refreshContent: () => Promise<void>;
  settings: CMSSettings;
  updateSettings: (settings: Partial<CMSSettings>) => Promise<void>;
}

const CMSContext = createContext<CMSContextType | null>(null);

const SETTINGS_KEY = "cms_settings";

export const CMSProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const auth = useAuth();
  const [isEditorMode, setIsEditorMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [content, setContentState] = useState<Record<string, unknown>>({});
  const [settings, setSettings] = useState<CMSSettings>({
    shopifyEnabled: false,
    shopifyDomain: "",
    shopifyAccessToken: "",
  });

  const refreshContent = useCallback(async () => {
    setLoading(true);
    try {
      const allContent = await contentStore.getAll();
      setContentState(allContent);
      const savedSettings = allContent[SETTINGS_KEY] as CMSSettings | undefined;
      if (savedSettings) setSettings(savedSettings);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshContent();
  }, [refreshContent]);

  const getContent = useCallback(
    function <T>(key: string, fallback: T): T {
      return content[key] !== undefined && content[key] !== null ? (content[key] as T) : fallback;
    },
    [content],
  );

  const setContent = useCallback(async (key: string, value: unknown) => {
    await contentStore.set(key, value);
    setContentState((prev) => ({ ...prev, [key]: value }));
  }, []);

  const updateSettings = useCallback(
    async (partial: Partial<CMSSettings>) => {
      const next = { ...settings, ...partial };
      setSettings(next);
      await contentStore.set(SETTINGS_KEY, next);
      setContentState((prev) => ({ ...prev, [SETTINGS_KEY]: next }));
      toast.success("הגדרות נשמרו");
    },
    [settings],
  );

  const value = useMemo<CMSContextType>(
    () => ({
      isEditorMode,
      setIsEditorMode,
      isAdmin: auth.isAdmin,
      loading,
      login: async (email: string, password: string) => {
        const { success } = await auth.login(email, password);
        if (!success) return false;

        if (!isSupabaseConfigured || !supabase) {
          return true;
        }

        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) return false;

        const { data: profile } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", user.id)
          .maybeSingle();

        if (profile?.role === "admin") return true;

        await supabase.auth.signOut();
        return false;
      },
      logout: auth.logout,
      content,
      getContent,
      setContent,
      refreshContent,
      settings,
      updateSettings,
    }),
    [auth, content, getContent, isEditorMode, loading, refreshContent, setContent, settings, updateSettings],
  );

  return <CMSContext.Provider value={value}>{children}</CMSContext.Provider>;
};

export const useCMS = () => {
  const ctx = useContext(CMSContext);
  if (!ctx) throw new Error("useCMS must be used within CMSProvider");
  return ctx;
};
