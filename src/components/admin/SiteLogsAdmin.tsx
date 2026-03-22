import { useEffect, useMemo, useState } from "react";
import { Download, RefreshCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { clearStoredLogs, downloadStoredLogs, getStoredLogs, type LogEntry } from "@/lib/logger";
import { getSiteSessions, type SiteSessionRecord } from "@/lib/siteSessionAnalytics";

function formatTimestamp(value: string) {
  try {
    return new Intl.DateTimeFormat("he-IL", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(value));
  } catch {
    return value;
  }
}

function isSameDay(date: Date, value: string) {
  const target = new Date(value);
  return target.getFullYear() === date.getFullYear()
    && target.getMonth() === date.getMonth()
    && target.getDate() === date.getDate();
}

const SiteLogsAdmin = () => {
  const [loading, setLoading] = useState(true);
  const [sessions, setSessions] = useState<SiteSessionRecord[]>([]);
  const [logs, setLogs] = useState<LogEntry[]>([]);

  const load = async () => {
    setLoading(true);
    const [siteSessions] = await Promise.all([
      getSiteSessions(),
      Promise.resolve(),
    ]);
    setSessions(siteSessions);
    setLogs(getStoredLogs().slice().reverse());
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, []);

  const summary = useMemo(() => {
    const today = new Date();
    const uniqueVisitors = new Set(sessions.map((session) => session.visitorKey)).size;
    const todaySessions = sessions.filter((session) => isSameDay(today, session.timestamp)).length;
    const last7DaysSessions = sessions.filter((session) => {
      const diff = today.getTime() - new Date(session.timestamp).getTime();
      return diff <= 7 * 24 * 60 * 60 * 1000;
    }).length;

    return {
      totalSessions: sessions.length,
      uniqueVisitors,
      todaySessions,
      last7DaysSessions,
    };
  }, [sessions]);

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h3 className="font-display text-lg font-semibold text-foreground">Site Logs & Sessions</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              This screen shows site session counts and recent runtime logs. Session tracking starts from the moment this feature is deployed.
            </p>
          </div>
          <Button variant="outline" onClick={() => void load()}>
            <RefreshCcw className="h-4 w-4" />
            Refresh
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-5">
          <p className="text-sm text-muted-foreground">Total Sessions</p>
          <p className="mt-2 font-display text-3xl font-bold text-foreground">{summary.totalSessions}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <p className="text-sm text-muted-foreground">Unique Visitors</p>
          <p className="mt-2 font-display text-3xl font-bold text-foreground">{summary.uniqueVisitors}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <p className="text-sm text-muted-foreground">Today</p>
          <p className="mt-2 font-display text-3xl font-bold text-foreground">{summary.todaySessions}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <p className="text-sm text-muted-foreground">Last 7 Days</p>
          <p className="mt-2 font-display text-3xl font-bold text-foreground">{summary.last7DaysSessions}</p>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-xl border border-border bg-card p-6">
          <div className="mb-4 flex items-center justify-between gap-4">
            <div>
              <h4 className="font-display text-base font-semibold text-foreground">Recent Sessions</h4>
              <p className="text-sm text-muted-foreground">Newest sessions appear first.</p>
            </div>
          </div>

          <div className="space-y-3">
            {loading ? (
              <p className="text-sm text-muted-foreground">Loading sessions...</p>
            ) : sessions.length === 0 ? (
              <p className="text-sm text-muted-foreground">No site sessions have been recorded yet.</p>
            ) : (
              sessions.slice(0, 25).map((session) => (
                <div key={session.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-background p-3">
                  <div>
                    <p className="text-sm font-medium text-foreground">{formatTimestamp(session.timestamp)}</p>
                    <p className="text-xs text-muted-foreground">Visitor: {session.visitorKey.slice(0, 8)}... | Session: {session.sessionId.slice(0, 8)}...</p>
                  </div>
                  <p className="text-xs text-muted-foreground">{session.id}</p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-6">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h4 className="font-display text-base font-semibold text-foreground">Runtime Logs</h4>
              <p className="text-sm text-muted-foreground">{logs.length} stored log entries in this browser.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  downloadStoredLogs();
                  toast.success("Logs file downloaded.");
                  setLogs(getStoredLogs().slice().reverse());
                }}
              >
                <Download className="h-4 w-4" />
                Download
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  clearStoredLogs();
                  setLogs([]);
                  toast.success("Runtime logs cleared.");
                }}
              >
                <Trash2 className="h-4 w-4" />
                Clear
              </Button>
            </div>
          </div>

          <div className="space-y-3">
            {logs.length === 0 ? (
              <p className="text-sm text-muted-foreground">No runtime logs stored in this browser.</p>
            ) : (
              logs.slice(0, 20).map((log) => (
                <div key={log.id} className="rounded-lg border border-border bg-background p-3">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-medium text-foreground">{log.context}</p>
                    <p className="text-xs uppercase text-muted-foreground">{log.level}</p>
                  </div>
                  <p className="mt-1 text-sm text-foreground">{log.message}</p>
                  <p className="mt-2 text-xs text-muted-foreground">{formatTimestamp(log.timestamp)}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SiteLogsAdmin;
