"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { Dialog as DialogPrimitive } from "radix-ui";
import { FolderKanban, ListChecks, Loader2, Moon, PlayCircle, Plus, Sparkles, Upload, Settings, FileCode2 } from "lucide-react";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Kbd } from "@/components/ui/input";
import { type ApiTestCase, testCasesApi } from "@/lib/api/test-management.api";
import { runsApi, type ApiRun } from "@/lib/api/executions.api";
import { scriptsApi, type ScriptItem } from "@/lib/api/scripts.api";
import { formatRunTitle } from "@/lib/executions/labels";
import { useTestProject } from "@/lib/test-cases/use-test-project";
import { RESULT_LABEL } from "@/lib/test-cases/labels";
import { useWorkspaceProjects } from "@/lib/projects/use-workspace-projects";
import { ResultIcon } from "@/components/shared/status";
import { allNav, isPlanAtLeast } from "./nav";
import { useUI } from "./ui-store";
import { atLeast, useSession } from "@/lib/session";
import { t } from "@/lib/i18n";
import { useModKey } from "@/lib/platform";

/** Test cases matching the palette query, across the workspace's projects (first 6, 5 hits each). */
function useCaseSearch(query: string, projectIds: string[]) {
  const [hits, setHits] = React.useState<ApiTestCase[]>([]);
  const [loading, setLoading] = React.useState(false);
  const key = projectIds.slice(0, 6).join(",");
  React.useEffect(() => {
    const q = query.trim();
    if (q.length < 2 || !key) {
      setHits([]);
      setLoading(false);
      return;
    }
    let alive = true;
    setLoading(true);
    const t = setTimeout(() => {
      Promise.all(key.split(",").map((id) => testCasesApi.list(id, { q, pageSize: 5 }).then((r) => r.data).catch(() => [])))
        .then((lists) => alive && setHits(lists.flat()))
        .finally(() => alive && setLoading(false));
    }, 250);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [query, key]);
  return { hits, loading };
}

/** Latest runs and scripts of the project last worked on; read when the palette opens. */
function useRecent(open: boolean, projectId: string | null) {
  const [recent, setRecent] = React.useState<{ projectId: string; runs: ApiRun[]; scripts: ScriptItem[] } | null>(null);
  React.useEffect(() => {
    if (!open || !projectId) return;
    let stale = false;
    Promise.all([
      runsApi.list(projectId, { pageSize: 8 }).then((r) => r.data).catch(() => []),
      scriptsApi.list(projectId).catch(() => []),
    ]).then(([runs, scripts]) => {
      if (!stale) setRecent({ projectId, runs, scripts: scripts.slice(0, 8) });
    });
    return () => {
      stale = true;
    };
  }, [open, projectId]);
  return recent && recent.projectId === projectId ? recent : null;
}

export function CommandPalette() {
  const { commandOpen, setCommandOpen, openAssistant } = useUI();
  const { workspace } = useSession();
  const canEdit = atLeast(workspace?.role, "member");
  const canManageProjects = atLeast(workspace?.role, "admin");
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const mod = useModKey();
  const { projects } = useWorkspaceProjects(commandOpen);
  const { project } = useTestProject(null);
  const recent = useRecent(commandOpen, project?.id ?? null);
  const [query, setQuery] = React.useState("");
  const { hits, loading } = useCaseSearch(commandOpen ? query : "", (projects ?? []).map((p) => p.id));
  React.useEffect(() => {
    if (!commandOpen) setQuery("");
  }, [commandOpen]);
  const go = (href: string) => {
    setCommandOpen(false);
    router.push(href);
  };

  return (
    <DialogPrimitive.Root open={commandOpen} onOpenChange={setCommandOpen}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-overlay data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content className="fixed left-1/2 top-[14vh] z-50 w-[calc(100%-2rem)] max-w-[38.75rem] -translate-x-1/2 overflow-hidden rounded-xl border border-border bg-surface shadow-pop outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-[0.98]">
          <DialogPrimitive.Title className="sr-only">{t("Search")}</DialogPrimitive.Title>
          <Command loop>
            <CommandInput placeholder={t("Search or type a command…")} autoFocus value={query} onValueChange={setQuery} />
            <CommandList>
              <CommandEmpty>
                {loading ? (
                  <span className="inline-flex items-center gap-2"><Loader2 className="size-3.5 animate-spin" />{" "}{t("Searching test cases…")}</span>
                ) : (
                  <>{t("No results. Try a project name or key, a test case title or id like \"VPW-1043\".")}</>
                )}
              </CommandEmpty>
              <CommandGroup heading={t("Actions")}>
                <CommandItem onSelect={() => go("/test-generator")} value="generate tests ai">
                  <Sparkles className="!text-ai" />{" "}{t("Generate test cases with AI")}
                </CommandItem>
                {canEdit && (
                  <>
                    <CommandItem
                      disabled={!canManageProjects}
                      onSelect={() => { if (canManageProjects) go("/projects?new=1"); }}
                      value="create new project"
                    >
                      <Plus />{" "}{t("Create project")}
                      {!canManageProjects && <span className="ml-auto text-2xs text-faint">{t("Admin+")}</span>}
                    </CommandItem>
                    <CommandItem onSelect={() => go("/requirements?upload=1")} value="upload requirement document">
                      <Upload />{" "}{t("Upload requirement document")}
                    </CommandItem>
                  </>
                )}
                <CommandItem
                  value="ask ai assistant"
                  onSelect={() => {
                    setCommandOpen(false);
                    openAssistant();
                  }}
                >
                  <Sparkles />{" "}{t("Ask AI Assistant")}{" "}<span className="ml-auto"><Kbd>{mod} J</Kbd></span>
                </CommandItem>
                <CommandItem
                  value="toggle theme dark light"
                  onSelect={() => {
                    setTheme(resolvedTheme === "dark" ? "light" : "dark");
                    setCommandOpen(false);
                  }}
                >
                  <Moon />{" "}{t("Toggle theme")}
                </CommandItem>
              </CommandGroup>
              <CommandGroup heading={t("Navigate")}>
                {allNav
                  .filter((n) => isPlanAtLeast(workspace?.plan, n.minPlan))
                  .map((n) => (
                    <CommandItem key={n.href} onSelect={() => go(n.href)} value={`go ${n.label} ${t(n.label)}`}>
                      <n.icon /> {t(n.label)}
                    </CommandItem>
                  ))}
                <CommandItem onSelect={() => go("/settings")} value="go settings">
                  <Settings />{" "}{t("Settings")}
                </CommandItem>
              </CommandGroup>
              {!!projects?.length && (
                <CommandGroup heading={t("Projects")}>
                  {projects.map((p) => (
                    <CommandItem key={p.id} onSelect={() => go(`/projects?focus=${p.id}`)} value={`${p.name} ${p.key} ${p.id}`}>
                      <FolderKanban /> {p.name}
                      <span className="ml-auto font-mono text-2xs text-faint">{p.key}</span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
              {hits.length > 0 && (
                <CommandGroup heading={t("Test cases")}>
                  {hits.map((c) => (
                    // value includes what the API matched on, so cmdk's own filter keeps the row
                    <CommandItem
                      key={c.id}
                      onSelect={() => go(`/test-cases?project=${c.projectId}&open=${c.id}`)}
                      value={`${c.code} ${c.title} ${c.module ?? ""} ${c.id}`}
                    >
                      <ListChecks /> <span className="font-mono text-xs text-muted-foreground">{c.code}</span>
                      <span className="truncate">{c.title}</span>
                      <span className="ml-auto"><ResultIcon result={RESULT_LABEL[c.lastResult]} /></span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
              {project && !!recent?.runs.length && (
                <CommandGroup heading={t("Executions · {0}", { 0: String(project.name) })}>
                  {recent.runs.map((r) => (
                    <CommandItem key={r.id} onSelect={() => go(`/executions/${r.id}?project=${project.id}`)} value={`run ${r.number} ${r.name}`}>
                      <PlayCircle /> <span className="font-mono text-xs text-muted-foreground">#{r.number}</span>
                      <span className="truncate">{formatRunTitle(r)}</span>
                      <span className="ml-auto text-2xs text-faint">{r.status}</span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
              {project && !!recent?.scripts.length && (
                <CommandGroup heading={t("Scripts · {0}", { 0: String(project.name) })}>
                  {recent.scripts.map((x) => (
                    <CommandItem key={x.id} onSelect={() => go(`/automation?project=${project.id}&script=${x.id}`)} value={`script ${x.path}`}>
                      <FileCode2 /> <span className="truncate font-mono text-xs">{x.path}</span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
            </CommandList>
            <div className="flex items-center gap-3 border-t border-border px-3 py-2 text-2xs text-faint">
              <span className="flex items-center gap-1"><Kbd>↑</Kbd><Kbd>↓</Kbd>{" "}{t("navigate")}</span>
              <span className="flex items-center gap-1"><Kbd>↵</Kbd>{" "}{t("open")}</span>
              <span className="flex items-center gap-1"><Kbd>{t("esc")}</Kbd>{" "}{t("close")}</span>
            </div>
          </Command>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
