"use client";
import * as React from "react";
import { RefreshCw, Timer } from "lucide-react";
import { toast } from "sonner";
import { FilterChips, MasterList, MasterRow } from "@/components/shared/master-list";
import { PaginationBar } from "@/components/shared/pagination";
import { EmptyState, ListSkeleton } from "@/components/shared/primitives";
import { ResizableSplit } from "@/components/shared/resizable-split";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/api/client";
import { flakyApi, type FlakyListMeta, type FlakyState, type FlakyTestDetail, type FlakyTestItem } from "@/lib/api/failure-analysis.api";
import type { WorkspaceMember } from "@/lib/api/workspaces.api";
import { timeAgo } from "@/lib/format";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { ClusterDetailSkeleton } from "./cluster-detail";
import { FlakyDetail } from "./flaky-detail";
import { PersonAvatar } from "./person-avatar";
import { FlakyFlag, RunStrip } from "./run-strip";

const PAGE_SIZE = 10;
const PANES = [{ defaultWidth: 340, minWidth: 260, maxWidth: 560 }, { minWidth: 360 }];

const STATES: [FlakyState | "all", string][] = [
  ["all", "All"],
  ["active", "Unstable"],
  ["quarantined", "Quarantined"],
  ["ready", "Ready to release"],
  ["mine", "Assigned to me"],
];

/** Tests that pass and fail without a change: the list on the left, why and what to do on the right. */
export function FlakyTests({ projectId, members, canEdit, wanted }: { projectId: string; members: WorkspaceMember[]; canEdit: boolean; wanted: string | null }) {
  const [list, setList] = React.useState<FlakyTestItem[] | null>(null);
  const [meta, setMeta] = React.useState<FlakyListMeta | null>(null);
  const [state, setState] = React.useState<FlakyState | "all">("all");
  const [page, setPage] = React.useState(1);
  const [activeId, setActiveId] = React.useState<string | null>(null);
  const [detail, setDetail] = React.useState<FlakyTestDetail | null>(null);
  const [missing, setMissing] = React.useState(false);
  const [recomputing, setRecomputing] = React.useState(false);
  /** the test the AI is reading right now */
  const [analyzing, setAnalyzing] = React.useState<string | null>(null);
  const linked = React.useRef(wanted);
  const detailRef = React.useRef<HTMLDivElement>(null);

  /** Only the newest request may fill the list. `keep`: the open test stays open even when it left this list. */
  const latestLoad = React.useRef(0);
  const load = React.useCallback(
    async (keep = false) => {
      const id = ++latestLoad.current;
      try {
        const res = await flakyApi.list(projectId, { state: state === "all" ? undefined : state, page, pageSize: PAGE_SIZE });
        if (id !== latestLoad.current) return;
        if (!res.data.length && page > 1) return setPage(Math.max(1, Math.ceil(res.meta.total / PAGE_SIZE)));
        setList(res.data);
        setMeta(res.meta);
        // a linked test opens even when it is on another page or stable again
        const link = linked.current;
        linked.current = null;
        setActiveId((cur) => link ?? (cur && (keep || res.data.some((x) => x.id === cur)) ? cur : (res.data[0]?.id ?? null)));
      } catch (e) {
        if (id !== latestLoad.current) return;
        setList((prev) => prev ?? []);
        toast.error(errorMessage(e));
      }
    },
    [projectId, state, page],
  );
  React.useEffect(() => {
    void load();
  }, [load]);

  React.useEffect(() => {
    setDetail((d) => (d?.id === activeId ? d : null));
    setMissing(false);
    if (!activeId) return;
    let stale = false;
    flakyApi
      .get(projectId, activeId)
      .then((d) => !stale && setDetail(d))
      .catch((e) => {
        if (stale) return;
        setMissing(true);
        toast.error(errorMessage(e));
      });
    return () => {
      stale = true;
    };
  }, [projectId, activeId]);

  /** Below the split the detail is under the list: bring it into view, else a tap seems to do nothing. */
  const open = (id: string) => {
    setActiveId(id);
    if (!window.matchMedia("(min-width: 1024px)").matches) {
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      detailRef.current?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
    }
  };

  /** Runs a change of the open test and shows what the server says about it afterwards. */
  const change = async (id: string, work: () => Promise<unknown>, done?: string) => {
    try {
      await work();
      const next = await flakyApi.get(projectId, id);
      // the AI takes a while: another test may be open by now
      setDetail((d) => (d?.id === id ? next : d));
      if (done) toast.success(done);
      await load(true);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const recompute = async () => {
    setRecomputing(true);
    try {
      const res = await flakyApi.recompute(projectId);
      toast.success(t("Recomputed flaky scores for {0} test cases", { 0: String(res.updated) }));
      await load();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setRecomputing(false);
    }
  };

  const analyze = async (id: string) => {
    setAnalyzing(id);
    await change(id, () => flakyApi.analyze(projectId, id), t("Analysis refreshed"));
    setAnalyzing((now) => (now === id ? null : now));
  };

  const recomputeButton = canEdit && (
    <Button size="icon-sm" variant="ghost" disabled={recomputing} onClick={() => void recompute()} aria-label={t("Recompute scores")} title={t("Recompute scores")}>
      <RefreshCw className={cn(recomputing && "animate-spin")} />
    </Button>
  );

  if (list && !list.length && meta?.counts.all === 0 && !activeId) {
    return (
      <section className="rounded-xl border border-border bg-surface shadow-card">
        <EmptyState
          icon={<Timer />}
          title={t("No flaky tests")}
          description={t("A test shows up here when it passes and fails without a change, or passes only after a retry. After 10 clean passes in a row it leaves the list by itself.")}
          action={
            canEdit && (
              <Button size="sm" variant="secondary" disabled={recomputing} onClick={() => void recompute()}>
                <RefreshCw className={cn(recomputing && "animate-spin")} /> {t("Recompute scores")}
              </Button>
            )
          }
        />
      </section>
    );
  }

  return (
    <ResizableSplit storageKey="failure-analysis" breakpoint="lg" gap={16} quietDivider className="max-lg:gap-4" panes={PANES}>
      <MasterList
        label={t("Flaky tests")}
        className="shadow-card"
        page={page}
        footer={meta && <PaginationBar compact page={page} pageSize={PAGE_SIZE} total={meta.total} onPageChange={setPage} />}
        header={
          <div className="flex items-start gap-1">
            <div className="min-w-0 flex-1">
              <FilterChips
                label={t("Status")}
                value={state}
                onChange={(v) => {
                  setState(v);
                  setPage(1);
                }}
                items={STATES.map(([value, label]) => ({ value, label: t(label), count: meta?.counts[value] }))}
              />
            </div>
            {recomputeButton}
          </div>
        }
      >
        {!list ? (
          <ListSkeleton rows={5} />
        ) : !list.length ? (
          <p className="px-5 py-12 text-center text-xs leading-5 text-muted-foreground">{t("No tests match this filter.")}</p>
        ) : (
          list.map((x) => (
            <MasterRow key={x.id} active={x.id === activeId} onClick={() => open(x.id)}>
              <span className="flex min-h-5 items-center gap-2 text-2xs">
                <span className="font-mono text-muted-foreground">{x.code}</span>
                <FlakyFlag test={x} />
                <span className="ml-auto whitespace-nowrap text-muted-foreground">{x.lastRunAt ? timeAgo(x.lastRunAt) : "—"}</span>
              </span>
              <span title={x.title} className="mt-1 line-clamp-2 text-sm font-medium leading-5 [overflow-wrap:anywhere]">
                {x.title}
              </span>
              <span className="mt-2 flex min-h-[1.125rem] items-center gap-3 text-2xs text-muted-foreground">
                <RunStrip recent={x.recent} />
                <span className="tabular ml-auto whitespace-nowrap">
                  {t("Flaky score")} <span className="font-semibold text-foreground">{Math.round((x.flakyScore ?? 0) * 100)}%</span>
                </span>
                {x.assignee && (
                  <span title={t("Assigned to {0}", { 0: x.assignee.name })} className="flex shrink-0">
                    <span className="sr-only">{t("Assigned to {0}", { 0: x.assignee.name })}</span>
                    <span aria-hidden className="flex">
                      <PersonAvatar id={x.assignee.id} name={x.assignee.name} members={members} />
                    </span>
                  </span>
                )}
              </span>
            </MasterRow>
          ))
        )}
      </MasterList>

      <div ref={detailRef} className="min-w-0 scroll-mt-4">
        {detail ? (
          <FlakyDetail
            key={detail.id}
            projectId={projectId}
            test={detail}
            members={members}
            canEdit={canEdit}
            analyzing={analyzing === detail.id}
            onAssign={(id) => void change(detail.id, () => flakyApi.assign(projectId, detail.id, id), id ? t("Assigned") : t("Unassigned"))}
            onQuarantine={(on) =>
              void change(
                detail.id,
                () => flakyApi.quarantine(projectId, detail.id, on),
                on ? t("{0} quarantined", { 0: detail.code }) : t("{0} removed from quarantine", { 0: detail.code }),
              )
            }
            onAnalyze={() => void analyze(detail.id)}
            onBug={() => void change(detail.id, async () => undefined)}
          />
        ) : activeId && !missing ? (
          <ClusterDetailSkeleton />
        ) : (
          <section className="rounded-xl border border-border bg-surface shadow-card">
            <EmptyState icon={<Timer />} title={t("Pick a test")} description={t("You see its last runs, why it is unstable and what to do about it.")} />
          </section>
        )}
      </div>
    </ResizableSplit>
  );
}
