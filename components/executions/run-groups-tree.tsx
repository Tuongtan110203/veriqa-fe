"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Clock,
  FolderClosed,
  FolderOpen,
  FolderPlus,
  GitBranch,
  Hand,
  MoreHorizontal,
  Pencil,
  Play,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ResultMeter } from "@/components/shared/primitives";
import { Progress } from "@/components/ui/controls";
import { EnvBadge, RunStatusBadge } from "@/components/shared/status";
import { AiAnalyzedChip } from "@/components/failure-analysis/run-failure-groups";
import type { ApiRun, ApiRunGroup } from "@/lib/api/executions.api";
import { formatMs, formatRunTitle, RUN_STATUS_LABEL } from "@/lib/executions/labels";
import { RelativeTime } from "@/components/shared/relative-time";
import { ENV_LABEL } from "@/lib/projects/use-workspace-projects";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type GroupNode = ApiRunGroup & {
  children: GroupNode[];
  directRuns: ApiRun[];
  totalRuns: number;
  totalTests: number;
};

function buildGroupTree(groups: ApiRunGroup[], runs: ApiRun[]): { roots: GroupNode[]; ungrouped: ApiRun[] } {
  const map = new Map<string, GroupNode>();
  for (const g of groups) {
    map.set(g.id, { ...g, children: [], directRuns: [], totalRuns: 0, totalTests: 0 });
  }
  const ungrouped: ApiRun[] = [];
  for (const r of runs) {
    const node = r.runGroupId ? map.get(r.runGroupId) : undefined;
    if (node) node.directRuns.push(r);
    else ungrouped.push(r);
  }
  const roots: GroupNode[] = [];
  for (const node of map.values()) {
    if (node.parentId && map.has(node.parentId)) {
      map.get(node.parentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  }
  const rollup = (n: GroupNode): { runs: number; tests: number } => {
    let totalRuns = n.directRuns.length;
    let totalTests = n.directRuns.reduce((a, r) => a + r.total, 0);
    for (const c of n.children) {
      const sub = rollup(c);
      totalRuns += sub.runs;
      totalTests += sub.tests;
    }
    n.totalRuns = totalRuns;
    n.totalTests = totalTests;
    return { runs: totalRuns, tests: totalTests };
  };
  roots.forEach(rollup);
  return { roots, ungrouped };
}

function groupPathLabel(groups: ApiRunGroup[]) {
  const byId = new Map(groups.map((g) => [g.id, g]));
  return (g: ApiRunGroup) => {
    const parts = [g.name];
    let cur = g.parentId ? byId.get(g.parentId) : undefined;
    const seen = new Set<string>([g.id]);
    while (cur && !seen.has(cur.id)) {
      seen.add(cur.id);
      parts.unshift(cur.name);
      cur = cur.parentId ? byId.get(cur.parentId) : undefined;
    }
    return parts.join(" / ");
  };
}

export function RunGroupsTree({
  groups,
  runs,
  canRun,
  showKindBadge = false,
  runHref,
  onNewRunInGroup,
  onNewSubgroup,
  onRenameGroup,
  onDeleteGroup,
  onMoveRun,
}: {
  groups: ApiRunGroup[];
  runs: ApiRun[];
  canRun: boolean;
  showKindBadge?: boolean;
  runHref: (r: Pick<ApiRun, "id" | "projectId">) => string;
  onNewRunInGroup: (groupId: string) => void;
  onNewSubgroup: (parentId: string) => void;
  onRenameGroup: (group: ApiRunGroup) => void;
  onDeleteGroup: (group: ApiRunGroup) => void;
  onMoveRun: (runId: string, runGroupId: string | null) => void;
}) {
  const router = useRouter();
  const [expanded, setExpanded] = React.useState<Record<string, boolean>>({});
  const { roots, ungrouped } = React.useMemo(() => buildGroupTree(groups, runs), [groups, runs]);
  const labelOf = React.useMemo(() => groupPathLabel(groups), [groups]);

  // Auto-expand top-level groups on initial load
  React.useEffect(() => {
    setExpanded((prev) => {
      const next = { ...prev };
      for (const r of roots) {
        if (next[r.id] === undefined) next[r.id] = true;
      }
      return next;
    });
  }, [roots]);

  const toggle = (id: string) => setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));

  const renderRunRow = (r: ApiRun, depth: number) => {
    const openRun = r.status === "running" || r.status === "queued";
    return (
      <div
        key={r.id}
        onClick={() => router.push(runHref(r))}
        className="group flex cursor-pointer items-center gap-3 border-b border-border/70 py-3 pr-3 text-sm transition-colors last:border-b-0 hover:bg-hover/60"
        style={{ paddingLeft: 16 + depth * 22 }}
      >
        <span
          className={cn(
            "size-2 shrink-0 rounded-full",
            r.status === "passed"
              ? "bg-pass"
              : r.status === "failed"
                ? "bg-fail"
                : openRun
                  ? "bg-run"
                  : "bg-faint",
          )}
        />
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-2">
            <Link href={runHref(r)} onClick={(e) => e.stopPropagation()} title={formatRunTitle(r)} className="truncate font-medium hover:underline">
              {formatRunTitle(r)}
            </Link>
            <span className="shrink-0 font-mono text-xs text-faint">#{r.number}</span>
          </div>
          <div className="mt-0.5 flex items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground max-sm:flex-wrap sm:overflow-hidden sm:whitespace-nowrap [&>*]:shrink-0">
            <span className="inline-flex items-center gap-1">
              {r.kind === "manual" ? <Hand className="size-3" /> : <GitBranch className="size-3" />}
              {r.kind === "manual" ? t("Manual") : t("Automated")}
            </span>
            {r.branch && <><span className="text-faint max-sm:hidden">·</span><span className="min-w-0 max-w-48 max-sm:hidden !shrink truncate font-mono text-2xs" title={r.branch}>{r.branch}</span></>}
            {!r.branch && r.build && <><span className="text-faint max-sm:hidden">·</span><span className="min-w-0 max-w-48 max-sm:hidden !shrink truncate font-mono text-2xs" title={r.build}>{r.build}</span></>}
            {r.durationMs != null && <><span className="text-faint max-sm:hidden">·</span><span className="max-sm:hidden">{formatMs(r.durationMs)}</span></>}
            <span className="text-faint">·</span>
            <RelativeTime value={r.startedAt ?? r.createdAt} />
            <span className="@[1000px]:hidden"><EnvBadge env={ENV_LABEL[r.environment]} /></span>
          </div>
        </div>

        {/* the same columns in every row, so results and statuses line up down the list */}
        <div className="hidden w-28 shrink-0 @[1000px]:block"><EnvBadge env={ENV_LABEL[r.environment]} /></div>

        <div className="hidden w-44 shrink-0 @[620px]:block">
          {openRun ? (
            <Progress value={r.progress ?? 0} indicatorClassName="bg-run" className="h-1.5" />
          ) : (
            <ResultMeter className="h-1.5" passed={r.passed} failed={r.failed} skipped={r.skipped + r.untested} flaky={r.flaky + r.retest} blocked={r.blocked} quarantined={r.quarantined} />
          )}
          <div className="tabular mt-1.5 flex justify-between text-2xs text-muted-foreground">
            <span>{t("{0} of {1} passed", { 0: r.passed, 1: r.total })}</span>
            {r.failed > 0 && <span className="text-fail">{t("{n} failed", { n: r.failed })}</span>}
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-end gap-1 @[620px]:w-36 @[1000px]:w-68 @[1000px]:flex-row @[1000px]:items-center @[1000px]:justify-end @[1000px]:gap-1.5">
          <AiAnalyzedChip count={r.failureClusters} />
          {openRun && r.kind === "manual" ? (
            <Badge variant="run">
              <Clock /> {t("In progress")}
            </Badge>
          ) : (
            <RunStatusBadge status={RUN_STATUS_LABEL[r.status]} />
          )}
        </div>

        {canRun && groups.some((g) => g.kind === r.kind) && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                size="icon-xs"
                variant="ghost"
                onClick={(e) => e.stopPropagation()}
                className="reveal-on-hover"
                aria-label={t("Move to group")}
              >
                <MoreHorizontal className="size-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()} className="w-56">
              <DropdownMenuLabel>{t("Move to group")}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem disabled={!r.runGroupId} onSelect={() => onMoveRun(r.id, null)}>
                {t("Ungrouped")}
              </DropdownMenuItem>
              {groups
                .filter((g) => g.kind === r.kind)
                .map((g) => (
                  <DropdownMenuItem key={g.id} disabled={r.runGroupId === g.id} onSelect={() => onMoveRun(r.id, g.id)}>
                    <FolderClosed className="size-3.5" />
                    <span className="truncate">{labelOf(g)}</span>
                  </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}

        <Button size="xs" variant="ghost" className="hidden w-24 justify-end @[1000px]:inline-flex" asChild onClick={(e) => e.stopPropagation()}>
          <Link href={runHref(r)}>
            {openRun && r.kind === "manual" ? t("Continue") : t("View")} <ArrowRight className="size-3.5" />
          </Link>
        </Button>
      </div>
    );
  };

  const renderGroupNode = (node: GroupNode, depth = 0): React.ReactNode => {
    const isOpen = !!expanded[node.id];
    const hasContent = node.children.length > 0 || node.directRuns.length > 0;
    return (
      <div key={node.id} className="border-b border-border/70 last:border-b-0">
        <div
          className="group flex items-center gap-2 py-2.5 pr-3 transition-colors hover:bg-hover/60"
          style={{ paddingLeft: 12 + depth * 22 }}
        >
          <button
            type="button"
            onClick={() => toggle(node.id)}
            className="flex size-5 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-elevated hover:text-foreground"
            aria-label={isOpen ? t("Collapse") : t("Expand")}
          >
            {isOpen ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => toggle(node.id)}
            className="flex min-w-0 flex-1 items-center gap-2 text-left"
          >
            {isOpen ? (
              <FolderOpen className="size-4 shrink-0 text-primary" />
            ) : (
              <FolderClosed className="size-4 shrink-0 text-muted-foreground" />
            )}
            <span className="truncate text-sm font-semibold text-foreground">{node.name}</span>
            {showKindBadge && depth === 0 && (
              <span className="shrink-0 rounded bg-elevated px-1.5 py-0.5 text-2xs font-medium text-muted-foreground">
                {node.kind === "automated" ? t("Automated") : t("Manual")}
              </span>
            )}
            <span className="shrink-0 text-xs text-faint">
              {t(node.totalTests === 1 ? "{0} test" : "{0} tests", { 0: String(node.totalTests) })} · {t(node.totalRuns === 1 ? "{0} run" : "{0} runs", { 0: String(node.totalRuns) })}
            </span>
          </button>

          {canRun && (
            <div className="flex shrink-0 items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
              {node.kind === "manual" && (
                <Button size="xs" variant="ghost" onClick={() => onNewRunInGroup(node.id)}>
                  <Play className="size-3" /> {t("Run")}
                </Button>
              )}
              <Button size="xs" variant="ghost" onClick={() => onNewSubgroup(node.id)}>
                <FolderPlus className="size-3" /> {t("Subgroup")}
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button size="icon-xs" variant="ghost" aria-label={t("Group actions")}>
                    <MoreHorizontal className="size-3.5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onSelect={() => onRenameGroup(node)}>
                    <Pencil className="size-3.5" /> {t("Rename")}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant="destructive" onSelect={() => onDeleteGroup(node)}>
                    <Trash2 className="size-3.5" /> {t("Delete group")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )}
        </div>

        {isOpen && (
          <div>
            {node.children.map((child) => renderGroupNode(child, depth + 1))}
            {node.directRuns.map((r) => renderRunRow(r, depth + 1))}
            {!hasContent && (
              <div className="py-2 text-xs text-faint" style={{ paddingLeft: 38 + depth * 22 }}>
                {t("No runs in this group yet.")}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="@container">
      {roots.map((root) => renderGroupNode(root, 0))}
      {ungrouped.length > 0 && (
        <div>
          {roots.length > 0 && (
            <div className="border-b border-border/70 bg-elevated/30 px-4 py-1.5 text-2xs font-semibold text-faint">
              {t("Ungrouped runs")} ({ungrouped.length})
            </div>
          )}
          {ungrouped.map((r) => renderRunRow(r, 0))}
        </div>
      )}
    </div>
  );
}
