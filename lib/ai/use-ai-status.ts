"use client";
/** Is AI ready for the current workspace? For screens that start AI jobs. */
import * as React from "react";
import { aiStatusApi } from "@/lib/api/ai.api";
import { useSession } from "@/lib/session";

export function useAiStatus() {
  const { workspace } = useSession();
  const [ready, setReady] = React.useState(false);
  const [loading, setLoading] = React.useState(true);

  const reload = React.useCallback(async () => {
    if (!workspace) return;
    try {
      setReady((await aiStatusApi.get(workspace.id)).ready);
    } catch {
      setReady(false);
    } finally {
      setLoading(false);
    }
  }, [workspace]);

  React.useEffect(() => {
    setLoading(true);
    void reload();
  }, [reload]);

  return { ready, loading, reload };
}

/** Polls `read` every `ms` while `active` is true (background AI jobs). */
export function usePoll(active: boolean, read: () => void | Promise<void>, ms = 2500) {
  const fn = React.useRef(read);
  fn.current = read;
  React.useEffect(() => {
    if (!active) return;
    const iv = setInterval(() => void fn.current(), ms);
    return () => clearInterval(iv);
  }, [active, ms]);
}
