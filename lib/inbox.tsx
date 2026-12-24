"use client";
/** One copy of the bell's content and the sidebar counts for the whole app, refreshed while the tab is looked at. */
import * as React from "react";
import { usePathname } from "next/navigation";
import { inboxApi, type Inbox } from "@/lib/api/inbox.api";
import { useRealtime, useRealtimeInbox, type RealtimeDomain } from "@/lib/realtime";
import { useSession } from "@/lib/session";
import { useTestProject } from "@/lib/test-cases/use-test-project";

const FALLBACK_POLL_MS = 60_000;
/** After a change the counts are read again once, however many requests and events it took. */
const AFTER_CHANGE_MS = 600;
/** what the sidebar counts */
const COUNTED: RealtimeDomain[] = ["test_cases", "requirements", "automation", "executions", "bugs", "pull_requests", "explorer", "healing", "visual"];

type State = {
  inbox: Inbox | null;
  markRead: (ids?: string[]) => Promise<void>;
};

const Ctx = React.createContext<State>({ inbox: null, markRead: async () => {} });

export function InboxProvider({ children }: { children: React.ReactNode }) {
  const { workspace } = useSession();
  const id = workspace?.id ?? null;
  const pathname = usePathname();
  const isHubRoute = pathname === "/projects";
  const { project: activeProject, loading: projectsLoading } = useTestProject();
  const scopeProjectId = isHubRoute ? null : (activeProject?.id ?? null);
  const ready = !!id && (isHubRoute || !projectsLoading);
  const scopeKey = id ? `${id}:${scopeProjectId ?? "all"}` : null;
  const [data, setData] = React.useState<{ key: string; inbox: Inbox } | null>(null);

  // Answers arrive in any order: one for a project that was left, or older than what is shown, is dropped.
  // (Without this, opening a link to another project could blank the sidebar and the bell.)
  const scope = React.useRef(scopeKey);
  scope.current = scopeKey;
  const asked = React.useRef(0);
  const shown = React.useRef(0);
  const show = React.useCallback((n: number, key: string, inbox: Inbox) => {
    if (key !== scope.current || n < shown.current) return;
    shown.current = n;
    setData({ key, inbox });
  }, []);

  const load = React.useCallback(async () => {
    if (!id || !ready || !scopeKey || document.visibilityState === "hidden") return;
    const n = ++asked.current;
    try {
      show(n, scopeKey, await inboxApi.get(id, scopeProjectId));
    } catch {
      // the bell keeps what it had; the screens report their own errors
    }
  }, [id, ready, scopeKey, scopeProjectId, show]);

  const { connected } = useRealtimeInbox((ev) => {
    // skip refreshes meant only for another project when viewing a specific project
    if (scopeProjectId && ev.projectId && ev.projectId !== scopeProjectId) return;
    void load();
  });

  // also on every change of screen or project: what was just done there shows without waiting
  React.useEffect(() => {
    void load();
  }, [load, pathname]);

  React.useEffect(() => {
    const onVisible = () => void load();
    document.addEventListener("visibilitychange", onVisible);
    const timer = connected ? null : setInterval(() => void load(), FALLBACK_POLL_MS);
    return () => {
      if (timer) clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [load, connected]);

  const soon = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const loadSoon = React.useCallback(() => {
    clearTimeout(soon.current);
    soon.current = setTimeout(() => void load(), AFTER_CHANGE_MS);
  }, [load]);
  React.useEffect(() => () => clearTimeout(soon.current), [load]);

  // what teammates, CI and the AI change…
  useRealtime(COUNTED, loadSoon, 0);

  // …and what was just approved, accepted or closed on this screen
  React.useEffect(() => {
    const onChanged = (e: Event) => {
      if (/\/inbox(\/|$)/.test(String((e as CustomEvent<string>).detail))) return; // its answer is already the new inbox
      loadSoon();
    };
    window.addEventListener("veriqa:changed", onChanged);
    return () => window.removeEventListener("veriqa:changed", onChanged);
  }, [loadSoon]);

  const markRead = React.useCallback(
    async (ids?: string[]) => {
      if (!id || !scopeKey) return;
      const inbox = await inboxApi.read(id, ids, scopeProjectId);
      show(++asked.current, scopeKey, inbox); // newer than any request still on its way
    },
    [id, scopeKey, scopeProjectId, show],
  );

  // never show another workspace's or project's content while the new one loads
  const value = React.useMemo(
    () => ({ inbox: data && data.key === scopeKey ? data.inbox : null, markRead }),
    [data, scopeKey, markRead],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useInbox = () => React.useContext(Ctx);
