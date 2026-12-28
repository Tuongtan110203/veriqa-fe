"use client";
import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { useRealtime } from "@/lib/realtime";
import {
  Archive,
  ArrowUpRight,
  Building2,
  Check,
  ChevronsUpDown,
  Copy,
  ExternalLink,
  FolderKanban,
  LayoutGrid,
  List,
  Loader2,
  MoreHorizontal,
  Pencil,
  Play,
  Plug,
  Plus,
  RotateCcw,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Star,
  Bot,
  Trash2,
  UserCog,
} from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { PageContainer } from "@/components/layout/app-shell";
import { CreateWorkspaceDialog } from "@/components/layout/sidebar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/controls";
import { Tooltip } from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, EmptyState, PageHeader, SearchInput, SortHeader, Sparkline, Th, useSort } from "@/components/shared/primitives";
import { EnvBadge, RunStatusBadge } from "@/components/shared/status";
import { RunSuiteDialog } from "@/components/shared/run-dialog";
import { type ApiProject, projectAvatarSrc, projectsApi } from "@/lib/api/projects.api";
import { errorMessage } from "@/lib/api/client";
import { atLeast, PLAN_LABEL, useAuthed } from "@/lib/session";
import { useTestProject } from "@/lib/test-cases/use-test-project";
import { RUN_STATUS_LABEL } from "@/lib/executions/labels";
import { ENV_LABEL } from "@/lib/projects/use-workspace-projects";
import { timeAgo } from "@/lib/format";
import type { Environment, Project } from "@/lib/types";
import { cn } from "@/lib/utils";
import { CreateProjectDialog } from "./create-project-dialog";
import { ProjectAccessDialog } from "./project-access-dialog";
import { t } from "@/lib/i18n";

const ENVS: Environment[] = ["Production", "Staging", "UAT", "Development"];
type Scope = "active" | "archived";

function toProject(p: ApiProject): Project & { api: ApiProject; hasRuns: boolean } {
  const rate = p.passRate ?? 0;
  return {
    api: p,
    hasRuns: !!p.lastRun,
    id: p.id,
    key: p.key,
    name: p.name,
    description: p.description ?? "",
    environment: ENV_LABEL[p.defaultEnvironment],
    testCases: p.testCaseCount,
    automated: p.automatedCount,
    passRate: rate,
    passTrend: p.passTrend?.length ? p.passTrend : [],
    lastExecution: p.lastRun ? timeAgo(p.lastRun.finishedAt ?? p.lastRun.createdAt) : t("Never"),
    lastStatus: p.lastRun ? RUN_STATUS_LABEL[p.lastRun.status] : "Queued",
    owner: p.owner?.name ?? "Unassigned",
    stack: p.stack,
    starred: p.starred,
    color: p.color ?? "#6366f1",
  };
}
type Row = ReturnType<typeof toProject>;

function rateColor(r: number) {
  return r === 0 ? "var(--faint)" : r >= 90 ? "var(--chart-pass)" : r >= 80 ? "var(--chart-warn)" : "var(--chart-fail)";
}

export function ProjectsView() {
  const params = useSearchParams();
  const router = useRouter();
  const { workspace, workspaces, setWorkspaceId } = useAuthed();
  const { select: selectProject } = useTestProject();
  const canEdit = atLeast(workspace?.role, "member");
  const canManage = atLeast(workspace?.role, "admin");
  const canDelete = atLeast(workspace?.role, "admin");
  const [accessFor, setAccessFor] = React.useState<ApiProject | null>(null);
  const [scope, setScope] = React.useState<Scope>("active");
  const archived = scope === "archived";
  const [deleteTarget, setDeleteTarget] = React.useState<Row | null>(null);
  const [confirmKey, setConfirmKey] = React.useState("");
  const [deleting, setDeleting] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState("");
  const [list, setList] = React.useState<Row[]>([]);
  const [editing, setEditing] = React.useState<ApiProject | null>(null);
  const [q, setQ] = React.useState("");
  const [envs, setEnvs] = React.useState<Environment[]>([]);
  const [view, setView] = React.useState<"grid" | "table">("grid");
  const [sortBy, setSortBy] = React.useState("recent");
  const [createOpen, setCreateOpen] = React.useState(false);
  const [createWsOpen, setCreateWsOpen] = React.useState(false);
  const [runFor, setRunFor] = React.useState<string | null>(null);
  const [highlight, setHighlight] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    if (!workspace) {
      setList([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError("");
    try {
      setList((await projectsApi.list(workspace.id, { archived: scope === "archived" })).map(toProject));
    } catch (e) {
      setLoadError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [workspace, scope]);

  React.useEffect(() => {
    void load();
  }, [load]);

  useRealtime("projects", () => {
    void load();
  });

  React.useEffect(() => {
    if (params.get("new") && canManage) {
      setCreateOpen(true);
      router.replace("/projects");
    }
    const f = params.get("focus");
    if (f) {
      setHighlight(f);
      const t = setTimeout(() => setHighlight(null), 2400);
      return () => clearTimeout(t);
    }
  }, [params, router, canManage]);

  const filtered = React.useMemo(() => {
    let r = list.filter(
      (p) =>
        (p.name + p.description + p.key).toLowerCase().includes(q.toLowerCase()) && (envs.length === 0 || envs.includes(p.environment))
    );
    if (sortBy === "name") r = [...r].sort((a, b) => a.name.localeCompare(b.name));
    if (sortBy === "pass") r = [...r].sort((a, b) => b.passRate - a.passRate);
    if (sortBy === "cases") r = [...r].sort((a, b) => b.testCases - a.testCases);
    return [...r].sort((a, b) => Number(!!b.starred) - Number(!!a.starred));
  }, [list, q, envs, sortBy]);

  const { sorted, sort, toggle } = useSort(filtered, { key: "name", dir: "asc" });

  const setStar = (id: string, starred: boolean) => setList((xs) => xs.map((p) => (p.id === id ? { ...p, starred } : p)));
  const toggleStar = async (p: Row) => {
    const next = !p.starred;
    setStar(p.id, next); // optimistic
    try {
      await (next ? projectsApi.star(p.id) : projectsApi.unstar(p.id));
    } catch (e) {
      setStar(p.id, !next);
      toast.error(t("Couldn't update the star"), { description: errorMessage(e) });
    }
  };

  const archive = async (p: Row) => {
    try {
      await projectsApi.archive(p.id);
      setList((xs) => xs.filter((x) => x.id !== p.id));
      toast(t("Archived {0}", { 0: String(p.name) }), {
        action: {
          label: t("Undo"),
          onClick: async () => {
            try {
              const restored = await projectsApi.restore(p.id);
              setList((xs) => [{ ...toProject(restored), starred: p.starred }, ...xs]);
            } catch (e) {
              toast.error(t("Couldn't restore the project"), { description: errorMessage(e) });
            }
          },
        },
      });
    } catch (e) {
      toast.error(t("Couldn't archive the project"), { description: errorMessage(e) });
    }
  };

  const restore = async (p: Row) => {
    try {
      await projectsApi.restore(p.id);
      setList((xs) => xs.filter((x) => x.id !== p.id));
      toast.success(t("Restored {0}", { 0: String(p.name) }), { action: { label: t("View"), onClick: () => setScope("active") } });
    } catch (e) {
      toast.error(t("Couldn't restore the project"), { description: errorMessage(e) });
    }
  };

  const askDelete = (p: Row) => {
    setConfirmKey("");
    setDeleteTarget(p);
  };

  const destroy = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await projectsApi.remove(deleteTarget.id);
      setList((xs) => xs.filter((x) => x.id !== deleteTarget.id));
      toast.success(t("Deleted {0}", { 0: String(deleteTarget.name) }));
      setDeleteTarget(null);
    } catch (e) {
      toast.error(t("Couldn't delete the project"), { description: errorMessage(e) });
    } finally {
      setDeleting(false);
    }
  };

  // Selects this project as active and opens its Dashboard. Archived projects are read-only and not opened.
  const openProject = (id: string) => {
    if (!archived) {
      selectProject(id);
      router.push(`/dashboard?project=${encodeURIComponent(id)}`);
    }
  };

  const archivedMenu = (p: Row) =>
    atLeast(p.api.myRole, "admin") && (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-xs" onClick={(e) => e.stopPropagation()} aria-label={t("Project actions")}>
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
          <DropdownMenuItem onSelect={() => void restore(p)}><RotateCcw />{" "}{t("Restore")}</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => { navigator.clipboard?.writeText(p.key); toast.success(t("Copied project key {0}", { 0: String(p.key) })); }}><Copy />{" "}{t("Copy key")}</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => askDelete(p)}>
            <Trash2 />{" "}{t("Delete permanently…")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );

  const menu = (p: Row) => archived ? archivedMenu(p) : (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-xs" onClick={(e) => e.stopPropagation()} aria-label={t("Project actions")}>
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
        <DropdownMenuItem onSelect={() => router.push("/test-cases")}><ExternalLink />{" "}{t("Open test cases")}</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => setRunFor(p.id)}><Play />{" "}{t("Run suite…")}</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => router.push("/test-generator")}><Bot />{" "}{t("Generate tests")}</DropdownMenuItem>
        <DropdownMenuSeparator />
        {canDelete && <DropdownMenuItem onSelect={() => setAccessFor(p.api)}><UserCog />{" "}{t("Access…")}</DropdownMenuItem>}
        {atLeast(p.api.myRole, "admin") && <DropdownMenuItem onSelect={() => setEditing(p.api)}><Pencil />{" "}{t("Edit")}</DropdownMenuItem>}
        <DropdownMenuItem onSelect={() => { navigator.clipboard?.writeText(p.key); toast.success(t("Copied project key {0}", { 0: String(p.key) })); }}><Copy />{" "}{t("Copy key")}</DropdownMenuItem>
        {atLeast(p.api.myRole, "admin") && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={() => void archive(p)}>
              <Archive />{" "}{t("Archive")}
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onSelect={() => askDelete(p)}>
              <Trash2 />{" "}{t("Delete permanently…")}
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <PageContainer>
      <PageHeader
        title={t("Projects")}
        description={t("Choose a workspace and project to open its dashboard, test suites, and CI runs.")}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {workspace && workspaces.length > 0 && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-1.5">
                    <Building2 className="size-3.5 text-muted-foreground" />
                    <span className="text-muted-foreground">{t("Workspace")}:</span>
                    <span className="font-medium">{workspace.name}</span>
                    <ChevronsUpDown className="size-3.5 text-muted-foreground" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-60">
                  <DropdownMenuLabel>{t("Switch workspace")}</DropdownMenuLabel>
                  {workspaces.map((w) => (
                    <DropdownMenuItem
                      key={w.id}
                      onSelect={() => {
                        if (w.id !== workspace.id) setWorkspaceId(w.id);
                      }}
                    >
                      <span className="flex-1 truncate">{w.name}</span>
                      {w.id === workspace.id && <Check className="size-3.5 text-primary" />}
                    </DropdownMenuItem>
                  ))}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => router.push("/settings?tab=workspace")}>
                    <Settings className="size-3.5" /> {t("Workspace settings")}
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => setCreateWsOpen(true)}>
                    <Plus className="size-3.5" /> {t("Create workspace")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            <Button variant="outline" size="sm" onClick={() => setCreateWsOpen(true)} className="gap-1.5">
              <Plus className="size-3.5" /> {t("New workspace")}
            </Button>
            {workspace && (
              <span className="px-1 text-xs text-muted-foreground">
                {t("{plan} plan", { plan: PLAN_LABEL[workspace.plan] })}
              </span>
            )}
            {canEdit && !archived && (
              canManage ? (
                <Button onClick={() => setCreateOpen(true)}>
                  <Plus />{" "}{t("Create project")}
                </Button>
              ) : (
                <Tooltip content={t("Only admins and owners can create projects.")}>
                  <span className="inline-flex cursor-not-allowed">
                    <Button disabled>
                      <Plus />{" "}{t("Create project")}
                    </Button>
                  </span>
                </Tooltip>
              )
            )}
          </div>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <SearchInput value={q} onChange={setQ} placeholder={t("Search projects…")} className="w-full sm:w-72" />
        <Select value={scope} onValueChange={(v) => setScope(v as Scope)}>
          <SelectTrigger className="w-[calc(50%-0.25rem)] sm:w-[10.75rem]" aria-label={t("Show active or archived projects")}><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="active">{t("Active")}</SelectItem>
            <SelectItem value="archived">{t("Archived")}</SelectItem>
          </SelectContent>
        </Select>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="secondary" size="default">
              <SlidersHorizontal />{" "}{t("Environment")}
              {envs.length > 0 && <span className="rounded-tag bg-primary px-1.5 text-2xs font-semibold text-primary-foreground">{envs.length}</span>}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuLabel>{t("Filter by environment")}</DropdownMenuLabel>
            {ENVS.map((e) => (
              <DropdownMenuCheckboxItem
                key={e}
                checked={envs.includes(e)}
                onCheckedChange={(c) => setEnvs((xs) => (c ? [...xs, e] : xs.filter((x) => x !== e)))}
                onSelect={(ev) => ev.preventDefault()}
              >
                {e}
              </DropdownMenuCheckboxItem>
            ))}
            {envs.length > 0 && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => setEnvs([])}>{t("Clear filters")}</DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
        {view === "grid" && (
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="w-full sm:w-[11.875rem]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="recent">{t("Sort: Recent")}</SelectItem>
              <SelectItem value="name">{t("Sort: Name")}</SelectItem>
              <SelectItem value="pass">{t("Sort: Pass rate")}</SelectItem>
              <SelectItem value="cases">{t("Sort: Test cases")}</SelectItem>
            </SelectContent>
          </Select>
        )}
        <div className="ml-auto flex items-center gap-2">
          <span className="text-xs text-muted-foreground">{filtered.length}{" "}{t("projects")}</span>
          <div className="flex rounded-md border border-border bg-elevated p-0.5">
            {([["grid", LayoutGrid], ["table", List]] as const).map(([v, I]) => (
              <Tooltip key={v} content={v === "grid" ? t("Card view") : t("Table view")}>
                <button onClick={() => setView(v)} className={cn("rounded-md p-1 transition", view === v ? "bg-surface text-foreground shadow-sm" : "text-faint hover:text-foreground")}>
                  <I className="size-3.5" />
                </button>
              </Tooltip>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-[13.375rem] rounded-lg" />)}
        </div>
      ) : loadError ? (
        <div className="rounded-lg border border-dashed border-fail/40">
          <EmptyState
            icon={<FolderKanban />}
            title={t("Couldn't load projects")}
            description={loadError}
            action={<Button variant="secondary" onClick={() => void load()}>{t("Try again")}</Button>}
          />
        </div>
      ) : list.length === 0 && archived ? (
        <div className="rounded-lg border border-dashed border-border-strong">
          <EmptyState
            icon={<Archive />}
            title={t("No archived projects")}
            description={t("Archived projects show up here. Restore one to bring it back, or delete it permanently.")}
            action={<Button variant="secondary" onClick={() => setScope("active")}>{t("Back to active projects")}</Button>}
          />
        </div>
      ) : list.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border-strong">
          <EmptyState
            icon={<FolderKanban />}
            title={workspace ? t("No projects in {0} yet", { 0: String(workspace.name) }) : t("No workspace selected")}
            description={canManage ? t("Create your first project to start organising requirements and tests.") : t("Ask a workspace admin to create a project.")}
            action={
              canEdit ? (
                canManage ? (
                  <Button onClick={() => setCreateOpen(true)}><Plus />{" "}{t("Create project")}</Button>
                ) : (
                  <Tooltip content={t("Only admins and owners can create projects.")}>
                    <span className="inline-flex cursor-not-allowed">
                      <Button disabled><Plus />{" "}{t("Create project")}</Button>
                    </span>
                  </Tooltip>
                )
              ) : undefined
            }
          />
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border-strong">
          <EmptyState
            icon={<FolderKanban />}
            title={t("No projects match your filters")}
            description={t("Try a different search term or clear the environment filter.")}
            action={<Button variant="secondary" onClick={() => { setQ(""); setEnvs([]); }}>{t("Clear filters")}</Button>}
          />
        </div>
      ) : view === "grid" ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((p) => (
            <div
              key={p.id}
              onClick={() => openProject(p.id)}
              className={cn(
                "group relative flex flex-col rounded-xl border border-border bg-surface transition-all",
                archived ? "opacity-80" : "cursor-pointer hover:-translate-y-px hover:border-border-strong hover:shadow-pop",
                highlight === p.id && "ring-2 ring-ai"
              )}
            >
              <div className="flex items-start gap-3 p-4 pb-3">
                {p.api.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={projectAvatarSrc(p.api.avatarUrl)!}
                    alt={p.name}
                    className="size-9 shrink-0 rounded-md border border-border object-cover"
                  />
                ) : (
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-md font-mono text-[0.65625rem] font-bold text-white" style={{ background: p.color }}>
                    {p.key}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <h3 className="truncate text-sm font-semibold">
                      {archived ? p.name : <button type="button" onClick={(e) => { e.stopPropagation(); openProject(p.id); }} className="rounded-sm text-left">{p.name}</button>}
                    </h3>
                  </div>
                  <div className="mt-1 flex items-center gap-1.5">
                    <EnvBadge env={p.environment} />
                    <span className="truncate text-2xs text-faint">{p.stack.join(" · ")}</span>
                  </div>
                </div>
                <div className="flex items-center">
                  {archived ? (
                    atLeast(p.api.myRole, "admin") && (
                      <Tooltip content={t("Restore")}>
                        <Button variant="ghost" size="icon-xs" onClick={(e) => { e.stopPropagation(); void restore(p); }} aria-label={t("Restore {0}", { 0: String(p.name) })}>
                          <RotateCcw />
                        </Button>
                      </Tooltip>
                    )
                  ) : (
                  <Tooltip content={p.starred ? t("Unstar") : t("Star")}>
                    <Button variant="ghost" size="icon-xs" onClick={(e) => { e.stopPropagation(); void toggleStar(p); }} aria-label={t("Star")}>
                      <Star className={cn(p.starred && "fill-flaky text-flaky")} />
                    </Button>
                  </Tooltip>
                  )}
                  {menu(p)}
                </div>
              </div>
              <p className="line-clamp-2 min-h-10 px-4 text-xs leading-5 text-muted-foreground">{p.description}</p>

              <div className="mt-3 grid grid-cols-3 border-t border-border">
                <div className="px-4 py-3">
                  <div className="text-2xs text-faint">{t("Test cases")}</div>
                  <div className="tabular mt-0.5 text-sm font-medium">{p.testCases.toLocaleString()}</div>
                </div>
                <div className="border-l border-border px-4 py-3">
                  <div className="text-2xs text-faint">{t("Automated")}</div>
                  <div className="tabular mt-0.5 text-sm font-medium">{p.testCases ? Math.round((p.automated / p.testCases) * 100) : 0}%</div>
                </div>
                <div className="min-w-0 border-l border-border px-4 py-3">
                  <div className="truncate text-2xs text-faint" title={t("Pass rate · 30 days")}>{t("Pass rate · 30 days")}</div>
                  <div className="mt-0.5 flex items-center gap-2">
                    <span className="tabular text-sm font-medium" style={{ color: p.passRate < 80 && p.passRate > 0 ? "var(--fail)" : p.passRate < 90 && p.passRate > 0 ? "var(--flaky)" : undefined }}>
                      {p.passRate ? `${p.passRate}%` : "—"}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-border px-4 py-2.5">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  {p.hasRuns ? (
                    <>
                      <RunStatusBadge status={p.lastStatus} />
                      <span>{p.lastExecution}</span>
                    </>
                  ) : (
                    <span className="text-faint">{t("No runs yet")}</span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {p.passTrend.length >= 2 && <Sparkline data={p.passTrend} width={48} height={14} color={rateColor(p.passRate)} />}
                  <Tooltip content={t("Owner: {0}", { 0: String(p.owner) })}>
                    <span><Avatar name={p.owner} size={20} /></span>
                  </Tooltip>
                </div>
              </div>
            </div>
          ))}
          {canEdit && !archived && (
            canManage ? (
              <button
                onClick={() => setCreateOpen(true)}
                className="flex min-h-28 flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-border-strong text-muted-foreground transition hover:border-foreground/40 hover:bg-hover/40 hover:text-foreground"
              >
                <Plus className="size-5" />
                <span className="text-sm font-medium">{t("New project")}</span>
                <span className="text-xs text-faint">{t("Start from a template")}</span>
              </button>
            ) : (
              <Tooltip content={t("Only admins and owners can create projects.")}>
                <button
                  type="button"
                  disabled
                  className="flex min-h-[13.375rem] cursor-not-allowed flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border text-faint opacity-60"
                >
                  <Plus className="size-5" />
                  <span className="text-sm font-medium">{t("New project")}</span>
                  <span className="text-xs text-faint">{t("Only admins and owners can create projects.")}</span>
                </button>
              </Tooltip>
            )
          )}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-surface">
          <table className="w-full min-w-[53.75rem] text-sm">
            <thead className="border-b border-border bg-elevated/40">
              <tr>
                <SortHeader label={t("Project")} k="name" sort={sort} onSort={toggle} />
                <SortHeader label={t("Environment")} k="environment" sort={sort} onSort={toggle} />
                <SortHeader label={t("Test cases")} k="testCases" sort={sort} onSort={toggle} className="text-right" />
                <SortHeader label={t("Pass rate")} k="passRate" sort={sort} onSort={toggle} />
                <SortHeader label={t("Last execution")} k="lastExecution" sort={sort} onSort={toggle} />
                <Th>{t("Owner")}</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {sorted.map((p) => (
                <tr key={p.id} onClick={() => openProject(p.id)} className={cn("border-b border-border transition last:border-0", archived ? "opacity-80" : "cursor-pointer hover:bg-hover/60")}>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-2.5">
                      {p.api.avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={projectAvatarSrc(p.api.avatarUrl)!}
                          alt={p.name}
                          className="size-6 shrink-0 rounded-md border border-border object-cover"
                        />
                      ) : (
                        <span className="flex size-6 items-center justify-center rounded-md font-mono text-[0.5625rem] font-bold text-white" style={{ background: p.color }}>{p.key}</span>
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 font-medium">
                          {archived ? p.name : <button type="button" onClick={(e) => { e.stopPropagation(); openProject(p.id); }} className="rounded-sm text-left hover:underline">{p.name}</button>}
                          {p.starred && <Star className="size-3 fill-flaky text-flaky" />}
                        </div>
                        <div className="max-w-[20rem] truncate text-xs text-muted-foreground">{p.description}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-2.5"><EnvBadge env={p.environment} /></td>
                  <td className="tabular px-3 py-2.5 text-right">{p.testCases.toLocaleString()}</td>
                  <td className="px-3 py-2.5">
                    {p.api.passRate !== null ? (
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-16 overflow-hidden rounded-full bg-elevated">
                          <div className="h-full rounded-full" style={{ width: `${p.passRate}%`, background: rateColor(p.passRate) }} />
                        </div>
                        <span className="tabular text-xs">{p.passRate}%</span>
                      </div>
                    ) : (
                      <span className="text-xs text-faint">—</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5">
                    {p.hasRuns ? (
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <RunStatusBadge status={p.lastStatus} /> {p.lastExecution}
                      </div>
                    ) : (
                      <span className="text-xs text-faint">{t("No runs yet")}</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5"><Avatar name={p.owner} size={20} /></td>
                  <td className="px-3 py-2.5 text-right">{menu(p)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-8 space-y-3 border-t border-border pt-6">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">{t("Veriqa apps")}</h2>
          <Button variant="outline" size="xs" onClick={() => router.push("/docs")}>
            {t("Read docs")}
          </Button>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            {
              title: t("AI Test Generator"),
              desc: t("Turn PRDs and requirements into test cases"),
              href: "/requirements",
              icon: Sparkles,
            },
            {
              title: t("MCP Server"),
              desc: t("Your tests and runs in any AI IDE or agent"),
              href: "/settings?tab=mcp",
              icon: Plug,
            },
            {
              title: t("AI Explorer"),
              desc: t("Autonomous browser exploration to find bugs"),
              href: "/ai-explorer",
              icon: Bot,
            },
          ].map((app) => (
            <button
              key={app.title}
              type="button"
              onClick={() => router.push(app.href)}
              className="group flex items-center gap-3 rounded-xl border border-border bg-surface p-3.5 text-left transition hover:border-border-strong hover:bg-hover/40"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <app.icon className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium">{app.title}</div>
                <div className="truncate text-xs text-muted-foreground">{app.desc}</div>
              </div>
              <ArrowUpRight className="size-4 shrink-0 text-muted-foreground opacity-60 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
            </button>
          ))}
        </div>
      </div>

      <CreateProjectDialog
        open={createOpen || !!editing}
        onOpenChange={(v) => { if (!v) { setCreateOpen(false); setEditing(null); } }}
        project={editing}
        existingKeys={list.map((p) => p.key)}
        onSaved={(saved, mode) => {
          const row = toProject(saved);
          if (mode === "edit") {
            setList((xs) => xs.map((x) => (x.id === row.id ? row : x)));
            toast.success(t("Saved “{0}”", { 0: String(row.name) }));
            return;
          }
          setList((xs) => [row, ...xs]);
          setHighlight(row.id);
          setTimeout(() => setHighlight(null), 2400);
          toast.success(t("Project “{0}” created", { 0: String(row.name) }), {
            description: t("Next: upload a requirement to generate your first tests."),
            action: { label: t("Upload"), onClick: () => router.push("/requirements?upload=1") },
          });
        }}
      />
      <Dialog open={!!deleteTarget} onOpenChange={(v) => { if (!v && !deleting) setDeleteTarget(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("Delete")}{" "}{deleteTarget?.name}?</DialogTitle>
            <DialogDescription>
              {t("This permanently deletes the project and everything in it. It cannot be undone — archive it instead if you might need it again. Type the project key")}{" "}<span className="font-mono font-semibold text-foreground">{deleteTarget?.key}</span>{" "}{t("to confirm.")}
            </DialogDescription>
          </DialogHeader>
          <div className="p-5">
            <Input
              value={confirmKey}
              onChange={(e) => setConfirmKey(e.target.value)}
              placeholder={deleteTarget?.key}
              aria-label={t("Project key")}
              autoFocus
              onKeyDown={(e) => { if (e.key === "Enter" && confirmKey === deleteTarget?.key && !deleting) void destroy(); }}
            />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDeleteTarget(null)} disabled={deleting}>{t("Cancel")}</Button>
            <Button variant="destructive" disabled={confirmKey !== deleteTarget?.key || deleting} onClick={() => void destroy()}>
              {deleting ? <Loader2 className="animate-spin" /> : <Trash2 />}{" "}{t("Delete permanently")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <ProjectAccessDialog project={accessFor} onClose={() => setAccessFor(null)} />
      <RunSuiteDialog key={runFor ?? "none"} open={!!runFor} onOpenChange={(v) => !v && setRunFor(null)} defaultProject={runFor ?? undefined} />
      <CreateWorkspaceDialog open={createWsOpen} onOpenChange={setCreateWsOpen} />
    </PageContainer>
  );
}
