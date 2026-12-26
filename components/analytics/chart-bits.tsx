"use client";
import * as React from "react";
import { Area, AreaChart, ResponsiveContainer } from "recharts";
import { ChartFrame } from "@/components/shared/chart";
import { formatDayShort } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** One meaning per colour across the whole analytics page. */
export const RESULT_COLORS = {
  passed: "var(--chart-pass)",
  failed: "var(--chart-fail)",
  flaky: "var(--chart-warn)",
  blocked: "var(--chart-block)",
  retest: "var(--chart-4)",
  skipped: "var(--chart-skip)",
} as const;

/** Run kinds: a validated indigo / cyan pair, distinct from the status colours. */
export const KIND_COLORS = { ci: "var(--chart-ci)", manual: "var(--chart-manual)" } as const;

/** Plot margins with room on the left, so axis labels are never cut off. */
export const PLOT_MARGIN = { top: 8, right: 12, left: 4, bottom: 0 };

export const pctText = (v: number | null | undefined) => (v == null ? "—" : `${v}%`);

/** "2026-12-18" → "18 Dec" for axis ticks, as on the Overview. */
export const shortDate = (d: string) => formatDayShort(d);

export function ChartSkeleton({ height }: { height: number }) {
  return <div className="skeleton w-full rounded-lg" style={{ height }} aria-hidden />;
}

/** Empty chart area that says what is missing and how to get data. */
export function EmptyChart({ title, hint, height = 200 }: { title: string; hint?: string; height?: number | string }) {
  return (
    <div
      className="flex flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border px-6 text-center"
      style={{ height }}
    >
      <p className="text-sm font-medium text-foreground">{title}</p>
      {hint && <p className="max-w-xs text-xs leading-5 text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function SectionTitle({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-3">
      <h3 className="text-sm font-medium text-foreground">{children}</h3>
      {aside && <span className="text-xs text-muted-foreground">{aside}</span>}
    </div>
  );
}

export type Part = { key: string; label: string; value: number; color: string };

/** One horizontal bar split into parts by share. Parts with no value are left out. */
export function SegmentBar({ parts, label, className }: { parts: Part[]; label: string; className?: string }) {
  const total = parts.reduce((n, p) => n + p.value, 0);
  if (total === 0) return null;
  return (
    <div role="img" aria-label={label} className={cn("flex h-2.5 w-full gap-0.5 overflow-hidden rounded-full", className)}>
      {parts
        .filter((p) => p.value > 0)
        .map((p) => (
          <div key={p.key} className="h-full first:rounded-l-full last:rounded-r-full" style={{ width: `${(p.value / total) * 100}%`, background: p.color }} />
        ))}
    </div>
  );
}

/** Tiny trend line for a KPI tile. Needs at least two points. */
export function Sparkline({ data, color, label }: { data: number[]; color: string; label: string }) {
  if (data.length < 2) return null;
  const points = data.map((v, i) => ({ i, v }));
  return (
    <div className="h-9 w-24 shrink-0" role="img" aria-label={label}>
      <ChartFrame height={36}>
        <ResponsiveContainer>
          <AreaChart data={points} margin={{ top: 4, right: 2, left: 2, bottom: 4 }}>
            <Area type="monotone" dataKey="v" stroke={color} strokeWidth={1.75} fill={color} fillOpacity={0.12} dot={false} isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      </ChartFrame>
    </div>
  );
}
