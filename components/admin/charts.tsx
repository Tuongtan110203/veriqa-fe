"use client";

import * as React from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChartTooltip, axisProps, gridProps } from "@/components/shared/chart";
import type { KeyValue } from "@/lib/api/admin.api";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** One palette for every admin chart: the product's indigo/violet first, then calm contrasting hues. */
export const PALETTE = ["#2b57d9", "#0e8ea0", "#93b0f5", "#10b981", "#f59e0b", "#f43f5e", "#64748b", "#b45309"];
const dayLabel = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString(undefined, { day: "2-digit", month: "short" });

type Series = { key: string; label: string; color: string };

/** Smooth areas over days with a light flat fill; `stacked` piles them up (parts of one total). */
export function TrendArea({ data, series, height = 260, stacked, format = (v) => Number(v).toLocaleString() }: { data: Record<string, unknown>[]; series: Series[]; height?: number; stacked?: boolean; format?: (v: number | string) => string }) {
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 12, left: -8, bottom: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="day" {...axisProps} tickFormatter={dayLabel} minTickGap={24} />
          <YAxis {...axisProps} width={56} tickFormatter={(v: number) => format(v)} />
          <Tooltip cursor={{ stroke: "var(--border-strong)", strokeDasharray: "4 4" }} content={<ChartTooltip valueFormatter={format} showTotal={stacked && series.length > 1} />} labelFormatter={(d) => dayLabel(String(d))} />
          {series.map((s) => (
            <Area key={s.key} animationDuration={600} type="monotone" dataKey={s.key} name={s.label} stackId={stacked ? "1" : undefined} stroke={s.color} strokeWidth={2.25} fill={s.color} fillOpacity={0.1} activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--surface)" }} />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Bars over days, stacked when several series are given. */
export function TrendBars({ data, series, height = 240, format = (v) => Number(v).toLocaleString() }: { data: Record<string, unknown>[]; series: Series[]; height?: number; format?: (v: number | string) => string }) {
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 12, left: -8, bottom: 0 }} barCategoryGap="24%">
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="day" {...axisProps} tickFormatter={dayLabel} minTickGap={24} />
          <YAxis {...axisProps} width={56} allowDecimals={false} tickFormatter={(v: number) => format(v)} />
          <Tooltip cursor={{ fill: "var(--hover)" }} content={<ChartTooltip valueFormatter={format} showTotal={series.length > 1} />} labelFormatter={(d) => dayLabel(String(d))} />
          {series.map((s, i) => (
            <Bar key={s.key} animationDuration={600} dataKey={s.key} name={s.label} stackId="1" fill={s.color} radius={i === series.length - 1 ? [4, 4, 0, 0] : [0, 0, 0, 0]} maxBarSize={28} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** A percentage over days (0–100), with missing days left as gaps. */
export function TrendLine({ data, dataKey, label, color = PALETTE[3], height = 240 }: { data: Record<string, unknown>[]; dataKey: string; label: string; color?: string; height?: number }) {
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, left: -8, bottom: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="day" {...axisProps} tickFormatter={dayLabel} minTickGap={24} />
          <YAxis {...axisProps} width={44} domain={[0, 100]} tickFormatter={(v: number) => `${v}%`} />
          <Tooltip cursor={{ stroke: "var(--border-strong)", strokeDasharray: "4 4" }} content={<ChartTooltip valueFormatter={(v) => `${v}%`} />} labelFormatter={(d) => dayLabel(String(d))} />
          <Line type="monotone" dataKey={dataKey} name={label} stroke={color} strokeWidth={2.5} dot={false} connectNulls activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--surface)" }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

/** A ring with the total in the middle and a legend with shares beside it. */
export function Donut({ data, labels = {}, format = (v) => Number(v).toLocaleString(), centerLabel, colors = PALETTE }: { data: KeyValue[]; labels?: Record<string, string>; format?: (v: number) => string; centerLabel: string; colors?: string[] | Record<string, string> }) {
  const total = data.reduce((n, d) => n + Number(d.value), 0);
  const colorOf = (key: string, i: number) => (Array.isArray(colors) ? colors[i % colors.length] : (colors[key] ?? PALETTE[i % PALETTE.length]));
  if (!total) return <p className="grid h-44 place-items-center text-sm text-muted-foreground">{t("No data in this period.")}</p>;
  return (
    <div className="flex flex-col items-center gap-5">
      <div className="relative size-44 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data.map((d) => ({ ...d, value: Number(d.value) }))} dataKey="value" nameKey="key" innerRadius="70%" outerRadius="100%" paddingAngle={data.length > 1 ? 2 : 0} stroke="none" isAnimationActive={false}>
              {data.map((d, i) => (
                <Cell key={d.key} fill={colorOf(d.key, i)} />
              ))}
            </Pie>
            <Tooltip content={<ChartTooltip valueFormatter={(v) => format(Number(v))} />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div>
            <p className="text-xl font-bold tracking-[-0.02em] tabular">{format(total)}</p>
            <p className="text-[0.6875rem] text-muted-foreground">{centerLabel}</p>
          </div>
        </div>
      </div>
      <ul className="grid w-full min-w-0 gap-2 text-[0.8125rem]">
        {data.map((d, i) => (
          <li key={d.key} className="flex items-center gap-2">
            <span className="size-2.5 shrink-0 rounded-full" style={{ background: colorOf(d.key, i) }} />
            <span className="min-w-0 flex-1 truncate text-muted-foreground">{labels[d.key] ?? d.key}</span>
            <span className="font-semibold tabular">{format(Number(d.value))}</span>
            <span className="w-10 text-right text-xs text-faint tabular">{Math.round((Number(d.value) / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Horizontal bars ranking a few things, value at the end. */
export function RankBars({ data, labels = {}, format = (v) => Number(v).toLocaleString(), color = PALETTE[0] }: { data: KeyValue[]; labels?: Record<string, string>; format?: (v: number) => string; color?: string }) {
  const max = Math.max(1, ...data.map((d) => Number(d.value)));
  if (!data.length) return <p className="grid h-32 place-items-center text-sm text-muted-foreground">{t("No data in this period.")}</p>;
  return (
    <ul className="grid gap-3">
      {data.map((d) => (
        <li key={d.key}>
          <div className="mb-1 flex items-center justify-between gap-3 text-[0.8125rem]">
            <span className="truncate text-muted-foreground">{labels[d.key] ?? d.key}</span>
            <span className="font-semibold tabular">{format(Number(d.value))}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-elevated">
            <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${(Number(d.value) / max) * 100}%`, background: color }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Tabs above a chart: pick which measure it shows. */
export function ChartTabs<T extends string>({ value, onChange, tabs }: { value: T; onChange: (v: T) => void; tabs: { key: T; label: string; value: string }[] }) {
  return (
    <div role="tablist" className="grid grid-cols-2 gap-px overflow-hidden border-b border-border/70 bg-border/70 sm:grid-cols-4">
      {tabs.map((tab) => (
        <button
          key={tab.key}
          role="tab"
          aria-selected={value === tab.key}
          onClick={() => onChange(tab.key)}
          className={cn("relative bg-surface px-5 py-3.5 text-left transition-colors hover:bg-primary/[0.03]", value === tab.key && "bg-primary/[0.04]")}
        >
          <p className="text-xs font-medium text-muted-foreground">{tab.label}</p>
          <p className="mt-0.5 text-xl font-bold tracking-[-0.02em] tabular">{tab.value}</p>
          {value === tab.key && <span className="absolute inset-x-0 bottom-0 h-0.5 bg-primary" />}
        </button>
      ))}
    </div>
  );
}

/** Steps people go through, each bar as wide as its share of the first, with the drop between steps. */
export function Funnel({ steps, color = PALETTE[0] }: { steps: { label: string; value: number; hint?: string }[]; color?: string }) {
  const first = Math.max(1, steps[0]?.value ?? 1);
  return (
    <ol className="grid gap-2.5">
      {steps.map((s, i) => {
        const pct = (s.value / first) * 100;
        const prev = i > 0 ? steps[i - 1].value : null;
        const kept = prev ? Math.round((s.value / Math.max(1, prev)) * 100) : null;
        return (
          <li key={s.label}>
            <div className="mb-1 flex items-baseline justify-between gap-3 text-[0.8125rem]">
              <span className="truncate text-muted-foreground">{s.label}</span>
              <span className="flex items-baseline gap-2">
                <span className="font-semibold tabular">{s.value.toLocaleString()}</span>
                {kept !== null && <span className={cn("w-11 text-right text-[0.6875rem] font-semibold tabular", kept >= 50 ? "text-emerald-600" : kept >= 20 ? "text-amber-600" : "text-rose-600")}>{kept}%</span>}
              </span>
            </div>
            <div className="h-7 overflow-hidden rounded-lg bg-elevated/70">
              <div className="h-full rounded-lg transition-[width] duration-700" style={{ width: `${Math.max(pct, s.value ? 2 : 0)}%`, background: color, opacity: 1 - i * 0.16 }} />
            </div>
            {s.hint && <p className="mt-0.5 text-[0.6875rem] text-faint">{s.hint}</p>}
          </li>
        );
      })}
    </ol>
  );
}
