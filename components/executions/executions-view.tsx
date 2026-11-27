"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bot, Calendar, CheckCircle2, Clock, GitBranch, Play, PlayCircle, Timer, User, Webhook, AlertTriangle, ArrowRight } from "lucide-react";
import { PageContainer } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Progress, Skeleton } from "@/components/ui/controls";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip } from "@/components/ui/tooltip";
import { Avatar, EmptyState, PageHeader, ResultMeter, SearchInput, SortHeader, Th, useMockLoading, useSort } from "@/components/shared/primitives";
import { EnvBadge, RunStatusBadge } from "@/components/shared/status";
import { RunSuiteDialog } from "@/components/shared/run-dialog";
import { executions, members, projectById } from "@/lib/mock-data";
import type { Execution, RunStatus } from "@/lib/types";
import { cn, formatDuration } from "@/lib/utils";

const triggerIcon = { Manual: User, CI: GitBranch, Schedule: Calendar, API: Webhook } as const;

export function TriggeredBy({ e }: { e: Execution }) {
  const isPerson = members.some((m) => m.name === e.triggeredBy);
  const I = triggerIcon[e.trigger];
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
      {isPerson ? <Avatar name={e.triggeredBy} size={18} /> : <span className="flex size-[18px] items-center justify-center rounded-full bg-elevated"><I className="size-3" /></span>}
      <span className="truncate">{e.triggeredBy}</span>
    </span>
  );
}

export function ExecutionsView() {
  const router = useRouter();
  const loading = useMockLoading(600);
  const [status, setStatus] = React.useState<"All" | RunStatus>("All");
  const [env, setEnv] = React.useState("all");
  const [trigger, setTrigger] = React.useState("all");
  const [q, setQ] = React.useState("");
  const [runOpen, setRunOpen] = React.useState(false);
  const [live, setLive] = React.useState(executions[0].progress ?? 0);

  React.useEffect(() => {
    const t = setInterval(() => setLive((p) => (p >= 99 ? 99 : p + 1)), 1500);
    return () => clearInterval(t);
  }, []);

  const rows = executions
    .map((e) => (e.status === "Running" ? { ...e, progress: live } : e))
    .filter(
      (e) =>
        (status === "All" || e.status === status) &&
        (env === "all" || e.environment === env) &&
        (trigger === "all" || e.trigger === trigger) &&
        (e.id + e.name + e.branch).toLowerCase().includes(q.toLowerCase())
    );
  const { sorted, sort, toggle } = useSort(rows, { key: "id", dir: "desc" });

  const done = executions.filter((e) => e.status === "Passed" || e.status === "Failed");
  const totals = done.reduce((a, e) => ({ p: a.p + e.passed, t: a.t + e.passed + e.failed + e.flaky }), { p: 0, t: 0 });

  return (
    <PageContainer wide>
      <PageHeader
        title="Test Executions"
        description="Every Playwright run across environments, with results, artifacts and AI triage."
        actions={
          <Button onClick={() => setRunOpen(true)}>
            <Play /> Run tests
          </Button>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border lg:grid-cols-4">
        {[
          { l: "Runs (24h)", v: "38", s: "12 manual · 26 automated", I: PlayCircle },
          { l: "Pass rate", v: `${((totals.p / totals.t) * 100).toFixed(1)}%`, s: "completed runs", I: CheckCircle2 },
          { l: "Median duration", v: "6m 28s", s: "−42s vs last week", I: Timer },
          { l: "Flaky retries", v: "14", s: "across 6 tests", I: AlertTriangle },
        ].map((k) => (
          <div key={k.l} className="bg-surface px-4 py-3">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground"><k.I className="size-3.5" /> {k.l}</div>
            <div className="tabular mt-1 text-xl font-semibold">{k.v}</div>
            <div className="text-2xs text-faint">{k.s}</div>
          </div>
        ))}
      </div>

      <div className="rounded-lg border border-border bg-surface">
        <div className="flex flex-wrap items-center gap-2 border-b border-border p-3">
          <Tabs value={status} onValueChange={(v) => setStatus(v as typeof status)}>
            <TabsList variant="segmented">
              {(["All", "Running", "Failed", "Passed", "Cancelled", "Queued"] as const).map((s) => (
                <TabsTrigger key={s} value={s}>
                  {s}
                  <span className="text-faint">{s === "All" ? executions.length : executions.filter((e) => e.status === s).length}</span>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <div className="ml-auto flex flex-wrap gap-2">
            <SearchInput value={q} onChange={setQ} placeholder="Run ID, name, branch…" className="w-56" />
            <Select value={env} onValueChange={setEnv}>
              <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All environments</SelectItem>
                {["Production", "Staging", "UAT", "Development"].map((e) => <SelectItem key={e} value={e}>{e}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={trigger} onValueChange={setTrigger}>
              <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Any trigger</SelectItem>
                {["Manual", "CI", "Schedule", "API"].map((e) => <SelectItem key={e} value={e}>{e}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1080px] text-sm">
            <thead className="border-b border-border bg-elevated/30">
              <tr>
                <SortHeader label="Execution" k="id" sort={sort} onSort={toggle} />
                <SortHeader label="Status" k="status" sort={sort} onSort={toggle} />
                <Th>Passed / Failed / Skipped</Th>
                <SortHeader label="Duration" k="duration" sort={sort} onSort={toggle} />
                <SortHeader label="Environment" k="environment" sort={sort} onSort={toggle} />
                <SortHeader label="Triggered by" k="triggeredBy" sort={sort} onSort={toggle} />
                <Th>Started</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {loading
                ? Array.from({ length: 8 }).map((_, i) => (
                    <tr key={i} className="border-b border-border"><td colSpan={8} className="px-3 py-3.5"><Skeleton className="h-6" /></td></tr>
                  ))
                : sorted.map((e) => {
                    const total = e.passed + e.failed + e.skipped + e.flaky;
                    return (
                      <tr key={e.id} onClick={() => router.push(`/executions/${e.id}`)} className="group cursor-pointer border-b border-border transition-colors last:border-0 hover:bg-hover/50">
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs text-muted-foreground">{e.id}</span>
                            <Link href={`/executions/${e.id}`} onClick={(ev) => ev.stopPropagation()} className="rounded-sm font-medium hover:underline">{e.name}</Link>
                          </div>
                          <div className="mt-1 flex items-center gap-2 text-xs text-faint">
                            <span className="inline-flex items-center gap-1"><span className="size-1.5 rounded-full" style={{ background: projectById(e.projectId).color }} />{projectById(e.projectId).name}</span>
                            <span>·</span>
                            <span className="inline-flex items-center gap-1 font-mono"><GitBranch className="size-3" />{e.branch}</span>
                            <span className="font-mono">{e.commit}</span>
                          </div>
                        </td>
                        <td className="px-3 py-3"><RunStatusBadge status={e.status} /></td>
                        <td className="px-3 py-3">
                          {e.status === "Queued" ? (
                            <span className="text-xs text-faint">Waiting for runner…</span>
                          ) : e.status === "Running" ? (
                            <div className="w-44">
                              <Progress value={e.progress} indicatorClassName="bg-run" className="h-1" />
                              <div className="tabular mt-1 text-2xs text-muted-foreground">{e.progress}% · {e.passed} passed · <span className="text-fail">{e.failed} failed</span></div>
                            </div>
                          ) : (
                            <div className="w-44">
                              <ResultMeter passed={e.passed} failed={e.failed} skipped={e.skipped} flaky={e.flaky} />
                              <div className="tabular mt-1 flex gap-2.5 text-2xs">
                                <span className="text-pass">{e.passed}</span>
                                <span className={e.failed ? "text-fail" : "text-faint"}>{e.failed}</span>
                                <span className="text-faint">{e.skipped}</span>
                                {e.flaky > 0 && <span className="text-flaky">{e.flaky} flaky</span>}
                                <span className="ml-auto text-faint">{total}</span>
                              </div>
                            </div>
                          )}
                        </td>
                        <td className="tabular px-3 py-3 font-mono text-xs">{e.duration ? formatDuration(e.duration) : "—"}</td>
                        <td className="px-3 py-3"><EnvBadge env={e.environment} /></td>
                        <td className="max-w-[160px] px-3 py-3"><TriggeredBy e={e} /></td>
                        <td className="whitespace-nowrap px-3 py-3 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1"><Clock className="size-3 text-faint" />{e.startedAt}</span>
                        </td>
                        <td className="px-3 py-3 text-right">
                          <Button size="xs" variant="ghost" asChild onClick={(ev) => ev.stopPropagation()}>
                            <Link href={`/executions/${e.id}`}>
                              View details <ArrowRight className="transition group-hover:translate-x-0.5" />
                            </Link>
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
            </tbody>
          </table>
          {!loading && sorted.length === 0 && (
            <EmptyState icon={<PlayCircle />} title="No executions match" description="Try another status or environment." action={<Button variant="secondary" onClick={() => { setStatus("All"); setEnv("all"); setTrigger("all"); setQ(""); }}>Reset filters</Button>} />
          )}
        </div>
      </div>
      <p className="mt-3 flex items-center gap-1.5 text-xs text-faint"><Bot className="size-3.5" /> Failed runs are automatically triaged by AI Failure Analysis.</p>
      <RunSuiteDialog open={runOpen} onOpenChange={setRunOpen} />
    </PageContainer>
  );
}

export function cnStatus(s: RunStatus) {
  return cn(s === "Failed" && "text-fail", s === "Passed" && "text-pass");
}
