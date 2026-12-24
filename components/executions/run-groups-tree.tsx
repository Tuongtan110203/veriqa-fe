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
        className="group flex cursor-pointer items-center gap-3 border-b border-border/70 py-2.5 pr-3 text-sm transition-colors last:border-b-0 hover:bg-hover"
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
          <div className="flex flex-wrap items-center gap-2">
            <span className="shrink-0 font-mono text-xs text-faint">#{r.number}</span>
            <Link href={runHref(r)} onClick={(e) => e.stopPropagation()} className="truncate font-medium hover:underline">
              {formatRunTitle(r)}
            </Link>
            <span className="inline-flex items-center gap-1 text-2xs text-faint">
              {r.kind === "manual" ? <Hand className="size-3" /> : <GitBranch className="size-3" />}
              {r.kind === "manual" ? t("Manual") : t("Automated")}
            </span>
            <EnvBadge env={ENV_LABEL[r.environment]} />
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-faint">
            <span>{r.passed}/{r.total} {t("tests")}</span>
            {r.build && <><span>·</span><span className="font-mono">{r.build}</span></>}
            {r.branch && <><span>·</span><span className="font-mono">{r.branch}</span></>}
            <span>·</span>
            <span>{formatMs(r.durationMs)}</span>
            <span>·</span>
            <RelativeTime value={r.startedAt ?? r.createdAt} />
          </div>
        </div>

        <div className="hidden w-36 shrink-0 sm:block">
          {openRun ? (
            <Progress value={r.progress ?? 0} indicatorClassName="bg-run" className="h-1.5" />
          ) : (
            <ResultMeter passed={r.passed} failed={r.failed} skipped={r.skipped + r.untested} flaky={r.flaky + r.retest} blocked={r.blocked} />
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <AiAnalyzedChip count={r.failureClusters} />
          {openRun && r.kind === "manual" ? (
            <span className="inline-flex h-[22px] items-center gap-1 rounded-full bg-run/10 px-2 text-2xs font-medium text-run">
              <Clock className="size-3" /> {t("In progress")}
            </span>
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
                className="opacity-0 transition-opacity group-hover:opacity-100"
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

        <Button size="xs" variant="ghost" asChild onClick={(e) => e.stopPropagation()}>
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
    <div>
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
