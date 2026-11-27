"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  FlaskConical,
  FolderKanban,
  ListChecks,
  Loader2,
  Play,
  PlayCircle,
  Plus,
  Sparkles,
  Upload,
  XCircle,
  AlertTriangle,
  GitBranch,
  ChevronRight,
} from "lucide-react";
import { PageContainer } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Progress, Skeleton } from "@/components/ui/controls";
import { Tooltip } from "@/components/ui/tooltip";
import { Avatar, Panel, ResultMeter, Th, useMockLoading } from "@/components/shared/primitives";
import { EnvBadge, RunStatusBadge } from "@/components/shared/status";
import { RunSuiteDialog } from "@/components/shared/run-dialog";
import { aiInsights, executions, projectById } from "@/lib/mock-data";
import { useSession } from "@/lib/session";
import { ENV_LABEL, useWorkspaceProjects } from "@/lib/use-projects";
import { cn, formatDuration } from "@/lib/utils";
import { StatTile } from "./stat-tile";
import { DistributionChart, ExecutionTrendChart } from "./charts";
import { useUI } from "@/components/layout/ui-store";

function LiveRun() {
  const run = executions[0];
  const [progress, setProgress] = React.useState(run.progress ?? 60);
  const [passed, setPassed] = React.useState(run.passed);
  React.useEffect(() => {
    const t = setInterval(() => {
      setProgress((p) => (p >= 99 ? 99 : p + 1));
      setPassed((n) => n + Math.round(Math.random() * 4 + 1));
    }, 1800);
    return () => clearInterval(t);
  }, []);
  return (
    <Link
      href={`/executions/${run.id}`}
      className="group flex flex-col gap-3 rounded-lg border border-border bg-surface p-3.5 transition hover:border-border-strong sm:flex-row sm:items-center"
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span className="relative flex size-8 items-center justify-center rounded-md bg-run/10 text-run">
          <Loader2 className="size-4 animate-spin" />
        </span>
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-sm">
            <span className="font-medium">{run.name}</span>
            <span className="font-mono text-xs text-faint">{run.id}</span>
          </div>
          <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
            <GitBranch className="size-3" /> {run.branch}
            <span className="text-faint">·</span>
            <span className="font-mono">{run.commit}</span>
            <span className="text-faint">·</span>
            {run.startedAt}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-4 sm:w-[340px]">
        <div className="flex-1">
          <div className="mb-1.5 flex justify-between text-xs">
            <span className="tabular text-muted-foreground">
              <span className="text-pass">{passed}</span> passed · <span className="text-fail">{run.failed}</span> failed
            </span>
            <span className="tabular font-medium">{progress}%</span>
          </div>
          <Progress value={progress} indicatorClassName="bg-run" />
        </div>
        <ChevronRight className="size-4 text-faint transition group-hover:translate-x-0.5 group-hover:text-foreground" />
      </div>
    </Link>
  );
}

export function DashboardView() {
  const loading = useMockLoading(700);
  const router = useRouter();
  const { openAssistant } = useUI();
  const [runOpen, setRunOpen] = React.useState(false);
  const [insights, setInsights] = React.useState(aiInsights);
  const { user, workspace } = useSession();
  const { projects, loading: projectsLoading } = useWorkspaceProjects();
  const recent = React.useMemo(
    () => [...(projects ?? [])].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 4),
    [projects],
  );
  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const today = now.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
  const firstName = user?.name.split(/\s+/)[0] ?? "";

  const quick = [
    { label: "New project", desc: "Set up environments", icon: FolderKanban, onClick: () => router.push("/projects?new=1") },
    { label: "Upload requirement", desc: "PDF, DOCX, TXT, MD", icon: Upload, onClick: () => router.push("/requirements?upload=1") },
    { label: "Generate tests", desc: "From any requirement", icon: Sparkles, onClick: () => router.push("/test-generator"), ai: true },
    { label: "Run test suite", desc: "Smoke or regression", icon: Play, onClick: () => setRunOpen(true) },
  ];

  return (
    <PageContainer>
      {/* Hero */}
      <div className="relative mb-6">
        <div className="hero-glow pointer-events-none absolute -left-10 -top-8 h-56 w-[720px]" />
        <div className="bg-grid pointer-events-none absolute -left-8 -top-6 h-40 w-[480px] opacity-50" />
        <div className="relative flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="mb-1 text-xs text-muted-foreground" suppressHydrationWarning>
              {today}
              {workspace && ` · ${workspace.name}`}
            </p>
            <h1 className="text-[26px] font-semibold leading-8 tracking-[-0.02em]" suppressHydrationWarning>
              {greeting}
              {firstName && `, ${firstName}`}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Quality is <span className="text-pass">up 1.3 pts</span> this month.{" "}
              <button onClick={() => router.push("/failure-analysis")} className="text-foreground underline decoration-border-strong underline-offset-4 transition hover:decoration-foreground">
                3 items need your attention
              </button>
              .
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => openAssistant("Summarize this week's quality")}>
              <Sparkles className="text-ai" /> Weekly summary
            </Button>
            <Button onClick={() => setRunOpen(true)}>
              <Play /> Run tests
            </Button>
          </div>
        </div>
      </div>

      {/* KPI strip */}
      <div className="mb-4 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border md:grid-cols-3 xl:grid-cols-5">
        <StatTile loading={loading} label="Total Projects" value="6" delta={20} icon={<FolderKanban />} trend={[3, 4, 4, 5, 5, 5, 6, 6]} deltaLabel="1 new this month" />
        <StatTile loading={loading} label="Total Test Cases" value="4,355" delta={5.1} icon={<ListChecks />} trend={[3800, 3900, 3950, 4020, 4100, 4180, 4290, 4355]} />
        <StatTile loading={loading} label="Test Pass Rate" value="92.4" unit="%" delta={1.3} icon={<CheckCircle2 />} trend={[89, 90, 90.5, 91, 90.8, 91.6, 92, 92.4]} />
        <StatTile loading={loading} label="Total Executions" value="1,284" delta={12} icon={<PlayCircle />} trend={[120, 140, 138, 150, 162, 158, 170, 182]} />
        <StatTile loading={loading} label="Failed Tests" value="38" delta={-12} goodWhen="down" icon={<XCircle />} trend={[52, 49, 47, 50, 44, 41, 40, 38]} deltaLabel="unique, last 7d" />
      </div>

      <div className="mb-4">
        <LiveRun />
      </div>

      {/* Charts */}
      <div className="mb-4 grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ExecutionTrendChart />
        </div>
        <DistributionChart />
      </div>

      {/* Executions + AI insights */}
      <div className="mb-4 grid gap-4 lg:grid-cols-3">
        <Panel
          className="lg:col-span-2"
          title="Recent test executions"
          actions={
            <Button variant="ghost" size="xs" asChild>
              <Link href="/executions">
                View all <ArrowRight />
              </Link>
            </Button>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border">
                <tr>
                  <Th>Run</Th>
                  <Th>Status</Th>
                  <Th className="hidden md:table-cell">Results</Th>
                  <Th className="hidden 2xl:table-cell">Env</Th>
                  <Th className="text-right">Duration</Th>
                </tr>
              </thead>
              <tbody>
                {loading
                  ? Array.from({ length: 6 }).map((_, i) => (
                      <tr key={i} className="border-b border-border last:border-0">
                        <td className="px-3 py-3" colSpan={5}>
                          <Skeleton className="h-4 w-full" />
                        </td>
                      </tr>
                    ))
                  : executions.slice(1, 7).map((e) => (
                      <tr
                        key={e.id}
                        onClick={() => router.push(`/executions/${e.id}`)}
                        className="cursor-pointer border-b border-border transition-colors last:border-0 hover:bg-hover/60"
                      >
                        <td className="px-3 py-2.5">
                          <div className="flex items-center gap-2">
                            <span className="size-1.5 shrink-0 rounded-full" style={{ background: projectById(e.projectId).color }} />
                            <span className="truncate font-medium">{e.name}</span>
                          </div>
                          <div className="mt-0.5 pl-3.5 text-xs text-faint">
                            <span className="font-mono">{e.id}</span> · {e.startedAt}
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          <RunStatusBadge status={e.status} />
                        </td>
                        <td className="hidden px-3 py-2.5 md:table-cell">
                          <div className="w-28">
                            <ResultMeter passed={e.passed} failed={e.failed} skipped={e.skipped} flaky={e.flaky} />
                            <div className="tabular mt-1 text-2xs text-muted-foreground">
                              {e.passed} / {e.passed + e.failed + e.skipped + e.flaky}
                              {e.failed > 0 && <span className="ml-1.5 text-fail">{e.failed} failed</span>}
                            </div>
                          </div>
                        </td>
                        <td className="hidden px-3 py-2.5 2xl:table-cell">
                          <EnvBadge env={e.environment} />
                        </td>
                        <td className="tabular px-3 py-2.5 text-right font-mono text-xs text-muted-foreground">{formatDuration(e.duration)}</td>
                      </tr>
                    ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel
          title={
            <span className="flex items-center gap-1.5">
              <Sparkles className="size-3.5 text-ai" /> AI Insights
            </span>
          }
          description="Generated 6 min ago from 1,284 runs"
          actions={
            <Tooltip content="Ask AI about these insights">
              <Button variant="ghost" size="icon-xs" aria-label="Ask the AI assistant about flaky tests" onClick={() => openAssistant("Which tests are flaky this week?")}>
                <Sparkles />
              </Button>
            </Tooltip>
          }
          bodyClassName="p-2"
        >
          <div className="space-y-1">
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
                        onClick={() => setInsights((xs) => xs.filter((x) => x.id !== i.id))}
                      >
                        Dismiss
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
            {insights.length === 0 && (
              <div className="px-4 py-10 text-center">
                <CheckCircle2 className="mx-auto mb-2 size-5 text-pass" />
                <div className="text-sm font-medium">All insights reviewed</div>
                <div className="text-xs text-muted-foreground">New insights appear after the next run.</div>
                <Button size="xs" variant="ghost" className="mt-2" onClick={() => setInsights(aiInsights)}>
                  Restore
                </Button>
              </div>
            )}
          </div>
        </Panel>
      </div>

      {/* Projects + quick actions */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Panel
          className="lg:col-span-2"
          title="Recent projects"
          actions={
            <Button variant="ghost" size="xs" asChild>
              <Link href="/projects">
                All projects <ArrowRight />
              </Link>
            </Button>
          }
        >
          {projectsLoading ? (
            <div className="grid gap-px sm:grid-cols-2">
              {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="m-3 h-10" />)}
            </div>
          ) : recent.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-4 py-8 text-center text-sm text-muted-foreground">
              No projects in this workspace yet.
              <Button variant="secondary" size="xs" onClick={() => router.push("/projects?new=1")}>
                <Plus /> Create project
              </Button>
            </div>
          ) : (
            <div className="grid divide-border sm:grid-cols-2 sm:divide-x">
              {[recent.slice(0, 2), recent.slice(2, 4)].map((col, ci) => (
                <div key={ci} className="divide-y divide-border">
                  {col.map((p) => (
                    // Pass rate and runs arrive with phase 3; until then a project shows "—".
                    <Link key={p.id} href={`/projects?focus=${p.id}`} className="flex items-center gap-3 px-4 py-3.5 transition hover:bg-hover/60">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-md font-mono text-[10px] font-bold text-white" style={{ background: p.color }}>
                        {p.key}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium">{p.name}</div>
                        <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                          <EnvBadge env={ENV_LABEL[p.defaultEnvironment]} />
                          <span className="truncate">{p.testCaseCount.toLocaleString()} tests · Never run</span>
                        </div>
                      </div>
                      <div className="tabular text-right text-sm font-medium text-faint">—</div>
                    </Link>
                  ))}
                </div>
              ))}
            </div>
          )}
        </Panel>

        <Panel title="Quick actions" bodyClassName="grid grid-cols-2 gap-px bg-border">
          {quick.map((q) => (
            <button key={q.label} onClick={q.onClick} className="group flex flex-col items-start gap-3 bg-surface p-4 text-left transition hover:bg-elevated/60">
              <span
                className={cn(
                  "flex size-8 items-center justify-center rounded-md border transition [&_svg]:size-4",
                  q.ai ? "border-ai-border bg-ai-soft text-ai" : "border-border-strong bg-elevated text-muted-foreground group-hover:text-foreground"
                )}
              >
                <q.icon />
              </span>
              <span>
                <span className="flex items-center gap-1 text-sm font-medium">
                  {q.label}
                  <Plus className="size-3 opacity-0 transition group-hover:opacity-60" />
                </span>
                <span className="text-xs text-muted-foreground">{q.desc}</span>
              </span>
            </button>
          ))}
        </Panel>
      </div>

      <div className="mt-6 flex items-center justify-center gap-2 text-2xs text-faint">
        <Avatar name="Bao Tran" size={16} /> Bao Tran and 4 others were active in the last hour
      </div>

      <RunSuiteDialog open={runOpen} onOpenChange={setRunOpen} />
    </PageContainer>
  );
}
