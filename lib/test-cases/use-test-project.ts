"use client";
/**
 * The project every screen works on: chosen on the Projects page (shown in the sidebar), remembered per workspace.
 * A link that names a project (?project=) switches to it.
 */
import * as React from "react";
import type { ApiProject } from "@/lib/api/projects.api";
import { useWorkspaceProjects } from "@/lib/projects/use-workspace-projects";
import { useSession } from "@/lib/session";

const PROJECT_KEY = (ws: string) => `veriqa.testCases.project.${ws}`;

const readStored = (wsId: string | undefined): string | null => {
  if (!wsId || typeof window === "undefined") return null;
  try {
    return localStorage.getItem(PROJECT_KEY(wsId));
  } catch {
    return null;
  }
};

/** Projects of the workspace + the one the Test Cases screens work on (remembered per workspace). */
export function useTestProject(preferred?: string | null) {
  const { workspace } = useSession();
  const { projects, loading, error } = useWorkspaceProjects();
  const [chosen, setChosen] = React.useState<string | null>(() => readStored(workspace?.id));

  React.useEffect(() => {
    if (!workspace || !projects?.length) return;
    const stored = readStored(workspace.id);
    setChosen((cur) => {
      for (const id of [preferred, cur, stored])
        if (id && projects.some((p) => p.id === id)) return id;
      return projects[0]!.id;
    });
  }, [workspace, projects, preferred]);

  React.useEffect(() => {
    if (!workspace) return;
    const onChanged = (ev: Event) => {
      const detail = (ev as CustomEvent<{ workspaceId: string; projectId: string }>).detail;
      if (detail?.workspaceId === workspace.id && detail.projectId) {
        setChosen(detail.projectId);
      }
    };
    window.addEventListener("veriqa:project-changed", onChanged);
    return () => window.removeEventListener("veriqa:project-changed", onChanged);
  }, [workspace]);

  const select = React.useCallback(
    (id: string) => {
      setChosen(id);
      try {
        if (workspace) {
          localStorage.setItem(PROJECT_KEY(workspace.id), id);
          window.dispatchEvent(new CustomEvent("veriqa:project-changed", { detail: { workspaceId: workspace.id, projectId: id } }));
        }
      } catch {
        /* storage blocked */
      }
    },
    [workspace],
  );

  // a link to another project of this workspace makes it the chosen one, so the sidebar and the screen agree
  React.useEffect(() => {
    if (!workspace || !preferred || !projects?.some((p) => p.id === preferred)) return;
    if (readStored(workspace.id) !== preferred) select(preferred);
  }, [workspace, projects, preferred, select]);

  const list = projects ?? [];
  const activeId =
    [preferred, chosen, readStored(workspace?.id)].find(
      (id) => id && list.some((p) => p.id === id),
    ) ?? list[0]?.id ?? null;
  const project: ApiProject | null = list.find((p) => p.id === activeId) ?? null;
  return { projects: list, project, select, loading, error };
}
