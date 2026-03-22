export type LogLevel = "debug" | "info" | "warn" | "error";

export interface LogEntry {
  id: string;
  timestamp: string;
  level: LogLevel;
  context: string;
  message: string;
  details?: unknown;
}

const STORAGE_KEY = "pawmate_runtime_logs";
const MAX_LOG_ENTRIES = 250;

const hasWindow = () => typeof window !== "undefined";

const toSerializable = (value: unknown): unknown => {
  if (value instanceof Error) {
    return {
      name: value.name,
      message: value.message,
      stack: value.stack,
    };
  }

  if (Array.isArray(value)) {
    return value.map((item) => toSerializable(item));
  }

  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, item]) => [key, toSerializable(item)]),
    );
  }

  return value;
};

const readStoredLogs = (): LogEntry[] => {
  if (!hasWindow()) return [];

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeStoredLogs = (logs: LogEntry[]) => {
  if (!hasWindow()) return;

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(logs.slice(-MAX_LOG_ENTRIES)));
  } catch {
    // Ignore storage quota / privacy mode failures.
  }
};

const emitConsole = (level: LogLevel, entry: LogEntry) => {
  const payload = [`[${entry.context}] ${entry.message}`];
  if (entry.details !== undefined) payload.push(entry.details as never);

  if (level === "debug") console.debug(...payload);
  else if (level === "info") console.info(...payload);
  else if (level === "warn") console.warn(...payload);
  else console.error(...payload);
};

const createEntry = (
  level: LogLevel,
  context: string,
  message: string,
  details?: unknown,
): LogEntry => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  timestamp: new Date().toISOString(),
  level,
  context,
  message,
  details: details === undefined ? undefined : toSerializable(details),
});

const write = (
  level: LogLevel,
  context: string,
  message: string,
  details?: unknown,
): LogEntry => {
  const entry = createEntry(level, context, message, details);
  emitConsole(level, entry);
  writeStoredLogs([...readStoredLogs(), entry]);
  return entry;
};

export const logger = {
  debug: (context: string, message: string, details?: unknown) => write("debug", context, message, details),
  info: (context: string, message: string, details?: unknown) => write("info", context, message, details),
  warn: (context: string, message: string, details?: unknown) => write("warn", context, message, details),
  error: (context: string, message: string, details?: unknown) => write("error", context, message, details),
};

export const getStoredLogs = () => readStoredLogs();

export const clearStoredLogs = () => {
  if (!hasWindow()) return;
  window.localStorage.removeItem(STORAGE_KEY);
};

export const downloadStoredLogs = (filename = `pawmate-logs-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}.json`) => {
  if (!hasWindow()) return;

  const blob = new Blob([JSON.stringify(getStoredLogs(), null, 2)], {
    type: "application/json",
  });

  const url = window.URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  window.URL.revokeObjectURL(url);
};

export const initializeGlobalErrorLogging = () => {
  if (!hasWindow()) return;

  window.addEventListener("error", (event) => {
    logger.error("window.error", event.message || "Unhandled window error", {
      source: event.filename,
      line: event.lineno,
      column: event.colno,
      error: event.error,
    });
  });

  window.addEventListener("unhandledrejection", (event) => {
    logger.error("window.unhandledrejection", "Unhandled promise rejection", event.reason);
  });
};
