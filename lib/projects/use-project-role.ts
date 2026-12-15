"use client";
/** What the signed-in person may do in one project (the workspace role unless the project overrides it). */
import * as React from "react";
import { projectsApi } from "@/lib/api/projects.api";
import type { Role } from "@/lib/api/types";
import { atLeast, useSession } from "@/lib/session";

export function useProjectRole(projectId: string | null | undefined): Role | undefined {
  const { workspace } = useSession();
  const [found, setFound] = React.useState<{ id: string; role: Role } | null>(null);
  // owners and admins of the workspace are the same everywhere: nothing to ask
  const everywhere = atLeast(workspace?.role, "admin");

  React.useEffect(() => {
    if (!projectId || everywhere) return;
    let alive = true;
    projectsApi
      .get(projectId)
      .then((p) => alive && setFound({ id: projectId, role: p.myRole }))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [projectId, everywhere]);

  if (!projectId || everywhere) return workspace?.role;
  return found?.id === projectId ? found.role : undefined;
}
