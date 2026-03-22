import { contentStore } from "./contentStore";
import { getAuthenticatedUserId, isSupabaseConfigured, supabase } from "./supabase";
import { logger } from "./logger";

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  createdAt: string;
}

export interface OrderItem {
  slug: string;
  title: string;
  price: string;
  image: string;
  quantity: number;
}

export interface Order {
  id: string;
  items: OrderItem[];
  totalPrice: number;
  date: string;
  status: "pending" | "processing" | "shipped" | "delivered";
}

const USER_KEY = "user_profile";
const ORDERS_KEY = "user_orders";

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

async function getCurrentUserId(): Promise<string | null> {
  return getAuthenticatedUserId();
}

export async function getUserProfile(): Promise<UserProfile | null> {
  if (!isSupabaseConfigured || !supabase) {
    return contentStore.get<UserProfile>(USER_KEY);
  }

  const userId = await getCurrentUserId();
  if (!userId) return null;

  const { data, error } = await supabase
    .from("user_profiles")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    logger.error("userData.getUserProfile", "Failed to load user profile", error);
    return null;
  }

  if (!data) return null;

  return {
    id: data.id,
    name: data.name,
    email: data.email ?? "",
    phone: data.phone ?? "",
    city: data.city ?? "",
    createdAt: data.created_at,
  };
}

export async function saveUserProfile(profile: UserProfile): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    await contentStore.set(USER_KEY, profile);
    return;
  }

  const userId = await getCurrentUserId();
  if (!userId) throw new Error("You must be logged in to save a profile.");

  const { error } = await supabase.from("user_profiles").upsert(
    {
      id: profile.id,
      user_id: userId,
      name: profile.name,
      email: profile.email || null,
      phone: profile.phone || null,
      city: profile.city || null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );

  if (error) {
    logger.error("userData.saveUserProfile", "Failed to save user profile", error);
    throw error;
  }
}

export async function createUserProfile(data: Omit<UserProfile, "id" | "createdAt">): Promise<UserProfile> {
  if (!isSupabaseConfigured || !supabase) {
    const profile: UserProfile = {
      ...data,
      id: generateId(),
      createdAt: new Date().toISOString(),
    };
    await saveUserProfile(profile);
    return profile;
  }

  const userId = await getCurrentUserId();
  if (!userId) throw new Error("You must be logged in to create a profile.");

  const { data: inserted, error } = await supabase
    .from("user_profiles")
    .upsert(
      {
        user_id: userId,
        name: data.name,
        email: data.email || null,
        phone: data.phone || null,
        city: data.city || null,
      },
      { onConflict: "user_id" },
    )
    .select("*")
    .single();

  if (error) {
    logger.error("userData.createUserProfile", "Failed to create user profile", error);
    throw error;
  }

  return {
    id: inserted.id,
    name: inserted.name,
    email: inserted.email ?? "",
    phone: inserted.phone ?? "",
    city: inserted.city ?? "",
    createdAt: inserted.created_at,
  };
}

export async function getOrders(): Promise<Order[]> {
  if (!isSupabaseConfigured || !supabase) {
    const stored = await contentStore.get<Order[]>(ORDERS_KEY);
    return stored || [];
  }

  const userId = await getCurrentUserId();
  if (!userId) return [];

  const { data, error } = await supabase
    .from("orders")
    .select("id, total_price, status, created_at, order_items (slug, title, price, image, quantity)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    logger.error("userData.getOrders", "Failed to load orders", error);
    return [];
  }

  return (data ?? []).map((order) => ({
    id: order.id,
    totalPrice: Number(order.total_price),
    status: order.status,
    date: order.created_at,
    items: (order.order_items ?? []).map((item) => ({
      slug: item.slug,
      title: item.title,
      price: item.price,
      image: item.image,
      quantity: item.quantity,
    })),
  }));
}

export async function addOrder(items: OrderItem[], totalPrice: number): Promise<Order> {
  if (!isSupabaseConfigured || !supabase) {
    const orders = await getOrders();
    const order: Order = {
      id: generateId(),
      items,
      totalPrice,
      date: new Date().toISOString(),
      status: "pending",
    };
    orders.unshift(order);
    await contentStore.set(ORDERS_KEY, orders);
    return order;
  }

  const userId = await getCurrentUserId();
  if (!userId) {
    throw new Error("You must be logged in to save an order history.");
  }

  const { data: orderRow, error: orderError } = await supabase
    .from("orders")
    .insert({
      user_id: userId,
      total_price: totalPrice,
      status: "pending",
    })
    .select("*")
    .single();

  if (orderError) {
    logger.error("userData.addOrder", "Failed to create order", orderError);
    throw orderError;
  }

  const { error: itemsError } = await supabase.from("order_items").insert(
    items.map((item) => ({
      order_id: orderRow.id,
      slug: item.slug,
      title: item.title,
      price: item.price,
      image: item.image,
      quantity: item.quantity,
    })),
  );

  if (itemsError) {
    logger.error("userData.addOrder", "Failed to save order items", itemsError);
    throw itemsError;
  }

  return {
    id: orderRow.id,
    items,
    totalPrice: Number(orderRow.total_price),
    date: orderRow.created_at,
    status: orderRow.status,
  };
}
