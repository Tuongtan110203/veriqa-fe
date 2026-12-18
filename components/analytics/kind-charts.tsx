"use client";
import * as React from "react";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChartFrame, ChartTooltip, Legend, axisProps, gridProps } from "@/components/shared/chart";
import { Panel } from "@/components/shared/primitives";
import type { AnalyticsOverview, CaseStatusCounts, KindDay, KindStats } from "@/lib/api/analytics.api";
import { t } from "@/lib/i18n";
import { cn, formatDuration } from "@/lib/utils";

/** Result colours, the same meaning everywhere on this page. */
const RESULT_COLORS = {
  passed: "var(--chart-pass)",
  failed: "var(--chart-fail)",
  flaky: "var(--flaky)",
  blocked: "var(--chart-3)",
  retest: "var(--chart-4)",
  skipped: "var(--skip)",
  notRun: "var(--border-strong)",
};

const RESULT_LABELS: Record<keyof typeof RESULT_COLORS, string> = {
  passed: "Passed",
  failed: "Failed",
  flaky: "Flaky",
  blocked: "Blocked",
  retest: "Retest",
  skipped: "Skipped",
  notRun: "Not run",
};

type MetricRow = { l: string; v: string };

const pctText = (v: number | null | undefined) => (v == null ? "—" : `${v}%`);

/** The numbers every kind card shows; `extra` rows come first. */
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

function MetricList({ rows, loading }: { rows: MetricRow[]; loading: boolean }) {
  return (
    <dl className="divide-y divide-border">
      {rows.map((r) => (
        <div key={r.l} className="flex items-center justify-between gap-3 py-2 text-sm">
          <dt className="text-muted-foreground">{r.l}</dt>
          <dd className="tabular text-right font-medium">{loading ? "…" : r.v}</dd>
        </div>
      ))}
    </dl>
  );
}

function ChartTitle({ children }: { children: React.ReactNode }) {
  return <div className="mb-2 mt-5 text-xs font-medium text-muted-foreground">{children}</div>;
}

function Empty({ children }: { children: React.ReactNode }) {
  return <div className="flex h-[180px] items-center justify-center text-sm text-muted-foreground">{children}</div>;
}

/** Stacked bars per day for a list of series. */
function DailyStacked({
  data,
  series,
}: {
  data: Array<Record<string, string | number | null>>;
  series: Array<{ key: string; label: string; color: string }>;
}) {
  if (data.length === 0) return <Empty>{t("No data in range.")}</Empty>;
  return (
    <>
      <Legend className="mb-2" items={series.map((s) => ({ ...s, label: t(s.label) }))} />
      <ChartFrame height={180}>
        <ResponsiveContainer>
          <BarChart data={data} margin={{ top: 4, right: 8, left: -18, bottom: 0 }} barCategoryGap="28%">
            <CartesianGrid {...gridProps} />
            <XAxis dataKey="date" {...axisProps} tickMargin={6} />
            <YAxis {...axisProps} width={36} allowDecimals={false} />
            <Tooltip cursor={{ fill: "var(--hover)" }} content={<ChartTooltip showTotal />} />
            {series.map((s, i) => (
              <Bar
                key={s.key}
                dataKey={s.key}
                name={t(s.label)}
                stackId="r"
                fill={s.color}
                stroke="var(--surface)"
                strokeWidth={1}
                radius={i === series.length - 1 ? [3, 3, 0, 0] : 0}
                maxBarSize={22}
                isAnimationActive={false}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </ChartFrame>
    </>
  );
}

/** A donut with its legend; zero slices are left out. */
function Donut({
  slices,
  centerLabel,
  height = 170,
}: {
  slices: Array<{ key: string; label: string; value: number; color: string }>;
  centerLabel: string;
  height?: number;
}) {
  // the total is the sum of the slices, so the percentages always add up to 100
  const total = slices.reduce((n, s) => n + s.value, 0);
  const shown = slices.filter((s) => s.value > 0);
  if (total === 0 || shown.length === 0) return <Empty>{t("No results yet.")}</Empty>;
  return (
    <div className="grid items-center gap-4 sm:grid-cols-[170px_1fr]">
      <div className="relative" style={{ height }}>
        <ChartFrame height={height}>
          <ResponsiveContainer>
            <PieChart>
              <Pie data={shown} dataKey="value" nameKey="label" innerRadius="62%" outerRadius="92%" stroke="var(--surface)" strokeWidth={2} isAnimationActive={false}>
                {shown.map((s) => (
                  <Cell key={s.key} fill={s.color} />
                ))}
              </Pie>
              <Tooltip content={<ChartTooltip />} />
            </PieChart>
          </ResponsiveContainer>
        </ChartFrame>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="tabular text-xl font-semibold">{total.toLocaleString()}</span>
          <span className="text-2xs text-muted-foreground">{centerLabel}</span>
        </div>
      </div>
      <ul className="space-y-1.5 text-xs">
        {slices.map((s) => (
          <li key={s.key} className={cn("flex items-center justify-between gap-3", s.value === 0 && "text-faint")}>
            <span className="flex items-center gap-2">
              <span className="size-2.5 rounded-full" style={{ background: s.color }} />
              {t(s.label)}
            </span>
            <span className="tabular font-medium text-foreground">
              {s.value.toLocaleString()}
              <span className="ml-1.5 font-normal text-muted-foreground">{total > 0 ? `${Math.round((s.value / total) * 100)}%` : "—"}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function resultSlices(stats: KindStats | undefined) {
  return [
    { key: "passed", label: RESULT_LABELS.passed, value: stats?.passed ?? 0, color: RESULT_COLORS.passed },
    { key: "failed", label: RESULT_LABELS.failed, value: stats?.failed ?? 0, color: RESULT_COLORS.failed },
    { key: "flaky", label: RESULT_LABELS.flaky, value: stats?.flaky ?? 0, color: RESULT_COLORS.flaky },
    { key: "blocked", label: RESULT_LABELS.blocked, value: stats?.blocked ?? 0, color: RESULT_COLORS.blocked },
    { key: "retest", label: RESULT_LABELS.retest, value: stats?.retest ?? 0, color: RESULT_COLORS.retest },
    { key: "skipped", label: RESULT_LABELS.skipped, value: stats?.skipped ?? 0, color: RESULT_COLORS.skipped },
  ];
}

/** The three kind cards: manual, automation, flaky. Each shows its own numbers and charts. */
export function KindCards({ data, loading }: { data: AnalyticsOverview | null; loading: boolean }) {
  const sum = data?.summary;
  const manual = data?.byKind.manual;
  const automated = data?.byKind.automated;
  const days = data?.dailyByKind ?? [];
  const label = (d: string) => d.slice(5);

  const manualDaily = days.map((d) => ({ date: label(d.date), passed: d.manual.passed, failed: d.manual.failed, blocked: d.manual.blocked, skipped: d.manual.skipped }));
  const flakyDaily = days.map((d) => ({ date: label(d.date), manual: d.manual.flaky, automated: d.automated.flaky }));
  const ciPassDaily = days.map((d) => ({ date: label(d.date), passRate: d.automated.passRate }));
  const projectCoverage = (data?.projects ?? []).map((p) => ({ name: p.key, automated: p.automated, manual: Math.max(0, p.testCases - p.automated) }));
  const flakyTotal = (manual?.flaky ?? 0) + (automated?.flaky ?? 0);
  const executedTotal = (manual?.executed ?? 0) + (automated?.executed ?? 0);

  return (
    <div className="mb-4 grid gap-4 xl:grid-cols-3">
      <Panel title={t("Manual testing")} description={t("Runs started by a person")} bodyClassName="p-5">
        <MetricList loading={loading} rows={kindRows(manual, [{ l: t("Manual test cases"), v: sum ? sum.manualCases.toLocaleString() : "—" }])} />
        <ChartTitle>{t("Results by day")}</ChartTitle>
        <DailyStacked
          data={manualDaily}
          series={[
            { key: "passed", label: "Passed", color: RESULT_COLORS.passed },
            { key: "failed", label: "Failed", color: RESULT_COLORS.failed },
            { key: "blocked", label: "Blocked", color: RESULT_COLORS.blocked },
            { key: "skipped", label: "Skipped", color: RESULT_COLORS.skipped },
          ]}
        />
        <ChartTitle>{t("Result mix")}</ChartTitle>
        <Donut slices={resultSlices(manual)} centerLabel={t("results")} />
      </Panel>

      <Panel title={t("Automation")} description={t("CI runs and the test cases marked automated")} bodyClassName="p-5">
        <MetricList
          loading={loading}
          rows={kindRows(automated, [
            { l: t("Automated test cases"), v: sum ? `${sum.automatedCases.toLocaleString()} / ${sum.totalCases.toLocaleString()} (${sum.automationRate}%)` : "—" },
          ])}
        />
        <ChartTitle>{t("Pass rate by day, CI runs")}</ChartTitle>
        {ciPassDaily.length === 0 ? (
          <Empty>{t("No data in range.")}</Empty>
        ) : (
          <ChartFrame height={160}>
            <ResponsiveContainer>
              <LineChart data={ciPassDaily} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="date" {...axisProps} tickMargin={6} />
                <YAxis {...axisProps} width={40} domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
                <ReferenceLine y={90} stroke="var(--chart-axis)" strokeDasharray="4 4" />
                <Tooltip cursor={{ stroke: "var(--border-strong)" }} content={<ChartTooltip valueFormatter={(v) => `${v}%`} />} />
                <Line type="monotone" dataKey="passRate" name={t("Pass rate")} stroke="var(--chart-1)" strokeWidth={2} dot={false} connectNulls isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </ChartFrame>
        )}
        <ChartTitle>{t("Automation coverage by project")}</ChartTitle>
        {projectCoverage.length === 0 ? (
          <Empty>{t("No projects found.")}</Empty>
        ) : (
          <>
            <Legend className="mb-2" items={[{ key: "automated", label: t("Automated"), color: "var(--chart-1)" }, { key: "manual", label: t("Manual"), color: "var(--border-strong)" }]} />
            <ChartFrame height={Math.max(120, projectCoverage.length * 34 + 30)}>
              <ResponsiveContainer>
                <BarChart data={projectCoverage} layout="vertical" margin={{ top: 4, right: 12, left: 0, bottom: 0 }} barCategoryGap="30%">
                  <CartesianGrid {...gridProps} horizontal={false} />
                  <XAxis type="number" {...axisProps} allowDecimals={false} />
                  <YAxis type="category" dataKey="name" {...axisProps} width={52} />
                  <Tooltip cursor={{ fill: "var(--hover)" }} content={<ChartTooltip showTotal />} />
                  <Bar dataKey="automated" name={t("Automated")} stackId="c" fill="var(--chart-1)" maxBarSize={18} isAnimationActive={false} />
                  <Bar dataKey="manual" name={t("Manual")} stackId="c" fill="var(--border-strong)" radius={[0, 3, 3, 0]} maxBarSize={18} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </ChartFrame>
          </>
        )}
      </Panel>

      <Panel title={t("Flaky")} description={t("Results marked flaky in the selected window")} bodyClassName="p-5">
        <MetricList
          loading={loading}
          rows={[
            { l: t("Flaky results"), v: sum ? flakyTotal.toLocaleString() : "—" },
            { l: t("Flaky rate, all runs"), v: sum && executedTotal > 0 ? `${Math.round((flakyTotal / executedTotal) * 1000) / 10}%` : "—" },
            { l: t("Flaky in manual runs"), v: manual ? `${manual.flaky.toLocaleString()} (${pctText(manual.flakyRate)})` : "—" },
            { l: t("Flaky in automated runs"), v: automated ? `${automated.flaky.toLocaleString()} (${pctText(automated.flakyRate)})` : "—" },
          ]}
        />
        <ChartTitle>{t("Flaky results by day")}</ChartTitle>
        <DailyStacked
          data={flakyDaily}
          series={[
            { key: "manual", label: "Manual", color: "var(--border-strong)" },
            { key: "automated", label: "Automated", color: "var(--flaky)" },
          ]}
        />
        <ChartTitle>{t("Most flaky tests")}</ChartTitle>
        <TopFlakyTable rows={data?.topFlaky ?? []} loading={loading} />
      </Panel>
    </div>
  );
}

function TopFlakyTable({ rows, loading }: { rows: AnalyticsOverview["topFlaky"]; loading: boolean }) {
  if (loading) return <Empty>{t("Loading…")}</Empty>;
  if (rows.length === 0) return <Empty>{t("No flaky tests in this window.")}</Empty>;
  return (
    <ul className="divide-y divide-border text-sm">
      {rows.map((r) => (
        <li key={`${r.projectKey}-${r.caseCode ?? ""}-${r.title}`} className="py-2">
          <div className="flex items-center justify-between gap-3">
            <span className="min-w-0 truncate">
              {r.caseCode && <span className="mr-1.5 font-mono text-2xs text-muted-foreground">{r.caseCode}</span>}
              {r.title}
            </span>
            <span className="tabular shrink-0 text-xs text-muted-foreground">
              {r.flaky} / {r.executed} · {r.flakyRate}%
            </span>
          </div>
          <div className="mt-1 flex items-center gap-2 text-2xs text-faint">
            <span>{r.projectKey}</span>
            <div className="h-1 flex-1 overflow-hidden rounded-full bg-elevated">
              <div className="h-full rounded-full" style={{ width: `${Math.min(100, r.flakyRate)}%`, background: "var(--flaky)" }} />
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Test case health: every case by its latest result, the usual "status of test cases" view. */
export function CaseHealthPanel({ caseStatus, loading }: { caseStatus: CaseStatusCounts | undefined; loading: boolean }) {
  const slices = caseStatus
    ? [
        { key: "passed", label: RESULT_LABELS.passed, value: caseStatus.passed, color: RESULT_COLORS.passed },
        { key: "failed", label: RESULT_LABELS.failed, value: caseStatus.failed, color: RESULT_COLORS.failed },
        { key: "flaky", label: RESULT_LABELS.flaky, value: caseStatus.flaky, color: RESULT_COLORS.flaky },
        { key: "blocked", label: RESULT_LABELS.blocked, value: caseStatus.blocked, color: RESULT_COLORS.blocked },
        { key: "retest", label: RESULT_LABELS.retest, value: caseStatus.retest, color: RESULT_COLORS.retest },
        { key: "skipped", label: RESULT_LABELS.skipped, value: caseStatus.skipped, color: RESULT_COLORS.skipped },
        { key: "notRun", label: RESULT_LABELS.notRun, value: caseStatus.notRun, color: RESULT_COLORS.notRun },
      ]
    : [];
  return (
    <Panel title={t("Test case health")} description={t("Every active test case by its latest result")} className="mb-4" bodyClassName="p-5">
      {loading ? (
        <Empty>{t("Loading…")}</Empty>
      ) : (
        <Donut slices={slices} centerLabel={t("test cases")} height={190} />
      )}
    </Panel>
  );
}
