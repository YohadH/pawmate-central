import { isSupabaseConfigured, supabase } from "./supabase";
import type { Database } from "./supabase";
import { logger } from "./logger";

// Pre-migration fallback: the live DB may predate the required `visitor_key`
// column, so the fallback insert deliberately omits it. Cast to the current
// Insert type (via `unknown`) to represent that legacy-schema shape without
// weakening the generated type for the primary insert path.
type AnalyticsEventInsert = Database["public"]["Tables"]["analytics_events"]["Insert"];

const SITE_SESSION_PROVIDER_ID = "__site_session__";
const SITE_VISITOR_STORAGE_KEY = "pawmate_site_visitor_key";
const SITE_SESSION_STORAGE_KEY = "pawmate_site_session_id";
const SITE_SESSION_TRACKED_KEY = "pawmate_site_session_tracked";
const LOCAL_SESSION_EVENTS_KEY = "pawmate_site_session_events";

export interface SiteSessionRecord {
  id: string;
  visitorKey: string;
  sessionId: string;
  timestamp: string;
}

function generateId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function hasWindow() {
  return typeof window !== "undefined";
}

function getOrCreateVisitorKey(): string {
  if (!hasWindow()) return "server";

  const existing = window.localStorage.getItem(SITE_VISITOR_STORAGE_KEY);
  if (existing) return existing;

  const generated = typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : generateId();

  window.localStorage.setItem(SITE_VISITOR_STORAGE_KEY, generated);
  return generated;
}

function getOrCreateSessionId(): string {
  if (!hasWindow()) return "server";

  const existing = window.sessionStorage.getItem(SITE_SESSION_STORAGE_KEY);
  if (existing) return existing;

  const generated = typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : generateId();

  window.sessionStorage.setItem(SITE_SESSION_STORAGE_KEY, generated);
  return generated;
}

function readLocalSessionEvents(): SiteSessionRecord[] {
  if (!hasWindow()) return [];

  try {
    const raw = window.localStorage.getItem(LOCAL_SESSION_EVENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalSessionEvents(events: SiteSessionRecord[]) {
  if (!hasWindow()) return;
  try {
    window.localStorage.setItem(LOCAL_SESSION_EVENTS_KEY, JSON.stringify(events.slice(-500)));
  } catch {
    // Ignore quota / privacy mode issues.
  }
}

function isMissingVisitorKeyError(error: { code?: string; message?: string } | null | undefined) {
  return error?.code === "PGRST204" && error.message?.includes("visitor_key");
}

export async function trackSiteSession(): Promise<void> {
  if (!hasWindow()) return;

  const alreadyTracked = window.sessionStorage.getItem(SITE_SESSION_TRACKED_KEY);
  if (alreadyTracked) return;

  const visitorKey = getOrCreateVisitorKey();
  const sessionId = getOrCreateSessionId();
  const combinedVisitorKey = `${visitorKey}::${sessionId}`;
  const record: SiteSessionRecord = {
    id: generateId(),
    visitorKey,
    sessionId,
    timestamp: new Date().toISOString(),
  };

  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from("analytics_events").insert({
      id: record.id,
      provider_id: SITE_SESSION_PROVIDER_ID,
      event_type: "view",
      visitor_key: combinedVisitorKey,
      created_at: record.timestamp,
    });

    if (error) {
      if (isMissingVisitorKeyError(error)) {
        const fallbackInsert = await supabase.from("analytics_events").insert({
          id: record.id,
          provider_id: SITE_SESSION_PROVIDER_ID,
          event_type: "view",
          created_at: record.timestamp,
        } as unknown as AnalyticsEventInsert);

        if (fallbackInsert.error) {
          logger.error("siteSessionAnalytics.track", "Failed to track site session with fallback schema", fallbackInsert.error);
          writeLocalSessionEvents([...readLocalSessionEvents(), record]);
        }
      } else {
        logger.error("siteSessionAnalytics.track", "Failed to track site session", error);
        writeLocalSessionEvents([...readLocalSessionEvents(), record]);
      }
    }
  } else {
    writeLocalSessionEvents([...readLocalSessionEvents(), record]);
  }

  window.sessionStorage.setItem(SITE_SESSION_TRACKED_KEY, "1");
}

export async function getSiteSessions(): Promise<SiteSessionRecord[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("analytics_events")
      .select("id, visitor_key, created_at")
      .eq("provider_id", SITE_SESSION_PROVIDER_ID)
      .order("created_at", { ascending: false });

    if (error) {
      if (isMissingVisitorKeyError(error)) {
        const fallbackSelect = await supabase
          .from("analytics_events")
          .select("id, created_at")
          .eq("provider_id", SITE_SESSION_PROVIDER_ID)
          .order("created_at", { ascending: false });

        if (fallbackSelect.error) {
          logger.error("siteSessionAnalytics.get", "Failed to load site sessions with fallback schema", fallbackSelect.error);
          return readLocalSessionEvents().sort((a, b) => b.timestamp.localeCompare(a.timestamp));
        }

        return (fallbackSelect.data ?? []).map((entry) => ({
          id: entry.id,
          visitorKey: "unknown",
          sessionId: entry.id,
          timestamp: entry.created_at,
        }));
      }

      logger.error("siteSessionAnalytics.get", "Failed to load site sessions", error);
      return readLocalSessionEvents().sort((a, b) => b.timestamp.localeCompare(a.timestamp));
    }

    return (data ?? []).map((entry) => {
      const [visitorKey = "unknown", sessionId = entry.id] = (entry.visitor_key || "").split("::");
      return {
        id: entry.id,
        visitorKey,
        sessionId,
        timestamp: entry.created_at,
      };
    });
  }

  return readLocalSessionEvents().sort((a, b) => b.timestamp.localeCompare(a.timestamp));
}
