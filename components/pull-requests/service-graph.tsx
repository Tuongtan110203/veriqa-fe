"use client";
/**
 * The services of a project and who depends on whom, drawn left to right: a service sits left of the services
 * it depends on, so arrows point from the dependent to its dependency. Optionally marks the services a pull
 * request changes and the ones that depend on them.
 */
import * as React from "react";
import type { ProjectService, ServiceDependency } from "@/lib/api/services.api";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const NODE_W = 132;
const NODE_H = 34;
const COL_GAP = 92;
const ROW_GAP = 22;
const PAD = 12;

export type Mark = "changed" | "dependent";

export function ServiceGraph({
  services,
  dependencies,
  marks,
  className,
}: {
  services: Pick<ProjectService, "id" | "name" | "pathPrefix" | "repoName">[];
  dependencies: Pick<ServiceDependency, "id" | "fromServiceId" | "toServiceId" | "kind">[];
  /** by service id */
  marks?: Map<string, Mark>;
  className?: string;
}) {
  const layout = React.useMemo(() => place(services, dependencies), [services, dependencies]);
  if (!services.length) return null;
  const { pos, width, height } = layout;
  const label = t("Dependency graph of {n} services", { n: services.length });

  return (
    <div className={cn("overflow-x-auto rounded-lg border border-border bg-elevated/30", className)}>
      <svg width={width} height={height} role="img" aria-label={label} className="block">
        <defs>
          <marker id="svc-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0,0 L8,4 L0,8 z" className="fill-faint" />
          </marker>
        </defs>
        {dependencies.map((d) => {
          const a = pos.get(d.fromServiceId);
          const b = pos.get(d.toServiceId);
          if (!a || !b) return null;
          // left to right when the dependency is in a later column; otherwise loop around below
          const forward = b.x > a.x;
          const x1 = forward ? a.x + NODE_W : a.x + NODE_W / 2;
          const y1 = forward ? a.y + NODE_H / 2 : a.y + NODE_H;
          const x2 = forward ? b.x : b.x + NODE_W / 2;
          const y2 = forward ? b.y + NODE_H / 2 : b.y + NODE_H;
          const mid = (x1 + x2) / 2;
          const sag = Math.max(y1, y2) + 26;
          const path = forward ? `M${x1},${y1} C${mid},${y1} ${mid},${y2} ${x2},${y2}` : `M${x1},${y1} C${x1},${sag} ${x2},${sag} ${x2 + 1},${y2 + 1}`;
          const hot = marks?.has(d.fromServiceId) && marks?.has(d.toServiceId);
          return (
            <g key={d.id}>
              <path d={path} fill="none" markerEnd="url(#svc-arrow)" className={cn("stroke-[1.5]", hot ? "stroke-flaky" : "stroke-border-strong")} strokeDasharray={d.kind === "event" ? "4 3" : undefined} />
              <text x={mid} y={forward ? (y1 + y2) / 2 - 5 : sag - 4} textAnchor="middle" className="fill-faint text-[10px]">
                {t(d.kind)}
              </text>
            </g>
          );
        })}
        {services.map((s) => {
          const p = pos.get(s.id)!;
          const mark = marks?.get(s.id);
          return (
            <g key={s.id}>
              <title>{`${s.repoName}${s.pathPrefix ? `/${s.pathPrefix}` : ""}`}</title>
              <rect
                x={p.x}
                y={p.y}
                width={NODE_W}
                height={NODE_H}
                rx={8}
                className={cn(
                  "stroke-[1.5]",
                  mark === "changed" ? "fill-fail/10 stroke-fail" : mark === "dependent" ? "fill-flaky/10 stroke-flaky" : "fill-surface stroke-border",
                )}
              />
              <text x={p.x + NODE_W / 2} y={p.y + NODE_H / 2 + 4} textAnchor="middle" className={cn("text-xs font-medium", mark === "changed" ? "fill-fail" : mark === "dependent" ? "fill-flaky" : "fill-foreground")}>
                {s.name.length > 18 ? `${s.name.slice(0, 17)}…` : s.name}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/**
 * Column = how many steps of dependencies a service has below it, reversed: services nothing depends on
 * come first, the ones everybody uses last. Cycles are cut where they are found.
 */
function place(services: { id: string }[], deps: { fromServiceId: string; toServiceId: string }[]) {
  const out = new Map<string, string[]>();
  for (const d of deps) out.set(d.fromServiceId, [...(out.get(d.fromServiceId) ?? []), d.toServiceId]);
  const depth = new Map<string, number>();
  const visiting = new Set<string>();
  const level = (id: string): number => {
    if (depth.has(id)) return depth.get(id)!;
    if (visiting.has(id)) return 0;
    visiting.add(id);
    const below = (out.get(id) ?? []).map(level);
    visiting.delete(id);
    const v = below.length ? 1 + Math.max(...below) : 0;
    depth.set(id, v);
    return v;
  };
  for (const s of services) level(s.id);
  const max = Math.max(0, ...depth.values());
  const columns: string[][] = Array.from({ length: max + 1 }, () => []);
  for (const s of services) columns[max - (depth.get(s.id) ?? 0)].push(s.id);
  const pos = new Map<string, { x: number; y: number }>();
  columns.forEach((col, c) =>
    col.forEach((id, r) => pos.set(id, { x: PAD + c * (NODE_W + COL_GAP), y: PAD + r * (NODE_H + ROW_GAP) })),
  );
  const rows = Math.max(1, ...columns.map((c) => c.length));
  return {
    pos,
    width: PAD * 2 + columns.length * NODE_W + (columns.length - 1) * COL_GAP,
    // room below for arrows that loop back
    height: PAD * 2 + rows * NODE_H + (rows - 1) * ROW_GAP + 30,
  };
}
