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
import { Panel, ResultMeter, Th } from "@/components/shared/primitives";
import { EnvBadge, RunStatusBadge } from "@/components/shared/status";
import { RunSuiteDialog } from "@/components/shared/run-dialog";
import { analyticsApi, type AnalyticsOverview } from "@/lib/api/analytics.api";
import { AttentionPanels } from "./attention-panels";
import { projectAvatarSrc } from "@/lib/api/projects.api";
import { RUN_STATUS_LABEL } from "@/lib/executions/labels";
import { ENV_LABEL, useWorkspaceProjects } from "@/lib/projects/use-workspace-projects";
import { useTestProject } from "@/lib/test-cases/use-test-project";
import { atLeast, useSession } from "@/lib/session";
import { getLocale, t, timeAgo } from "@/lib/i18n";
import { cn, formatDuration } from "@/lib/utils";
import { StatTile } from "./stat-tile";
import { DistributionChart, ExecutionTrendChart } from "./charts";
import { useUI } from "@/components/layout/ui-store";

function LiveRun({ run }: { run: AnalyticsOverview["liveRuns"][number] }) {
  const pct = run.progress ?? 0;
  return (
    <Link
      href={`/executions/${run.id}?project=${run.projectId}`}
      className="group flex flex-col gap-3 rounded-xl border border-border bg-surface p-3.5 transition hover:border-border-strong sm:flex-row sm:items-center"
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span className="relative flex size-8 items-center justify-center rounded-md bg-run/10 text-run">
          <Loader2 className="size-4 animate-spin" />
        </span>
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-sm">
            <span className="truncate font-medium">{run.name}</span>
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
      <div className="flex items-center gap-4 sm:w-[340px]">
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

  return (
    <PageContainer>
      <div className="mb-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="mb-1 text-xs text-muted-foreground" suppressHydrationWarning>
              {today}
              {workspace && ` · ${workspace.name}`}
              {activeProject && ` · ${activeProject.name}`}
            </p>
            <h1 className="text-[26px] font-semibold leading-8 tracking-[-0.02em]" suppressHydrationWarning>
              {greeting}
              {firstName && `, ${firstName}`}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {sum && sum.totalRuns > 0
                ? t(sum.totalRuns === 1 ? "{n} test run in the last 30 days · pass rate {rate}%." : "{n} test runs in the last 30 days · pass rate {rate}%.", { n: sum.totalRuns, rate: sum.passRate ?? "—" })
                : t("Create a project, upload requirements, or connect Playwright CI to start tracking quality.")}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => openAssistant("Summarize this week's quality")}>
              <Sparkles className="text-ai" />{" "}{t("Weekly summary")}
            </Button>
            {canEdit && (
              <Button onClick={() => setRunOpen(true)}>
                <Play />{" "}{t("Run tests")}
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* KPI strip */}
      {/* 5 tiles: on 2 or 3 columns the last one fills the row instead of leaving an empty cell */}
      <div className="mb-4 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border md:grid-cols-3 xl:grid-cols-5 [&>*:last-child]:col-span-2 xl:[&>*:last-child]:col-span-1">
        <StatTile
          loading={loading || projectsLoading}
          href="/automation"
          label={t("Automation Rate")}
          value={String(sum?.automationRate ?? 0)}
          unit="%"
          deltaLabel={sum ? `${sum.automatedCases} / ${sum.totalCases}` : t("last 30 days")}
          icon={<Zap />}
        />
        <StatTile loading={loading} href="/test-cases" label={t("Total Test Cases")} value={(sum?.totalCases ?? 0).toLocaleString()} deltaLabel={sum ? t("{0} failing · {1} flaky", { 0: sum.failingCases ?? 0, 1: sum.flakyCases ?? 0 }) : t("in workspace")} icon={<ListChecks />} />
        <StatTile
          loading={loading}
          href="/analytics"
          label={t("Test Pass Rate")}
          value={sum?.passRate != null ? String(sum.passRate) : "—"}
          unit={sum?.passRate != null ? "%" : undefined}
          deltaLabel={t("last 30 days")}
          trend={overview?.trends.filter((t) => t.runs > 0).map((t) => t.passRate ?? 0)}
          icon={<CheckCircle2 />}
        />
        <StatTile
          loading={loading}
          href="/executions"
          label={t("Executions (30d)")}
          value={(sum?.totalRuns ?? 0).toLocaleString()}
          deltaLabel={sum ? t("{p} passed · {f} failed", { p: sum.passedRuns, f: sum.failedRuns }) : t("last 30 days")}
          trend={overview?.trends.map((t) => t.runs)}
          icon={<PlayCircle />}
        />
        <StatTile
          loading={loading}
          href="/failure-analysis"
          label={t("Failed Results")}
          value={(overview?.distribution.failed ?? 0).toLocaleString()}
          deltaLabel={t("last 30 days")}
          goodWhen="down"
          trend={overview?.trends.map((t) => t.failed)}
          icon={<XCircle />}
        />
      </div>

      {overview?.liveRuns?.[0] && (
        <div className="mb-4">
          <LiveRun run={overview.liveRuns[0]} />
        </div>
      )}

      {/* What needs attention first (bugs, my work, releases, failing tests, coverage), then the trends */}
      {activeProject && <AttentionPanels projectId={activeProject.id} version={version} />}

      {/* Charts */}
      <div className="mb-4 grid gap-4 lg:grid-cols-3">
        <ExecutionTrendChart trends={overview?.trends} className="lg:col-span-2" />
        <DistributionChart distribution={overview?.distribution} projectName={activeProject?.name} />
      </div>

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
                  <Th className="pl-5">{t("Run")}</Th>
                  <Th>{t("Status")}</Th>
                  <Th className="hidden w-[32%] md:table-cell">{t("Results")}</Th>
                  <Th className="hidden 2xl:table-cell">{t("Env")}</Th>
                  <Th className="pr-5 text-right">{t("Duration")}</Th>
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
                        <td className="py-2.5 pl-5 pr-3">
                          <div className="flex items-center gap-2">
                            <span className="size-1.5 shrink-0 rounded-full" style={{ background: pColor }} />
                            <span className="truncate font-medium">{e.name}</span>
                          </div>
                          <div className="mt-0.5 pl-3.5 text-xs text-faint">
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
                        <td className="tabular whitespace-nowrap py-2.5 pl-3 pr-5 text-right text-xs text-muted-foreground">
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
          title={
            <span className="flex items-center gap-1.5">
              <Sparkles className="size-3.5 text-ai" />{" "}{t("Quality Highlights")}
            </span>
          }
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
                  <span
                    className={cn(
                      "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md [&_svg]:size-3.5",
                      i.tone === "fail" && "bg-fail/10 text-fail",
                      i.tone === "flaky" && "bg-flaky/10 text-flaky",
                      i.tone === "ai" && "bg-ai-soft text-ai"
                    )}
                  >
                    {i.tone === "fail" ? <XCircle /> : i.tone === "flaky" ? <AlertTriangle /> : <FlaskConical />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium leading-5">{i.title}</div>
                    <p className="mt-0.5 text-xs leading-[18px] text-muted-foreground">{i.body}</p>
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
                "group flex items-start gap-2.5 bg-surface px-3.5 py-3 text-left transition",
                q.disabled ? "cursor-not-allowed opacity-60" : "hover:bg-elevated/60"
              )}
            >
              <span
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-lg border transition [&_svg]:size-4",
                  q.ai ? "border-ai-border bg-ai-soft text-ai" : cn("border-border-strong bg-elevated text-muted-foreground", !q.disabled && "group-hover:text-foreground")
                )}
              >
                <q.icon />
              </span>
              <span className="min-w-0">
                <span className="block text-[13px] font-medium leading-5">{q.label}</span>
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
