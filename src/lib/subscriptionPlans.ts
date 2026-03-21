import { contentStore } from "./contentStore";
import { isSupabaseConfigured, supabase, type Json } from "./supabase";

export interface SubscriptionPlan {
  key: string;
  name: string;
  description: string;
  monthlyPrice?: number | null;
  yearlyPrice?: number | null;
  isActive: boolean;
  displayOrder: number;
  featureRules: Record<string, Json>;
  createdAt?: string;
  updatedAt?: string;
}

const SUBSCRIPTION_PLANS_KEY = "marketplace_subscription_plans";

function mapPlanRow(row: {
  key: string;
  name: string;
  description: string;
  monthly_price: number | null;
  yearly_price: number | null;
  is_active: boolean;
  display_order: number;
  feature_rules: Json;
  created_at?: string;
  updated_at?: string;
}): SubscriptionPlan {
  return {
    key: row.key,
    name: row.name,
    description: row.description,
    monthlyPrice: row.monthly_price,
    yearlyPrice: row.yearly_price,
    isActive: row.is_active,
    displayOrder: row.display_order,
    featureRules: (row.feature_rules as Record<string, Json>) || {},
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function getSubscriptionPlans(): Promise<SubscriptionPlan[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("marketplace_subscription_plans")
      .select("*")
      .order("display_order", { ascending: true });

    if (error) throw error;
    return (data || []).map(mapPlanRow);
  }

  return (await contentStore.get<SubscriptionPlan[]>(SUBSCRIPTION_PLANS_KEY)) || [];
}

export async function saveSubscriptionPlan(plan: SubscriptionPlan): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from("marketplace_subscription_plans").upsert({
      key: plan.key,
      name: plan.name,
      description: plan.description,
      monthly_price: plan.monthlyPrice ?? null,
      yearly_price: plan.yearlyPrice ?? null,
      is_active: plan.isActive,
      display_order: plan.displayOrder,
      feature_rules: plan.featureRules || {},
      updated_at: new Date().toISOString(),
    });

    if (error) throw error;
    return;
  }

  const current = await getSubscriptionPlans();
  const next = current.some((entry) => entry.key === plan.key)
    ? current.map((entry) => (entry.key === plan.key ? plan : entry))
    : [...current, plan];
  await contentStore.set(SUBSCRIPTION_PLANS_KEY, next);
}

export async function deleteSubscriptionPlan(key: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from("marketplace_subscription_plans").delete().eq("key", key);
    if (error) throw error;
    return;
  }

  const current = await getSubscriptionPlans();
  await contentStore.set(
    SUBSCRIPTION_PLANS_KEY,
    current.filter((entry) => entry.key !== key),
  );
}
