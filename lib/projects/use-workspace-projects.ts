"use client";
import * as React from "react";
import { errorMessage } from "@/lib/api/client";
import { type ApiEnvironment, type ApiProject, projectsApi } from "@/lib/api/projects.api";
import { useRealtime } from "@/lib/realtime";
import { useSession } from "@/lib/session";
import type { Environment } from "@/lib/types";

export const ENV_LABEL: Record<ApiEnvironment, Environment> = {
  production: "Production",
  staging: "Staging",
  uat: "UAT",
  development: "Development",
};

import { fetchCached, getCached, subscribeCache } from "@/lib/cache/swr-cache";

const CACHE_KEY = (wsId: string) => `projects:${wsId}`;
const STALE_MS = 15_000;

/**
 * Active projects of the current workspace, read from the API with in-memory SWR cache.
 * `enabled: false` skips the request (e.g. a dialog that is closed); it re-fetches each time it turns true.
 */
export function useWorkspaceProjects(enabled = true) {
  const { workspace } = useSession();
  const wsId = workspace?.id;
  const cacheKey = wsId ? CACHE_KEY(wsId) : null;

  const [projects, setProjects] = React.useState<ApiProject[] | null>(() =>
    cacheKey ? (getCached<ApiProject[]>(cacheKey) ?? null) : null,
  );
  const [error, setError] = React.useState("");
  const [version, setVersion] = React.useState(0);

  React.useEffect(() => {
    if (!cacheKey) {
      setProjects(null);
      return;
    }
    setProjects(getCached<ApiProject[]>(cacheKey) ?? null);
    return subscribeCache(cacheKey, () => {
      const next = getCached<ApiProject[]>(cacheKey);
      if (next !== undefined) setProjects(next);
    });
  }, [cacheKey]);

  useRealtime("projects", () => setVersion((v) => v + 1));

  React.useEffect(() => {
    if (!enabled || !wsId || !cacheKey) return;
    let alive = true;
    setError("");
    fetchCached(cacheKey, () => projectsApi.list(wsId), {
      force: version > 0,
      staleTimeMs: STALE_MS,
    })
      .then((xs) => alive && setProjects(xs))
      .catch((e) => {
        if (!alive) return;
        setProjects((prev) => prev ?? []);
        setError(errorMessage(e));
      });
    return () => {
      alive = false;
    };
  }, [enabled, wsId, cacheKey, version]);

  return { projects: wsId ? projects : [], loading: !!wsId && projects === null, error };
}
