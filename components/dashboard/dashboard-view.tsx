"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRealtime } from "@/lib/realtime";
import {
  ArrowRight,
  CheckCircle2,
  FlaskConical,
  FolderKanban,
  ListChecks,
  Loader2,
  Play,
  PlayCircle,
  Sparkles,
  Upload,
  XCircle,
  AlertTriangle,
  GitBranch,
  ChevronRight,
  Zap,
} from "lucide-react";
import { PageContainer } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Progress, Skeleton } from "@/components/ui/controls";
import { Tooltip } from "@/components/ui/tooltip";
import { PageHeader, Panel, ResultMeter, Th } from "@/components/shared/primitives";
import { EnvBadge, RunStatusBadge } from "@/components/shared/status";
import { RunSuiteDialog } from "@/components/shared/run-dialog";
import { analyticsApi, type AnalyticsOverview } from "@/lib/api/analytics.api";
import { AttentionPanels } from "./attention-panels";
import { formatRunTitle, RUN_STATUS_LABEL } from "@/lib/executions/labels";
import { ENV_LABEL, useWorkspaceProjects } from "@/lib/projects/use-workspace-projects";
import { useTestProject } from "@/lib/test-cases/use-test-project";
import { atLeast, useSession } from "@/lib/session";
import { getLocale, t, timeAgo } from "@/lib/i18n";
import { cn, formatDuration } from "@/lib/utils";
import { StatTile } from "./stat-tile";
import { DistributionChart, ExecutionTrendChart } from "./charts";
import { useUI } from "@/components/layout/ui-store";

/** Thirty days as ten points: the small line shows the direction, not every weekend. */
function bucketed(values: number[] | undefined, how: "sum" | "average") {
  if (!values || values.length <= 12) return values;
  const size = values.length / 10;
  return Array.from({ length: 10 }, (_, i) => {
    const part = values.slice(Math.round(i * size), Math.round((i + 1) * size));
    const sum = part.reduce((a, v) => a + v, 0);
    return how === "sum" ? sum : sum / (part.length || 1);
  });
}

function LiveRun({ run }: { run: AnalyticsOverview["liveRuns"][number] }) {
  const pct = run.progress ?? 0;
  return (
    <Link
      href={`/executions/${run.id}?project=${run.projectId}`}
      className="group flex flex-col gap-3 rounded-xl border border-border bg-surface px-4 py-3 transition-colors hover:border-border-strong sm:flex-row sm:items-center"
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <Loader2 className="size-4 shrink-0 animate-spin text-run" />
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[0.8125rem] leading-5">
            <span className="truncate font-medium">{formatRunTitle(run)}</span>
            <span className="font-mono text-xs text-faint">#{run.number}</span>
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span>{run.projectKey}</span>
            {run.branch && (
              <>
                <span className="text-faint">·</span>
                <span className="inline-flex items-center gap-1"><GitBranch className="size-3" /> {run.branch}</span>
              </>
            )}
            {run.commitSha && (
              <>
                <span className="text-faint">·</span>
                <span className="font-mono">{run.commitSha.slice(0, 7)}</span>
              </>
            )}
            <span className="text-faint">·</span>
            <span>{timeAgo(run.startedAt ?? run.createdAt)}</span>
          </div>
        </div>
      </div>
      <div className="flex items-center gap-4 sm:w-[21.25rem]">
        <div className="flex-1">
          <div className="mb-1.5 flex justify-between text-xs">
            <span className="tabular text-muted-foreground">
              <span className="text-pass">{run.passed}</span>{" "}{t("passed ·")}{" "}<span className="text-fail">{run.failed}</span>{" "}{t("failed")}
            </span>
            <span className="tabular font-medium">{pct}%</span>
          </div>
          <Progress value={pct} indicatorClassName="bg-run" />
        </div>
        <ChevronRight className="size-4 text-faint transition group-hover:translate-x-0.5 group-hover:text-foreground" />
      </div>
    </Link>
  );
}

export function DashboardView() {
  const router = useRouter();
  const { openAssistant } = useUI();
  const [runOpen, setRunOpen] = React.useState(false);
  const { user, workspace } = useSession();
  const canEdit = atLeast(workspace?.role, "member");
  const canManageProjects = atLeast(workspace?.role, "admin");
  const { projects, loading: projectsLoading } = useWorkspaceProjects();
  const { project: activeProject } = useTestProject();
  const [overview, setOverview] = React.useState<AnalyticsOverview | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [dismissed, setDismissed] = React.useState<Set<string>>(new Set());
  const [version, setVersion] = React.useState(0);

  useRealtime(["projects", "test_cases", "executions", "bugs", "requirements"], () => {
    setVersion((v) => v + 1);
  });

  React.useEffect(() => {
    if (!workspace) return;
    let active = true;
    setLoading(true);
    analyticsApi
      .overview(workspace.id, { projectId: activeProject?.id, days: 30 })
      .then((res) => {
        if (active) setOverview(res);
      })
      .catch(() => {
        if (active) setOverview(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [workspace, activeProject?.id, version]);

  const recent = React.useMemo(
    () => [...(projects ?? [])].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 4),
    [projects],
  );

  const projStats = React.useMemo(() => {
    const map = new Map<string, AnalyticsOverview["projects"][number]>();
    for (const p of overview?.projects ?? []) map.set(p.id, p);
    return map;
  }, [overview]);

  const insights = React.useMemo(() => {
    const list: Array<{ id: string; tone: "fail" | "flaky" | "ai"; title: string; body: string; cta: string; href: string }> = [];
    if (overview) {
      if (overview.distribution.failed > 0) {
        list.push({
          id: "failed",
          tone: "fail",
          title: t("{n} failed test results in last 30 days", { n: overview.distribution.failed }),
          body: t("{n} run(s) finished with failures. Review stack traces and screenshots in Executions.", { n: overview.summary.failedRuns }),
          cta: t("Inspect runs"),
          href: "/executions",
        });
      }
      if (overview.distribution.flaky > 0) {
        list.push({
          id: "flaky",
          tone: "flaky",
          title: t("{n} flaky executions detected ({rate}%)", { n: overview.distribution.flaky, rate: overview.summary.flakyRate }),
          body: t("Tests passed only on retry. Check timing or environment stability."),
          cta: t("View analytics"),
          href: "/analytics",
        });
      }
      if (overview.summary.totalCases > 0 && overview.summary.automationRate < 50) {
        list.push({
          id: "auto",
          tone: "ai",
          title: t("Automation coverage at {rate}%", { rate: overview.summary.automationRate }),
          body: t("{manual} of {total} cases are still manual. Connect Playwright CI to track automated runs.", {
            manual: overview.summary.manualCases,
            total: overview.summary.totalCases,
          }),
          cta: t("API settings"),
          href: "/settings?tab=api",
        });
      }
    }
    return list.filter((i) => !dismissed.has(i.id));
  }, [overview, dismissed]);

  const now = new Date();
  const hour = now.getHours();
  const greeting = t(hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening");
  const today = now.toLocaleDateString(getLocale() === "vi" ? "vi-VN" : "en-US", { weekday: "long", month: "long", day: "numeric" });
  const firstName = user?.name.split(/\s+/)[0] ?? "";

  const quick = [
    { label: t("New project"), desc: canManageProjects ? t("Set up environments") : t("Only admins and owners can create projects."), icon: FolderKanban, onClick: () => router.push("/projects?new=1"), disabled: !canManageProjects },
    { label: t("Upload requirement"), desc: "PDF, DOCX, TXT, MD", icon: Upload, onClick: () => router.push("/requirements?upload=1"), disabled: false },
    { label: t("Generate tests"), desc: t("From any requirement"), icon: Sparkles, onClick: () => router.push("/test-generator"), ai: true, disabled: false },
    { label: t("Run test suite"), desc: t("Smoke or regression"), icon: Play, onClick: () => setRunOpen(true), disabled: false },
  ].filter((q) => canEdit || q.label === t("Generate tests"));

  const sum = overview?.summary;

  const charts = (
    <div className="mb-4 grid gap-4 lg:grid-cols-3">
      <ExecutionTrendChart trends={overview?.trends} className="lg:col-span-2" />
      <DistributionChart distribution={overview?.distribution} projectName={activeProject?.name} />
    </div>
  );

  return (
    <PageContainer>
      <PageHeader
        title={
          <span suppressHydrationWarning>
            {greeting}
            {firstName && `, ${firstName}`}
          </span>
        }
        description={
          <span suppressHydrationWarning>
            {today}
            {" · "}
            {sum && sum.totalRuns > 0
              ? t(sum.totalRuns === 1 ? "{n} test run in the last 30 days · pass rate {rate}%." : "{n} test runs in the last 30 days · pass rate {rate}%.", { n: sum.totalRuns, rate: sum.passRate ?? "—" })
              : t("Create a project, upload requirements, or connect Playwright CI to start tracking quality.")}
          </span>
        }
        actions={
          <>
            <Button variant="secondary" onClick={() => openAssistant("Summarize this week's quality")}>
              <Sparkles className="text-ai" />{" "}{t("Weekly summary")}
            </Button>
            {canEdit && (
              <Button onClick={() => setRunOpen(true)}>
                <Play />{" "}{t("Run tests")}
              </Button>
            )}
          </>
        }
      />

      {/* KPI strip */}
      {/* 5 tiles: on 2 or 3 columns the last one fills the row instead of leaving an empty cell */}
      <div className="mb-4 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border md:grid-cols-3 xl:grid-cols-5 [&>*:last-child]:col-span-2 xl:[&>*:last-child]:col-span-1">
        <StatTile
          loading={loading || projectsLoading}
          href="/automation"
          label={t("Automation rate")}
          value={String(sum?.automationRate ?? 0)}
          unit="%"
          deltaLabel={sum ? `${sum.automatedCases} / ${sum.totalCases}` : t("last 30 days")}
          meter={sum?.automationRate ?? 0}
          icon={<Zap />}
        />
        <StatTile loading={loading} href="/test-cases" label={t("Total test cases")} value={(sum?.totalCases ?? 0).toLocaleString()} deltaLabel={sum ? t("{0} failing · {1} flaky", { 0: sum.failingCases ?? 0, 1: sum.flakyCases ?? 0 }) : t("in workspace")} icon={<ListChecks />} />
        <StatTile
          loading={loading}
          href="/analytics"
          label={t("Pass rate")}
          value={sum?.passRate != null ? String(sum.passRate) : "—"}
          unit={sum?.passRate != null ? "%" : undefined}
          deltaLabel={t("last 30 days")}
          trend={bucketed(overview?.trends.filter((d) => d.runs > 0).map((d) => d.passRate ?? 0), "average")}
          icon={<CheckCircle2 />}
        />
        <StatTile
          loading={loading}
          href="/executions"
          label={t("Executions (30d)")}
          value={(sum?.totalRuns ?? 0).toLocaleString()}
          deltaLabel={sum ? t("{p} passed · {f} failed", { p: sum.passedRuns, f: sum.failedRuns }) : t("last 30 days")}
          trend={bucketed(overview?.trends.map((d) => d.runs), "sum")}
          icon={<PlayCircle />}
        />
        <StatTile
          loading={loading}
          href="/failure-analysis"
          label={t("Failed results")}
          value={(overview?.distribution.failed ?? 0).toLocaleString()}
          deltaLabel={t("last 30 days")}
          goodWhen="down"
          trend={bucketed(overview?.trends.map((d) => d.failed), "sum")}
          icon={<XCircle />}
        />
      </div>

      {overview?.liveRuns?.[0] && (
        <div className="mb-4">
          <LiveRun run={overview.liveRuns[0]} />
        </div>
      )}

      {/* My work, how testing is going, then what needs attention (failing tests, bugs, releases, coverage) */}
      {activeProject ? <AttentionPanels projectId={activeProject.id} version={version}>{charts}</AttentionPanels> : charts}

      {/* Executions beside highlights and quick actions, which together are as tall as the table */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Panel
          className="lg:col-span-2"
          title={t("Recent test executions")}
          actions={
            <Button variant="ghost" size="xs" className="-mr-2" asChild>
              <Link href="/executions">
                {t("View all")}{" "}<ArrowRight />
              </Link>
            </Button>
          }
        >
          <div className="h-full overflow-x-auto">
            {/* enough rows to fill the row's height; with fewer they keep their own */}
            <table className={cn("w-full text-sm", (overview?.recentRuns.length ?? 0) >= 6 && "h-full")}>
              <thead className="border-b border-border">
                <tr>
                  <Th className="pl-4">{t("Run")}</Th>
                  <Th>{t("Status")}</Th>
                  <Th className="hidden w-[32%] md:table-cell">{t("Results")}</Th>
                  <Th className="hidden 2xl:table-cell">{t("Env")}</Th>
                  <Th className="pr-4 text-right">{t("Duration")}</Th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <tr key={i} className="border-b border-border last:border-0">
                      <td className="px-3 py-3" colSpan={5}>
                        <Skeleton className="h-4 w-full" />
                      </td>
                    </tr>
                  ))
                ) : !overview?.recentRuns.length ? (
                  <tr>
                    <td colSpan={5} className="px-3 py-10 text-center text-sm text-muted-foreground">
                      {t("No test runs yet. Start a manual run or push CI results.")}
                    </td>
                  </tr>
                ) : (
                  overview.recentRuns.slice(0, insights.length > 2 ? 8 : 6).map((e) => {
                    const pColor = projStats.get(e.projectId)?.color ?? "var(--primary)";
                    return (
                      <tr
                        key={e.id}
                        onClick={() => router.push(`/executions/${e.id}?project=${e.projectId}`)}
                        className="cursor-pointer border-b border-border transition-colors last:border-0 hover:bg-hover/60"
                      >
                        <td className="py-2.5 pl-4 pr-3">
                          <div className="flex items-center gap-2">
                            <span className="size-1.5 shrink-0 rounded-full" style={{ background: pColor }} />
                            <span className="truncate text-[0.8125rem] font-medium leading-5">{formatRunTitle(e)}</span>
                          </div>
                          <div className="pl-3.5 text-2xs text-faint">
                            <span className="font-mono">{e.projectKey} #{e.number}</span> · {timeAgo(e.startedAt ?? e.createdAt)}
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          <RunStatusBadge status={RUN_STATUS_LABEL[e.status]} />
                        </td>
                        <td className="hidden px-3 py-2.5 md:table-cell">
                          <div className="max-w-60">
                            <ResultMeter passed={e.passed} failed={e.failed} skipped={e.skipped} flaky={e.flaky} />
                            <div className="tabular mt-1 text-2xs text-muted-foreground">
                              {e.passed} / {e.total}
                              {e.failed > 0 && <span className="ml-1.5 text-fail">{e.failed}{" "}{t("failed")}</span>}
                            </div>
                          </div>
                        </td>
                        <td className="hidden px-3 py-2.5 2xl:table-cell">
                          <EnvBadge env={ENV_LABEL[e.environment]} />
                        </td>
                        <td className="tabular whitespace-nowrap py-2.5 pl-3 pr-4 text-right text-xs text-muted-foreground">
                          {e.durationMs != null ? formatDuration(Math.round(e.durationMs / 1000)) : "—"}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </Panel>

        <div className="flex min-w-0 flex-col gap-4">
        <Panel
          className="flex-1"
          title={t("Quality highlights")}
          description={t((sum?.totalRuns ?? 0) === 1 ? "From {n} run in the last 30 days" : "From {n} runs in the last 30 days", { n: sum?.totalRuns ?? 0 })}
          actions={
            <Tooltip content={t("Ask AI about quality")}>
              <Button variant="ghost" size="icon-xs" aria-label={t("Ask the AI assistant")} onClick={() => openAssistant("Which tests are flaky this week?")}>
                <Sparkles />
              </Button>
            </Tooltip>
          }
          bodyClassName="p-2"
        >
          <div className={cn("space-y-1", !insights.length && "grid h-full place-items-center")}>
            {insights.map((i) => (
              <div key={i.id} className="group rounded-md p-2.5 transition hover:bg-hover/60">
                <div className="flex items-start gap-2.5">
                  <span className={cn("mt-0.5 shrink-0 [&_svg]:size-4", i.tone === "fail" ? "text-fail" : i.tone === "flaky" ? "text-flaky" : "text-muted-foreground")}>
                    {i.tone === "fail" ? <XCircle /> : i.tone === "flaky" ? <AlertTriangle /> : <FlaskConical />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[0.8125rem] font-medium leading-5">{i.title}</div>
                    <p className="mt-0.5 text-xs leading-[1.125rem] text-muted-foreground">{i.body}</p>
                    <div className="mt-2 flex items-center gap-1">
                      <Button size="xs" variant="secondary" onClick={() => router.push(i.href)}>
                        {i.cta}
                      </Button>
                      <Button
                        size="xs"
                        variant="ghost"
                        onClick={() => setDismissed((xs) => new Set([...xs, i.id]))}
                      >
                        {t("Dismiss")}
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
            {insights.length === 0 && (
              <div className="px-4 py-10 text-center">
                <CheckCircle2 className="mx-auto mb-2 size-5 text-pass" />
                <div className="text-sm font-medium">{t("All clear")}</div>
                <div className="text-xs text-muted-foreground">{t("No critical alerts in the last 30 days.")}</div>
              </div>
            )}
          </div>
        </Panel>

        <Panel title={t("Quick actions")} className="overflow-hidden" bodyClassName={cn("grid gap-px bg-border", quick.length > 1 && "sm:grid-cols-2")}>
          {quick.map((q) => (
            <button
              key={q.label}
              onClick={q.onClick}
              disabled={q.disabled}
              className={cn(
                "group flex items-start gap-2.5 bg-surface px-4 py-3 text-left transition-colors",
                q.disabled ? "cursor-not-allowed opacity-60" : "hover:bg-hover/60"
              )}
            >
              <q.icon className={cn("mt-0.5 size-4 shrink-0", q.ai ? "text-primary dark:text-ring" : "text-muted-foreground")} strokeWidth={1.75} />
              <span className="min-w-0">
                <span className="block text-[0.8125rem] font-medium leading-5">{q.label}</span>
                <span className="block text-2xs text-muted-foreground">{q.desc}</span>
              </span>
            </button>
          ))}
        </Panel>
        </div>
      </div>

      <RunSuiteDialog open={runOpen} onOpenChange={setRunOpen} />
    </PageContainer>
  );
}
