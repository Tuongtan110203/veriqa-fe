"use client";
/** One copy of the bell's content and the sidebar counts for the whole app, refreshed while the tab is looked at. */
import * as React from "react";
import { usePathname } from "next/navigation";
import { inboxApi, type Inbox } from "@/lib/api/inbox.api";
import { useRealtimeInbox } from "@/lib/realtime";
import { useSession } from "@/lib/session";
import { useTestProject } from "@/lib/test-cases/use-test-project";

const FALLBACK_POLL_MS = 60_000;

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

  const load = React.useCallback(async () => {
    if (!id || !ready || !scopeKey || document.visibilityState === "hidden") return;
    try {
      const inbox = await inboxApi.get(id, scopeProjectId);
      setData({ key: scopeKey, inbox });
    } catch {
      // the bell keeps what it had; the screens report their own errors
    }
  }, [id, ready, scopeKey, scopeProjectId]);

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

  const markRead = React.useCallback(
    async (ids?: string[]) => {
      if (!id || !scopeKey) return;
      setData({ key: scopeKey, inbox: await inboxApi.read(id, ids, scopeProjectId) });
    },
    [id, scopeKey, scopeProjectId],
  );

  // never show another workspace's or project's content while the new one loads
  const value = React.useMemo(
    () => ({ inbox: data && data.key === scopeKey ? data.inbox : null, markRead }),
    [data, scopeKey, markRead],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useInbox = () => React.useContext(Ctx);
