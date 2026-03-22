import { getAuthenticatedUserId, isSupabaseConfigured, supabase, type Json } from "./supabase";
import { logger } from "./logger";

export interface ContentStore {
  get<T = unknown>(key: string): Promise<T | null>;
  set<T = unknown>(key: string, value: T): Promise<void>;
  getAll(): Promise<Record<string, unknown>>;
  delete(key: string): Promise<void>;
}

const LS_PREFIX = "pawmate_cms_";

class LocalStorageContentStore implements ContentStore {
  async get<T = unknown>(key: string): Promise<T | null> {
    const raw = localStorage.getItem(LS_PREFIX + key);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }

  async set<T = unknown>(key: string, value: T): Promise<void> {
    localStorage.setItem(LS_PREFIX + key, JSON.stringify(value));
  }

  async getAll(): Promise<Record<string, unknown>> {
    const result: Record<string, unknown> = {};
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (!key?.startsWith(LS_PREFIX)) continue;
      const cleanKey = key.slice(LS_PREFIX.length);
      try {
        result[cleanKey] = JSON.parse(localStorage.getItem(key) || "null");
      } catch {
        result[cleanKey] = null;
      }
    }
    return result;
  }

  async delete(key: string): Promise<void> {
    localStorage.removeItem(LS_PREFIX + key);
  }
}

class SupabaseContentStore implements ContentStore {
  async get<T = unknown>(key: string): Promise<T | null> {
    if (!supabase) return null;

    const { data, error } = await supabase
      .from("site_content")
      .select("value")
      .eq("key", key)
      .maybeSingle();

    if (error) {
      logger.error("contentStore.get", `Failed to load content for key "${key}"`, error);
      return null;
    }

    return (data?.value as T | null) ?? null;
  }

  async set<T = unknown>(key: string, value: T): Promise<void> {
    if (!supabase) return;

    const updatedBy = await getAuthenticatedUserId();
    const { error } = await supabase.from("site_content").upsert({
      key,
      value: value as Json,
      updated_at: new Date().toISOString(),
      updated_by: updatedBy,
    });

    if (error) {
      logger.error("contentStore.set", `Failed to save content for key "${key}"`, error);
      throw error;
    }
  }

  async getAll(): Promise<Record<string, unknown>> {
    if (!supabase) return {};

    const { data, error } = await supabase.from("site_content").select("key, value");
    if (error) {
      logger.error("contentStore.getAll", "Failed to load site content", error);
      return {};
    }

    return (data ?? []).reduce<Record<string, unknown>>((acc, row) => {
      acc[row.key] = row.value;
      return acc;
    }, {});
  }

  async delete(key: string): Promise<void> {
    if (!supabase) return;

    const { error } = await supabase.from("site_content").delete().eq("key", key);
    if (error) {
      logger.error("contentStore.delete", `Failed to delete content for key "${key}"`, error);
      throw error;
    }
  }
}

export const contentStore: ContentStore = isSupabaseConfigured
  ? new SupabaseContentStore()
  : new LocalStorageContentStore();
