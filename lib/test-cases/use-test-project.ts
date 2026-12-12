"use client";
/** The project the Test Cases screens work on (picker in the header, remembered per workspace). */
import * as React from "react";
import type { ApiProject } from "@/lib/api/projects.api";
import { useWorkspaceProjects } from "@/lib/projects/use-workspace-projects";
import { useSession } from "@/lib/session";

const PROJECT_KEY = (ws: string) => `veriqa.testCases.project.${ws}`;

/** Projects of the workspace + the one the Test Cases screens work on (remembered per workspace). */
export function useTestProject(preferred?: string | null) {
  const { workspace } = useSession();
  const { projects, loading, error } = useWorkspaceProjects();
  const [chosen, setChosen] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!workspace || !projects?.length) return;
    let stored: string | null = null;
    try {
      stored = localStorage.getItem(PROJECT_KEY(workspace.id));
    } catch {
      /* storage blocked */
    }
    setChosen((cur) => {
      for (const id of [preferred, cur, stored])
        if (id && projects.some((p) => p.id === id)) return id;
      return projects[0]!.id;
    });
  }, [workspace, projects, preferred]);

  const select = React.useCallback(
    (id: string) => {
      setChosen(id);
      try {
        if (workspace) localStorage.setItem(PROJECT_KEY(workspace.id), id);
      } catch {
        /* storage blocked */
      }
    },
    [workspace],
  );

  const project: ApiProject | null = projects?.find((p) => p.id === chosen) ?? null;
  return { projects: projects ?? [], project, select, loading, error };
}
