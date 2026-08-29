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
    // `Views` and `Functions` satisfy @supabase/supabase-js`s GenericSchema
    // contract (postgrest-js). Without every key present the client`s typed
    // helpers collapse every Row/Insert/Update to `never`. We declare none, so
    // these are the EMPTY object type `{}` (keyof `{}` is `never`) — NOT
    // `Record<string, never>`, whose `keyof` is `string`: that would make
    // postgrest`s computed-field detection treat every column as a computed
    // field and `Omit` them all out, collapsing `.select("*")` results to `{}`.
    Views: {};
    Functions: {};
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
        Relationships: [];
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
        Relationships: [];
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
          // PAW-T10 matching columns (migration 20260615_pawmate_matching_columns.sql)
          energy_level: string | null;
          sleep_place: string | null;
          stranger_behavior: string[] | null;
          dog_behavior: string[] | null;
          sensitivities: string[] | null;
          main_problem: string | null;
          neutered_spayed: boolean | null;
          weight: number | null;
          notes: string | null;
          // PAW-DEF-002 (migration 20260616_pawmate_reactivity_level.sql)
          reactivity_level: string | null;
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
          energy_level?: string | null;
          sleep_place?: string | null;
          stranger_behavior?: string[] | null;
          dog_behavior?: string[] | null;
          sensitivities?: string[] | null;
          main_problem?: string | null;
          neutered_spayed?: boolean | null;
          weight?: number | null;
          notes?: string | null;
          reactivity_level?: string | null;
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
          energy_level?: string | null;
          sleep_place?: string | null;
          stranger_behavior?: string[] | null;
          dog_behavior?: string[] | null;
          sensitivities?: string[] | null;
          main_problem?: string | null;
          neutered_spayed?: boolean | null;
          weight?: number | null;
          notes?: string | null;
          reactivity_level?: string | null;
        };
        Relationships: [];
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
        Relationships: [];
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
        // FK order_items.order_id -> orders.id. Declared so postgrest can
        // resolve the embedded `order_items (...)` select in userData.getOrders.
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
        ];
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
        Relationships: [];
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
          content_html: string | null;
          checklist_enabled: boolean;
          checklist_label: string | null;
          checklist_file_url: string | null;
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
          content_html?: string | null;
          checklist_enabled?: boolean;
          checklist_label?: string | null;
          checklist_file_url?: string | null;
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
          content_html?: string | null;
          checklist_enabled?: boolean;
          checklist_label?: string | null;
          checklist_file_url?: string | null;
          updated_at?: string;
        };
        Relationships: [];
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
        Relationships: [];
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
        Relationships: [];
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
        Relationships: [];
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
        Relationships: [];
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
          business_logo: string | null;
          profile_image: string | null;
          contact_name: string | null;
          first_name: string | null;
          last_name: string | null;
          slogan: string | null;
          first_meeting_price: string | null;
          price_range_label: string | null;
          pricing_options: Json;
          cover_image: string | null;
          gallery_images: string[];
          tags: string[];
          client_tags: string[];
          service_types: string[];
          features: Json;
          embedded_videos: Json;
          feature_access: Json;
          plan_key: string;
          pilot_free_until: string | null;
          hide_availability: boolean;
          is_verified: boolean;
          is_featured: boolean;
          is_recommended_in_city: boolean;
          is_published: boolean;
          instagram_embed: string | null;
          youtube_embed: string | null;
          recommended_order: number | null;
          created_at: string;
          updated_at: string;
          // PAW-T10 matching columns (migration 20260615_pawmate_matching_columns.sql).
          // All nullable so older rows survive without a backfill.
          accepts_dog_sizes: string[] | null;
          accepts_energy_levels: string[] | null;
          accepts_reactivity_levels: string[] | null;
          accepts_aggression: boolean | null;
          accepts_puppies: boolean | null;
          accepts_unneutered: boolean | null;
          accepts_anxious_dogs: boolean | null;
          avoids_dog_types: string[] | null;
          // PAW-CLAIM-MODEL ownership/provenance columns
          // (migration 20260818_pawmate_provider_claims.sql).
          claim_status: "unclaimed" | "pending" | "claimed";
          source: string | null;
          source_ref: string | null;
          claimed_by: string | null;
          claim_token: string | null;
          claimed_at: string | null;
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
          business_logo?: string | null;
          profile_image?: string | null;
          contact_name?: string | null;
          first_name?: string | null;
          last_name?: string | null;
          slogan?: string | null;
          first_meeting_price?: string | null;
          price_range_label?: string | null;
          pricing_options?: Json;
          cover_image?: string | null;
          gallery_images?: string[];
          tags?: string[];
          client_tags?: string[];
          service_types?: string[];
          features?: Json;
          embedded_videos?: Json;
          feature_access?: Json;
          plan_key?: string;
          pilot_free_until?: string | null;
          hide_availability?: boolean;
          is_verified?: boolean;
          is_featured?: boolean;
          is_recommended_in_city?: boolean;
          is_published?: boolean;
          instagram_embed?: string | null;
          youtube_embed?: string | null;
          recommended_order?: number | null;
          created_at?: string;
          updated_at?: string;
          accepts_dog_sizes?: string[] | null;
          accepts_energy_levels?: string[] | null;
          accepts_reactivity_levels?: string[] | null;
          accepts_aggression?: boolean | null;
          accepts_puppies?: boolean | null;
          accepts_unneutered?: boolean | null;
          accepts_anxious_dogs?: boolean | null;
          avoids_dog_types?: string[] | null;
          claim_status?: "unclaimed" | "pending" | "claimed";
          source?: string | null;
          source_ref?: string | null;
          claimed_by?: string | null;
          claim_token?: string | null;
          claimed_at?: string | null;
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
          business_logo?: string | null;
          profile_image?: string | null;
          contact_name?: string | null;
          first_name?: string | null;
          last_name?: string | null;
          slogan?: string | null;
          first_meeting_price?: string | null;
          price_range_label?: string | null;
          pricing_options?: Json;
          cover_image?: string | null;
          gallery_images?: string[];
          tags?: string[];
          client_tags?: string[];
          service_types?: string[];
          features?: Json;
          embedded_videos?: Json;
          feature_access?: Json;
          plan_key?: string;
          pilot_free_until?: string | null;
          hide_availability?: boolean;
          is_verified?: boolean;
          is_featured?: boolean;
          is_recommended_in_city?: boolean;
          is_published?: boolean;
          instagram_embed?: string | null;
          youtube_embed?: string | null;
          recommended_order?: number | null;
          updated_at?: string;
          accepts_dog_sizes?: string[] | null;
          accepts_energy_levels?: string[] | null;
          accepts_reactivity_levels?: string[] | null;
          accepts_aggression?: boolean | null;
          accepts_puppies?: boolean | null;
          accepts_unneutered?: boolean | null;
          accepts_anxious_dogs?: boolean | null;
          avoids_dog_types?: string[] | null;
          claim_status?: "unclaimed" | "pending" | "claimed";
          source?: string | null;
          source_ref?: string | null;
          claimed_by?: string | null;
          claim_token?: string | null;
          claimed_at?: string | null;
        };
        Relationships: [];
      };
      marketplace_provider_claims: {
        Row: {
          id: string;
          provider_id: string;
          provider_slug: string | null;
          claimant_name: string;
          contact_email: string | null;
          contact_phone: string | null;
          verification_method: string;
          message: string | null;
          status: "pending" | "approved" | "rejected";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          provider_id: string;
          provider_slug?: string | null;
          claimant_name: string;
          contact_email?: string | null;
          contact_phone?: string | null;
          verification_method: string;
          message?: string | null;
          status?: "pending" | "approved" | "rejected";
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          provider_id?: string;
          provider_slug?: string | null;
          claimant_name?: string;
          contact_email?: string | null;
          contact_phone?: string | null;
          verification_method?: string;
          message?: string | null;
          status?: "pending" | "approved" | "rejected";
          updated_at?: string;
        };
        Relationships: [];
      };
      marketplace_subscription_plans: {
        Row: {
          key: string;
          name: string;
          description: string;
          monthly_price: number | null;
          yearly_price: number | null;
          is_active: boolean;
          display_order: number;
          feature_rules: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          key: string;
          name: string;
          description?: string;
          monthly_price?: number | null;
          yearly_price?: number | null;
          is_active?: boolean;
          display_order?: number;
          feature_rules?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          description?: string;
          monthly_price?: number | null;
          yearly_price?: number | null;
          is_active?: boolean;
          display_order?: number;
          feature_rules?: Json;
          updated_at?: string;
        };
        Relationships: [];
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
        Relationships: [];
      };
      analytics_events: {
        Row: {
          id: string;
          provider_id: string;
          event_type: "view" | "phone_click" | "whatsapp_click";
          visitor_key: string;
          created_at: string;
          // 20260818_analytics_event_context migration (nullable, additive).
          category: string | null;
          city: string | null;
        };
        Insert: {
          id?: string;
          provider_id: string;
          event_type: "view" | "phone_click" | "whatsapp_click";
          visitor_key: string;
          created_at?: string;
          category?: string | null;
          city?: string | null;
        };
        Update: {
          provider_id?: string;
          event_type?: "view" | "phone_click" | "whatsapp_click";
          visitor_key?: string;
          category?: string | null;
          city?: string | null;
        };
        Relationships: [];
      };
      contact_submissions: {
        Row: {
          id: string;
          contact_type: "provider" | "advertiser" | "customer" | "other";
          full_name: string;
          business_name: string | null;
          email: string;
          phone: string;
          area: string | null;
          provider_type: string | null;
          advertiser_budget: string | null;
          dog_name: string | null;
          dog_needs: string | null;
          message: string;
          extra_details: Json;
          status: "new" | "in_progress" | "closed";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          contact_type: "provider" | "advertiser" | "customer" | "other";
          full_name: string;
          business_name?: string | null;
          email: string;
          phone: string;
          area?: string | null;
          provider_type?: string | null;
          advertiser_budget?: string | null;
          dog_name?: string | null;
          dog_needs?: string | null;
          message: string;
          extra_details?: Json;
          status?: "new" | "in_progress" | "closed";
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          business_name?: string | null;
          area?: string | null;
          provider_type?: string | null;
          advertiser_budget?: string | null;
          dog_name?: string | null;
          dog_needs?: string | null;
          message?: string;
          extra_details?: Json;
          status?: "new" | "in_progress" | "closed";
          updated_at?: string;
        };
        Relationships: [];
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
        Relationships: [];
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
