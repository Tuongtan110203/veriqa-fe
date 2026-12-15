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

/**
 * Active projects of the current workspace, read from the API.
 * `enabled: false` skips the request (e.g. a dialog that is closed); it re-fetches each time it turns true.
 */
export function useWorkspaceProjects(enabled = true) {
  const { workspace } = useSession();
  const [projects, setProjects] = React.useState<ApiProject[] | null>(null);
  const [error, setError] = React.useState("");
  const [version, setVersion] = React.useState(0);
  const wsId = workspace?.id;

  useRealtime("projects", () => setVersion((v) => v + 1));

  React.useEffect(() => {
    if (!enabled || !wsId) return;
    let alive = true;
    setError("");
    projectsApi
      .list(wsId)
      .then((xs) => alive && setProjects(xs))
      .catch((e) => {
        if (!alive) return;
        setProjects([]);
        setError(errorMessage(e));
      });
    return () => {
      alive = false;
    };
  }, [enabled, wsId, version]);

  return { projects: wsId ? projects : [], loading: !!wsId && projects === null, error };
}
