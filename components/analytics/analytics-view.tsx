"use client";
import * as React from "react";
import { toast } from "sonner";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Download, Table2, BarChart3 } from "lucide-react";
import { PageContainer } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip as Tip } from "@/components/ui/tooltip";
import { PageHeader, Panel, SortHeader, useSort, Th } from "@/components/shared/primitives";
import { ChartFrame, ChartTooltip, Legend, axisProps, gridProps } from "@/components/shared/chart";
import { analyticsApi, type AnalyticsOverview, type KindStats } from "@/lib/api/analytics.api";
import { useWorkspaceProjects } from "@/lib/projects/use-workspace-projects";
import { useSession } from "@/lib/session";
import { cn, formatDuration } from "@/lib/utils";
import { t } from "@/lib/i18n";

const resultSeries = [
  { key: "passed", label: "Passed", color: "var(--chart-pass)" },
  { key: "failed", label: "Failed", color: "var(--chart-fail)" },
  { key: "flaky", label: "Flaky", color: "var(--flaky)" },
  { key: "skipped", label: "Skipped", color: "var(--skip)" },
];

type MetricRow = { l: string; v: string };

const pctText = (v: number | null | undefined) => (v == null ? "—" : `${v}%`);

/** The shared rows of one run kind; `extra` rows come first. */
function kindRows(stats: KindStats | undefined, extra: MetricRow[]): MetricRow[] {
  const none = "—";
  return [
    ...extra,
    { l: t("Runs"), v: stats ? stats.totalRuns.toLocaleString() : none },
    { l: t("Pass rate"), v: stats ? pctText(stats.passRate) : none },
    { l: t("Results executed"), v: stats ? stats.executed.toLocaleString() : none },
    { l: t("Passed / Failed results"), v: stats ? `${stats.passed.toLocaleString()} / ${stats.failed.toLocaleString()}` : none },
    { l: t("Avg. run duration"), v: stats?.avgDurationMs ? formatDuration(Math.round(stats.avgDurationMs / 1000)) : none },
  ];
}

function MetricPanel({ title, description, rows, loading }: { title: string; description: string; rows: MetricRow[]; loading: boolean }) {
  return (
    <section className="rounded-xl border border-border bg-surface p-5">
      <h3 className="text-sm font-semibold">{title}</h3>
      <p className="text-xs text-muted-foreground">{description}</p>
      <dl className="mt-3 divide-y divide-border">
        {rows.map((r) => (
          <div key={r.l} className="flex items-center justify-between gap-3 py-2 text-sm">
            <dt className="text-muted-foreground">{r.l}</dt>
            <dd className="tabular text-right font-medium">{loading ? "…" : r.v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function AnalyticsView() {
  const { workspace } = useSession();
  const { projects } = useWorkspaceProjects();
  const [range, setRange] = React.useState("30");
  const [project, setProject] = React.useState("all");
  const [tableView, setTableView] = React.useState(false);
  const [data, setData] = React.useState<AnalyticsOverview | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    if (!workspace) return;
    let active = true;
    setLoading(true);
    analyticsApi
      .overview(workspace.id, {
        days: Number(range),
        projectId: project === "all" ? undefined : project,
      })
      .then((res) => {
        if (active) setData(res);
      })
      .catch(() => {
        if (active) setData(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [workspace, range, project]);

  const rows = React.useMemo(
    () =>
      (data?.projects ?? []).map((p) => ({
        ...p,
        passRateVal: p.passRate ?? 0,
      })),
    [data],
  );
  const { sorted, sort, toggle } = useSort(rows, { key: "passRateVal", dir: "desc" });

  const trends = React.useMemo(
    () =>
      (data?.trends ?? []).map((t) => ({
        ...t,
        passRateNum: t.passRate ?? 0,
        avgDurationSec: Math.round((t.avgDurationMs ?? 0) / 1000),
      })),
    [data],
  );

  const sum = data?.summary;
  const dist = data?.distribution;
  const executedTotal = dist?.executedTotal ?? 0;
  const manual = data?.byKind.manual;
  const automated = data?.byKind.automated;

  const exportCsv = () => {
    if (!data) return;
    const lines = [
      ["Project", "Key", "Test Cases", "Automated", "Automation %", "Runs", "Pass Rate %", "Flaky %", "Avg Duration (ms)"].join(","),
      ...data.projects.map((p) =>
        [
          `"${p.name.replace(/"/g, '""')}"`,
          p.key,
          p.testCases,
          p.automated,
          p.automationRate,
          p.runs,
          p.passRate ?? "",
          p.flakyRate,
          p.avgDurationMs,
        ].join(","),
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `veriqa-analytics-${range}d.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(t("Analytics CSV downloaded"));
  };

  return (
    <PageContainer wide>
      <PageHeader
        title={t("Reports & Analytics")}
        description={t("Quality trends across projects, runs and automation coverage.")}
        actions={
          <>
            <Tabs value={range} onValueChange={setRange}>
              <TabsList variant="segmented">
                <TabsTrigger value="7">7D</TabsTrigger>
                <TabsTrigger value="14">14D</TabsTrigger>
                <TabsTrigger value="30">30D</TabsTrigger>
                <TabsTrigger value="90">90D</TabsTrigger>
              </TabsList>
            </Tabs>
            <Select value={project} onValueChange={setProject}>
              <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("All projects")}</SelectItem>
                {(projects ?? []).map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button onClick={exportCsv} disabled={!data}>
              <Download />{" "}{t("Export CSV")}
            </Button>
          </>
        }
      />

      {/* Manual, automation and flaky are shown apart on purpose: a blended score hides which one moved. */}
      <div className="mb-4 grid gap-4 lg:grid-cols-3">
        <MetricPanel
          title={t("Manual testing")}
          description={t("Runs started by a person")}
          loading={loading}
          rows={kindRows(manual, [
            { l: t("Manual test cases"), v: sum ? sum.manualCases.toLocaleString() : "—" },
          ])}
        />
        <MetricPanel
          title={t("Automation")}
          description={t("CI runs and the test cases marked automated")}
          loading={loading}
          rows={[
            { l: t("Automated test cases"), v: sum ? `${sum.automatedCases.toLocaleString()} / ${sum.totalCases.toLocaleString()} (${sum.automationRate}%)` : "—" },
            ...kindRows(automated, []),
          ]}
        />
        <MetricPanel
          title={t("Flaky")}
          description={t("Results marked flaky in the selected window")}
          loading={loading}
          rows={[
            { l: t("Flaky results"), v: sum ? ((manual?.flaky ?? 0) + (automated?.flaky ?? 0)).toLocaleString() : "—" },
            { l: t("Flaky rate, all runs"), v: sum ? `${sum.flakyRate}%` : "—" },
            { l: t("Flaky in manual runs"), v: manual ? `${manual.flaky.toLocaleString()} (${manual.flakyRate ?? 0}%)` : "—" },
            { l: t("Flaky in automated runs"), v: automated ? `${automated.flaky.toLocaleString()} (${automated.flakyRate ?? 0}%)` : "—" },
          ]}
        />
      </div>

      <div className="mb-4 grid gap-4 xl:grid-cols-3">
        <Panel
          className="xl:col-span-2"
          title={t("Test pass rate trends")}
          description={t("Daily pass rate across runs")}
          actions={
            <Tip content={tableView ? t("Show chart") : t("Show data table")}>
              <Button size="icon-xs" variant="ghost" onClick={() => setTableView((t) => !t)}>{tableView ? <BarChart3 /> : <Table2 />}</Button>
            </Tip>
          }
          bodyClassName="px-2 pb-3 pt-3"
        >
          {trends.length === 0 ? (
            <div className="flex h-[260px] items-center justify-center text-sm text-muted-foreground">
              {t("No runs recorded in the selected")}{" "}{range}{t("-day window.")}
            </div>
          ) : tableView ? (
            <div className="max-h-[260px] overflow-auto px-2">
              <table className="w-full text-xs">
                <thead className="sticky top-0 bg-surface">
                  <tr>
                    <Th>{t("Date")}</Th>
                    <Th className="text-right">{t("Runs")}</Th>
                    <Th className="text-right">{t("Passed")}</Th>
                    <Th className="text-right">{t("Failed")}</Th>
                    <Th className="text-right">{t("Pass Rate")}</Th>
                  </tr>
                </thead>
                <tbody>
                  {trends.map((r) => (
                    <tr key={r.date} className="border-t border-border">
                      <td className="px-3 py-1.5 text-muted-foreground">{r.date}</td>
                      <td className="tabular px-3 py-1.5 text-right">{r.runs}</td>
                      <td className="tabular px-3 py-1.5 text-right text-pass">{r.passed}</td>
                      <td className="tabular px-3 py-1.5 text-right text-fail">{r.failed}</td>
                      <td className="tabular px-3 py-1.5 text-right">{r.passRate != null ? `${r.passRate}%` : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <ChartFrame height={260}>
              <ResponsiveContainer>
                <LineChart data={trends} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                  <CartesianGrid {...gridProps} />
                  <XAxis dataKey="date" {...axisProps} tickMargin={8} />
                  <YAxis {...axisProps} domain={[0, 100]} tickFormatter={(v) => `${v}%`} width={48} />
                  <ReferenceLine y={90} stroke="var(--chart-axis)" strokeDasharray="4 4" label={{ value: "Target 90%", position: "insideTopRight", fill: "var(--chart-axis)", fontSize: 10 }} />
                  <Tooltip cursor={{ stroke: "var(--border-strong)" }} content={<ChartTooltip valueFormatter={(v) => `${v}%`} />} />
                  <Line type="monotone" dataKey="passRateNum" name="Pass rate" stroke="var(--chart-1)" strokeWidth={2} dot={false} activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--surface)" }} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </ChartFrame>
          )}
        </Panel>

        <Panel title={t("Result breakdown")} description={t("{n} executed results", { n: executedTotal.toLocaleString() })} bodyClassName="p-4">
          {executedTotal === 0 ? (
            <div className="flex h-[220px] items-center justify-center text-sm text-muted-foreground">{t("No results yet.")}</div>
          ) : (
            <div className="space-y-3">
              {[
                { label: t("Passed"), value: dist?.passed ?? 0, pct: dist?.passedPct ?? 0, color: "var(--chart-pass)" },
                { label: t("Failed"), value: dist?.failed ?? 0, pct: dist?.failedPct ?? 0, color: "var(--chart-fail)" },
                { label: t("Flaky"), value: dist?.flaky ?? 0, pct: dist?.flakyPct ?? 0, color: "var(--flaky)" },
                { label: t("Blocked"), value: dist?.blocked ?? 0, pct: dist?.blockedPct ?? 0, color: "var(--chart-3)" },
                { label: t("Retest"), value: dist?.retest ?? 0, pct: dist?.retestPct ?? 0, color: "var(--chart-4)" },
                { label: t("Skipped"), value: dist?.skipped ?? 0, pct: dist?.skippedPct ?? 0, color: "var(--skip)" },
              ].map((d) => (
                <div key={d.label} className="group">
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="text-muted-foreground group-hover:text-foreground">{t(d.label)}</span>
                    <span className="tabular flex items-center gap-1.5">
                      <span className="font-medium text-foreground">{d.value.toLocaleString()}</span>
                      <span className="rounded bg-elevated px-1.5 py-0.5 text-2xs text-muted-foreground">{d.pct}%</span>
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-elevated">
                    <div className="h-full rounded-full transition-all" style={{ width: `${d.pct}%`, background: d.color }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>

      <div className="mb-4 grid gap-4 xl:grid-cols-2">
        <Panel title={t("Daily result volume")} description={t("Passed, failed, flaky and skipped per day")} bodyClassName="px-2 pb-3 pt-3">
          <Legend className="mb-2 px-3" items={resultSeries} />
          {trends.length === 0 ? (
            <div className="flex h-[240px] items-center justify-center text-sm text-muted-foreground">{t("No data in range.")}</div>
          ) : (
            <ChartFrame height={240}>
              <ResponsiveContainer>
                <BarChart data={trends} margin={{ top: 8, right: 12, left: -16, bottom: 0 }} barCategoryGap="24%">
                  <CartesianGrid {...gridProps} />
                  <XAxis dataKey="date" {...axisProps} tickMargin={8} />
                  <YAxis {...axisProps} width={40} />
                  <Tooltip cursor={{ fill: "var(--hover)" }} content={<ChartTooltip showTotal />} />
                  {resultSeries.map((s, i) => (
                    <Bar key={s.key} dataKey={s.key} name={t(s.label)} stackId="f" fill={s.color} stroke="var(--surface)" strokeWidth={1} radius={i === resultSeries.length - 1 ? [3, 3, 0, 0] : 0} maxBarSize={26} isAnimationActive={false} />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </ChartFrame>
          )}
        </Panel>

        <Panel title={t("Average run duration")} description={t("Daily average duration (seconds)")} bodyClassName="px-2 pb-3 pt-3">
          {trends.length === 0 ? (
            <div className="flex h-[240px] items-center justify-center text-sm text-muted-foreground">{t("No data in range.")}</div>
          ) : (
            <ChartFrame height={240}>
              <ResponsiveContainer>
                <AreaChart data={trends} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="gDur" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.2} />
                      <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid {...gridProps} />
                  <XAxis dataKey="date" {...axisProps} tickMargin={8} />
                  <YAxis {...axisProps} width={48} tickFormatter={(v) => `${v}s`} />
                  <Tooltip cursor={{ stroke: "var(--border-strong)" }} content={<ChartTooltip valueFormatter={(v) => `${v} s`} />} />
                  <Area type="monotone" dataKey="avgDurationSec" name="Avg duration" stroke="var(--chart-1)" strokeWidth={2} fill="url(#gDur)" isAnimationActive={false} />
                </AreaChart>
              </ResponsiveContainer>
            </ChartFrame>
          )}
        </Panel>
      </div>

      <Panel title={t("Project comparison")} description={t("Click a column to sort")}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="border-b border-border">
              <tr>
                <SortHeader label={t("Project")} k="name" sort={sort} onSort={toggle} />
                <SortHeader label={t("Test cases")} k="testCases" sort={sort} onSort={toggle} />
                <SortHeader label={t("Runs")} k="runs" sort={sort} onSort={toggle} />
                <SortHeader label={t("Pass rate")} k="passRateVal" sort={sort} onSort={toggle} />
                <SortHeader label={t("Automation")} k="automationRate" sort={sort} onSort={toggle} />
                <SortHeader label={t("Flaky %")} k="flakyRate" sort={sort} onSort={toggle} />
                <SortHeader label={t("Avg duration")} k="avgDurationMs" sort={sort} onSort={toggle} />
              </tr>
            </thead>
            <tbody>
              {sorted.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-3 py-8 text-center text-sm text-muted-foreground">{t("No projects found.")}</td>
                </tr>
              ) : (
                sorted.map((r) => (
                  <tr key={r.id} className="border-b border-border transition last:border-0 hover:bg-hover/40">
                    <td className="px-3 py-2.5">
                      <span className="inline-flex items-center gap-2 font-medium">
                        <span className="flex size-5 items-center justify-center rounded-md font-mono text-[8px] font-bold text-white" style={{ background: r.color }}>{r.key}</span>
                        {r.name}
                      </span>
                    </td>
                    <td className="tabular px-3 py-2.5 text-xs">{r.testCases.toLocaleString()}</td>
                    <td className="tabular px-3 py-2.5 text-xs">{r.runs.toLocaleString()}</td>
                    <td className="px-3 py-2.5">
                      {r.passRate != null ? (
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-16 overflow-hidden rounded-full bg-elevated">
                            <div className="h-full rounded-full bg-primary" style={{ width: `${r.passRate}%` }} />
                          </div>
                          <span className={cn("tabular text-xs", r.passRate < 85 && "text-fail")}>{r.passRate}%</span>
                        </div>
                      ) : (
                        <span className="text-xs text-faint">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-16 overflow-hidden rounded-full bg-elevated">
                          <div className="h-full rounded-full bg-primary" style={{ width: `${r.automationRate}%` }} />
                        </div>
                        <span className="tabular text-xs">{r.automationRate}%</span>
                      </div>
                    </td>
                    <td className={cn("tabular px-3 py-2.5 text-xs", r.flakyRate > 3 && "text-flaky")}>{r.flakyRate}%</td>
                    <td className="tabular px-3 py-2.5 text-xs text-muted-foreground">
                      {r.avgDurationMs ? formatDuration(Math.round(r.avgDurationMs / 1000)) : "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Panel>
    </PageContainer>
  );
}
