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
}) {
  const up = (delta ?? 0) >= 0;
  const good = goodWhen === "up" ? up : !up;
  const body = (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground [&_svg]:size-3.5">
          {icon}
          {label}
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
            <div className="tabular text-[26px] font-semibold leading-none tracking-[-0.02em]">
              {value}
              {unit && <span className="ml-0.5 text-base font-medium leading-none text-muted-foreground">{unit}</span>}
            </div>
            {trend && trend.length > 1 && <Sparkline data={trend} width={64} color={good ? "var(--pass)" : "var(--fail)"} />}
          </div>
          {delta !== undefined ? (
            <div className="mt-2 flex min-w-0 items-center gap-1 whitespace-nowrap text-xs">
              <span className={cn("inline-flex shrink-0 items-center gap-0.5 font-medium", good ? "text-pass" : "text-fail")}>
                {up ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
                {Math.abs(delta)}
                {label.includes("Rate") ? t(" pts") : "%"}
              </span>
              <span className="truncate text-faint">{deltaLabel}</span>
            </div>
          ) : (
            <div className="mt-2 truncate text-xs text-faint">{deltaLabel}</div>
          )}
        </div>
      )}
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="group relative flex flex-col justify-between gap-3 bg-surface p-4 transition-colors hover:bg-elevated/50 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-ring"
      >
        {body}
      </Link>
    );
  }
  return (
    <div className="group relative flex flex-col justify-between gap-3 bg-surface p-4 transition-colors hover:bg-elevated/40">
      {body}
    </div>
  );
}
