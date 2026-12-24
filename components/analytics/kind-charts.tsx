"use client";
import * as React from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChartFrame, ChartTooltip, Legend, axisProps, gridProps } from "@/components/shared/chart";
import { Panel } from "@/components/shared/primitives";
import type { AnalyticsOverview, KindStats } from "@/lib/api/analytics.api";
import { t } from "@/lib/i18n";
import { ChartSkeleton, EmptyChart, KIND_COLORS, PLOT_MARGIN, RESULT_COLORS, SectionTitle, SegmentBar, type Part, pctText, shortDate } from "./chart-bits";

type Series = { key: string; label: string; color: string };

/** Card frame shared by the three kinds: one headline number, then sections. */
function KindCard({
  title,
  description,
  value,
  caption,
  detail,
  loading,
  children,
}: {
  title: string;
  description: string;
  value: string;
  caption: string;
  detail?: string;
  loading: boolean;
  children: React.ReactNode;
}) {
  return (
    <Panel title={title} description={description} className="h-full" bodyClassName="flex flex-1 flex-col p-5">
      <div className="flex items-end justify-between gap-4">
        <div>
          {loading ? (
            <div className="skeleton h-9 w-28 rounded-md" aria-hidden />
          ) : (
            <div className="tabular text-3xl font-semibold tracking-tight">{value}</div>
          )}
          <div className="mt-1.5 text-xs text-muted-foreground">{caption}</div>
        </div>
        {detail && !loading && <div className="tabular pb-0.5 text-right text-xs text-muted-foreground">{detail}</div>}
      </div>
      {children}
    </Panel>
  );
}

function CardSection({ title, aside, children }: { title: string; aside?: string; children: React.ReactNode }) {
  return (
    <section className="mt-5 flex flex-1 flex-col border-t border-border pt-4">
      <SectionTitle aside={aside}>{title}</SectionTitle>
      {children}
    </section>
  );
}

/** Stacked bars per day. An all-zero window shows an empty state instead of a blank axis. */
function DailyStacked({
  rows,
  series,
  loading,
  ariaLabel,
  emptyTitle,
  emptyHint,
}: {
  rows: Array<Record<string, string | number>>;
  series: Series[];
  loading: boolean;
  ariaLabel: string;
  emptyTitle: string;
  emptyHint: string;
}) {
  if (loading) return <ChartSkeleton height={196} />;
  const total = rows.reduce((n, r) => n + series.reduce((m, s) => m + Number(r[s.key] ?? 0), 0), 0);
  // the plot takes what is left of the card, so the three cards of the row end on one line
  if (rows.length === 0 || total === 0) return <div className="min-h-[196px] flex-1"><EmptyChart height="100%" title={emptyTitle} hint={emptyHint} /></div>;
  return (
    <figure aria-label={ariaLabel} className="flex min-h-[196px] flex-1 flex-col">
      <Legend className="mb-3" items={series} />
      <div className="relative min-h-[168px] flex-1">
      <ChartFrame height="100%" className="absolute inset-0">
        <ResponsiveContainer>
          <BarChart data={rows} margin={PLOT_MARGIN} barCategoryGap="30%">
            <CartesianGrid {...gridProps} />
            <XAxis dataKey="date" {...axisProps} tickMargin={6} interval="preserveStartEnd" minTickGap={20} />
            <YAxis {...axisProps} width={36} allowDecimals={false} />
            <Tooltip cursor={{ fill: "var(--hover)" }} content={<ChartTooltip showTotal />} />
            {series.map((s, i) => (
              <Bar
                key={s.key}
                dataKey={s.key}
                name={s.label}
                stackId="r"
                fill={s.color}
                radius={i === series.length - 1 ? [4, 4, 0, 0] : 0}
                maxBarSize={26}
                isAnimationActive={false}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </ChartFrame>
      </div>
    </figure>
  );
}

/** A labelled row with a bar; used for coverage and the flaky ranking. */
function BarRow({ label, sub, value, max, color, right }: { label: string; sub?: string; value: number; max: number; color: string; right: string }) {
  const width = max > 0 ? Math.max(2, (value / max) * 100) : 0;
  return (
    <li className="min-w-0 py-2">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="min-w-0 truncate">
          {sub && <span className="mr-1.5 font-mono text-xs text-muted-foreground">{sub}</span>}
          {label}
        </span>
        <span className="tabular shrink-0 text-xs text-muted-foreground">{right}</span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-elevated">
        <div className="h-full rounded-full" style={{ width: `${width}%`, background: color }} />
      </div>
    </li>
  );
}

function statusParts(s: KindStats | undefined): Part[] {
  return [
    { key: "passed", label: t("Passed"), value: s?.passed ?? 0, color: RESULT_COLORS.passed },
    { key: "failed", label: t("Failed"), value: s?.failed ?? 0, color: RESULT_COLORS.failed },
    { key: "flaky", label: t("Flaky"), value: s?.flaky ?? 0, color: RESULT_COLORS.flaky },
    { key: "blocked", label: t("Blocked"), value: s?.blocked ?? 0, color: RESULT_COLORS.blocked },
    { key: "retest", label: t("Retest"), value: s?.retest ?? 0, color: RESULT_COLORS.retest },
    { key: "skipped", label: t("Skipped"), value: s?.skipped ?? 0, color: RESULT_COLORS.skipped },
  ];
}

/** Segment bar plus a compact legend with counts; only the statuses that occurred are listed. */
function StatusSplit({ parts, label, loading }: { parts: Part[]; label: string; loading: boolean }) {
  if (loading) return <ChartSkeleton height={60} />;
  const shown = parts.filter((p) => p.value > 0);
  if (shown.length === 0) return <p className="text-sm text-muted-foreground">{t("No results yet")}</p>;
  return (
    <>
      <SegmentBar parts={parts} label={label} />
      <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs sm:grid-cols-3">
        {shown.map((p) => (
          <li key={p.key} className="flex items-center gap-1.5">
            <span className="size-2 rounded-full" style={{ background: p.color }} />
            <span className="text-muted-foreground">{p.label}</span>
            <span className="tabular ml-auto font-medium sm:ml-1">{p.value.toLocaleString()}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

const RANKING = "grid gap-x-10 md:grid-cols-2 xl:grid-cols-3";

/** The three kind cards: manual, automation, flaky. */
export function KindCards({ data, loading }: { data: AnalyticsOverview | null; loading: boolean }) {
  const sum = data?.summary;
  const manual = data?.byKind.manual;
  const automated = data?.byKind.automated;
  const days = data?.dailyByKind ?? [];

  const manualDaily = days.map((d) => ({ date: shortDate(d.date), passed: d.manual.passed, failed: d.manual.failed, blocked: d.manual.blocked, skipped: d.manual.skipped }));
  const ciDaily = days.map((d) => ({ date: shortDate(d.date), passed: d.automated.passed, failed: d.automated.failed, flaky: d.automated.flaky, skipped: d.automated.skipped }));
  const flakyDaily = days.map((d) => ({ date: shortDate(d.date), ci: d.automated.flaky, manual: d.manual.flaky }));

  const coverage = (data?.projects ?? [])
    .filter((p) => p.testCases > 0)
    .sort((a, b) => b.automationRate - a.automationRate)
    .slice(0, 6);
  const topFlaky = (data?.topFlaky ?? []).slice(0, 6);
  const maxFlaky = Math.max(0, ...topFlaky.map((f) => f.flaky));

  const flakyTotal = (manual?.flaky ?? 0) + (automated?.flaky ?? 0);
  const executedTotal = (manual?.executed ?? 0) + (automated?.executed ?? 0);
  const flakyRate = executedTotal > 0 ? Math.round((flakyTotal / executedTotal) * 1000) / 10 : null;

  return (
    <>
    <div className="mb-4 grid gap-4 xl:grid-cols-3">
      <KindCard
        loading={loading}
        title={t("Manual testing")}
        description={t("Runs started by a person")}
        value={pctText(manual?.passRate)}
        caption={t("Manual pass rate")}
        detail={manual ? t("{n} results · {r} runs", { n: manual.executed.toLocaleString(), r: manual.totalRuns.toLocaleString() }) : undefined}
      >
        <CardSection title={t("Results by day")}>
          <DailyStacked
            loading={loading}
            rows={manualDaily}
            ariaLabel={t("Manual results per day by status")}
            emptyTitle={t("No manual results in this period")}
            emptyHint={t("Start a manual run from Test Executions to record results.")}
            series={[
              { key: "passed", label: t("Passed"), color: RESULT_COLORS.passed },
              { key: "failed", label: t("Failed"), color: RESULT_COLORS.failed },
              { key: "blocked", label: t("Blocked"), color: RESULT_COLORS.blocked },
              { key: "skipped", label: t("Skipped"), color: RESULT_COLORS.skipped },
            ]}
          />
        </CardSection>
        <div className="mt-4">
          <h3 className="mb-2 text-xs font-medium text-muted-foreground">{t("Status split")}</h3>
          <StatusSplit loading={loading} parts={statusParts(manual)} label={t("Manual results by status")} />
        </div>
      </KindCard>

      <KindCard
        loading={loading}
        title={t("Automation")}
        description={t("CI runs and automated test cases")}
        value={pctText(automated?.passRate)}
        caption={t("CI pass rate")}
        detail={automated ? t("{n} results · {r} runs", { n: automated.executed.toLocaleString(), r: automated.totalRuns.toLocaleString() }) : undefined}
      >
        <CardSection title={t("CI results by day")}>
          <DailyStacked
            loading={loading}
            rows={ciDaily}
            ariaLabel={t("CI results per day by status")}
            emptyTitle={t("No CI results in this period")}
            emptyHint={t("Connect CI and add the Veriqa Playwright reporter to send results.")}
            series={[
              { key: "passed", label: t("Passed"), color: RESULT_COLORS.passed },
              { key: "failed", label: t("Failed"), color: RESULT_COLORS.failed },
              { key: "flaky", label: t("Flaky"), color: RESULT_COLORS.flaky },
              { key: "skipped", label: t("Skipped"), color: RESULT_COLORS.skipped },
            ]}
          />
        </CardSection>
      </KindCard>

      <KindCard
        loading={loading}
        title={t("Flaky")}
        description={t("Results that passed and failed without a code change")}
        value={pctText(flakyRate)}
        caption={t("Flaky rate")}
        detail={!loading ? t("{n} flaky results", { n: flakyTotal.toLocaleString() }) : undefined}
      >
        <CardSection title={t("Flaky results by day")}>
          <DailyStacked
            loading={loading}
            rows={flakyDaily}
            ariaLabel={t("Flaky results per day, CI and manual")}
            emptyTitle={t("No flaky results in this period")}
            emptyHint={t("Results your CI reporter marks as flaky (passed on retry) appear here.")}
            series={[
              { key: "ci", label: t("CI runs"), color: KIND_COLORS.ci },
              { key: "manual", label: t("Manual runs"), color: KIND_COLORS.manual },
            ]}
          />
        </CardSection>
      </KindCard>
    </div>

    {/* the two rankings span the page and split inside, so a short one leaves no empty card beside a long one */}
    <Panel className="mb-4" title={t("Most flaky tests")} bodyClassName="px-5 py-3">
          {loading ? (
            <ChartSkeleton height={60} />
          ) : topFlaky.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("No flaky tests. Nice.")}</p>
          ) : (
            <ul className={RANKING}>
              {topFlaky.map((f) => (
                <BarRow
                  key={`${f.projectKey}-${f.caseCode ?? ""}-${f.title}`}
                  sub={f.caseCode ?? f.projectKey}
                  label={f.title}
                  value={f.flaky}
                  max={maxFlaky}
                  color={RESULT_COLORS.flaky}
                  right={`${f.flaky}/${f.executed} · ${f.flakyRate}%`}
                />
              ))}
            </ul>
          )}
    </Panel>
    <Panel className="mb-4" title={t("Coverage by project")} description={sum ? t("{a} of {n} automated", { a: sum.automatedCases, n: sum.totalCases }) : undefined} bodyClassName="px-5 py-3">
          {loading ? (
            <ChartSkeleton height={60} />
          ) : coverage.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("No test cases yet")}</p>
          ) : (
            <ul className={RANKING}>
              {coverage.map((p) => (
                <BarRow
                  key={p.id}
                  sub={p.key}
                  label={p.name}
                  value={p.automationRate}
                  max={100}
                  color={KIND_COLORS.ci}
                  right={`${p.automated}/${p.testCases} · ${p.automationRate}%`}
                />
              ))}
            </ul>
          )}
    </Panel>
    </>
  );
}
