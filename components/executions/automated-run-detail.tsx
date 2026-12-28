"use client";
import { confirmDelete } from "@/lib/confirm";
import * as React from "react";
import { ReportBug } from "@/components/bugs/report-bug";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ChevronDown,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  GitBranch,
  GitCommit,
  Globe,
  Image as ImageIcon,
  ListChecks,
  ListTree,
  Loader2,
  Maximize2,
  MoreHorizontal,
  Paperclip,
  ShieldAlert,
  Sparkles,
  Terminal,
  Trash2,
  Zap,
} from "lucide-react";
import { PageContainer } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/controls";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState, Panel, SearchInput } from "@/components/shared/primitives";
import { PaginationBar } from "@/components/shared/pagination";
import { EnvBadge, ResultIcon, RunStatusBadge } from "@/components/shared/status";
import { errorMessage, isApiError } from "@/lib/api/client";
import {
  type ApiAttachment,
  type ApiRun,
  type ApiRunResult,
  type ApiRunResultDetail,
  runResultsApi,
  runsApi,
} from "@/lib/api/executions.api";
import { failureAnalysisApi } from "@/lib/api/failure-analysis.api";
import { RunFailureGroups, runAnalysisHref } from "@/components/failure-analysis/run-failure-groups";
import type { ApiTestResult } from "@/lib/api/test-management.api";
import { formatCiSource, formatMs, formatRunTitle, resultLabel, RUN_STATUS_LABEL } from "@/lib/executions/labels";
import { formatDateTime, t } from "@/lib/i18n";
import { ENV_LABEL } from "@/lib/projects/use-workspace-projects";
import { atLeast, useSession } from "@/lib/session";
import { cn, formatDuration } from "@/lib/utils";
import { RunFact, RunHeader, RunSummary } from "./run-summary";
import { useProjectRole } from "@/lib/projects/use-project-role";

type Filter = "all" | "failed" | "flaky" | "passed" | "skipped" | "quarantined";


const ANSI_RE = /\u001b\[[0-9;]*m/g;
const cleanText = (s: string) => s.replace(ANSI_RE, "");
const isImageAttachment = (att: Pick<ApiAttachment, "kind" | "contentType" | "name">) =>
  att.kind === "screenshot" ||
  att.contentType.startsWith("image/") ||
  /\.(png|jpe?g|gif|webp)$/i.test(att.name);

export function AutomatedRunDetail({
  projectId,
  run,
}: {
  projectId: string;
  run: ApiRun;
}) {
  const router = useRouter();
  const { workspace } = useSession();
  const role = useProjectRole(projectId);
  const isAdmin = atLeast(role, "admin");
  const [analyzingFailures, setAnalyzingFailures] = React.useState(false);
  // root causes found in this run so far; 0 = never analyzed
  const [groupCount, setGroupCount] = React.useState(run.failureClusters ?? 0);
  const [groupsVersion, setGroupsVersion] = React.useState(0);
  const analyzed = groupCount > 0;
  // groups the AI has not explained yet (grouping happens by itself when CI finishes)
  const [unexplained, setUnexplained] = React.useState(0);
  const [filter, setFilter] = React.useState<Filter>("all");
  const [tab, setTab] = React.useState("results");
  const [q, setQ] = React.useState("");
  const [query, setQuery] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(25);
  const [results, setResults] = React.useState<ApiRunResult[] | null>(null);
  const [total, setTotal] = React.useState(run.total);
  const [expanded, setExpanded] = React.useState<string | null>(null);
  const [details, setDetails] = React.useState<Record<string, ApiRunResultDetail>>({});
  const [loadingId, setLoadingId] = React.useState<string | null>(null);
  const [exporting, setExporting] = React.useState(false);
  const [logQ, setLogQ] = React.useState("");
  const [loadingLogs, setLoadingLogs] = React.useState(false);
  const [lightbox, setLightbox] = React.useState<{ url: string; title: string } | null>(null);

  React.useEffect(() => {
    const tmr = setTimeout(() => setQuery(q.trim()), 250);
    return () => clearTimeout(tmr);
  }, [q]);

  React.useEffect(() => setPage(1), [filter, query, pageSize]);

  React.useEffect(() => {
    let active = true;
    setResults(null);
    runResultsApi
      .listPage(projectId, run.id, {
        status: filter === "all" || filter === "quarantined" ? undefined : filter,
        // the other counts leave quarantined tests out, so their lists do too
        quarantined: filter === "all" ? undefined : filter === "quarantined",
        q: query || undefined,
        page,
        pageSize,
      })
      .then((res) => {
        if (!active) return;
        setResults(res.data);
        setTotal(res.meta.total);
        setExpanded((cur) => (cur && res.data.some((r) => r.id === cur) ? cur : null));
      })
      .catch((e) => {
        if (active) {
          setResults([]);
          toast.error(errorMessage(e));
        }
      });
    return () => {
      active = false;
    };
  }, [projectId, run.id, filter, query, page, pageSize]);

  const loadDetail = React.useCallback(
    async (resultId: string) => {
      if (details[resultId]) return details[resultId];
      setLoadingId(resultId);
      try {
        const d = await runResultsApi.get(projectId, run.id, resultId);
        setDetails((prev) => ({ ...prev, [resultId]: d }));
        return d;
      } catch (e) {
        toast.error(errorMessage(e));
        return null;
      } finally {
        setLoadingId((cur) => (cur === resultId ? null : cur));
      }
    },
    [details, projectId, run.id],
  );

  React.useEffect(() => {
    if (expanded && !details[expanded]) {
      void loadDetail(expanded);
    }
  }, [expanded, details, loadDetail]);

  const loadPageDetails = React.useCallback(async () => {
    if (!results?.length || loadingLogs) return;
    const missing = results.filter((r) => !details[r.id]);
    if (!missing.length) return;
    setLoadingLogs(true);
    try {
      const fetched = await Promise.all(
        missing.map((r) => runResultsApi.get(projectId, run.id, r.id).catch(() => null)),
      );
      setDetails((prev) => {
        const next = { ...prev };
        for (const d of fetched) {
          if (d) next[d.id] = d;
        }
        return next;
      });
    } finally {
      setLoadingLogs(false);
    }
  }, [details, loadingLogs, projectId, results, run.id]);

  const countOf = (f: Filter) => {
    if (f === "all") return run.total;
    if (f === "failed") return run.failed;
    if (f === "flaky") return run.flaky;
    if (f === "passed") return run.passed;
    if (f === "quarantined") return run.quarantined;
    return run.skipped;
  };

  const exportAs = async (kind: "xlsx" | "pdf") => {
    setExporting(true);
    try {
      if (kind === "xlsx") await runsApi.downloadXlsx(projectId, run.id);
      else await (await import("@/lib/executions/run-pdf")).downloadRunPdf(projectId, run.id);
    } catch (e) {
      toast.error(t("Couldn't export the run"), { description: errorMessage(e) });
    } finally {
      setExporting(false);
    }
  };

  const analyze = async () => {
    setAnalyzingFailures(true);
    try {
      // with groups still unexplained, explain those; otherwise ask the AI again for all of them
      const res = await failureAnalysisApi.analyzeRun(projectId, run.id, analyzed && unexplained === 0);
      toast.success(t("Analyzed {0} failure cluster(s)", { 0: String(res.analyzedCount) }), {
        description: res.pending ? t("{0} more wait for the AI: press the button again.", { 0: String(res.pending) }) : undefined,
      });
      setGroupCount(Math.max(res.clusteredCount, 1));
      setGroupsVersion((v) => v + 1);
      if (!analyzed) router.push(runAnalysisHref(projectId, run.id));
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setAnalyzingFailures(false);
    }
  };

  const remove = async () => {
    if (!(await confirmDelete(t('run #{n} "{name}"', { n: run.number, name: run.name })))) return;
    try {
      await runsApi.remove(projectId, run.id);
      toast.success(t("Run deleted"));
      router.push(`/executions?project=${projectId}&kind=automated`);
    } catch (e) {
      if (isApiError(e, "NOT_YOUR_RUN")) toast.error(t("Only an admin can delete this run"));
      else toast.error(errorMessage(e));
    }
  };

  const allAttachments = React.useMemo(() => {
    const list: Array<{ result: ApiRunResult; att: ApiAttachment }> = [];
    for (const r of results ?? []) {
      const d = details[r.id];
      if (!d) continue;
      for (const att of d.attachments) list.push({ result: r, att });
    }
    return list;
  }, [details, results]);

  const logEntries = React.useMemo(() => {
    const needle = logQ.trim().toLowerCase();
    const out: Array<{ id: string; title: string; browser: string | null; status: ApiTestResult; text: string }> = [];
    for (const r of results ?? []) {
      const d = details[r.id];
      if (!d) continue;
      const chunks = cleanText([d.errorMessage, d.stackTrace, d.stdout].filter(Boolean).join("\n\n"));
      if (!chunks) continue;
      if (needle && !chunks.toLowerCase().includes(needle) && !r.title.toLowerCase().includes(needle)) continue;
      out.push({ id: r.id, title: r.title, browser: r.browser, status: r.status, text: chunks });
    }
    return out;
  }, [details, logQ, results]);

  return (
    <PageContainer wide>
      <RunHeader
        back={{ href: `/executions?project=${projectId}&kind=automated`, label: t("Test Executions") }}
        number={run.number}
        title={formatRunTitle(run)}
        badge={<RunStatusBadge status={RUN_STATUS_LABEL[run.status]} />}
        meta={
          <>
            <EnvBadge env={ENV_LABEL[run.environment]} />
            <RunFact icon={<Zap />}>{formatCiSource(run.ciProvider, run.trigger)}</RunFact>
            {run.branch && <RunFact mono icon={<GitBranch />}>{run.branch}</RunFact>}
            {run.commitSha && <RunFact mono icon={<GitCommit />} title={run.commitSha}>{run.commitSha.slice(0, 7)}</RunFact>}
            {run.browsers.length > 0 && <RunFact icon={<Globe />}>{run.browsers.join(", ")}</RunFact>}
            <RunFact icon={<Clock />}>{formatDateTime(run.startedAt ?? run.createdAt)}</RunFact>
            {run.ciUrl && (
              <a href={run.ciUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-primary hover:underline dark:text-ring">
                {t("CI pipeline")} <ExternalLink />
              </a>
            )}
            {run.reportUrl && (
              <a href={run.reportUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-primary hover:underline dark:text-ring">
                {t("Allure report")} <ExternalLink />
              </a>
            )}
          </>
        }
        actions={
          <>
            {run.failed > 0 && analyzed && (
              <Button asChild variant={unexplained > 0 ? "secondary" : "ai"}>
                <Link href={runAnalysisHref(projectId, run.id)}>
                  <Sparkles /> {t("View analysis")}
                </Link>
              </Button>
            )}
            {run.failed > 0 && (
              <Button variant={analyzed && unexplained === 0 ? "secondary" : "ai"} disabled={analyzingFailures} onClick={() => void analyze()}>
                <Sparkles className={cn(analyzingFailures && "animate-pulse")} />
                {analyzingFailures
                  ? t("Analyzing…")
                  : !analyzed
                    ? t("Analyze failures")
                    : unexplained > 0
                      ? t("Explain {0} with AI", { 0: String(unexplained) })
                      : t("Re-analyze")}
              </Button>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="secondary" size="icon" disabled={exporting} aria-label={t("More actions")}>
                  {exporting ? <Loader2 className="animate-spin" /> : <MoreHorizontal />}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuItem onSelect={() => void exportAs("xlsx")}>
                  <FileSpreadsheet /> {t("Export Excel (.xlsx)")}
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => void exportAs("pdf")}>
                  <FileText /> {t("Export PDF")}
                </DropdownMenuItem>
                {isAdmin && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem variant="destructive" onSelect={() => void remove()}>
                      <Trash2 /> {t("Delete run")}
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        }
      />

      <RunSummary
        run={run}
        keys={["passed", "failed", "flaky", "skipped"]}
        active={tab === "results" ? filter : ""}
        onPick={(k) => {
          setTab("results");
          setFilter((cur) => (cur === k ? "all" : (k as Filter)));
        }}
        facts={[
          { label: t("Tests"), value: run.total },
          { label: t("Duration"), value: run.durationMs != null ? formatDuration(Math.round(run.durationMs / 1000)) : "—" },
        ]}
        note={run.quarantined ? (run.quarantined === 1 ? t("1 test in quarantine ran too. It is not counted in these numbers.") : t("{n} tests in quarantine ran too. They are not counted in these numbers.", { n: run.quarantined })) : undefined}
      />
      {analyzed && (
        <RunFailureGroups
          projectId={projectId}
          runId={run.id}
          version={groupsVersion}
          onLoaded={(g) => setUnexplained(g.filter((x) => !x.aiJobId).length)}
        />
      )}

      <Tabs
        value={tab}
        onValueChange={(v) => {
          setTab(v);
          if (v === "logs" || v === "artifacts") void loadPageDetails();
        }}
      >
        <TabsList className="mb-4">
          <TabsTrigger value="results">
            <ListTree /> {t("Test results")}
          </TabsTrigger>
          <TabsTrigger value="logs">
            <Terminal /> {t("Logs & errors")}
          </TabsTrigger>
          <TabsTrigger value="artifacts">
            <ImageIcon /> {t("Artifacts")}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="results">
          <div className="rounded-xl border border-border bg-surface">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border p-2">
              <div className="flex flex-wrap items-center gap-1">
                {(["all", "failed", "flaky", "passed", "skipped", ...(run.quarantined ? (["quarantined"] as const) : [])] as const).map((s) => (
                  <button
                    key={s}
                    onClick={() => setFilter(s)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[0.8125rem] transition-colors",
                      filter === s ? "bg-elevated font-medium text-foreground" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {s === "all" ? t("All") : s === "quarantined" ? t("Quarantined") : t(resultLabel(s))} <span className="tabular text-faint">{countOf(s)}</span>
                  </button>
                ))}
              </div>
              <SearchInput value={q} onChange={setQ} placeholder={t("Search tests, files, browsers…")} className="max-sm:w-full sm:w-72" />
            </div>

            {results === null ? (
              <div className="space-y-2 p-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-10 w-full" />
                ))}
              </div>
            ) : results.length === 0 ? (
              filter === "all" && !q.trim() ? (
                <EmptyState icon={<ListTree />} title={t("No test results")} description={t("The CI run sent no test results to Veriqa.")} />
              ) : (
                <EmptyState icon={<ListTree />} title={t("No matching tests")} description={t("Try another filter or search query.")} />
              )
            ) : (
              results.map((r) => {
                const open = expanded === r.id;
                const d = details[r.id];
                const images = d ? d.attachments.filter(isImageAttachment) : [];
                const files = d ? d.attachments.filter((a) => !isImageAttachment(a)) : [];
                return (
                  <div key={r.id} className="border-b border-border last:border-0">
                    <button
                      onClick={() => setExpanded(open ? null : r.id)}
                      className={cn(
                        "flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm transition hover:bg-hover",
                        open && "bg-hover/40",
                      )}
                    >
                      {open ? <ChevronDown className="size-3.5 text-faint" /> : <ChevronRight className="size-3.5 text-faint" />}
                      <ResultIcon result={resultLabel(r.status)} />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className="min-w-0 truncate">{r.title}</span>
                          {r.quarantined && (
                            <span
                              title={t("This test is in quarantine: its result is saved but not counted in the run.")}
                              className="inline-flex h-5 shrink-0 items-center gap-1 rounded-tag bg-flaky/10 px-2 text-2xs font-medium text-flaky"
                            >
                              <ShieldAlert className="size-3" aria-hidden /> {t("Quarantined")}
                            </span>
                          )}
                        </span>
                        <span className="block truncate font-mono text-2xs text-faint">
                          {[r.filePath, r.caseCode].filter(Boolean).join(" · ") || "—"}
                        </span>
                      </span>
                      {r.browser && <span className="hidden text-xs text-muted-foreground sm:inline">{r.browser}</span>}
                      {r.stepCount > 0 && (
                        <span className="hidden items-center gap-1 text-2xs text-muted-foreground sm:inline-flex">
                          <ListChecks className="size-3" /> {r.stepCount}
                        </span>
                      )}
                      {r.attachmentCount > 0 && (
                        <span className="inline-flex items-center gap-1 text-2xs text-muted-foreground">
                          <Paperclip className="size-3" /> {r.attachmentCount}
                        </span>
                      )}
                      <span className="tabular w-16 text-right font-mono text-xs text-muted-foreground">
                        {formatMs(r.durationMs)}
                      </span>
                    </button>

                    {open && (
                      <div className="border-t border-border bg-elevated/20 p-4">
                        {loadingId === r.id && !d ? (
                          <div className="text-xs text-muted-foreground">{t("Loading details…")}</div>
                        ) : d ? (
                          <div className={cn("grid gap-4", images.length > 0 && "lg:grid-cols-[1fr_17.5rem]")}>
                            <div className="min-w-0 space-y-3">
                              <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                                {d.filePath && (
                                  <span className="font-mono">
                                    {d.filePath}
                                    {d.line != null ? `:${d.line}` : ""}
                                  </span>
                                )}
                                {d.retries > 0 && (
                                  <span className="rounded bg-flaky/10 px-1.5 py-0.5 text-flaky">
                                    {d.retries === 1 ? t("1 retry") : t("{0} retries", { 0: d.retries })}
                                  </span>
                                )}
                                {d.testCaseId && (
                                  <Link
                                    href={`/test-cases?project=${projectId}&open=${d.testCaseId}`}
                                    className="text-primary hover:underline"
                                  >
                                    {t("View linked test case")} ({d.caseCode})
                                  </Link>
                                )}
                                {(d.status === "failed" || d.status === "blocked" || d.status === "flaky") && (
                                  <ReportBug projectId={projectId} source={{ resultId: d.id }} defaultTitle={[d.caseCode, d.title].filter(Boolean).join(" ").slice(0, 300)} />
                                )}
                              </div>

                              {d.steps.length > 0 && (
                                <div className="overflow-hidden rounded-md border border-border bg-surface">
                                  <div className="flex items-center gap-1.5 border-b border-border bg-elevated/40 px-3 py-1.5 text-2xs font-medium text-muted-foreground">
                                    <ListChecks className="size-3.5" /> {t("Steps")} ({d.steps.length})
                                  </div>
                                  <div className="divide-y divide-border">
                                    {d.steps.map((s) => (
                                      <div
                                        key={s.id}
                                        className={cn(
                                          "px-3 py-2 text-xs",
                                          s.status === "failed" && "bg-fail/5",
                                        )}
                                      >
                                        <div className="flex items-start gap-2">
                                          <ResultIcon result={resultLabel(s.status)} className="mt-0.5 size-3.5 shrink-0" />
                                          <span className="font-mono text-2xs text-faint">{s.position}.</span>
                                          <span className={cn("min-w-0 flex-1 font-mono", s.status === "failed" && "font-medium text-fail")}>
                                            {s.action}
                                          </span>
                                        </div>
                                        {s.actual && (
                                          <pre className="mt-1.5 whitespace-pre-wrap rounded bg-fail/5 p-2 pl-6 font-mono text-2xs leading-4 text-fail">
                                            {cleanText(s.actual)}
                                          </pre>
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {d.errorMessage && (
                                <div className="rounded-md border border-fail/30 bg-fail/5 p-3">
                                  <div className="mb-1 text-2xs font-medium text-fail">{t("Error message")}</div>
                                  <pre className="whitespace-pre-wrap font-mono text-xs leading-5 text-foreground">
                                    {cleanText(d.errorMessage)}
                                  </pre>
                                </div>
                              )}

                              {d.stackTrace && (
                                <div className="rounded-md border border-border bg-surface p-3">
                                  <div className="mb-1 text-2xs font-medium text-muted-foreground">{t("Stack trace")}</div>
                                  <pre className="max-h-60 overflow-auto whitespace-pre-wrap font-mono text-xs leading-5 text-muted-foreground">
                                    {cleanText(d.stackTrace)}
                                  </pre>
                                </div>
                              )}

                              {d.stdout && (
                                <div className="rounded-md border border-border bg-code p-3">
                                  <div className="mb-1 text-2xs font-medium text-muted-foreground">{t("Output")}</div>
                                  <pre className="max-h-60 overflow-auto whitespace-pre-wrap font-mono text-xs leading-5">
                                    {cleanText(d.stdout)}
                                  </pre>
                                </div>
                              )}

                              {files.length > 0 && (
                                <div className="flex flex-wrap gap-2">
                                  {files.map((att) => {
                                    const url = runResultsApi.fileUrl(projectId, run.id, r.id, att.id);
                                    return (
                                      <a
                                        key={att.id}
                                        href={url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-1.5 text-xs hover:bg-hover"
                                      >
                                        <Download className="size-3.5" />
                                        <span className="font-mono">{att.name}</span>
                                        <span className="text-faint">({att.kind})</span>
                                      </a>
                                    );
                                  })}
                                </div>
                              )}

                              {!d.steps.length && !d.errorMessage && !d.stackTrace && !d.stdout && !d.attachments.length && (
                                <div className="text-xs text-muted-foreground">
                                  {t("Nothing was recorded for this test. Turn on screenshots in playwright.config.ts or use test.step() to see steps and pictures here.")}
                                </div>
                              )}
                            </div>

                            {images.length > 0 && (
                              <div className="space-y-2">
                                <div className="text-xs font-medium text-muted-foreground">
                                  {t("Screenshots")} ({images.length})
                                </div>
                                {images.map((att) => {
                                  const url = runResultsApi.fileUrl(projectId, run.id, r.id, att.id);
                                  return (
                                    <button
                                      key={att.id}
                                      onClick={() => setLightbox({ url, title: `${r.title} · ${att.name}` })}
                                      className="group relative block w-full overflow-hidden rounded-lg border border-border bg-surface text-left"
                                    >
                                      <img src={url} alt={att.name} className="h-44 w-full object-cover" />
                                      <span className="absolute inset-0 flex items-center justify-center bg-black/0 text-white opacity-0 transition group-hover:bg-black/40 group-hover:opacity-100">
                                        <Maximize2 className="size-5" />
                                      </span>
                                      <div className="truncate border-t border-border bg-surface px-2.5 py-1.5 font-mono text-2xs text-muted-foreground">
                                        {att.name}
                                      </div>
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        ) : null}
                      </div>
                    )}
                  </div>
                );
              })
            )}

            <PaginationBar
              page={page}
              pageSize={pageSize}
              total={total}
              onPageChange={setPage}
              onPageSizeChange={(n) => {
                setPageSize(n);
                setPage(1);
              }}
            />
          </div>
        </TabsContent>

        <TabsContent value="logs">
          <Panel
            title={t("Test logs & errors (current page)")}
            description={loadingLogs ? t("Loading test output…") : t("{0} test(s) with output", { 0: String(logEntries.length) })}
            bodyClassName="p-4"
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <SearchInput value={logQ} onChange={setLogQ} placeholder={t("Filter logs…")} className="max-sm:w-full sm:w-72" />
            </div>
            {logEntries.length === 0 ? (
              <div className="py-8 text-center text-sm text-muted-foreground">
                {loadingLogs ? t("Loading logs…") : t("No stdout or error output recorded on this page.")}
              </div>
            ) : (
              <div className="space-y-3">
                {logEntries.map((entry) => (
                  <div key={entry.id} className="rounded-md border border-border bg-code p-3">
                    <div className="mb-1.5 flex items-center gap-2 text-xs font-medium">
                      <ResultIcon result={resultLabel(entry.status)} className="size-3.5" />
                      <span>{entry.title}</span>
                      {entry.browser && <span className="font-mono text-2xs text-faint">[{entry.browser}]</span>}
                    </div>
                    <pre className="max-h-64 overflow-auto whitespace-pre-wrap font-mono text-xs leading-5 text-muted-foreground">
                      {entry.text}
                    </pre>
                  </div>
                ))}
              </div>
            )}
          </Panel>
        </TabsContent>

        <TabsContent value="artifacts">
          <Panel
            title={t("Uploaded artifacts (current page)")}
            description={loadingLogs ? t("Loading artifacts…") : t("{0} attachment(s)", { 0: String(allAttachments.length) })}
            bodyClassName="p-4"
          >
            {allAttachments.length === 0 ? (
              <div className="py-8 text-center text-sm text-muted-foreground">
                {loadingLogs ? t("Loading artifacts…") : t("No screenshots, traces, or videos on this page.")}
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {allAttachments.map(({ result, att }) => {
                  const url = runResultsApi.fileUrl(projectId, run.id, result.id, att.id);
                  return (
                    <div key={att.id} className="overflow-hidden rounded-lg border border-border bg-surface">
                      {isImageAttachment(att) ? (
                        <button
                          onClick={() => setLightbox({ url, title: `${result.title} · ${att.name}` })}
                          className="block w-full"
                        >
                          <img src={url} alt={att.name} className="h-40 w-full object-cover" />
                        </button>
                      ) : (
                        <div className="flex h-24 items-center justify-center bg-elevated/40 text-xs font-mono text-muted-foreground">
                          {att.kind.toUpperCase()}
                        </div>
                      )}
                      <div className="flex items-center justify-between gap-2 p-2.5 text-xs">
                        <div className="min-w-0">
                          <div className="truncate font-medium">{att.name}</div>
                          <div className="truncate text-2xs text-faint">{result.title}</div>
                        </div>
                        <a
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                          className="shrink-0 rounded p-1 text-muted-foreground hover:bg-hover hover:text-foreground"
                          aria-label={t("Download {0}", { 0: String(att.name) })}
                        >
                          <Download className="size-3.5" />
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Panel>
        </TabsContent>
      </Tabs>

      <Dialog open={!!lightbox} onOpenChange={(v) => !v && setLightbox(null)}>
        <DialogContent className="max-w-3xl p-4">
          <DialogTitle className="mb-3 pr-8 text-sm">{lightbox?.title}</DialogTitle>
          {lightbox && <img src={lightbox.url} alt={lightbox.title} className="max-h-[75vh] w-full rounded object-contain" />}
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}
