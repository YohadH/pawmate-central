import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string | null;
          username: string | null;
          role: "user" | "admin";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email?: string | null;
          username?: string | null;
          role?: "user" | "admin";
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          email?: string | null;
          username?: string | null;
          role?: "user" | "admin";
          updated_at?: string;
        };
      };
      user_profiles: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          email: string | null;
          phone: string | null;
          city: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          email?: string | null;
          phone?: string | null;
          city?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          email?: string | null;
          phone?: string | null;
          city?: string | null;
          updated_at?: string;
        };
      };
      dog_profiles: {
        Row: {
          id: string;
          user_id: string;
          dog_name: string;
          breed: string | null;
          age: string | null;
          size: "small" | "medium" | "large" | "giant";
          behavior_issues: string[];
          city: string | null;
          region: string | null;
          owner_name: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          dog_name: string;
          breed?: string | null;
          age?: string | null;
          size: "small" | "medium" | "large" | "giant";
          behavior_issues?: string[];
          city?: string | null;
          region?: string | null;
          owner_name?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          dog_name?: string;
          breed?: string | null;
          age?: string | null;
          size?: "small" | "medium" | "large" | "giant";
          behavior_issues?: string[];
          city?: string | null;
          region?: string | null;
          owner_name?: string | null;
          updated_at?: string;
        };
      };
      orders: {
        Row: {
          id: string;
          user_id: string;
          total_price: number;
          status: "pending" | "processing" | "shipped" | "delivered";
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          total_price: number;
          status?: "pending" | "processing" | "shipped" | "delivered";
          created_at?: string;
        };
        Update: {
          total_price?: number;
          status?: "pending" | "processing" | "shipped" | "delivered";
        };
      };
      order_items: {
        Row: {
          id: string;
          order_id: string;
          slug: string;
          title: string;
          price: string;
          image: string;
          quantity: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          order_id: string;
          slug: string;
          title: string;
          price: string;
          image: string;
          quantity: number;
          created_at?: string;
        };
        Update: {
          slug?: string;
          title?: string;
          price?: string;
          image?: string;
          quantity?: number;
        };
      };
      products: {
        Row: {
          slug: string;
          image: string;
          title: string;
          description: string;
          price: string;
          category: string;
          long_description: string;
          features: string[];
          reviews: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          slug: string;
          image: string;
          title: string;
          description: string;
          price: string;
          category: string;
          long_description: string;
          features?: string[];
          reviews?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          image?: string;
          title?: string;
          description?: string;
          price?: string;
          category?: string;
          long_description?: string;
          features?: string[];
          reviews?: Json;
          updated_at?: string;
        };
      };
      blog_articles: {
        Row: {
          slug: string;
          image: string;
          title: string;
          excerpt: string;
          read_time: string;
          author: string;
          author_emoji: string;
          content: string[];
          created_at: string;
          updated_at: string;
        };
        Insert: {
          slug: string;
          image: string;
          title: string;
          excerpt: string;
          read_time: string;
          author: string;
          author_emoji: string;
          content?: string[];
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          image?: string;
          title?: string;
          excerpt?: string;
          read_time?: string;
          author?: string;
          author_emoji?: string;
          content?: string[];
          updated_at?: string;
        };
      };
      marketplace_features: {
        Row: {
          id: string;
          name: string;
          slug: string;
          description: string;
          input_type: "toggle" | "text" | "number" | "url" | "gallery";
          included_in_base: boolean;
          is_active: boolean;
          display_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          description: string;
          input_type: "toggle" | "text" | "number" | "url" | "gallery";
          included_in_base?: boolean;
          is_active?: boolean;
          display_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          slug?: string;
          description?: string;
          input_type?: "toggle" | "text" | "number" | "url" | "gallery";
          included_in_base?: boolean;
          is_active?: boolean;
          display_order?: number;
          updated_at?: string;
        };
      };
      marketplace_tags: {
        Row: {
          id: string;
          name: string;
          slug: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          slug?: string;
          updated_at?: string;
        };
      };
      marketplace_behavior_tags: {
        Row: {
          id: string;
          name: string;
          slug: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          slug?: string;
          updated_at?: string;
        };
      };
      marketplace_categories: {
        Row: {
          id: string;
          name: string;
          slug: string;
          search_mode: "city" | "region" | "both";
          parent_type: string | null;
          is_active: boolean;
          display_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          search_mode: "city" | "region" | "both";
          parent_type?: string | null;
          is_active?: boolean;
          display_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          slug?: string;
          search_mode?: "city" | "region" | "both";
          parent_type?: string | null;
          is_active?: boolean;
          display_order?: number;
          updated_at?: string;
        };
      };
      marketplace_providers: {
        Row: {
          id: string;
          slug: string;
          name: string;
          category_id: string;
          city: string;
          region: string;
          short_description: string;
          full_description: string;
          phone: string;
          whatsapp: string | null;
          cover_image: string | null;
          gallery_images: string[];
          tags: string[];
          service_types: string[];
          features: Json;
          is_verified: boolean;
          is_featured: boolean;
          is_recommended_in_city: boolean;
          is_published: boolean;
          instagram_embed: string | null;
          youtube_embed: string | null;
          recommended_order: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          name: string;
          category_id: string;
          city: string;
          region: string;
          short_description: string;
          full_description: string;
          phone: string;
          whatsapp?: string | null;
          cover_image?: string | null;
          gallery_images?: string[];
          tags?: string[];
          service_types?: string[];
          features?: Json;
          is_verified?: boolean;
          is_featured?: boolean;
          is_recommended_in_city?: boolean;
          is_published?: boolean;
          instagram_embed?: string | null;
          youtube_embed?: string | null;
          recommended_order?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          slug?: string;
          name?: string;
          category_id?: string;
          city?: string;
          region?: string;
          short_description?: string;
          full_description?: string;
          phone?: string;
          whatsapp?: string | null;
          cover_image?: string | null;
          gallery_images?: string[];
          tags?: string[];
          service_types?: string[];
          features?: Json;
          is_verified?: boolean;
          is_featured?: boolean;
          is_recommended_in_city?: boolean;
          is_published?: boolean;
          instagram_embed?: string | null;
          youtube_embed?: string | null;
          recommended_order?: number | null;
          updated_at?: string;
        };
      };
      marketplace_reviews: {
        Row: {
          id: string;
          provider_id: string;
          reviewer_name: string;
          rating: number;
          text: string;
          review_date: string;
          published: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          provider_id: string;
          reviewer_name: string;
          rating: number;
          text: string;
          review_date: string;
          published?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          provider_id?: string;
          reviewer_name?: string;
          rating?: number;
          text?: string;
          review_date?: string;
          published?: boolean;
          updated_at?: string;
        };
      };
      analytics_events: {
        Row: {
          id: string;
          provider_id: string;
          event_type: "view" | "phone_click" | "whatsapp_click";
          created_at: string;
        };
        Insert: {
          id?: string;
          provider_id: string;
          event_type: "view" | "phone_click" | "whatsapp_click";
          created_at?: string;
        };
        Update: {
          provider_id?: string;
          event_type?: "view" | "phone_click" | "whatsapp_click";
        };
      };
      site_content: {
        Row: {
          key: string;
          value: Json | null;
          updated_at: string;
          updated_by: string | null;
        };
        Insert: {
          key: string;
          value?: Json | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          value?: Json | null;
          updated_at?: string;
          updated_by?: string | null;
        };
      };
    };
  };
}

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient<Database> | null = isSupabaseConfigured
  ? createClient<Database>(supabaseUrl, supabaseAnonKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export async function getAuthenticatedUser(): Promise<User | null> {
  if (!supabase) return null;
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}

export async function getAuthenticatedUserId(): Promise<string | null> {
  const user = await getAuthenticatedUser();
  return user?.id ?? null;
}
