/**
 * Content Store abstraction layer.
 * Currently uses localStorage. Swap to Supabase by replacing the implementation.
 * 
 * To migrate to Supabase:
 * 1. Create a `site_content` table with columns: key (text, PK), value (jsonb), updated_at (timestamptz)
 * 2. Replace LocalStorageContentStore with SupabaseContentStore below
 * 3. Uncomment the Supabase implementation
 */

export interface ContentStore {
  get<T = any>(key: string): Promise<T | null>;
  set<T = any>(key: string, value: T): Promise<void>;
  getAll(): Promise<Record<string, any>>;
  delete(key: string): Promise<void>;
}

const LS_PREFIX = "pawmate_cms_";

class LocalStorageContentStore implements ContentStore {
  async get<T = any>(key: string): Promise<T | null> {
    const raw = localStorage.getItem(LS_PREFIX + key);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }

  async set<T = any>(key: string, value: T): Promise<void> {
    localStorage.setItem(LS_PREFIX + key, JSON.stringify(value));
  }

  async getAll(): Promise<Record<string, any>> {
    const result: Record<string, any> = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k?.startsWith(LS_PREFIX)) {
        const cleanKey = k.slice(LS_PREFIX.length);
        try {
          result[cleanKey] = JSON.parse(localStorage.getItem(k) || "null");
        } catch {
          result[cleanKey] = null;
        }
      }
    }
    return result;
  }

  async delete(key: string): Promise<void> {
    localStorage.removeItem(LS_PREFIX + key);
  }
}

/**
 * ============================================
 * SUPABASE IMPLEMENTATION (uncomment to use)
 * ============================================
 * 
 * import { createClient } from '@supabase/supabase-js';
 * 
 * const supabase = createClient(
 *   'YOUR_SUPABASE_URL',
 *   'YOUR_SUPABASE_ANON_KEY'
 * );
 * 
 * class SupabaseContentStore implements ContentStore {
 *   async get<T = any>(key: string): Promise<T | null> {
 *     const { data, error } = await supabase
 *       .from('site_content')
 *       .select('value')
 *       .eq('key', key)
 *       .single();
 *     if (error || !data) return null;
 *     return data.value as T;
 *   }
 * 
 *   async set<T = any>(key: string, value: T): Promise<void> {
 *     await supabase
 *       .from('site_content')
 *       .upsert({ key, value, updated_at: new Date().toISOString() });
 *   }
 * 
 *   async getAll(): Promise<Record<string, any>> {
 *     const { data } = await supabase.from('site_content').select('key, value');
 *     const result: Record<string, any> = {};
 *     data?.forEach((row) => { result[row.key] = row.value; });
 *     return result;
 *   }
 * 
 *   async delete(key: string): Promise<void> {
 *     await supabase.from('site_content').delete().eq('key', key);
 *   }
 * }
 * 
 * // Replace the export below:
 * // export const contentStore: ContentStore = new SupabaseContentStore();
 */

export const contentStore: ContentStore = new LocalStorageContentStore();
