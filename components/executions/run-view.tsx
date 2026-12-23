"use client";
import { confirmAction, confirmDelete } from "@/lib/confirm";
import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  CheckCheck,
  ClipboardCheck,
  Download,
  FileSpreadsheet,
  FileText,
  Hand,
  History,
  Loader2,
  Share2,
  MoreHorizontal,
  Pencil,
  RotateCcw,
  Trash2,
  UserRound,
} from "lucide-react";
import { RunActivityDialog } from "./run-activity-dialog";
import { PageContainer } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Checkbox, Progress, Skeleton } from "@/components/ui/controls";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, EmptyState, SearchInput } from "@/components/shared/primitives";
import { ResizableSplit } from "@/components/shared/resizable-split";
import { EnvBadge, ResultIcon, RunStatusBadge } from "@/components/shared/status";
import { errorMessage, isApiError } from "@/lib/api/client";
import {
  type ApiManualResult,
  type ApiRun,
  type ApiRunResult,
  type ApiRunResultDetail,
  runResultsApi,
  runsApi,
  userOf,
} from "@/lib/api/executions.api";
import type { ApiEnvironment } from "@/lib/api/projects.api";
import type { WorkspaceMember } from "@/lib/api/workspaces.api";
import { projectMembersApi } from "@/lib/api/projects.api";
import { formatMs, isOpen, MANUAL_LABEL, MARKS, resultLabel, RUN_STATUS_LABEL } from "@/lib/executions/labels";
import { useRelativeTick } from "@/components/shared/relative-time";
import { timeAgo } from "@/lib/format";
import { ENV_LABEL } from "@/lib/projects/use-workspace-projects";
import { atLeast, useSession } from "@/lib/session";
import { cn } from "@/lib/utils";
import { ResultPanel } from "./result-panel";
import { AutomatedRunDetail } from "./automated-run-detail";
import { RunDonutChart } from "./run-donut-chart";
import { formatDateTime, t } from "@/lib/i18n";
import { useProjectRole } from "@/lib/projects/use-project-role";

type Filter = "all" | ApiManualResult;
const FILTERS: Filter[] = ["all", "not_run", "failed", "blocked", "retest", "passed", "skipped"];

export function RunView({ runId }: { runId: string }) {
  useRelativeTick();
  const router = useRouter();
  const params = useSearchParams();
  const projectId = params.get("project");
  const { user } = useSession();
  const role = useProjectRole(projectId);
  const canEdit = atLeast(role, "member");
  const isAdmin = atLeast(role, "admin");

  const [run, setRun] = React.useState<ApiRun | null>(null);
  const [results, setResults] = React.useState<ApiRunResult[] | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [members, setMembers] = React.useState<WorkspaceMember[]>([]);
  const [filter, setFilter] = React.useState<Filter>("all");
  const [mine, setMine] = React.useState(false);
  const [q, setQ] = React.useState("");
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [checked, setChecked] = React.useState<string[]>([]);
  const [autoNext, setAutoNext] = React.useState(true);
  const [acting, setActing] = React.useState(false);
  const [editOpen, setEditOpen] = React.useState(false);
  const [activityOpen, setActivityOpen] = React.useState(false);
  const [exporting, setExporting] = React.useState(false);
  const [sharing, setSharing] = React.useState(false);

  const shareRun = async () => {
    if (!projectId) return;
    setSharing(true);
    try {
      const { shareUrl } = await runsApi.share(projectId, runId);
      await navigator.clipboard.writeText(shareUrl);
      toast.success(t("Share link copied to clipboard"), {
        description: t("Anyone with this link can view this read-only run report."),
      });
    } catch (e) {
      toast.error(t("Couldn't create share link"), { description: errorMessage(e) });
    } finally {
      setSharing(false);
    }
  };

  const exportAs = async (kind: "xlsx" | "pdf") => {
    if (!projectId) return;
    setExporting(true);
    try {
      if (kind === "xlsx") await runsApi.downloadXlsx(projectId, runId);
      else await (await import("@/lib/executions/run-pdf")).downloadRunPdf(projectId, runId);
    } catch (e) {
      toast.error(t("Couldn't export the run"), { description: errorMessage(e) });
    } finally {
      setExporting(false);
    }
  };

  const load = React.useCallback(async () => {
    if (!projectId) return;
    try {
      const r = await runsApi.get(projectId, runId);
      setRun(r);
      if (r.kind === "automated") {
        setResults([]);
        setError(null);
        return;
      }
      const list = await runResultsApi.list(projectId, runId, { pageSize: 200 });
      setResults(list);
      setError(null);
      setSelectedId((cur) => cur ?? list.find((x) => x.status === "not_run")?.id ?? list[0]?.id ?? null);
    } catch (e) {
      setError(isApiError(e, "RUN_NOT_FOUND") || isApiError(e, "PROJECT_NOT_FOUND") ? "not-found" : errorMessage(e));
    }
  }, [projectId, runId]);

  React.useEffect(() => {
    void load();
  }, [load]);
  React.useEffect(() => {
    if (projectId) projectMembersApi.assignable(projectId).then(setMembers).catch(() => setMembers([]));
  }, [projectId]);

  const refreshRun = React.useCallback(() => {
    if (projectId) runsApi.get(projectId, runId).then(setRun).catch(() => undefined);
  }, [projectId, runId]);

  const visible = React.useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (results ?? []).filter(
      (r) =>
        (filter === "all" || r.status === filter) &&
        (!mine || userOf(r.assignee)?.id === user?.id) &&
        (!needle || `${r.caseCode ?? ""} ${r.title} ${r.suiteName ?? ""}`.toLowerCase().includes(needle)),
    );
  }, [results, filter, mine, q, user?.id]);
  const mineCount = React.useMemo(() => (results ?? []).filter((r) => userOf(r.assignee)?.id === user?.id).length, [results, user?.id]);
  const visibleIds = React.useMemo(() => new Set(visible.map((r) => r.id)), [visible]);
  const checkedVisible = checked.filter((id) => visibleIds.has(id)).length;
  const allChecked = visible.length > 0 && checkedVisible === visible.length;
  const someChecked = checkedVisible > 0 && !allChecked;
  const index = visible.findIndex((r) => r.id === selectedId);
  const go = React.useCallback(
    (delta: number) => {
      const next = visible[index + delta];
      if (next) setSelectedId(next.id);
    },
    [visible, index],
  );

  // J / K move through the list (ignored while typing).
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey || t.closest("input, textarea, select, [contenteditable=true], [role=dialog]")) return;
      if (e.key === "j" || e.key === "ArrowDown") go(1);
      else if (e.key === "k" || e.key === "ArrowUp") go(-1);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  const onChanged = React.useCallback(
    (d: ApiRunResultDetail) => {
      setResults((rs) =>
        rs?.map((r) =>
          r.id === d.id
            ? { ...r, status: d.status, assignee: d.assignee, executedBy: d.executedBy, executedAt: d.executedAt, attachmentCount: d.attachmentCount, commentCount: d.commentCount }
            : r,
        ) ?? rs,
      );
      refreshRun();
    },
    [refreshRun],
  );
  const onMarked = React.useCallback(
    (status: ApiManualResult) => {
      if (!autoNext || status === "not_run") return;
      // next untested test after this one (in the visible list), else stay
      const after = visible.slice(index + 1).find((r) => r.status === "not_run");
      if (after) setSelectedId(after.id);
    },
    [autoNext, visible, index],
  );

  if (!projectId || error === "not-found")
    return (
      <PageContainer>
        <EmptyState icon={<ClipboardCheck />} title={t("Run not found")} description={t("It may have been deleted, or it belongs to a project you can't access.")} action={<Button asChild variant="secondary"><Link href="/executions">{t("Back to executions")}</Link></Button>} />
      </PageContainer>
    );
  if (error)
    return (
      <PageContainer>
        <EmptyState icon={<ClipboardCheck />} title={t("Couldn't load the run")} description={error} action={<Button variant="secondary" onClick={() => void load()}>{t("Try again")}</Button>} />
      </PageContainer>
    );
  if (!run || !results)
    return (
      <PageContainer wide>
        <Skeleton className="mb-4 h-16 w-full" />
        <div className="grid gap-4 lg:grid-cols-[380px_1fr]"><Skeleton className="h-[60vh]" /><Skeleton className="h-[60vh]" /></div>
      </PageContainer>
    );

  if (run.kind === "automated") {
    return <AutomatedRunDetail projectId={projectId} run={run} />;
  }

  const open = isOpen(run);
  const editable = open && canEdit && run.kind === "manual";
  const creator = userOf(run.createdBy);
  const countOf = (f: Filter) => (f === "all" ? results.length : results.filter((r) => r.status === f).length);

  const act = async (fn: () => Promise<unknown>, ok?: string) => {
    setActing(true);
    try {
      await fn();
      if (ok) toast.success(ok);
    } catch (e) {
      if (isApiError(e, "NOTHING_TO_RERUN")) toast.error(t("Nothing to rerun"), { description: t("No tests ended Failed, Blocked or Retest.") });
      else if (isApiError(e, "NOT_YOUR_RUN")) toast.error(t("Only the person who started the run or an admin can delete it"));
      else if (isApiError(e, "RUN_CLOSED")) toast.error(t("This run is already completed"));
      else toast.error(errorMessage(e));
    } finally {
      setActing(false);
    }
  };
  const complete = () =>
    act(async () => {
      if (run.untested > 0 && !(await confirmAction({ title: t("{n} test(s) still untested. Complete the run anyway?", { n: run.untested }), confirmLabel: t("Complete run"), tone: "default" }))) return;
      setRun(await runsApi.complete(projectId, run.id));
      toast.success(t("Run completed"));
    });
  const reopen = () => act(async () => setRun(await runsApi.reopen(projectId, run.id)), t("Run reopened"));
  const rerun = () =>
    act(async () => {
      const next = await runsApi.rerun(projectId, run.id);
      toast.success(t("Run #{n} created", { n: next.number }), { description: t("{n} failed / blocked / retest tests to run again", { n: next.total }) });
      router.push(`/executions/${next.id}?project=${projectId}`);
    });
  const remove = () =>
    act(async () => {
      if (!(await confirmDelete(t('run #{n} "{name}"', { n: run.number, name: run.name }), t("All its results, files and comments are deleted too. This cannot be undone.")))) return;
      await runsApi.remove(projectId, run.id);
      toast.success(t("Run deleted"));
      router.push(`/executions?project=${projectId}`);
    });
  const bulk = (body: { status?: ApiManualResult; assigneeId?: string | null }) =>
    act(async () => {
      const res = await runResultsApi.bulk(projectId, run.id, { ids: checked, ...body });
      setChecked([]);
      await load();
      toast.success(t("{n} test(s) updated", { n: res.updated }));
    });

  return (
    <PageContainer wide>
      {/* header */}
      <div className="mb-4">
        <Link href={`/executions?project=${projectId}`} className="mb-2 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-3.5" /> Executions
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-sm text-faint">#{run.number}</span>
              <h1 className="truncate text-xl font-semibold">{run.name}</h1>
              {open && run.kind === "manual" ? (
                <span className="inline-flex h-[22px] items-center gap-1 rounded-full bg-run/10 px-2 text-2xs font-medium text-run">{t("In progress")}</span>
              ) : (
                <RunStatusBadge status={RUN_STATUS_LABEL[run.status]} />
              )}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1"><Hand className="size-3" /> {t("Manual")}</span>
              <span>·</span>
              <EnvBadge env={ENV_LABEL[run.environment]} />
              {run.build && <><span>·</span><span className="font-mono">{run.build}</span></>}
              {creator && <><span>·</span><span className="inline-flex items-center gap-1"><Avatar name={creator.name} color={creator.color} size={16} />{creator.name}</span></>}
              <span>·</span>
              <span title={formatDateTime(run.startedAt ?? run.createdAt)}>{t("started {when}", { when: timeAgo(run.startedAt ?? run.createdAt) })}</span>
              {run.finishedAt && <><span>·</span><span>{t("took {time}", { time: formatMs(run.durationMs) })}</span></>}
              {run.rerunOfId && <><span>·</span><Link className="hover:underline" href={`/executions/${run.rerunOfId}?project=${projectId}`}>{t("rerun of an earlier run")}</Link></>}
            </div>
            {run.description && <p className="mt-2 max-w-3xl whitespace-pre-wrap wrap-anywhere text-sm text-muted-foreground">{run.description}</p>}
          </div>
          <div className="flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="secondary" disabled={exporting}>
                  {exporting ? <Loader2 className="animate-spin" /> : <Download />} {t("Export")}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={() => void exportAs("xlsx")}><FileSpreadsheet /> Excel (.xlsx)</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => void exportAs("pdf")}><FileText /> PDF (.pdf)</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button variant="outline" onClick={() => setActivityOpen(true)}><History /> {t("Activity")}</Button>
            {canEdit && (
              <Button variant="outline" disabled={sharing} onClick={() => void shareRun()}>
                {sharing ? <Loader2 className="animate-spin" /> : <Share2 />} {t("Share")}
              </Button>
            )}
          {run.kind === "manual" && canEdit && (
            <div className="flex items-center gap-2">
              {open ? (
                <Button onClick={() => void complete()} disabled={acting}>{acting ? <Loader2 className="animate-spin" /> : <CheckCheck />} {t("Complete run")}</Button>
              ) : (
                <Button variant="secondary" onClick={() => void reopen()} disabled={acting}><RotateCcw /> {t("Reopen")}</Button>
              )}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="secondary" size="icon" aria-label={t("More actions")}><MoreHorizontal /></Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onSelect={() => setEditOpen(true)}><Pencil /> {t("Edit details")}</DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => void rerun()}><RotateCcw /> {t("Rerun failed / blocked")}</DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => void remove()} className="text-fail focus:text-fail"><Trash2 /> {t("Delete run")}</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )}
          </div>
        </div>

        {/* progress */}
        <div className="mt-4 flex flex-col gap-4 rounded-xl border border-border bg-surface px-4 py-3 lg:flex-row lg:items-center">
          <div className="shrink-0 border-b border-border pb-3 lg:border-b-0 lg:border-r lg:pb-0 lg:pr-5">
            <RunDonutChart run={run} size={112} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
              <div className="flex min-w-[220px] flex-1 items-center gap-3">
                <Progress value={run.progress ?? 0} className="h-2" indicatorClassName={run.failed + run.blocked > 0 ? "bg-flaky" : "bg-pass"} />
                <span className="tabular whitespace-nowrap font-medium">{t("{n}% tested", { n: run.progress ?? 0 })}</span>
              </div>
              {([
                ["passed", run.passed, "text-pass"],
                ["failed", run.failed, "text-fail"],
                ["blocked", run.blocked, "text-flaky"],
                ["retest", run.retest, "text-run"],
                ["skipped", run.skipped, "text-muted-foreground"],
                ["not_run", run.untested, "text-faint"],
              ] as [ApiManualResult, number, string][]).map(([k, n, cls]) => (
                <button key={k} type="button" onClick={() => setFilter(filter === k ? "all" : k)} className={cn("tabular inline-flex items-center gap-1 rounded px-1 hover:bg-hover", filter === k && "bg-elevated")}>
                  <ResultIcon result={resultLabel(k)} />
                  <span className={cn("font-semibold", cls)}>{n}</span>
                  <span className="text-muted-foreground">{MANUAL_LABEL[k]}</span>
                </button>
              ))}
              <span className="tabular ml-auto text-faint">{t("{n} tests", { n: run.total })}</span>
            </div>
            {!open && <p className="mt-2 text-2xs text-faint">{canEdit ? t("This run is completed — results are read-only. Comments are still open; reopen the run to change results.") : t("This run is completed — results are read-only. Comments are still open.")}</p>}
          </div>
        </div>
      </div>

      {/* runner */}
      <ResizableSplit
        storageKey="manual-runner"
        breakpoint="lg"
        gap={12}
        className="min-h-[60vh]"
        panes={[
          { defaultWidth: 380, minWidth: 260, maxWidth: 620 },
          { minWidth: 360 },
        ]}
      >
        <aside className="flex min-h-0 flex-col rounded-xl border border-border bg-surface lg:max-h-[calc(100vh-180px)]">
          <div className="grid gap-2 border-b border-border p-3">
            <SearchInput value={q} onChange={setQ} placeholder={t("Search tests…")} />
            <div className="flex flex-wrap gap-1">
              {FILTERS.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  className={cn("rounded-full border px-2 py-0.5 text-2xs transition", filter === f ? "border-primary bg-primary/10 text-foreground" : "border-border text-muted-foreground hover:bg-hover")}
                >
                  {f === "all" ? t("All") : MANUAL_LABEL[f]} <span className="text-faint">{countOf(f)}</span>
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-2xs text-muted-foreground">
              {editable && (
                <label className="inline-flex cursor-pointer items-center gap-1.5" title={t("Select every test in the list below (with the current filter)")}>
                  <Checkbox
                    checked={allChecked ? true : someChecked ? "indeterminate" : false}
                    onCheckedChange={() => setChecked(allChecked ? checked.filter((id) => !visibleIds.has(id)) : [...new Set([...checked, ...visibleIds])])}
                    disabled={!visible.length}
                    aria-label={t("Select all tests in the list")}
                  />
                  {t("Select all")}
                </label>
              )}
              <label className="inline-flex cursor-pointer items-center gap-1.5"><Checkbox checked={mine} onCheckedChange={(v) => setMine(!!v)} /> {t("Assigned to me")} <span className="text-faint">{mineCount}</span></label>
              {editable && <label className="inline-flex cursor-pointer items-center gap-1.5" title={t("After marking a test, jump to the next untested one")}><Checkbox checked={autoNext} onCheckedChange={(v) => setAutoNext(!!v)} /> {t("Auto-advance")}</label>}
            </div>
          </div>

          {editable && checked.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 border-b border-border bg-elevated/40 px-3 py-2 text-xs">
              <span className="font-medium">{t("{n} selected", { n: checked.length })}</span>
              <Select onValueChange={(v) => void bulk({ status: v as ApiManualResult })}>
                <SelectTrigger className="h-7 w-32 text-xs"><SelectValue placeholder={t("Set status")} /></SelectTrigger>
                <SelectContent>
                  {[...MARKS, "not_run" as const].map((m) => <SelectItem key={m} value={m}>{MANUAL_LABEL[m]}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select onValueChange={(v) => void bulk({ assigneeId: v === "none" ? null : v })}>
                <SelectTrigger className="h-7 w-28 text-xs"><SelectValue placeholder={t("Assign")} /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">{t("Unassigned")}</SelectItem>
                  {members.filter((m) => m.role !== "viewer").map((m) => <SelectItem key={m.userId} value={m.userId}>{m.name}</SelectItem>)}
                </SelectContent>
              </Select>
              <Button size="xs" variant="ghost" onClick={() => setChecked([])}>{t("Clear")}</Button>
            </div>
          )}

          <ul className="min-h-0 flex-1 overflow-y-auto p-1.5" role="listbox" aria-label={t("Tests in this run")}>
            {visible.map((r) => {
              const a = userOf(r.assignee);
              const on = r.id === selectedId;
              return (
                <li key={r.id} role="option" aria-selected={on}>
                  <div
                    onClick={() => setSelectedId(r.id)}
                    className={cn("group flex cursor-pointer items-start gap-2 rounded-lg px-2 py-2 transition", on ? "bg-primary/10" : "hover:bg-hover")}
                  >
                    {editable && (
                      <span onClick={(e) => e.stopPropagation()} className="pt-0.5">
                        <Checkbox
                          checked={checked.includes(r.id)}
                          onCheckedChange={() => setChecked((xs) => (xs.includes(r.id) ? xs.filter((x) => x !== r.id) : [...xs, r.id]))}
                          aria-label={t("Select {name}", { name: r.title })}
                        />
                      </span>
                    )}
                    <ResultIcon result={resultLabel(r.status)} className="mt-0.5 size-4" />
                    <div className="min-w-0 flex-1">
                      <p className={cn("line-clamp-2 text-sm wrap-anywhere", on && "font-medium")}>{r.title}</p>
                      <p className="mt-0.5 flex items-center gap-1.5 truncate text-2xs text-faint">
                        {r.caseCode && <span className="font-mono">{r.caseCode}</span>}
                        {r.suiteName && <span className="truncate">{r.suiteName}</span>}
                        {r.customStatus && (
                          <span className="shrink-0 rounded-full bg-elevated px-2 py-0.5 text-2xs font-medium text-foreground">
                            {r.customStatus}
                          </span>
                        )}
                        {r.attachmentCount > 0 && <span>· 📎{r.attachmentCount}</span>}
                        {r.commentCount > 0 && <span>· 💬{r.commentCount}</span>}
                      </p>
                    </div>
                    {a ? <Avatar name={a.name} color={a.color} size={20} /> : <UserRound className="size-4 text-faint" aria-label={t("Unassigned")} />}
                  </div>
                </li>
              );
            })}
            {!visible.length && (
              <li className="grid gap-2 p-6 text-center text-xs text-muted-foreground">
                {mine && mineCount === 0 ? (
                  <>
                    <span>{t("No tests in this run are assigned to you yet.")}</span>
                    <span className="text-faint">
                      {editable
                        ? t("Assign them with Select all → Assign, or the Assignee field of a test.")
                        : t("Ask the run owner to assign tests to you.")}
                    </span>
                    <span>
                      <Button size="xs" variant="secondary" onClick={() => setMine(false)}>{t("Show all tests")}</Button>
                    </span>
                  </>
                ) : (
                  t("No tests match.")
                )}
              </li>
            )}
          </ul>
        </aside>

        <section className="min-h-0 overflow-hidden rounded-xl border border-border bg-surface lg:max-h-[calc(100vh-180px)] lg:overflow-y-auto">
          {selectedId ? (
            <ResultPanel
              key={selectedId}
              projectId={projectId}
              runId={run.id}
              resultId={selectedId}
              editable={editable}
              canComment={canEdit}
              isAdmin={isAdmin}
              meId={user?.id ?? ""}
              members={members}
              position={{ index: Math.max(0, index), total: visible.length }}
              onPrev={index > 0 ? () => go(-1) : undefined}
              onNext={index >= 0 && index < visible.length - 1 ? () => go(1) : undefined}
              onChanged={onChanged}
              onMarked={onMarked}
            />
          ) : (
            <EmptyState icon={<ClipboardCheck />} title={t("Pick a test")} description={t("Choose a test on the left to execute it.")} />
          )}
        </section>
      </ResizableSplit>

      <RunActivityDialog open={activityOpen} onOpenChange={setActivityOpen} projectId={projectId} runId={run.id} />
      <EditRunDialog open={editOpen} onOpenChange={setEditOpen} run={run} projectId={projectId} onSaved={setRun} />
    </PageContainer>
  );
}

function EditRunDialog({
  open,
  onOpenChange,
  run,
  projectId,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  run: ApiRun;
  projectId: string;
  onSaved: (r: ApiRun) => void;
}) {
  const [name, setName] = React.useState(run.name);
  const [build, setBuild] = React.useState(run.build ?? "");
  const [env, setEnv] = React.useState<ApiEnvironment>(run.environment);
  const [description, setDescription] = React.useState(run.description);
  const [saving, setSaving] = React.useState(false);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});

  React.useEffect(() => {
    if (!open) return;
    setName(run.name);
    setBuild(run.build ?? "");
    setEnv(run.environment);
    setDescription(run.description);
    setFieldErrors({});
  }, [open, run]);

  const save = async () => {
    setSaving(true);
    try {
      onSaved(await runsApi.update(projectId, run.id, { name: name.trim(), build: build.trim() || null, environment: env, description: description.trim() }));
      onOpenChange(false);
    } catch (e) {
      if (isApiError(e, "VALIDATION_FAILED")) setFieldErrors(e.fields);
      else toast.error(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("Edit run")}</DialogTitle>
          <DialogDescription>{t("Name, environment, build and notes of run #{n}.", { n: run.number })}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 p-5">
          <div className="grid gap-1.5">
            <Label htmlFor="edit-run-name">{t("Name")}</Label>
            <Input id="edit-run-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={200} />
            {fieldErrors.name && <p className="text-xs text-fail">{fieldErrors.name}</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label>{t("Environment")}</Label>
              <Select value={env} onValueChange={(v) => setEnv(v as ApiEnvironment)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(Object.keys(ENV_LABEL) as ApiEnvironment[]).map((e) => <SelectItem key={e} value={e}>{t(ENV_LABEL[e])}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="edit-run-build">{t("Build / version")}</Label>
              <Input id="edit-run-build" value={build} onChange={(e) => setBuild(e.target.value)} maxLength={100} />
            </div>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="edit-run-desc">{t("Notes")}</Label>
            <Textarea id="edit-run-desc" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} maxLength={5000} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>{t("Cancel")}</Button>
          <Button onClick={() => void save()} disabled={saving || name.trim().length < 3}>{saving && <Loader2 className="animate-spin" />} {t("Save")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
