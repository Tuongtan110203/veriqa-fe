"use client";
import * as React from "react";
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AlertTriangle, BarChart3, CheckCircle2, Table2, Timer, Zap } from "lucide-react";
import { ChartFrame, ChartTooltip, Legend, axisProps, gridProps } from "@/components/shared/chart";
import { Panel, Th } from "@/components/shared/primitives";
import { Button } from "@/components/ui/button";
import { Tooltip as Tip } from "@/components/ui/tooltip";
import type { AnalyticsOverview } from "@/lib/api/analytics.api";
import { t } from "@/lib/i18n";
import { formatDuration } from "@/lib/utils";
import { ChartSkeleton, EmptyChart, KIND_COLORS, PLOT_MARGIN, RESULT_COLORS, SegmentBar, Sparkline, pctText, shortDate } from "./chart-bits";

type Data = AnalyticsOverview | null;

function KpiTile({
  icon,
  label,
  value,
  detail,
  spark,
  color,
  progress,
  loading,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  detail: string;
  spark?: number[];
  color?: string;
  progress?: number;
  loading: boolean;
}) {
  return (
    <div className="flex min-w-0 flex-col bg-surface px-4 py-4">
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground [&_svg]:size-3.5">
        {icon}
        {label}
      </div>
      <div className="mt-2 flex h-9 items-center justify-between gap-3">
        {loading ? (
          <div className="skeleton h-8 w-24 rounded-md" aria-hidden />
        ) : (
          <div className="tabular whitespace-nowrap text-[1.625rem] font-semibold leading-none tracking-[-0.02em]">{value}</div>
        )}
        {!loading && spark && color && <Sparkline data={spark} color={color} label={t("{label} trend", { label })} />}
        {progress != null && !loading && (
          <div className="h-1.5 w-24 shrink-0 overflow-hidden rounded-full bg-elevated" role="img" aria-label={`${label}: ${progress}%`}>
            <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, progress)}%` }} />
          </div>
        )}
      </div>
      <div className="mt-1.5 text-xs text-faint">{loading ? " " : detail}</div>
    </div>
  );
}

/** Four headline numbers, each with its trend over the window. */
export function KpiRow({ data, loading }: { data: Data; loading: boolean }) {
  const sum = data?.summary;
  const dist = data?.distribution;
  // sparklines follow the days that had runs; an empty day is not a zero pass rate
  const trends = (data?.trends ?? []).filter((d) => d.runs > 0);
  return (
    <div className="mb-4 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 xl:grid-cols-4">
      <KpiTile
        loading={loading}
        icon={<CheckCircle2 />}
        label={t("Pass rate")}
        value={pctText(sum?.passRate)}
        detail={sum ? t("{n} results · {r} runs", { n: (dist?.executedTotal ?? 0).toLocaleString(), r: sum.totalRuns.toLocaleString() }) : ""}
        spark={trends.map((d) => d.passRate ?? 0)}
        color="var(--chart-pass)"
      />
      <KpiTile
        loading={loading}
        icon={<Zap />}
        label={t("Automation coverage")}
        value={sum ? `${sum.automationRate}%` : "—"}
        detail={sum ? t("{a} of {n} test cases automated", { a: sum.automatedCases.toLocaleString(), n: sum.totalCases.toLocaleString() }) : ""}
        progress={sum?.automationRate}
      />
      <KpiTile
        loading={loading}
        icon={<AlertTriangle />}
        label={t("Flaky rate")}
        value={sum ? `${sum.flakyRate}%` : "—"}
        detail={t("{n} flaky results", { n: (dist?.flaky ?? 0).toLocaleString() })}
        spark={trends.map((d) => d.flaky)}
        color="var(--chart-warn)"
      />
      <KpiTile
        loading={loading}
        icon={<Timer />}
        label={t("Avg. run duration")}
        value={sum?.avgDurationMs ? formatDuration(Math.round(sum.avgDurationMs / 1000)) : "—"}
        detail={sum ? t("{n} runs in this period", { n: sum.totalRuns.toLocaleString() }) : ""}
        spark={trends.map((d) => Math.round((d.avgDurationMs ?? 0) / 1000))}
        color="var(--chart-1)"
      />
    </div>
  );
}

/** Daily pass rate, manual and CI as two lines, with a table view for screen readers and exact numbers. */
export function PassRateTrend({ data, loading, days, className }: { data: Data; loading: boolean; days: number; className?: string }) {
  const [table, setTable] = React.useState(false);
  const rows = (data?.dailyByKind ?? []).map((d) => ({
    date: shortDate(d.date),
    fullDate: d.date,
    manual: d.manual.passRate,
    ci: d.automated.passRate,
    manualRuns: d.manual.runs,
    ciRuns: d.automated.runs,
  }));
  const series = [
    { key: "ci", label: t("CI runs"), color: KIND_COLORS.ci },
    { key: "manual", label: t("Manual runs"), color: KIND_COLORS.manual },
  ];
  const daysWithRuns = rows.filter((r) => r.manualRuns + r.ciRuns > 0);

  return (
    <Panel
      className={className}
      title={t("Pass rate over time")}
      description={t("Daily, last {n} days", { n: days })}
      actions={
        <Tip content={table ? t("Show chart") : t("Show data table")}>
          <Button size="icon-xs" variant="ghost" onClick={() => setTable((v) => !v)} aria-label={table ? t("Show chart") : t("Show data table")}>
            {table ? <BarChart3 /> : <Table2 />}
          </Button>
        </Tip>
      }
      bodyClassName="p-4"
    >
      {loading ? (
        <ChartSkeleton height={280} />
      ) : daysWithRuns.length === 0 ? (
        <EmptyChart height={280} title={t("No runs in this period")} hint={t("Start a manual run or connect CI to see the daily pass rate.")} />
      ) : table ? (
        <div className="max-h-[17.5rem] overflow-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-surface">
              <tr>
                <Th>{t("Date")}</Th>
                <Th className="text-right">{t("CI runs")}</Th>
                <Th className="text-right">{t("CI pass rate")}</Th>
                <Th className="text-right">{t("Manual runs")}</Th>
                <Th className="text-right">{t("Manual pass rate")}</Th>
              </tr>
            </thead>
            <tbody>
              {daysWithRuns.map((r) => (
                <tr key={r.fullDate} className="border-t border-border">
                  <td className="px-3 py-2 text-muted-foreground">{r.fullDate}</td>
                  <td className="tabular px-3 py-2 text-right">{r.ciRuns}</td>
                  <td className="tabular px-3 py-2 text-right">{pctText(r.ci)}</td>
                  <td className="tabular px-3 py-2 text-right">{r.manualRuns}</td>
                  <td className="tabular px-3 py-2 text-right">{pctText(r.manual)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <figure aria-label={t("Daily pass rate of CI and manual runs")}>
          <Legend className="mb-3" items={series} />
          <ChartFrame height={252}>
            <ResponsiveContainer>
              <LineChart data={rows} margin={PLOT_MARGIN}>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="date" {...axisProps} tickMargin={8} interval="preserveStartEnd" minTickGap={24} />
                <YAxis {...axisProps} width={44} domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={(v) => `${v}%`} />
                <ReferenceLine
                  y={90}
                  stroke="var(--chart-axis)"
                  strokeDasharray="4 4"
                  label={{ value: t("Target 90%"), position: "insideBottomLeft", fill: "var(--chart-axis)", fontSize: "0.6875rem" }}
                />
                <Tooltip cursor={{ stroke: "var(--border-strong)" }} content={<ChartTooltip valueFormatter={(v) => `${v}%`} />} />
                {series.map((s) => (
                  <Line
                    key={s.key}
                    type="monotone"
                    dataKey={s.key}
                    name={s.label}
                    stroke={s.color}
                    strokeWidth={2.25}
                    dot={{ r: 3, strokeWidth: 1.5, stroke: "var(--surface)", fill: s.color }}
                    activeDot={{ r: 4.5, strokeWidth: 2, stroke: "var(--surface)" }}
                    connectNulls
                    isAnimationActive={false}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </ChartFrame>
        </figure>
      )}
    </Panel>
  );
}

/** Every executed result in the window, by status. */
export function ResultBreakdown({ data, loading }: { data: Data; loading: boolean }) {
  const d = data?.distribution;
  const total = d?.executedTotal ?? 0;
  const parts = [
    { key: "passed", label: t("Passed"), value: d?.passed ?? 0, pct: d?.passedPct ?? 0, color: RESULT_COLORS.passed },
    { key: "failed", label: t("Failed"), value: d?.failed ?? 0, pct: d?.failedPct ?? 0, color: RESULT_COLORS.failed },
    { key: "flaky", label: t("Flaky"), value: d?.flaky ?? 0, pct: d?.flakyPct ?? 0, color: RESULT_COLORS.flaky },
    { key: "blocked", label: t("Blocked"), value: d?.blocked ?? 0, pct: d?.blockedPct ?? 0, color: RESULT_COLORS.blocked },
    { key: "retest", label: t("Retest"), value: d?.retest ?? 0, pct: d?.retestPct ?? 0, color: RESULT_COLORS.retest },
    { key: "skipped", label: t("Skipped"), value: d?.skipped ?? 0, pct: d?.skippedPct ?? 0, color: RESULT_COLORS.skipped },
  ];

  return (
    <Panel title={t("Results")} description={t("{n} executed results", { n: total.toLocaleString() })} bodyClassName="p-4">
      {loading ? (
        <ChartSkeleton height={280} />
      ) : total === 0 ? (
        <EmptyChart height={280} title={t("No results yet")} hint={t("Results appear here once a run has executed tests.")} />
      ) : (
        <>
          <SegmentBar parts={parts} label={t("Share of results by status")} className="h-3" />
          <ul className="mt-5 divide-y divide-border">
            {parts.map((p) => (
              <li key={p.key} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <span className={p.value === 0 ? "flex items-center gap-2.5 text-faint" : "flex items-center gap-2.5"}>
                  <span className="size-2.5 rounded-full" style={{ background: p.color }} />
                  {p.label}
                </span>
                <span className="tabular flex items-baseline gap-3">
                  <span className="font-medium">{p.value.toLocaleString()}</span>
                  <span className="w-10 text-right text-xs text-muted-foreground">{p.pct}%</span>
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Panel>
  );
}
