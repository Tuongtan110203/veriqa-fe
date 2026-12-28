import * as React from "react";
import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Sparkline } from "@/components/shared/primitives";
import { Skeleton } from "@/components/ui/controls";
import { t } from "@/lib/i18n";

export function StatTile({
  label,
  value,
  unit,
  delta,
  deltaLabel = "vs last 30d",
  goodWhen = "up",
  trend,
  icon,
  href,
  loading,
  meter,
}: {
  label: string;
  value: string;
  unit?: string;
  delta?: number;
  deltaLabel?: string;
  goodWhen?: "up" | "down";
  trend?: number[];
  icon: React.ReactNode;
  href?: string;
  loading?: boolean;
  /** A share of 100, drawn as a thin bar instead of a trend. */
  meter?: number;
}) {
  const up = (delta ?? 0) >= 0;
  const good = goodWhen === "up" ? up : !up;
  const body = (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="flex min-w-0 items-center gap-2 text-xs font-medium text-muted-foreground [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:stroke-[1.75] [&_svg]:text-faint">
          {icon}
          <span className="truncate">{label}</span>
        </span>
        {href && <ChevronRight className="size-3.5 text-faint opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100" />}
      </div>
      {loading ? (
        <div className="space-y-2">
          <Skeleton className="h-7 w-24" />
          <Skeleton className="h-3 w-32" />
        </div>
      ) : (
        <div>
          <div className="flex items-end justify-between gap-2">
            <div className="tabular text-2xl font-semibold leading-7 tracking-[-0.025em]">
              {value}
              {unit && <span className="ml-0.5 text-sm font-medium tracking-normal text-muted-foreground">{unit}</span>}
            </div>
            {trend && trend.length > 1 && <Sparkline data={trend} width={72} height={24} color={good ? "var(--chart-pass)" : "var(--chart-fail)"} />}
            {meter !== undefined && (
              <span aria-hidden className="mb-2 h-1 w-[4.5rem] overflow-hidden rounded-full bg-border">
                <span className="block h-full rounded-full bg-primary" style={{ width: `${Math.min(100, meter)}%` }} />
              </span>
            )}
          </div>
          {delta !== undefined ? (
            <div className="mt-1 flex min-w-0 items-center gap-1 whitespace-nowrap text-xs">
              <span className={cn("inline-flex shrink-0 items-center gap-0.5 font-medium", good ? "text-pass" : "text-fail")}>
                {up ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
                {Math.abs(delta)}
                {label.includes("Rate") ? t(" pts") : "%"}
              </span>
              <span className="truncate text-faint">{deltaLabel}</span>
            </div>
          ) : (
            <div className="mt-1 truncate text-xs text-faint">{deltaLabel}</div>
          )}
        </div>
      )}
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="group relative flex flex-col justify-between gap-2.5 bg-surface px-4 py-3.5 transition-colors hover:bg-elevated/50 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-ring"
      >
        {body}
      </Link>
    );
  }
  return (
    <div className="group relative flex flex-col justify-between gap-2.5 bg-surface px-4 py-3.5 transition-colors hover:bg-elevated/40">
      {body}
    </div>
  );
}
