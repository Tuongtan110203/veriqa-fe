"use client";
import * as React from "react";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";

/** Shared Recharts chrome: axis/grid props + themed tooltip + legend */

export const axisProps = {
  stroke: "var(--chart-axis)",
  tick: { fill: "var(--chart-axis)", fontSize: 12 },
  tickLine: false,
  axisLine: false,
} as const;

export const gridProps = {
  stroke: "var(--chart-grid)",
  strokeDasharray: "0",
  vertical: false,
} as const;

type TooltipEntry = { name?: string | number; value?: number | string; color?: string; dataKey?: string | number; payload?: Record<string, unknown> };

export function ChartTooltip({
  active,
  payload,
  label,
  valueFormatter = (v) => String(v),
  showTotal,
}: {
  active?: boolean;
  payload?: TooltipEntry[];
  label?: string | number;
  valueFormatter?: (v: number | string) => string;
  showTotal?: boolean;
}) {
  if (!active || !payload?.length) return null;
  const total = payload.reduce((a, p) => a + (typeof p.value === "number" ? p.value : 0), 0);
  return (
    <div className="min-w-[160px] rounded-xl border border-border bg-surface/95 px-3.5 py-2.5 text-xs shadow-pop backdrop-blur">
      {label !== undefined && <div className="mb-1.5 font-medium text-foreground">{label}</div>}
      <div className="space-y-1">
        {payload.map((p) => (
          <div key={String(p.dataKey ?? p.name)} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <span className="size-2.5 rounded-full" style={{ background: p.color }} />
              {p.name}
            </span>
            <span className="tabular font-medium text-foreground">{valueFormatter(p.value ?? 0)}</span>
          </div>
        ))}
        {showTotal && (
          <div className="mt-1 flex items-center justify-between border-t border-border pt-1">
            <span className="text-muted-foreground">{t("Total")}</span>
            <span className="tabular font-medium">{valueFormatter(total)}</span>
          </div>
        )}
      </div>
    </div>
  );
}

export function Legend({
  items,
  className,
  onToggle,
  hidden,
}: {
  items: { key: string; label: string; color: string }[];
  className?: string;
  onToggle?: (key: string) => void;
  hidden?: Set<string>;
}) {
  return (
    <div className={cn("flex flex-wrap items-center gap-x-4 gap-y-1.5", className)}>
      {items.map((i) => {
        const off = hidden?.has(i.key);
        const Comp = onToggle ? "button" : "span";
        return (
          <Comp
            key={i.key}
            onClick={onToggle ? () => onToggle(i.key) : undefined}
            className={cn(
              "inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-opacity",
              onToggle && "hover:text-foreground",
              off && "opacity-40"
            )}
          >
            <span className="size-2.5 rounded-full" style={{ background: i.color }} />
            {i.label}
          </Comp>
        );
      })}
    </div>
  );
}

/** Avoid Recharts SSR size warnings: render children only after mount */
export function ChartFrame({ height, children, className }: { height: number | string; children: React.ReactNode; className?: string }) {
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);
  return (
    <div className={cn("w-full", className)} style={{ height }}>
      {mounted ? children : <div className="skeleton h-full w-full rounded-md opacity-40" />}
    </div>
  );
}
