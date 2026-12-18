"use client";
import * as React from "react";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChartFrame, ChartTooltip, Legend, axisProps, gridProps } from "@/components/shared/chart";
import { Panel } from "@/components/shared/primitives";
import type { AnalyticsOverview, CaseStatusCounts } from "@/lib/api/analytics.api";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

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

/** Plot margins: a little left room so axis labels are never cut off. */
const PLOT_MARGIN = { top: 8, right: 12, left: 4, bottom: 0 };

const pctText = (v: number | null | undefined) => (v == null ? "—" : `${v}%`);

function Empty({ children, height = 180 }: { children: React.ReactNode; height?: number }) {
  return (
    <div className="flex items-center justify-center rounded-lg border border-dashed border-border text-sm text-muted-foreground" style={{ height }}>
      {children}
    </div>
  );
}

/** The one big number of a card, with a short caption and a detail line. */
function Headline({ value, label, detail }: { value: string; label: string; detail?: string }) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div>
        <div className="tabular text-4xl font-semibold tracking-tight">{value}</div>
        <div className="mt-1 text-xs text-muted-foreground">{label}</div>
      </div>
      {detail && <div className="tabular pb-1 text-right text-xs text-muted-foreground">{detail}</div>}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-6">
      <div className="mb-2 text-xs font-medium text-muted-foreground">{title}</div>
      {children}
    </div>
  );
}

/** Stacked bars per day. Days come from the overview; zero-height series still show their legend. */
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
      <ChartFrame height={200}>
        <ResponsiveContainer>
          <BarChart data={data} margin={PLOT_MARGIN} barCategoryGap="28%">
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
                maxBarSize={24}
                isAnimationActive={false}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </ChartFrame>
    </>
  );
}

/** Horizontal bars, one row per item. */
function HBars({
  rows,
  color,
  format = (v: number) => String(v),
  height,
}: {
  rows: Array<{ name: string; value: number }>;
  color: string;
  format?: (v: number) => string;
  height?: number;
}) {
  return (
    <ChartFrame height={height ?? Math.max(120, rows.length * 32 + 24)}>
      <ResponsiveContainer>
        <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 16, left: 4, bottom: 0 }} barCategoryGap="32%">
          <CartesianGrid {...gridProps} horizontal={false} />
          <XAxis type="number" {...axisProps} allowDecimals={false} tickFormatter={(v) => format(Number(v))} />
          <YAxis type="category" dataKey="name" {...axisProps} width={96} />
          <Tooltip cursor={{ fill: "var(--hover)" }} content={<ChartTooltip valueFormatter={(v) => format(Number(v))} />} />
          <Bar dataKey="value" name={t("Value")} fill={color} radius={[0, 4, 4, 0]} maxBarSize={18} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

/** A donut with its legend; the centre shows the sum of the slices. */
function Donut({
  slices,
  centerLabel,
  height = 180,
}: {
  slices: Array<{ key: string; label: string; value: number; color: string }>;
  centerLabel: string;
  height?: number;
}) {
  const total = slices.reduce((n, s) => n + s.value, 0);
  const shown = slices.filter((s) => s.value > 0);
  if (total === 0 || shown.length === 0) return <Empty height={height}>{t("No results yet.")}</Empty>;
  return (
    <div className="grid items-center gap-5 sm:grid-cols-[180px_1fr]">
      <div className="relative" style={{ height }}>
        <ChartFrame height={height}>
          <ResponsiveContainer>
            <PieChart>
              <Pie data={shown} dataKey="value" nameKey="label" innerRadius="64%" outerRadius="94%" stroke="var(--surface)" strokeWidth={2} isAnimationActive={false}>
                {shown.map((s) => (
                  <Cell key={s.key} fill={s.color} />
                ))}
              </Pie>
              <Tooltip content={<ChartTooltip />} />
            </PieChart>
          </ResponsiveContainer>
        </ChartFrame>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="tabular text-2xl font-semibold">{total.toLocaleString()}</span>
          <span className="text-2xs text-muted-foreground">{centerLabel}</span>
        </div>
      </div>
      <ul className="space-y-2 text-sm">
        {slices.map((s) => (
          <li key={s.key} className={cn("flex items-center justify-between gap-3", s.value === 0 && "text-faint")}>
            <span className="flex items-center gap-2">
              <span className="size-2.5 rounded-full" style={{ background: s.color }} />
              {t(s.label)}
            </span>
            <span className="tabular font-medium">
              {s.value.toLocaleString()}
              <span className="ml-2 text-xs font-normal text-muted-foreground">{total > 0 ? `${Math.round((s.value / total) * 100)}%` : "—"}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The three kind cards: manual, automation, flaky. Each has one headline number and its charts. */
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
  const projectFlaky = (data?.projects ?? [])
    .filter((p) => p.flakyRate > 0)
    .map((p) => ({ name: p.key, value: p.flakyRate }));
  const topFlaky = (data?.topFlaky ?? []).slice(0, 8).map((f) => ({ name: f.caseCode ?? f.title.slice(0, 16), value: f.flaky }));
  const flakyTotal = (manual?.flaky ?? 0) + (automated?.flaky ?? 0);
  const executedTotal = (manual?.executed ?? 0) + (automated?.executed ?? 0);
  const flakyRateAll = executedTotal > 0 ? Math.round((flakyTotal / executedTotal) * 1000) / 10 : null;

  const headline = (v: string) => (loading ? "…" : v);

  return (
    <div className="mb-4 grid gap-4 xl:grid-cols-3">
      <Panel title={t("Manual testing")} description={t("Runs started by a person")} bodyClassName="p-5">
        <Headline
          value={headline(pctText(manual?.passRate))}
          label={t("Pass rate")}
          detail={manual ? `${manual.executed.toLocaleString()} ${t("results")} · ${manual.totalRuns} ${t("runs")}` : undefined}
        />
        <Section title={t("Results by day")}>
          <DailyStacked
            data={manualDaily}
            series={[
              { key: "passed", label: "Passed", color: RESULT_COLORS.passed },
              { key: "failed", label: "Failed", color: RESULT_COLORS.failed },
              { key: "blocked", label: "Blocked", color: RESULT_COLORS.blocked },
              { key: "skipped", label: "Skipped", color: RESULT_COLORS.skipped },
            ]}
          />
        </Section>
        <Section title={t("Result mix")}>
          <Donut
            slices={[
              { key: "passed", label: RESULT_LABELS.passed, value: manual?.passed ?? 0, color: RESULT_COLORS.passed },
              { key: "failed", label: RESULT_LABELS.failed, value: manual?.failed ?? 0, color: RESULT_COLORS.failed },
              { key: "flaky", label: RESULT_LABELS.flaky, value: manual?.flaky ?? 0, color: RESULT_COLORS.flaky },
              { key: "blocked", label: RESULT_LABELS.blocked, value: manual?.blocked ?? 0, color: RESULT_COLORS.blocked },
              { key: "retest", label: RESULT_LABELS.retest, value: manual?.retest ?? 0, color: RESULT_COLORS.retest },
              { key: "skipped", label: RESULT_LABELS.skipped, value: manual?.skipped ?? 0, color: RESULT_COLORS.skipped },
            ]}
            centerLabel={t("results")}
          />
        </Section>
      </Panel>

      <Panel title={t("Automation")} description={t("CI runs and the test cases marked automated")} bodyClassName="p-5">
        <Headline
          value={headline(sum ? `${sum.automationRate}%` : "—")}
          label={t("Automated test cases")}
          detail={sum ? `${sum.automatedCases.toLocaleString()} / ${sum.totalCases.toLocaleString()}` : undefined}
        />
        <Section title={t("Pass rate by day, CI runs")}>
          {ciPassDaily.length === 0 ? (
            <Empty>{t("No data in range.")}</Empty>
          ) : (
            <ChartFrame height={200}>
              <ResponsiveContainer>
                <LineChart data={ciPassDaily} margin={PLOT_MARGIN}>
                  <CartesianGrid {...gridProps} />
                  <XAxis dataKey="date" {...axisProps} tickMargin={6} />
                  <YAxis {...axisProps} width={44} domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
                  <ReferenceLine y={90} stroke="var(--chart-axis)" strokeDasharray="4 4" />
                  <Tooltip cursor={{ stroke: "var(--border-strong)" }} content={<ChartTooltip valueFormatter={(v) => `${v}%`} />} />
                  <Line type="monotone" dataKey="passRate" name={t("Pass rate")} stroke="var(--chart-1)" strokeWidth={2} dot={{ r: 3, strokeWidth: 0, fill: "var(--chart-1)" }} connectNulls isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </ChartFrame>
          )}
        </Section>
        <Section title={t("Automation coverage by project")}>
          {projectCoverage.length === 0 ? (
            <Empty>{t("No projects found.")}</Empty>
          ) : (
            <>
              <Legend className="mb-2" items={[{ key: "automated", label: t("Automated"), color: "var(--chart-1)" }, { key: "manual", label: t("Manual"), color: "var(--border-strong)" }]} />
              <ChartFrame height={Math.max(120, projectCoverage.length * 36 + 24)}>
                <ResponsiveContainer>
                  <BarChart data={projectCoverage} layout="vertical" margin={{ top: 4, right: 16, left: 4, bottom: 0 }} barCategoryGap="32%">
                    <CartesianGrid {...gridProps} horizontal={false} />
                    <XAxis type="number" {...axisProps} allowDecimals={false} />
                    <YAxis type="category" dataKey="name" {...axisProps} width={96} />
                    <Tooltip cursor={{ fill: "var(--hover)" }} content={<ChartTooltip showTotal />} />
                    <Bar dataKey="automated" name={t("Automated")} stackId="c" fill="var(--chart-1)" maxBarSize={18} isAnimationActive={false} />
                    <Bar dataKey="manual" name={t("Manual")} stackId="c" fill="var(--border-strong)" radius={[0, 4, 4, 0]} maxBarSize={18} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartFrame>
            </>
          )}
        </Section>
      </Panel>

      <Panel title={t("Flaky")} description={t("Results marked flaky in the selected window")} bodyClassName="p-5">
        <Headline
          value={headline(pctText(flakyRateAll))}
          label={t("Flaky rate, all runs")}
          detail={sum ? `${flakyTotal.toLocaleString()} ${t("flaky results")}` : undefined}
        />
        <Section title={t("Flaky results by day")}>
          <DailyStacked
            data={flakyDaily}
            series={[
              { key: "manual", label: "Manual", color: "var(--border-strong)" },
              { key: "automated", label: "Automated", color: "var(--flaky)" },
            ]}
          />
        </Section>
        <Section title={t("Flaky rate by project")}>
          {projectFlaky.length === 0 ? <Empty height={120}>{t("No flaky tests in this window.")}</Empty> : <HBars rows={projectFlaky} color="var(--flaky)" format={(v) => `${v}%`} />}
        </Section>
        <Section title={t("Most flaky tests")}>
          {loading ? <Empty height={120}>{t("Loading…")}</Empty> : topFlaky.length === 0 ? <Empty height={120}>{t("No flaky tests in this window.")}</Empty> : <HBars rows={topFlaky} color="var(--flaky)" />}
        </Section>
      </Panel>
    </div>
  );
}

/** Test case health: every active case by its latest result. */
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
      {loading ? <Empty height={180}>{t("Loading…")}</Empty> : <Donut slices={slices} centerLabel={t("test cases")} height={200} />}
    </Panel>
  );
}
