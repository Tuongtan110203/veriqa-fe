"use client";
import * as React from "react";
import { API_URL } from "@/lib/api/client";
import { useSession } from "@/lib/session";

export type RealtimeDomain =
  | "projects"
  | "requirements"
  | "test_cases"
  | "executions"
  | "bugs"
  | "pull_requests"
  | "automation"
  | "healing"
  | "visual"
  | "explorer"
  | "workspace";

export type DataChangedEvent = {
  type: "data.changed";
  workspaceId: string;
  domain: RealtimeDomain;
  projectId?: string;
};

type ServerEvent =
  | { type: "connected"; userId: string }
  | { type: "inbox.updated"; workspaceId: string; projectId?: string | null }
  | DataChangedEvent
  | { type: "pong" };

type Listener = (ev: ServerEvent) => void;

type RealtimeCtx = {
  connected: boolean;
  subscribe: (fn: Listener) => () => void;
};

const Ctx = React.createContext<RealtimeCtx>({
  connected: false,
  subscribe: () => () => {},
});

const BACKOFF_MS = [1000, 2000, 5000, 10_000, 15_000];

export function RealtimeProvider({ children }: { children: React.ReactNode }) {
  const { user, workspace } = useSession();
  const [connected, setConnected] = React.useState(false);
  const listeners = React.useRef(new Set<Listener>());
  const wsRef = React.useRef<WebSocket | null>(null);
  const wsIdRef = React.useRef<string | null>(workspace?.id ?? null);
  wsIdRef.current = workspace?.id ?? null;

  const subscribe = React.useCallback((fn: Listener) => {
    listeners.current.add(fn);
    return () => {
      listeners.current.delete(fn);
    };
  }, []);

  React.useEffect(() => {
    if (!user) {
      setConnected(false);
      return;
    }
    let disposed = false;
    let attempt = 0;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const connect = () => {
      if (disposed) return;
      const url = `${API_URL.replace(/^http/i, "ws").replace(/\/+$/, "")}/ws`;
      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        attempt = 0;
        setConnected(true);
        if (wsIdRef.current) {
          ws.send(JSON.stringify({ type: "subscribe", workspaceId: wsIdRef.current }));
        }
      };

      ws.onmessage = (msg) => {
        try {
          const ev = JSON.parse(String(msg.data)) as ServerEvent;
          for (const fn of listeners.current) fn(ev);
        } catch {
          // Ignore malformed frames.
        }
      };

      ws.onclose = () => {
        if (wsRef.current === ws) wsRef.current = null;
        setConnected(false);
        if (disposed) return;
        const delay = BACKOFF_MS[Math.min(attempt, BACKOFF_MS.length - 1)]!;
        attempt += 1;
        timer = setTimeout(connect, delay);
      };

      ws.onerror = () => {
        ws.close();
      };
    };

    connect();
    return () => {
      disposed = true;
      if (timer) clearTimeout(timer);
      wsRef.current?.close();
      wsRef.current = null;
      setConnected(false);
    };
  }, [user]);

  React.useEffect(() => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN && workspace?.id) {
      ws.send(JSON.stringify({ type: "subscribe", workspaceId: workspace.id }));
    }
  }, [workspace?.id]);

  const value = React.useMemo(() => ({ connected, subscribe }), [connected, subscribe]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** Subscribe to instant `inbox.updated` notifications over WebSocket. */
export function useRealtimeInbox(onUpdate: (ev: { workspaceId: string; projectId?: string | null }) => void) {
  const { workspace } = useSession();
  const { connected, subscribe } = React.useContext(Ctx);
  const cbRef = React.useRef(onUpdate);
  cbRef.current = onUpdate;

  React.useEffect(() => {
    return subscribe((ev) => {
      if (ev.type === "inbox.updated" && (!workspace?.id || ev.workspaceId === workspace.id)) {
        cbRef.current(ev);
      }
    });
  }, [subscribe, workspace?.id]);

  return { connected };
}

/** Subscribe to realtime `data.changed` events for one or more domains and auto-refresh without F5. */
export function useRealtime(
  domains: RealtimeDomain | RealtimeDomain[],
  onChange: (ev: DataChangedEvent) => void,
  debounceMs = 150,
) {
  const { workspace } = useSession();
  const { subscribe } = React.useContext(Ctx);
  const cbRef = React.useRef(onChange);
  cbRef.current = onChange;
  const key = Array.isArray(domains) ? domains.join(",") : domains;

  React.useEffect(() => {
    const allowed = new Set(key.split(",") as RealtimeDomain[]);
    let timer: ReturnType<typeof setTimeout> | null = null;
    let lastEv: DataChangedEvent | null = null;

    const unsub = subscribe((ev) => {
      if (ev.type !== "data.changed") return;
      if (workspace?.id && ev.workspaceId !== workspace.id) return;
      if (!allowed.has(ev.domain)) return;
      lastEv = ev;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        if (lastEv) cbRef.current(lastEv);
      }, debounceMs);
    });

    return () => {
      unsub();
      if (timer) clearTimeout(timer);
    };
  }, [subscribe, workspace?.id, key, debounceMs]);
}
