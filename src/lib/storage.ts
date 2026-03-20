import { isSupabaseConfigured, supabase } from "./supabase";

export const CMS_ASSETS_BUCKET = "cms-assets";
const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;

function sanitizeFileName(name: string): string {
  const extIndex = name.lastIndexOf(".");
  const base = extIndex >= 0 ? name.slice(0, extIndex) : name;
  const ext = extIndex >= 0 ? name.slice(extIndex).toLowerCase() : "";

  const safeBase = base
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50) || "asset";

  return `${safeBase}${ext}`;
}

function buildAssetPath(folder: string, fileName: string): string {
  const safeFolder = folder
    .split("/")
    .map((part) => part.trim().toLowerCase().replace(/[^a-z0-9-]+/g, "-"))
    .filter(Boolean)
    .join("/");

  return `${safeFolder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${sanitizeFileName(fileName)}`;
}

export function validateImageFile(file: File): void {
  if (!file.type.startsWith("image/")) {
    throw new Error("Only image files are supported.");
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error("Image is too large. Max size is 15MB.");
  }
}

export async function uploadCmsAsset(file: File, folder: string): Promise<string> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error("Supabase is not configured.");
  }

  validateImageFile(file);

  const assetPath = buildAssetPath(folder, file.name);
  const { error } = await supabase.storage.from(CMS_ASSETS_BUCKET).upload(assetPath, file, {
    cacheControl: "3600",
    upsert: false,
  });

  if (error) {
    throw error;
  }

  const { data } = supabase.storage.from(CMS_ASSETS_BUCKET).getPublicUrl(assetPath);
  if (!data.publicUrl) {
    throw new Error("Could not get public URL for uploaded image.");
  }

  return data.publicUrl;
}
