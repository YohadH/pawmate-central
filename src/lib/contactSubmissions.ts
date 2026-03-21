import { contentStore } from "./contentStore";
import { isSupabaseConfigured, supabase, type Json } from "./supabase";

export interface ContactSubmission {
  id: string;
  contactType: "provider" | "advertiser" | "customer" | "other";
  fullName: string;
  businessName?: string;
  email: string;
  phone: string;
  area?: string;
  providerType?: string;
  advertiserBudget?: string;
  dogName?: string;
  dogNeeds?: string;
  message: string;
  extraDetails?: Record<string, Json>;
  status: "new" | "in_progress" | "closed";
  createdAt: string;
  updatedAt?: string;
}

const CONTACT_SUBMISSIONS_KEY = "contact_submissions";

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export async function submitContactSubmission(
  submission: Omit<ContactSubmission, "id" | "status" | "createdAt">,
): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from("contact_submissions").insert({
      id: generateId(),
      contact_type: submission.contactType,
      full_name: submission.fullName,
      business_name: submission.businessName || null,
      email: submission.email,
      phone: submission.phone,
      area: submission.area || null,
      provider_type: submission.providerType || null,
      advertiser_budget: submission.advertiserBudget || null,
      dog_name: submission.dogName || null,
      dog_needs: submission.dogNeeds || null,
      message: submission.message,
      extra_details: submission.extraDetails || {},
    });

    if (error) throw error;
    return;
  }

  const current = (await contentStore.get<ContactSubmission[]>(CONTACT_SUBMISSIONS_KEY)) || [];
  current.push({
    id: generateId(),
    ...submission,
    status: "new",
    createdAt: new Date().toISOString(),
  });
  await contentStore.set(CONTACT_SUBMISSIONS_KEY, current);
}

function mapSubmissionRow(row: {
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
  updated_at?: string;
}): ContactSubmission {
  return {
    id: row.id,
    contactType: row.contact_type,
    fullName: row.full_name,
    businessName: row.business_name || undefined,
    email: row.email,
    phone: row.phone,
    area: row.area || undefined,
    providerType: row.provider_type || undefined,
    advertiserBudget: row.advertiser_budget || undefined,
    dogName: row.dog_name || undefined,
    dogNeeds: row.dog_needs || undefined,
    message: row.message,
    extraDetails: (row.extra_details as Record<string, Json>) || {},
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function getContactSubmissions(): Promise<ContactSubmission[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("contact_submissions")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;
    return (data || []).map(mapSubmissionRow);
  }

  const stored = (await contentStore.get<ContactSubmission[]>(CONTACT_SUBMISSIONS_KEY)) || [];
  return [...stored].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function updateContactSubmissionStatus(
  id: string,
  status: ContactSubmission["status"],
): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from("contact_submissions")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", id);

    if (error) throw error;
    return;
  }

  const stored = (await contentStore.get<ContactSubmission[]>(CONTACT_SUBMISSIONS_KEY)) || [];
  await contentStore.set(
    CONTACT_SUBMISSIONS_KEY,
    stored.map((entry) => (entry.id === id ? { ...entry, status, updatedAt: new Date().toISOString() } : entry)),
  );
}
