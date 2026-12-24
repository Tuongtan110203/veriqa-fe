"use client";
import * as React from "react";
import { ReportBug } from "@/components/bugs/report-bug";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  AlertTriangle,
  BadgeCheck,
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  FileCode2,
  GitCommitHorizontal,
  Lightbulb,
  ListChecks,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  UserPlus,
  Wrench,
  Info,
} from "lucide-react";
import { PageContainer } from "@/components/layout/app-shell";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { GettingStarted } from "@/components/shared/getting-started";
import { Checkbox, Skeleton } from "@/components/ui/controls";
import { Tooltip } from "@/components/ui/tooltip";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FailureAutoSettings } from "./failure-settings";
import { FailureFlags } from "./run-failure-groups";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, PageHeader, SearchInput } from "@/components/shared/primitives";
import { ResizableSplit } from "@/components/shared/resizable-split";
import { CodeView } from "@/components/shared/code-view";
import { ClassificationBadge, EnvBadge, ResultIcon } from "@/components/shared/status";
import {
  failureAnalysisApi,
  flakyApi,
  type FailureClassApi,
  type FailureClusterDetail,
  type FailureClusterItem,
  type FailureFacets,
  type FailureSortApi,
  type FailureStatusApi,
  type FlakyTestItem,
} from "@/lib/api/failure-analysis.api";
import { membersApi, type WorkspaceMember } from "@/lib/api/workspaces.api";
import { timeAgo } from "@/lib/format";
import { atLeast, useSession } from "@/lib/session";
import { errorMessage } from "@/lib/api/client";
import { useTestProject } from "@/lib/test-cases/use-test-project";
import type { Environment, FailureClass, TestResult } from "@/lib/types";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";
import { useProjectRole } from "@/lib/projects/use-project-role";

const CLASS_LABELS: Record<FailureClassApi, FailureClass> = {
  product_bug: "Product Bug",
  test_script_issue: "Test Script Issue",
  environment: "Environment",
  flaky_timing: "Flaky / Timing",
  test_data: "Test Data",
};

const STATUS_LABELS: Record<FailureStatusApi, string> = {
  new: "New",
  investigating: "Investigating",
  resolved: "Resolved",
  ignored: "Ignored",
};

const RESULT_LABELS: Record<string, TestResult> = {
  passed: "Passed",
  failed: "Failed",
  flaky: "Flaky",
  skipped: "Skipped",
  blocked: "Blocked",
  retest: "Retest",
  not_run: "Not run",
};

const ENV_LABELS: Record<string, Environment> = {
  production: "Production",
  staging: "Staging",
  uat: "UAT",
  development: "Development",
};

const CLASS_KEYS = Object.keys(CLASS_LABELS) as FailureClassApi[];
const STATUS_TABS = [
  ["open", "Open"],
  ["resolved", "Resolved"],
  ["ignored", "Ignored"],
  ["all", "All"],
] as const;
const STATUS_KEYS = Object.keys(STATUS_LABELS) as FailureStatusApi[];

function ConfidenceBar({ value, className }: { value: number; className?: string }) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div className="flex h-1.5 w-20 gap-[2px]">
        {Array.from({ length: 10 }).map((_, i) => (
          <span key={i} className={cn("flex-1 rounded-[1px]", i < Math.round(value / 10) ? "bg-ai" : "bg-ai/15")} />
        ))}
      </div>
      <span className="tabular text-xs text-ai">{value}%</span>
    </div>
  );
}

function SectionLabel({ kind, children }: { kind: "evidence" | "ai"; children: React.ReactNode }) {
  return (
    <div className={cn("mb-2.5 flex items-center gap-1.5 text-2xs font-semibold", kind === "evidence" ? "text-foreground" : "text-ai")}>
      {kind === "evidence" ? <BadgeCheck className="size-3.5" /> : <Sparkles className="size-3.5" />}
      {children}
    </div>
  );
}

/** "#14 · Playwright Run #14" for the run being filtered on, from the runs the listed groups name. */
function runLabel(list: FailureClusterItem[], runId: string) {
  const run = list.flatMap((c) => c.runs).find((r) => r.id === runId);
  return run ? `#${run.number} · ${run.name}` : t("this run");
}

export function FailureAnalysisView() {
  const searchParams = useSearchParams();
  const { workspace } = useSession();
  const { project, projects, loading: projLoading } = useTestProject(searchParams.get("project"));
  const projectId = project?.id ?? null;
  const role = useProjectRole(projectId);
  const canEdit = atLeast(role, "member");
  const canAdmin = atLeast(role, "admin");

  const [tab, setTab] = React.useState<"clusters" | "flaky">("clusters");
  const [list, setList] = React.useState<FailureClusterItem[]>([]);
  const [activeId, setActiveId] = React.useState<string | null>(null);
  const [detail, setDetail] = React.useState<FailureClusterDetail | null>(null);
  const [loadingList, setLoadingList] = React.useState(false);
  const [loadingDetail, setLoadingDetail] = React.useState(false);
  const [q, setQ] = React.useState("");
  const [cls, setCls] = React.useState<FailureClassApi | "unclassified" | "all">("all");
  // what is still to do comes first; resolved and ignored groups are one tab away
  const [statusTab, setStatusTab] = React.useState<"open" | "resolved" | "ignored" | "all">("open");
  const [mine, setMine] = React.useState(false);
  const [sort, setSort] = React.useState<FailureSortApi>("recent");
  const [facets, setFacets] = React.useState<FailureFacets | null>(null);
  const [total, setTotal] = React.useState(0);
  // opened from a run: only that run's failure groups (?run=), one of them opened (?cluster=)
  const router = useRouter();
  const [runId, setRunId] = React.useState<string | null>(searchParams.get("run"));
  const wantedCluster = React.useRef<string | null>(searchParams.get("cluster"));
  /** Pick a run (null = all runs); kept in the URL so the view can be shared. */
  const chooseRun = (id: string | null) => {
    setRunId(id);
    const p = new URLSearchParams(searchParams.toString());
    if (id) p.set("run", id);
    else p.delete("run");
    p.delete("cluster");
    router.replace(`/failure-analysis?${p.toString()}`, { scroll: false });
  };
  /** No cluster in the project at all (not merely none matching the filters). */
  const nothingYet =
    !!facets && facets.status.all === 0 && !q.trim() && cls === "all" && !runId && !mine;
  const clearFilters = () => {
    setQ("");
    setCls("all");
    setStatusTab("all");
    setMine(false);
    if (runId) chooseRun(null);
  };
  const [reanalyzing, setReanalyzing] = React.useState(false);
  const [members, setMembers] = React.useState<WorkspaceMember[]>([]);

  const [flakyList, setFlakyList] = React.useState<FlakyTestItem[]>([]);
  const [loadingFlaky, setLoadingFlaky] = React.useState(false);
  const [recomputing, setRecomputing] = React.useState(false);

  React.useEffect(() => {
    if (!workspace?.id) return;
    membersApi.list(workspace.id).then(setMembers).catch(() => {});
  }, [workspace?.id]);

  const loadClusters = React.useCallback(async () => {
    if (!projectId) return;
    setLoadingList(true);
    try {
      const filters = {
        q: q.trim() || undefined,
        classification: cls === "all" ? undefined : cls,
        status: statusTab === "all" ? undefined : statusTab,
        runId: runId ?? undefined,
        assignee: mine ? ("me" as const) : undefined,
      };
      const [res, counts] = await Promise.all([
        failureAnalysisApi.list(projectId, { ...filters, sort, pageSize: 100 }),
        failureAnalysisApi.facets(projectId, filters).catch(() => null),
      ]);
      setList(res.data);
      setTotal((res.meta as { total?: number } | undefined)?.total ?? res.data.length);
      setFacets(counts);
      const wanted = wantedCluster.current;
      wantedCluster.current = null;
      setActiveId((prev) =>
        wanted && res.data.some((x) => x.id === wanted)
          ? wanted
          : prev && res.data.some((x) => x.id === prev)
            ? prev
            : res.data[0]?.id ?? null,
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("Failed to load failures"));
    } finally {
      setLoadingList(false);
    }
  }, [projectId, q, cls, runId, statusTab, mine, sort]);

  React.useEffect(() => {
    void loadClusters();
  }, [loadClusters]);

  React.useEffect(() => {
    if (!projectId || !activeId) {
      setDetail(null);
      return;
    }
    let cancelled = false;
    setLoadingDetail(true);
    failureAnalysisApi
      .get(projectId, activeId)
      .then((d) => {
        if (!cancelled) setDetail(d);
      })
      .catch(() => {
        if (!cancelled) setDetail(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingDetail(false);
      });
    return () => {
      cancelled = true;
    };
  }, [projectId, activeId]);

  const loadFlaky = React.useCallback(async () => {
    if (!projectId) return;
    setLoadingFlaky(true);
    try {
      const res = await flakyApi.list(projectId, { pageSize: 50 });
      setFlakyList(res.data);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("Failed to load flaky tests"));
    } finally {
      setLoadingFlaky(false);
    }
  }, [projectId]);

  React.useEffect(() => {
    if (tab === "flaky") void loadFlaky();
  }, [tab, loadFlaky]);

  const updateCluster = async (patch: {
    status?: FailureStatusApi;
    classification?: FailureClassApi;
    assigneeId?: string | null;
  }) => {
    if (!projectId || !detail) return;
    try {
      const updated = await failureAnalysisApi.update(projectId, detail.id, patch);
      setDetail(updated);
      setList((xs) => xs.map((x) => (x.id === updated.id ? { ...x, ...updated } : x)));
      toast.success(t("Failure cluster updated"));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("Update failed"));
    }
  };

  const handleReanalyze = async () => {
    if (!projectId || !detail) return;
    setReanalyzing(true);
    try {
      const updated = await failureAnalysisApi.analyzeCluster(projectId, detail.id);
      setDetail(updated);
      setList((xs) => xs.map((x) => (x.id === updated.id ? { ...x, ...updated } : x)));
      toast.success(t("Analysis refreshed"));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("Re-analyze failed"));
    } finally {
      setReanalyzing(false);
    }
  };

  const handleRecomputeFlaky = async () => {
    if (!projectId) return;
    setRecomputing(true);
    try {
      const res = await flakyApi.recompute(projectId);
      toast.success(t("Recomputed flaky scores for {0} test cases", { 0: String(res.updated) }));
      await loadFlaky();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("Failed to recompute"));
    } finally {
      setRecomputing(false);
    }
  };

  const handleQuarantine = async (item: FlakyTestItem, next: boolean) => {
    if (!projectId) return;
    try {
      await flakyApi.quarantine(projectId, item.id, next);
      toast.success(next ? t("{0} quarantined", { 0: String(item.code) }) : t("{0} removed from quarantine", { 0: String(item.code) }));
      await loadFlaky();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("Action failed"));
    }
  };

  const activeProject = projects.find((p) => p.id === projectId);

  return (
    <PageContainer wide>
      <PageHeader
        eyebrow={
          <span className="inline-flex items-center gap-1.5 rounded-sm bg-ai-soft px-1.5 py-0.5 text-2xs font-medium text-ai">
            <Sparkles className="size-3" />{" "}{t("AI workspace")}
          </span>
        }
        title={t("AI Failure Analysis")}
        description={t("Failures are clustered by root cause. Facts from logs, traces and history are kept separate from AI reasoning so you can verify before acting.")}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {projectId && <FailureAutoSettings projectId={projectId} canEdit={canAdmin} />}
            <div className="inline-flex rounded-lg border border-border bg-surface p-0.5">
              <button
                onClick={() => setTab("clusters")}
                className={cn(
                  "rounded-md px-3 py-1.5 text-xs font-medium transition",
                  tab === "clusters" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {t("Failure Clusters")}
              </button>
              <button
                onClick={() => setTab("flaky")}
                className={cn(
                  "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition",
                  tab === "flaky" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <AlertTriangle className="size-3.5" />{" "}{t("Flaky & Quarantine")}
              </button>
            </div>
          </div>
        }
      />

      {projLoading ? (
        <Skeleton className="h-64 rounded-xl" />
      ) : !projectId ? (
        <div className="rounded-xl border border-border bg-surface p-10 text-center text-sm text-muted-foreground">
          {t("Create a project first to analyze failures and track flaky tests.")}
        </div>
      ) : tab === "flaky" ? (
        <section className="rounded-xl border border-border bg-surface">
          <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
            <div>
              <h2 className="text-sm font-medium">{t("Flaky test detection & quarantine")}</h2>
              <p className="text-xs text-muted-foreground">
                {t("Computed statistically from recent pass/fail transitions and retries.")}
              </p>
            </div>
            {canEdit && (
              <Button size="sm" variant="secondary" disabled={recomputing} onClick={handleRecomputeFlaky}>
                <RefreshCw className={cn(recomputing && "animate-spin")} />
                {recomputing ? t("Recomputing…") : t("Recompute scores")}
              </Button>
            )}
          </header>
          {loadingFlaky ? (
            <div className="space-y-2 p-4">
              <Skeleton className="h-12" />
              <Skeleton className="h-12" />
            </div>
          ) : flakyList.length === 0 ? (
            <p className="px-4 py-12 text-center text-sm text-muted-foreground">
              {t("No flaky or quarantined test cases detected in this project yet. Click “Recompute scores” after running tests.")}
            </p>
          ) : (
            <div className="divide-y divide-border">
              {flakyList.map((item) => {
                const scorePct = Math.round((item.flakyScore ?? 0) * 100);
                const isQuarantined = Boolean(item.quarantinedAt);
                return (
                  <div key={item.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                    <span className="font-mono text-xs text-muted-foreground">{item.code}</span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium">{item.title}</div>
                      <div className="mt-0.5 flex items-center gap-3 text-2xs text-muted-foreground">
                        <span>{t("Flaky score:")}{" "}<strong className="text-flaky">{scorePct}%</strong></span>
                        {item.lastRunAt && <span>{t("Last run")}{" "}{timeAgo(item.lastRunAt)}</span>}
                        {isQuarantined && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-flaky/10 px-2 py-0.5 text-flaky">
                            <ShieldAlert className="size-3" />{" "}{t("Quarantined")}
                          </span>
                        )}
                      </div>
                    </div>
                    {canEdit && (
                      <Button
                        size="sm"
                        variant={isQuarantined ? "secondary" : "outline"}
                        onClick={() => handleQuarantine(item, !isQuarantined)}
                      >
                        {isQuarantined ? <ShieldCheck /> : <ShieldAlert />}
                        {isQuarantined ? t("Unquarantine") : t("Quarantine")}
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      ) : (
        <ResizableSplit
          storageKey="failure-analysis"
          breakpoint="lg"
          gap={12}
          panes={[
            { defaultWidth: 320, minWidth: 220, maxWidth: 560 },
            { minWidth: 360 },
          ]}
        >
          {/* Cluster list */}
          <aside className="h-fit overflow-hidden rounded-xl border border-border bg-surface lg:sticky lg:top-4">
            <div className="space-y-2 border-b border-border p-3">
              <div role="tablist" aria-label={t("Status")} className="grid grid-cols-4 gap-0.5 rounded-md bg-muted/60 p-0.5">
                {STATUS_TABS.map(([key, label]) => (
                  <button
                    key={key}
                    role="tab"
                    aria-selected={statusTab === key}
                    onClick={() => setStatusTab(key)}
                    className={cn(
                      "flex flex-col items-center rounded px-1 py-1 text-2xs transition",
                      statusTab === key ? "bg-surface font-medium text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {t(label)}
                    <span className="tabular-nums text-faint">{facets ? facets.status[key] : "–"}</span>
                  </button>
                ))}
              </div>
              <SearchInput value={q} onChange={setQ} placeholder={t("Search failures…")} />
              <div className="grid grid-cols-2 gap-2">
                <Select value={runId ?? "all"} onValueChange={(v) => chooseRun(v === "all" ? null : v)}>
                  <SelectTrigger className="h-8 text-xs [&>span]:truncate" aria-label={t("Run")}><SelectValue /></SelectTrigger>
                  <SelectContent className="w-72 max-w-[85vw]">
                    <SelectItem value="all">{t("All runs")}</SelectItem>
                    {runId && !facets?.runs.some((r) => r.id === runId) && (
                      <SelectItem value={runId} className="[&>span:first-child]:min-w-0 [&>span:first-child]:truncate">{runLabel(list, runId)}</SelectItem>
                    )}
                    {facets?.runs.map((r) => (
                      <SelectItem key={r.id} value={r.id} className="[&>span:first-child]:min-w-0 [&>span:first-child]:truncate">
                        #{r.number} · {r.name} ({r.clusters})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={sort} onValueChange={(v) => setSort(v as FailureSortApi)}>
                  <SelectTrigger className="h-8 text-xs [&>span]:truncate" aria-label={t("Sort")}><SelectValue /></SelectTrigger>
                  <SelectContent className="w-56 max-w-[85vw]">
                    <SelectItem value="recent">{t("Last seen")}</SelectItem>
                    <SelectItem value="occurrences">{t("Most failures")}</SelectItem>
                    <SelectItem value="tests">{t("Most tests affected")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-2">
                <Select value={cls} onValueChange={(v) => setCls(v as typeof cls)}>
                  <SelectTrigger className="h-8 min-w-0 flex-1 text-xs [&>span]:truncate" aria-label={t("Type")}><SelectValue /></SelectTrigger>
                  <SelectContent className="w-60 max-w-[85vw]">
                    <SelectItem value="all">{t("All types")}{facets ? ` (${facets.classification.all})` : ""}</SelectItem>
                    {CLASS_KEYS.map((c) => (
                      <SelectItem key={c} value={c}>
                        {t(CLASS_LABELS[c])}{facets ? ` (${facets.classification[c]})` : ""}
                      </SelectItem>
                    ))}
                    <SelectItem value="unclassified">{t("Not classified yet")}{facets ? ` (${facets.classification.unclassified})` : ""}</SelectItem>
                  </SelectContent>
                </Select>
                <Button size="xs" variant={mine ? "secondary" : "ghost"} aria-pressed={mine} onClick={() => setMine((v) => !v)} className={cn("h-8 shrink-0", mine && "text-primary")}>
                  {t("Assigned to me")}
                </Button>
              </div>
            </div>
            <div className="max-h-[70vh] overflow-y-auto">
              {loadingList ? (
                <div className="space-y-2 p-3">
                  <Skeleton className="h-16" />
                  <Skeleton className="h-16" />
                </div>
              ) : (
                list.map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setActiveId(f.id)}
                    className={cn(
                      "block w-full border-b border-border px-3 py-3 text-left transition last:border-0",
                      activeId === f.id ? "bg-hover" : "hover:bg-hover",
                    )}
                  >
                    <div className="mb-1 flex items-center gap-2">
                      <span className="font-mono text-2xs text-faint">{f.code}</span>
                      <span
                        className={cn(
                          "ml-auto text-2xs",
                          f.status === "new" ? "text-ai" : f.status === "resolved" ? "text-pass" : "text-muted-foreground",
                        )}
                      >
                        {f.status === "new" && <span className="mr-1 inline-block size-1.5 rounded-full bg-ai" />}
                        {STATUS_LABELS[f.status]}
                      </span>
                    </div>
                    <div className={cn("text-sm font-medium leading-5", f.status === "resolved" && "text-muted-foreground")}>
                      {f.title}
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                      {f.classification && <ClassificationBadge c={CLASS_LABELS[f.classification]} />}
                      <FailureFlags c={f} />
                      <span className="text-2xs text-muted-foreground">
                        {f.occurrences}× · {timeAgo(f.lastSeenAt)}
                      </span>
                    </div>
                    <div className="mt-1 truncate text-2xs text-faint">
                      {f.runs[0] ? (
                        <>
                          {t("Run #{0}", { 0: String(f.runs[0].number) })} · {f.runs[0].name}
                          {f.runCount > 1 && ` ${t("+{0} more runs", { 0: String(f.runCount - 1) })}`}
                        </>
                      ) : null}
                    </div>
                  </button>
                ))
              )}
              {!loadingList && total > list.length && (
                <p className="border-t border-border px-3 py-2.5 text-center text-2xs text-muted-foreground">
                  {t("Showing {0} of {1}. Narrow the filters to find the rest.", { 0: String(list.length), 1: String(total) })}
                </p>
              )}
              {!loadingList && list.length === 0 && (
                <div className="px-4 py-10 text-center text-xs text-muted-foreground">
                  {nothingYet ? (
                    t("No failure clusters yet. They appear by themselves when a CI run finishes with failures.")
                  ) : (
                    <>
                      <p>{t("No failure clusters match these filters.")}</p>
                      <Button size="xs" variant="secondary" className="mt-3" onClick={clearFilters}>
                        {t("Clear filters")}
                      </Button>
                    </>
                  )}
                </div>
              )}
            </div>
          </aside>

          {/* Workspace */}
          {loadingDetail ? (
            <div className="space-y-4">
              <Skeleton className="h-44 rounded-xl" />
              <div className="grid gap-4 2xl:grid-cols-2">
                <Skeleton className="h-72 rounded-lg" />
                <Skeleton className="h-72 rounded-lg" />
              </div>
            </div>
          ) : !detail && !loadingList && list.length === 0 && nothingYet ? (
            <GettingStarted
              icon={<Sparkles />}
              title={t("How failure analysis works")}
              description={t("Failed tests are grouped by their root cause, so one broken service shows up as one problem instead of fifty red tests.")}
              steps={[
                {
                  title: t("Run your tests"),
                  text: t("Run them by hand in Veriqa, or send Playwright results from CI with the Veriqa reporter."),
                  action: (
                    <Button size="xs" variant="secondary" asChild>
                      <Link href="/executions">{t("Open Test Executions")}</Link>
                    </Button>
                  ),
                },
                {
                  title: t("Failures are grouped"),
                  text: t("When a run finishes with failures, they are grouped by root cause by themselves. Press Analyze failures on the run (or turn on Automation) to have the AI explain each group from the logs, screenshots and history."),
                },
                {
                  title: t("Act on each group"),
                  text: t("Mark it as a product bug, a test script issue or flaky; report a bug in one click or quarantine a flaky test."),
                },
              ]}
            />
          ) : !detail ? (
            <div className="rounded-xl border border-border bg-surface p-12 text-center text-sm text-muted-foreground">
              {list.length === 0
                ? t("No failure clusters match these filters.")
                : t("Select a failure cluster on the left or analyze a failed test run from Executions.")}
            </div>
          ) : (
            <div className="min-w-0 space-y-4">
              {/* Header card */}
              <section className="rounded-xl border border-border bg-surface p-5">
                <div className="flex flex-col gap-4 2xl:flex-row 2xl:items-start">
                  <div className="min-w-0 flex-1">
                    <div className="mb-1.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span className="font-mono">{detail.code}</span>
                      {activeProject && (
                        <>
                          <span className="text-faint">·</span>
                          <span>{activeProject.name}</span>
                        </>
                      )}
                      {detail.caseCode && (
                        <>
                          <span className="text-faint">·</span>
                          <span className="font-mono">{detail.caseCode}</span>
                        </>
                      )}
                      {(list.find((x) => x.id === detail.id)?.runs ?? []).slice(0, 3).map((r, i) => (
                        <React.Fragment key={r.id}>
                          <span className="text-faint">·</span>
                          {i === 0 && <span>{t("Seen in")}</span>}
                          <Link href={`/executions/${r.id}?project=${projectId}`} className="font-medium text-primary hover:underline">
                            {t("Run #{0}", { 0: String(r.number) })}
                          </Link>
                        </React.Fragment>
                      ))}
                    </div>
                    <h2 className="text-lg font-semibold tracking-tight">{detail.title}</h2>
                    {detail.regressedAt && (detail.status === "new" || detail.status === "investigating") && (
                      <p className="mt-2 rounded-md border border-fail/30 bg-fail/5 px-3 py-1.5 text-xs text-fail">
                        {t("Failing again since {0}, after it was resolved", { 0: timeAgo(detail.regressedAt) })}
                        {detail.regressions > 1 && ` · ${t("{0} times so far", { 0: String(detail.regressions) })}`}
                      </p>
                    )}
                    {detail.testTitle && <p className="mt-0.5 text-sm text-muted-foreground">{detail.testTitle}</p>}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="secondary" size="sm" disabled={!canEdit}>
                          {STATUS_LABELS[detail.status]} <ChevronDown />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuRadioGroup
                          value={detail.status}
                          onValueChange={(v) => void updateCluster({ status: v as FailureStatusApi })}
                        >
                          {STATUS_KEYS.map((s) => (
                            <DropdownMenuRadioItem key={s} value={s}>
                              {STATUS_LABELS[s]}
                            </DropdownMenuRadioItem>
                          ))}
                        </DropdownMenuRadioGroup>
                      </DropdownMenuContent>
                    </DropdownMenu>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="secondary" size="sm" disabled={!canEdit}>
                          <UserPlus /> {detail.assignee ? detail.assignee.name : t("Assign")}
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel>{t("Assign to")}</DropdownMenuLabel>
                        {members.map((m) => (
                          <DropdownMenuItem key={m.userId} onSelect={() => void updateCluster({ assigneeId: m.userId })}>
                            <Avatar name={m.name} size={18} className="ring-0" /> {m.name}
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                    <ReportBug projectId={detail.projectId} source={{ clusterId: detail.id }} defaultTitle={detail.title.slice(0, 300)} />
                    {canEdit && (
                      <Button size="sm" variant="ai" disabled={reanalyzing} onClick={handleReanalyze}>
                        <RefreshCw className={cn(reanalyzing && "animate-spin")} />
                        {reanalyzing ? t("Analyzing…") : t("Re-analyze")}
                      </Button>
                    )}
                  </div>
                </div>
                <div className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-md border border-border bg-border sm:grid-cols-3 2xl:grid-cols-6">
                  {[
                    {
                      l: t("Classification"),
                      v: detail.classification ? (
                        <ClassificationBadge c={CLASS_LABELS[detail.classification]} />
                      ) : (
                        <span className="text-xs text-muted-foreground">{t("Unclassified")}</span>
                      ),
                    },
                    {
                      l: "AI confidence",
                      v:
                        detail.confidence !== null ? (
                          <ConfidenceBar value={detail.confidence} />
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        ),
                    },
                    { l: t("Occurrences"), v: <span className="tabular text-sm font-medium">{detail.occurrences}</span> },
                    { l: t("Affected tests"), v: <span className="tabular text-sm font-medium">{detail.affectedTests}</span> },
                    { l: t("First seen"), v: <span className="text-sm">{timeAgo(detail.firstSeenAt)}</span> },
                    { l: t("Last seen"), v: <span className="text-sm">{timeAgo(detail.lastSeenAt)}</span> },
                  ].map((x) => (
                    <div key={x.l} className="bg-surface px-3 py-2.5">
                      <div className="mb-1 text-2xs text-faint">{x.l}</div>
                      {x.v}
                    </div>
                  ))}
                </div>
              </section>

              {/* Legend */}
              <div className="flex flex-wrap items-center gap-4 rounded-md border border-border bg-surface/60 px-3 py-2 text-xs text-muted-foreground">
                <Info className="size-3.5" />
                <span className="flex items-center gap-1.5">
                  <span className="h-3 w-5 rounded-md border border-border-strong bg-surface" />
                  <BadgeCheck className="size-3.5 text-foreground" />{" "}{t("Confirmed evidence — observed facts")}
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="ai-dashed h-3 w-5 rounded-md" />
                  <Sparkles className="size-3.5 text-ai" />{" "}{t("AI hypothesis — inferred, needs verification")}
                </span>
              </div>

              {reanalyzing ? (
                <div className="grid gap-4 2xl:grid-cols-2">
                  <Skeleton className="h-72 rounded-lg" />
                  <Skeleton className="h-72 rounded-lg" />
                </div>
              ) : (
                <div className="grid gap-4 2xl:grid-cols-2">
                  {/* Evidence */}
                  <section className="rounded-lg border border-border-strong bg-surface p-4">
                    <SectionLabel kind="evidence">{t("Confirmed evidence")}</SectionLabel>
                    <div className="mb-3 overflow-hidden rounded-md border border-fail/30">
                      <div className="flex items-center justify-between border-b border-fail/20 bg-fail/5 px-3 py-1.5">
                        <span className="text-2xs font-medium text-fail">{t("Error message")}</span>
                        <button
                          onClick={() => {
                            navigator.clipboard?.writeText(detail.errorMessage);
                            toast.success(t("Error copied"));
                          }}
                          className="text-faint hover:text-foreground"
                          aria-label={t("Copy error")}
                        >
                          <Copy className="size-3.5" />
                        </button>
                      </div>
                      <pre className="whitespace-pre-wrap bg-code px-3 py-2 font-mono text-xs leading-5">{detail.errorMessage}</pre>
                    </div>
                    {detail.stackTrace && <StackTrace trace={detail.stackTrace} />}
                    <div className="mt-3 space-y-2">
                      {detail.evidence.map((e, idx) => (
                        <div key={`${e.label}-${idx}`} className="flex gap-2.5 rounded-md border border-border p-3">
                          <Check className="mt-0.5 size-3.5 shrink-0 text-pass" />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-medium">{e.label}</span>
                              <span className="rounded-md bg-elevated px-1.5 py-px font-mono text-2xs text-muted-foreground">{e.source}</span>
                            </div>
                            <p className="mt-0.5 text-xs text-muted-foreground">{e.detail}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* AI reasoning */}
                  <section className="ai-dashed rounded-lg p-4">
                    <SectionLabel kind="ai">{t("AI root cause analysis")}</SectionLabel>
                    {detail.hypotheses.length === 0 ? (
                      <p className="text-sm text-muted-foreground">
                        {t("Not analyzed by AI yet. Click “Re-analyze” to generate hypotheses and fix suggestions.")}
                      </p>
                    ) : (
                      <>
                        <p className="mb-4 text-sm leading-6">
                          {detail.classification && (
                            <>
                              {t("The failure is most likely a")}{" "}<strong>{CLASS_LABELS[detail.classification].toLowerCase()}</strong>.{" "}
                            </>
                          )}
                          {detail.hypotheses[0]?.detail}
                        </p>
                        <div className="space-y-2">
                          {detail.hypotheses.map((h, i) => (
                            <div
                              key={`${h.title}-${i}`}
                              className={cn(
                                "rounded-md border bg-surface/70 p-3",
                                i === 0 ? "border-ai-border" : "border-dashed border-ai-border/60",
                              )}
                            >
                              <div className="flex items-start justify-between gap-3">
                                <div className="flex items-center gap-2">
                                  <span className="flex size-5 items-center justify-center rounded-full bg-ai-soft font-mono text-2xs text-ai">
                                    H{i + 1}
                                  </span>
                                  <span className="text-sm font-medium">{h.title}</span>
                                </div>
                                <ConfidenceBar value={Math.round(h.confidence <= 1 ? h.confidence * 100 : h.confidence)} />
                              </div>
                              <p className="mt-1.5 pl-7 text-xs text-muted-foreground">{h.detail}</p>
                            </div>
                          ))}
                        </div>
                      </>
                    )}
                    {canEdit && (
                      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-ai-border/50 pt-3 text-xs text-muted-foreground">
                        {detail.classifiedBy === "user" ? t("Confirmed by your team") : t("Is this classification right?")}
                        {detail.classification && detail.classifiedBy !== "user" && (
                          <Button
                            size="xs"
                            variant="ghost"
                            onClick={() => void updateCluster({ classification: detail.classification! })}
                          >
                            <ThumbsUp />{" "}{t("Yes")}
                          </Button>
                        )}
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button size="xs" variant="ghost">
                              <ThumbsDown />{" "}{t("Reclassify")}
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent>
                            {CLASS_KEYS.filter((c) => c !== detail.classification).map((c) => (
                              <DropdownMenuItem key={c} onSelect={() => void updateCluster({ classification: c })}>
                                {CLASS_LABELS[c]}
                              </DropdownMenuItem>
                            ))}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    )}
                  </section>
                </div>
              )}

              <div className="grid gap-4 2xl:grid-cols-[1fr_1.4fr]">
                <InvestigationSteps
                  // a new analysis brings new steps: start from what the server says
                  key={`${detail.id}:${detail.investigationSteps.join("|")}`}
                  cluster={detail}
                  canEdit={canEdit}
                />
                <section className="rounded-xl border border-border bg-surface">
                  <header className="flex items-center gap-2 border-b border-border px-4 py-3">
                    <Wrench className="size-4 text-muted-foreground" />
                    <h3 className="text-sm font-medium">{t("Recommended fixes")}</h3>
                    <span className="ml-auto inline-flex items-center gap-1 text-2xs text-ai">
                      <Sparkles className="size-3" />{" "}{t("AI suggested")}
                    </span>
                  </header>
                  <div className="divide-y divide-border">
                    {detail.fixes.length === 0 ? (
                      <p className="p-4 text-xs text-muted-foreground">{t("No fix suggestions yet.")}</p>
                    ) : (
                      detail.fixes.map((f, i) => (
                        <div key={`${f.title}-${i}`} className="p-4">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-2 text-sm font-medium">
                                <span className="font-mono text-xs text-faint">{i + 1}.</span> {f.title}
                              </div>
                              <div className="mt-0.5 flex items-center gap-1 font-mono text-2xs text-muted-foreground">
                                <FileCode2 className="size-3" />
                                {f.target}
                              </div>
                            </div>
                            {f.code && (
                              <Button
                                size="xs"
                                variant="ghost"
                                onClick={() => {
                                  navigator.clipboard?.writeText(f.code!);
                                  toast.success(t("Patch copied"));
                                }}
                              >
                                <Copy />{" "}{t("Copy")}
                              </Button>
                            )}
                          </div>
                          <p className="mt-1.5 text-xs text-muted-foreground">{f.detail}</p>
                          {f.code && (
                            <div className="mt-2 overflow-hidden rounded-md border border-border">
                              <CodeView code={f.code} compact className="py-2" />
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </section>
              </div>

              <section className="rounded-xl border border-border bg-surface">
                <header className="flex items-center justify-between border-b border-border px-4 py-3">
                  <h3 className="text-sm font-medium">{t("Related test executions")}</h3>
                  <span className="text-xs text-muted-foreground">{t("Regression boundary detected between the last pass and first failure")}</span>
                </header>
                <RelatedRuns projectId={projectId} runs={detail.relatedRuns} />
              </section>
            </div>
          )}
        </ResizableSplit>
      )}
    </PageContainer>
  );
}

function StackTrace({ trace }: { trace: string }) {
  const [open, setOpen] = React.useState(false);
  const lines = trace.split("\n");
  const shown = open ? lines : lines.slice(0, 4);
  return (
    <div className="overflow-hidden rounded-md border border-border">
      <div className="flex items-center justify-between border-b border-border bg-elevated/40 px-3 py-1.5">
        <span className="text-2xs font-medium text-muted-foreground">{t("Stack trace")}</span>
        {lines.length > 4 && (
          <button
            onClick={() => setOpen((o) => !o)}
            className="flex items-center gap-1 text-2xs text-muted-foreground hover:text-foreground"
          >
            {open ? t("Collapse") : t("Show all {0} lines", { 0: String(lines.length) })} <ChevronDown className={cn("size-3 transition", open && "rotate-180")} />
          </button>
        )}
      </div>
      <pre className="overflow-x-auto bg-code px-3 py-2 font-mono text-[12px] leading-5">
        {shown.map((l, i) => (
          <div key={i} className={cn(/500|Error/.test(l) ? "text-fail" : /at /.test(l) ? "text-muted-foreground" : "text-foreground")}>
            {l || " "}
          </div>
        ))}
      </pre>
    </div>
  );
}

/** The ticks are shared: the next person sees what has already been checked. */
function InvestigationSteps({ cluster, canEdit }: { cluster: FailureClusterDetail; canEdit: boolean }) {
  const steps = cluster.investigationSteps;
  const [done, setDone] = React.useState<number[]>(cluster.investigationDone ?? []);
  // one save after the other, so a slow one cannot overwrite a newer one
  const saving = React.useRef<Promise<unknown>>(Promise.resolve());
  const tick = (i: number, on: boolean) => {
    const next = on ? [...done, i] : done.filter((x) => x !== i);
    setDone(next);
    saving.current = saving.current
      .then(() => failureAnalysisApi.update(cluster.projectId, cluster.id, { investigationDone: next }))
      .catch((e) => toast.error(errorMessage(e)));
  };
  return (
    <section className="rounded-xl border border-border bg-surface">
      <header className="flex items-center gap-2 border-b border-border px-4 py-3">
        <ListChecks className="size-4 text-muted-foreground" />
        <h3 className="text-sm font-medium">{t("Suggested investigation steps")}</h3>
        <span className="tabular ml-auto text-xs text-muted-foreground">
          {done.length}/{steps.length}
        </span>
      </header>
      <div className="space-y-1 p-2">
        {steps.length === 0 ? (
          <p className="p-2 text-xs text-muted-foreground">{t("No investigation steps yet.")}</p>
        ) : (
          steps.map((s, i) => (
            <label key={i} className="flex cursor-pointer items-start gap-3 rounded-md p-2 transition hover:bg-hover">
              <Checkbox
                className="mt-0.5"
                checked={done.includes(i)}
                disabled={!canEdit}
                onCheckedChange={(v) => tick(i, v === true)}
              />
              <span className={cn("text-sm", done.includes(i) && "text-muted-foreground line-through")}>{s}</span>
            </label>
          ))
        )}
      </div>
      {done.length === steps.length && steps.length > 0 && (
        <div className="m-2 mt-0 flex items-center gap-2 rounded-md bg-pass/10 px-3 py-2 text-xs text-pass">
          <Lightbulb className="size-3.5" />{" "}{t("Investigation complete — update the status or reclassify.")}
        </div>
      )}
    </section>
  );
}

function RelatedRuns({
  projectId,
  runs,
}: {
  projectId: string;
  runs: FailureClusterDetail["relatedRuns"];
}) {
  const router = useRouter();
  if (runs.length === 0) {
    return <p className="px-4 py-6 text-xs text-muted-foreground">{t("No related runs found.")}</p>;
  }
  return (
    <div className="divide-y divide-border">
      {runs.map((r, i) => {
        const boundary = r.status === "passed" && i > 0 && runs[i - 1].status !== "passed";
        const resultLabel = RESULT_LABELS[r.status] ?? "Failed";
        const envLabel = ENV_LABELS[r.environment] ?? "Staging";
        return (
          <React.Fragment key={r.runId}>
            {boundary && (
              <div className="flex items-center gap-2 bg-ai-soft px-4 py-1.5 text-2xs text-ai">
                <GitCommitHorizontal className="size-3" />{" "}{t("Regression introduced between this run and the one above")}
              </div>
            )}
            <button
              onClick={() => router.push(`/executions/${r.runId}?project=${projectId}`)}
              className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm transition hover:bg-hover"
            >
              <ResultIcon result={resultLabel} />
              <span className="font-mono text-xs text-muted-foreground">{r.code}</span>
              <span className="flex-1 truncate">{r.name}</span>
              <EnvBadge env={envLabel} />
              <span className="w-28 text-right text-xs text-faint">{timeAgo(r.createdAt)}</span>
              <Tooltip content={t("Open execution")}>
                <ExternalLink className="size-3.5 text-faint" />
              </Tooltip>
            </button>
          </React.Fragment>
        );
      })}
    </div>
  );
}
