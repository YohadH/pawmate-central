/**
 * User profile data layer — localStorage based.
 * Manages user profile, order history.
 */

import { contentStore } from "./contentStore";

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

// ── Profile ──
export async function getUserProfile(): Promise<UserProfile | null> {
  return contentStore.get<UserProfile>(USER_KEY);
}

export async function saveUserProfile(profile: UserProfile): Promise<void> {
  await contentStore.set(USER_KEY, profile);
}

export async function createUserProfile(data: Omit<UserProfile, "id" | "createdAt">): Promise<UserProfile> {
  const profile: UserProfile = {
    ...data,
    id: generateId(),
    createdAt: new Date().toISOString().split("T")[0],
  };
  await saveUserProfile(profile);
  return profile;
}

// ── Orders ──
export async function getOrders(): Promise<Order[]> {
  const stored = await contentStore.get<Order[]>(ORDERS_KEY);
  return stored || [];
}

export async function addOrder(items: OrderItem[], totalPrice: number): Promise<Order> {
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
