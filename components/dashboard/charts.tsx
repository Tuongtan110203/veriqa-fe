"use client";
import * as React from "react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { AnalyticsOverview } from "@/lib/api/analytics.api";
import { ChartFrame, ChartTooltip, Legend, axisProps, gridProps } from "@/components/shared/chart";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Panel } from "@/components/shared/primitives";
import { formatNumber } from "@/lib/utils";
import { passRateOf } from "@/lib/format";
import { formatDayShort, t } from "@/lib/i18n";

// same colours as the pass / fail distribution donut
const series = [
  { key: "passed", label: "Passed", color: "var(--chart-pass)" },
  { key: "flaky", label: "Flaky", color: "var(--chart-warn)" },
  { key: "failed", label: "Failed", color: "var(--chart-fail)" },
  { key: "blocked", label: "Blocked", color: "var(--chart-block)" },
  { key: "skipped", label: "Skipped", color: "var(--chart-skip)" },
];

export function ExecutionTrendChart({ trends = [], className }: { trends?: AnalyticsOverview["trends"]; className?: string }) {
  const [range, setRange] = React.useState("30");
  const [hidden, setHidden] = React.useState<Set<string>>(new Set());
  const cutoff = React.useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - Number(range));
    return d.toISOString().slice(0, 10);
  }, [range]);

  const data = React.useMemo(
    () =>
      trends
        .filter((t) => t.date >= cutoff)
        .map((d) => {
          const blocked = d.blocked ?? 0;
          return { ...d, blocked, total: d.passed + d.failed + d.skipped + d.flaky + blocked };
        }),
    [trends, cutoff],
  );
  // the top visible segment gets the rounded corners
  const topKey = [...series].reverse().find((s) => !hidden.has(s.key))?.key;
  // "executed" and the pass rate as everywhere: passed, failed, flaky and blocked (skipped was not executed)
  const totals = data.reduce(
    (a, d) => ({ passed: a.passed + d.passed, failed: a.failed + d.failed, flaky: a.flaky + d.flaky, blocked: a.blocked + (d.blocked ?? 0) }),
    { passed: 0, failed: 0, flaky: 0, blocked: 0 },
  );
  const executed = totals.passed + totals.failed + totals.flaky + totals.blocked;
  const rate = passRateOf(totals);
  const passPct = rate === null ? "—" : rate.toFixed(1);

  return (
    <Panel
      className={className}
      title={t("Test execution trends")}
      description={executed > 0 ? t("{0} tests executed · {1}% passed", { 0: String(formatNumber(executed)), 1: String(passPct) }) : t("No executions in this range")}
      actions={
        <Tabs value={range} onValueChange={setRange} className="max-sm:w-full">
          <TabsList variant="segmented">
            <TabsTrigger value="1">1D</TabsTrigger>
            <TabsTrigger value="3">3D</TabsTrigger>
            <TabsTrigger value="5">5D</TabsTrigger>
            <TabsTrigger value="7">7D</TabsTrigger>
            <TabsTrigger value="14">14D</TabsTrigger>
            <TabsTrigger value="30">30D</TabsTrigger>
          </TabsList>
        </Tabs>
      }
      bodyClassName="px-2 pb-2 pt-3"
    >
      <Legend
        className="mb-1 px-2"
        items={series.map((s) => ({ ...s, label: t(s.label) }))}
        hidden={hidden}
        onToggle={(k) =>
          setHidden((h) => {
            const n = new Set(h);
            if (n.has(k)) n.delete(k);
            else n.add(k);
            return n;
          })
        }
      />
      {!data.some((d) => d.total > 0) ? (
        <div className="flex h-[17.25rem] items-center justify-center text-sm text-muted-foreground">
          {t("Run manual tests or connect Playwright CI to see daily trends.")}
        </div>
      ) : (
        <ChartFrame height={276}>
          <ResponsiveContainer>
            <BarChart data={data} margin={{ top: 8, right: 24, left: -8, bottom: 0 }} barCategoryGap={range === "7" ? "32%" : "22%"}>
              <CartesianGrid {...gridProps} />
              <XAxis
                dataKey="date"
                {...axisProps}
                interval={range === "30" ? 4 : range === "14" ? 1 : 0}
                tickMargin={8}
                tickFormatter={(v: string) => formatDayShort(v)}
              />
              <YAxis {...axisProps} width={44} tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v)} />
              <Tooltip cursor={{ fill: "var(--hover)" }} content={<ChartTooltip showTotal valueFormatter={(v) => formatNumber(Number(v))} />} />
              {series.map((s) =>
                hidden.has(s.key) ? null : (
                  <Bar
                    key={s.key}
                    dataKey={s.key}
                    name={t(s.label)}
                    stackId="a"
                    fill={s.color}
                    stroke="var(--surface)"
                    strokeWidth={1}
                    radius={s.key === topKey ? [3, 3, 0, 0] : 0}
                    maxBarSize={28}
                    isAnimationActive={false}
                  />
                )
              )}
            </BarChart>
          </ResponsiveContainer>
        </ChartFrame>
      )}
    </Panel>
  );
}

export function DistributionChart({
  distribution,
  projectName,
}: {
  distribution?: AnalyticsOverview["distribution"];
  projectName?: string;
}) {
  const [active, setActive] = React.useState<number | null>(null);
  const dist = React.useMemo(
    () => [
      { name: "Passed", value: distribution?.passed ?? 0, color: "var(--chart-pass)" },
      { name: "Failed", value: distribution?.failed ?? 0, color: "var(--chart-fail)" },
      { name: "Flaky", value: distribution?.flaky ?? 0, color: "var(--chart-warn)" },
      { name: "Blocked", value: distribution?.blocked ?? 0, color: "var(--chart-block)" },
      { name: "Skipped", value: distribution?.skipped ?? 0, color: "var(--chart-skip)" },
    ],
    [distribution],
  );
  const total = dist.reduce((a, d) => a + d.value, 0);
  // pass rate = passed over executed (passed, failed, flaky, blocked; skipped is not executed) — as everywhere else
  const executed = dist.slice(0, 4).reduce((a, d) => a + d.value, 0);
  const centre =
    active === null
      ? { name: t("Pass rate"), pct: executed ? (dist[0].value / executed) * 100 : 0 }
      : { name: t(dist[active].name), pct: total ? (dist[active].value / total) * 100 : 0 };

  return (
    <Panel
      title={t("Pass / fail distribution")}
      description={projectName ? `${t("last 30 days")} · ${projectName}` : t("Last 30 days · all projects")}
      bodyClassName="flex flex-col justify-center p-4"
    >
      {total === 0 ? (
        <div className="flex h-[13.75rem] items-center justify-center text-sm text-muted-foreground">
          {t("No test results recorded yet.")}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3 sm:flex-row sm:gap-5 lg:flex-col lg:gap-3 2xl:flex-row 2xl:gap-5">
          <div className="relative size-[9.75rem] shrink-0">
            <ChartFrame height={156}>
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={dist}
                    dataKey="value"
                    innerRadius={57}
                    outerRadius={74}
                    paddingAngle={1.5}
                    stroke="var(--surface)"
                    strokeWidth={2}
                    startAngle={90}
                    endAngle={-270}
                    onMouseEnter={(_, i) => setActive(i)}
                    onMouseLeave={() => setActive(null)}
                    isAnimationActive={false}
                  >
                    {dist.map((d, i) => (
                      <Cell key={d.name} fill={d.color} opacity={active === null || active === i ? 1 : 0.35} className="transition-opacity" />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </ChartFrame>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="tabular text-xl font-semibold tracking-[-0.02em]">{centre.pct.toFixed(1)}%</span>
              <span className="text-2xs text-muted-foreground">{centre.name}</span>
            </div>
          </div>
          <div className="w-full">
            {dist.map((d, i) => (
              <button
                key={d.name}
                onMouseEnter={() => setActive(i)}
                onMouseLeave={() => setActive(null)}
                className="flex w-full items-center justify-between rounded-md px-2 py-0.5 text-[0.8125rem] leading-5 transition-colors hover:bg-hover"
              >
                <span className="flex items-center gap-2 text-muted-foreground">
                  <span className="size-2 rounded-[2px]" style={{ background: d.color }} />
                  {t(d.name)}
                </span>
                <span className="tabular">
                  {formatNumber(d.value)} <span className="ml-1 text-xs text-faint">{((d.value / total) * 100).toFixed(1)}%</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </Panel>
  );
}
