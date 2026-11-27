"use client";
import * as React from "react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { executionTrend } from "@/lib/mock-data";
import { ChartFrame, ChartTooltip, Legend, axisProps, gridProps } from "@/components/shared/chart";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Panel } from "@/components/shared/primitives";
import { formatNumber } from "@/lib/utils";

const series = [
  { key: "passed", label: "Passed", color: "var(--pass)" },
  { key: "failed", label: "Failed", color: "var(--fail)" },
  { key: "skipped", label: "Skipped", color: "var(--skip)" },
];

export function ExecutionTrendChart() {
  const [range, setRange] = React.useState("30");
  const [hidden, setHidden] = React.useState<Set<string>>(new Set());
  const data = executionTrend.slice(-Number(range));
  const totals = data.reduce((a, d) => ({ total: a.total + d.total, failed: a.failed + d.failed }), { total: 0, failed: 0 });

  return (
    <Panel
      title="Test execution trends"
      description={`${formatNumber(totals.total)} tests executed · ${((1 - totals.failed / totals.total) * 100).toFixed(1)}% passed`}
      actions={
        <Tabs value={range} onValueChange={setRange}>
          <TabsList variant="segmented">
            <TabsTrigger value="7">7D</TabsTrigger>
            <TabsTrigger value="14">14D</TabsTrigger>
            <TabsTrigger value="30">30D</TabsTrigger>
          </TabsList>
        </Tabs>
      }
      bodyClassName="px-2 pb-3 pt-4"
    >
      <Legend
        className="mb-2 px-3"
        items={series}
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
      <ChartFrame height={248}>
        <ResponsiveContainer>
          <BarChart data={data} margin={{ top: 8, right: 12, left: -8, bottom: 0 }} barCategoryGap={range === "7" ? "32%" : "22%"}>
            <CartesianGrid {...gridProps} />
            <XAxis dataKey="date" {...axisProps} interval={range === "30" ? 4 : range === "14" ? 1 : 0} tickMargin={8} />
            <YAxis {...axisProps} width={44} tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v)} />
            <Tooltip cursor={{ fill: "var(--hover)" }} content={<ChartTooltip showTotal valueFormatter={(v) => formatNumber(Number(v))} />} />
            {series.map((s, i) =>
              hidden.has(s.key) ? null : (
                <Bar
                  key={s.key}
                  dataKey={s.key}
                  name={s.label}
                  stackId="a"
                  fill={s.color}
                  stroke="var(--surface)"
                  strokeWidth={1}
                  radius={i === series.length - 1 || (hidden.has("skipped") && s.key === "failed") ? [3, 3, 0, 0] : 0}
                  maxBarSize={28}
                  isAnimationActive={false}
                />
              )
            )}
          </BarChart>
        </ResponsiveContainer>
      </ChartFrame>
    </Panel>
  );
}

const dist = [
  { name: "Passed", value: 13134, color: "var(--pass)" },
  { name: "Failed", value: 512, color: "var(--fail)" },
  { name: "Flaky", value: 241, color: "var(--flaky)" },
  { name: "Skipped", value: 331, color: "var(--skip)" },
];

export function DistributionChart() {
  const [active, setActive] = React.useState<number | null>(null);
  const total = dist.reduce((a, d) => a + d.value, 0);
  const shown = active === null ? { name: "Pass rate", value: dist[0].value } : dist[active];
  return (
    <Panel title="Pass / fail distribution" description="Last 30 days · all projects" bodyClassName="p-4">
      <div className="flex flex-col items-center gap-5 sm:flex-row lg:flex-col 2xl:flex-row">
        <div className="relative size-[176px] shrink-0">
          <ChartFrame height={176}>
            <ResponsiveContainer>
              <PieChart>
                <Pie
                  data={dist}
                  dataKey="value"
                  innerRadius={60}
                  outerRadius={84}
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
            <span className="tabular text-2xl font-semibold tracking-tight">{((shown.value / total) * 100).toFixed(1)}%</span>
            <span className="text-2xs text-muted-foreground">{shown.name}</span>
          </div>
        </div>
        <div className="w-full space-y-1">
          {dist.map((d, i) => (
            <button
              key={d.name}
              onMouseEnter={() => setActive(i)}
              onMouseLeave={() => setActive(null)}
              className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-sm transition hover:bg-hover"
            >
              <span className="flex items-center gap-2 text-muted-foreground">
                <span className="size-2 rounded-[2px]" style={{ background: d.color }} />
                {d.name}
              </span>
              <span className="tabular">
                {formatNumber(d.value)} <span className="ml-1 text-xs text-faint">{((d.value / total) * 100).toFixed(1)}%</span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </Panel>
  );
}
