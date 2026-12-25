"use client";
import * as React from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import type { ApiRun } from "@/lib/api/executions.api";
import { passRateOf } from "@/lib/format";
import { t } from "@/lib/i18n";

type Slice = {
  key: string;
  name: string;
  value: number;
  color: string;
};

export function RunDonutChart({
  run,
  size = 132,
}: {
  run: Pick<ApiRun, "total" | "passed" | "failed" | "flaky" | "blocked" | "retest" | "skipped" | "untested" | "quarantined">;
  size?: number;
}) {
  const raw: Slice[] = [
    { key: "passed", name: t("Passed"), value: run.passed, color: "var(--chart-pass, #10b981)" },
    { key: "skipped", name: t("Skipped"), value: run.skipped, color: "var(--skip)" },
    { key: "failed", name: t("Failed"), value: run.failed, color: "var(--chart-fail, #ef4444)" },
    { key: "flaky", name: t("Flaky"), value: run.flaky, color: "var(--flaky, #f97316)" },
    { key: "blocked", name: t("Blocked"), value: run.blocked, color: "var(--chart-3)" },
    { key: "retest", name: t("Retest"), value: run.retest, color: "var(--run, #3b82f6)" },
    { key: "quarantined", name: t("Quarantined"), value: run.quarantined ?? 0, color: "color-mix(in srgb, var(--ai) 40%, transparent)" },
    { key: "pending", name: t("Pending"), value: run.untested, color: "var(--border-strong, #94a3b8)" },
  ];

  const activeSlices = raw.filter((s) => s.value > 0);
  const data = activeSlices.length > 0 ? activeSlices : [{ key: "empty", name: t("No tests"), value: 1, color: "var(--border)" }];
  // passed over executed tests, as everywhere ("—" until something was executed)
  const passPct = passRateOf(run, 0);

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative" style={{ width: size, height: size }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={Math.round(size * 0.34)}
              outerRadius={Math.round(size * 0.48)}
              paddingAngle={activeSlices.length > 1 ? 2 : 0}
              strokeWidth={0}
              isAnimationActive={false}
            >
              {data.map((entry) => (
                <Cell key={entry.key} fill={entry.color} />
              ))}
            </Pie>
            {activeSlices.length > 0 && (
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const item = payload[0].payload as Slice;
                  const pct = run.total > 0 ? Math.round((item.value / run.total) * 100) : 0;
                  return (
                    <div className="rounded-lg border border-border bg-surface/95 px-2.5 py-1.5 text-xs shadow-pop backdrop-blur">
                      <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                        <span className="size-2 rounded-full" style={{ background: item.color }} />
                        {item.name}: <span className="tabular">{item.value} ({pct}%)</span>
                      </span>
                    </div>
                  );
                }}
              />
            )}
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="tabular text-xl font-semibold tracking-tight">{passPct === null ? "—" : `${passPct}%`}</span>
          <span className="text-[10px] leading-3 text-muted-foreground">{t("Pass rate")}</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-2xs text-muted-foreground">
        {raw
          .filter((s) => s.value > 0 || s.key === "passed" || s.key === "failed" || s.key === "skipped" || s.key === "pending")
          .map((s) => (
            <span key={s.key} className="inline-flex items-center gap-1">
              <span className="size-2 rounded-full" style={{ background: s.color }} />
              {s.name}
            </span>
          ))}
      </div>
    </div>
  );
}
