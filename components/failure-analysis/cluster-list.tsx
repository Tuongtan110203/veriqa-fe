"use client";
import * as React from "react";
import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox, Skeleton } from "@/components/ui/controls";
import { Label } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PaginationBar } from "@/components/shared/pagination";
import { SearchInput } from "@/components/shared/primitives";
import { ClassificationBadge } from "@/components/shared/status";
import type { FailureClassApi, FailureClusterItem, FailureFacets, FailureSortApi, FailureStatusApi } from "@/lib/api/failure-analysis.api";
import type { WorkspaceMember } from "@/lib/api/workspaces.api";
import { timeAgo } from "@/lib/format";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { CLASS_KEYS, CLASS_LABELS, STATUS } from "./labels";
import { PersonAvatar } from "./person-avatar";
import { FailureFlags } from "./run-failure-groups";

export type StatusTab = "open" | "resolved" | "ignored" | "all";
export type ClassFilter = FailureClassApi | "unclassified" | "all";

const STATUS_TABS: [StatusTab, string][] = [
  ["open", "Open"],
  ["resolved", "Resolved"],
  ["ignored", "Ignored"],
  ["all", "All"],
];

const FILTER = "h-9 px-3 text-xs [&>span]:truncate";
/** a long run name is cut instead of widening the menu */
const LONG_ITEM = "[&>span:first-child]:min-w-0 [&>span:first-child]:truncate";

/** "#14 · Playwright Run #14" for the run being filtered on, from the runs the listed groups name. */
function runLabel(list: FailureClusterItem[], runId: string) {
  const run = list.flatMap((c) => c.runs).find((r) => r.id === runId);
  return run ? `#${run.number} · ${run.name}` : t("this run");
}

export function ClusterStatus({ status, className }: { status: FailureStatusApi; className?: string }) {
  const { label, icon: Icon, cls } = STATUS[status];
  return (
    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap text-2xs font-medium", cls, className)}>
      <Icon className="size-3" aria-hidden /> {t(label)}
    </span>
  );
}

/** The left pane: status tabs, filters and one row per failure cluster. */
export function ClusterList({
  list,
  total,
  page,
  pageSize,
  onPage,
  facets,
  loading,
  nothingYet,
  members,
  activeId,
  onOpen,
  status,
  onStatus,
  q,
  onSearch,
  runId,
  onRun,
  cls,
  onClass,
  sort,
  onSort,
  mine,
  onMine,
  onClear,
}: {
  list: FailureClusterItem[];
  total: number;
  page: number;
  pageSize: number;
  onPage: (page: number) => void;
  facets: FailureFacets | null;
  loading: boolean;
  /** no cluster in the project at all (not merely none matching the filters) */
  nothingYet: boolean;
  members: WorkspaceMember[];
  activeId: string | null;
  onOpen: (id: string) => void;
  status: StatusTab;
  onStatus: (s: StatusTab) => void;
  q: string;
  onSearch: (q: string) => void;
  runId: string | null;
  onRun: (id: string | null) => void;
  cls: ClassFilter;
  onClass: (c: ClassFilter) => void;
  sort: FailureSortApi;
  onSort: (s: FailureSortApi) => void;
  mine: boolean;
  onMine: (on: boolean) => void;
  onClear: () => void;
}) {
  const rows = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    if (rows.current) rows.current.scrollTop = 0;
  }, [page]);
  // filters behind the button that are on (the order of the list is not one)
  const chosen = Number(!!runId) + Number(cls !== "all") + Number(mine);
  return (
    <aside
      aria-label={t("Failure clusters")}
      className="flex flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-card lg:sticky lg:top-4 lg:max-h-[calc(100dvh-6.5rem)]"
    >
      <div className="space-y-2 border-b border-border p-3">
        <Tabs value={status} onValueChange={(v) => onStatus(v as StatusTab)}>
          <TabsList variant="segmented" aria-label={t("Status")} className="grid w-full grid-cols-4">
            {STATUS_TABS.map(([key, label]) => (
              <TabsTrigger key={key} value={key} className="h-auto min-w-0 flex-col gap-0 px-1 py-1.5 text-2xs">
                <span className="tabular text-sm font-semibold leading-5">{facets ? facets.status[key] : "–"}</span>
                <span className="max-w-full truncate">{t(label)}</span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <div className="flex gap-2">
          <SearchInput value={q} onChange={onSearch} placeholder={t("Search failures…")} className="min-w-0 flex-1 [&_input]:h-9 [&_input]:sm:text-[0.8125rem]" />
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="secondary" className={cn("px-3", chosen > 0 && "border-primary/40 text-primary dark:text-ring")} aria-label={chosen ? t("Filters ({n} on)", { n: chosen }) : t("Filters")}>
                <SlidersHorizontal /> {chosen > 0 && <span className="tabular">{chosen}</span>}
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="grid w-72 gap-3.5 p-4">
              <div className="grid gap-1.5">
                <Label htmlFor="fa-run">{t("Run")}</Label>
                <Select value={runId ?? "all"} onValueChange={(v) => onRun(v === "all" ? null : v)}>
                  <SelectTrigger id="fa-run" className={FILTER}><SelectValue /></SelectTrigger>
                  <SelectContent className="w-72 max-w-[85vw]">
                    <SelectItem value="all">{t("All runs")}</SelectItem>
                    {runId && !facets?.runs.some((r) => r.id === runId) && (
                      <SelectItem value={runId} className={LONG_ITEM}>{runLabel(list, runId)}</SelectItem>
                    )}
                    {facets?.runs.map((r) => (
                      <SelectItem key={r.id} value={r.id} className={LONG_ITEM}>
                        #{r.number} · {r.name} ({r.clusters})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="fa-type">{t("Type")}</Label>
                <Select value={cls} onValueChange={(v) => onClass(v as ClassFilter)}>
                  <SelectTrigger id="fa-type" className={FILTER}><SelectValue /></SelectTrigger>
                  <SelectContent className="w-60 max-w-[85vw]">
                    <SelectItem value="all">{t("All types")}{facets ? ` (${facets.classification.all})` : ""}</SelectItem>
                    {CLASS_KEYS.map((c) => (
                      <SelectItem key={c} value={c}>
                        {t(CLASS_LABELS[c])}{facets ? ` (${facets.classification[c]})` : ""}
                      </SelectItem>
                    ))}
                    <SelectItem value="unclassified">{t("Not classified yet")}{facets ? ` (${facets.classification.unclassified})` : ""}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="fa-sort">{t("Sort by")}</Label>
                <Select value={sort} onValueChange={(v) => onSort(v as FailureSortApi)}>
                  <SelectTrigger id="fa-sort" className={FILTER}><SelectValue /></SelectTrigger>
                  <SelectContent className="w-56 max-w-[85vw]">
                    <SelectItem value="recent">{t("Last seen")}</SelectItem>
                    <SelectItem value="occurrences">{t("Most failures")}</SelectItem>
                    <SelectItem value="tests">{t("Most tests affected")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <label className="flex cursor-pointer items-center gap-2.5 text-sm">
                <Checkbox checked={mine} onCheckedChange={(v) => onMine(v === true)} /> {t("Assigned to me")}
              </label>
              {chosen > 0 && (
                <Button variant="ghost" size="sm" onClick={onClear}>
                  {t("Clear filters")}
                </Button>
              )}
            </PopoverContent>
          </Popover>
        </div>
      </div>

      <div ref={rows} className="max-h-[60vh] min-h-0 flex-1 overflow-y-auto lg:max-h-none">
        {loading ? (
          <div className="space-y-3 p-4">
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
          </div>
        ) : list.length === 0 ? (
          <div className="px-5 py-12 text-center text-xs leading-5 text-muted-foreground">
            {nothingYet ? (
              t("No failure clusters yet. They appear by themselves when a CI run finishes with failures.")
            ) : (
              <>
                <p>{t("No failure clusters match these filters.")}</p>
                <Button size="xs" variant="secondary" className="mt-3" onClick={onClear}>
                  {t("Clear filters")}
                </Button>
              </>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {list.map((c) => (
              <li key={c.id}>
                <ClusterRow c={c} members={members} active={c.id === activeId} onOpen={() => onOpen(c.id)} />
              </li>
            ))}
          </ul>
        )}
      </div>
      <PaginationBar compact page={page} pageSize={pageSize} total={total} onPageChange={onPage} />
    </aside>
  );
}

function ClusterRow({ c, members, active, onOpen }: { c: FailureClusterItem; members: WorkspaceMember[]; active: boolean; onOpen: () => void }) {
  const done = c.status === "resolved" || c.status === "ignored";
  return (
    <button
      onClick={onOpen}
      aria-current={active || undefined}
      className={cn(
        "relative block w-full px-4 py-3.5 text-left transition-colors focus-visible:-outline-offset-2",
        active ? "bg-primary-soft/40 before:absolute before:inset-y-0 before:left-0 before:w-[3px] before:bg-primary" : "hover:bg-hover/60",
      )}
    >
      <span className="flex items-center gap-2 text-2xs">
        <span className="font-mono text-muted-foreground">{c.code}</span>
        <ClusterStatus status={c.status} />
        <span className="ml-auto whitespace-nowrap text-muted-foreground">{timeAgo(c.lastSeenAt)}</span>
      </span>
      <span
        title={c.title}
        className={cn("mt-1.5 line-clamp-2 text-sm font-medium leading-5 [overflow-wrap:anywhere]", done && "text-muted-foreground")}
      >
        {c.title}
      </span>
      <span className="mt-2 flex flex-wrap items-center gap-1 empty:hidden">
        {c.classification && <ClassificationBadge c={CLASS_LABELS[c.classification]} />}
        <FailureFlags c={c} className="contents" />
      </span>
      {/* as high as the avatar, so a row keeps its height when somebody is assigned */}
      <span className="mt-2 flex min-h-[1.125rem] items-center gap-2 text-2xs text-muted-foreground">
        <span className="min-w-0 flex-1 truncate">
          {c.occurrences === 1 ? t("1 failure") : t("{0} failures", { 0: String(c.occurrences) })}
          {c.runs[0] && (
            <>
              {" · "}
              {t("Run #{0}", { 0: String(c.runs[0].number) })}
              {c.runCount > 1 && ` ${t("+{0} more runs", { 0: String(c.runCount - 1) })}`}
              {" · "}
              {c.runs[0].name}
            </>
          )}
        </span>
        {c.assignee && (
          <span title={t("Assigned to {0}", { 0: c.assignee.name })} className="flex shrink-0">
            <span className="sr-only">{t("Assigned to {0}", { 0: c.assignee.name })}</span>
            <span aria-hidden className="flex">
              <PersonAvatar id={c.assignee.id} name={c.assignee.name} members={members} />
            </span>
          </span>
        )}
      </span>
    </button>
  );
}
