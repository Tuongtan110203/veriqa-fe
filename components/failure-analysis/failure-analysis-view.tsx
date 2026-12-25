"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, Layers, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { PageContainer } from "@/components/layout/app-shell";
import { GettingStarted } from "@/components/shared/getting-started";
import { EmptyState, PageHeader } from "@/components/shared/primitives";
import { ResizableSplit } from "@/components/shared/resizable-split";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/controls";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  failureAnalysisApi,
  type FailureClassApi,
  type FailureClusterDetail,
  type FailureClusterItem,
  type FailureFacets,
  type FailureSortApi,
  type FailureStatusApi,
} from "@/lib/api/failure-analysis.api";
import { membersApi, type WorkspaceMember } from "@/lib/api/workspaces.api";
import { t } from "@/lib/i18n";
import { useProjectRole } from "@/lib/projects/use-project-role";
import { atLeast, useSession } from "@/lib/session";
import { useTestProject } from "@/lib/test-cases/use-test-project";
import { ClusterDetail, ClusterDetailSkeleton } from "./cluster-detail";
import { ClusterList, type ClassFilter, type StatusTab } from "./cluster-list";
import { FailureAutoSettings } from "./failure-settings";
import { FlakyTests } from "./flaky-tests";

const PAGE_SIZE = 10;
const PANES = [{ defaultWidth: 340, minWidth: 260, maxWidth: 560 }, { minWidth: 360 }];

export function FailureAnalysisView() {
  const searchParams = useSearchParams();
  const { workspace } = useSession();
  const { project, projects, loading: projLoading } = useTestProject(searchParams.get("project"));
  const projectId = project?.id ?? null;
  const role = useProjectRole(projectId);
  const canEdit = atLeast(role, "member");
  const canAdmin = atLeast(role, "admin");

  const [tab, setTab] = React.useState<"clusters" | "flaky">(searchParams.get("tab") === "flaky" ? "flaky" : "clusters");
  const [list, setList] = React.useState<FailureClusterItem[]>([]);
  const [activeId, setActiveId] = React.useState<string | null>(null);
  const [detail, setDetail] = React.useState<FailureClusterDetail | null>(null);
  const [loadingList, setLoadingList] = React.useState(false);
  const [loadingDetail, setLoadingDetail] = React.useState(false);
  const [q, setQ] = React.useState("");
  const [cls, setCls] = React.useState<ClassFilter>("all");
  // what is still to do comes first; resolved and ignored groups are one tab away
  const [statusTab, setStatusTab] = React.useState<StatusTab>("open");
  const [mine, setMine] = React.useState(false);
  const [sort, setSort] = React.useState<FailureSortApi>("recent");
  const [facets, setFacets] = React.useState<FailureFacets | null>(null);
  const [total, setTotal] = React.useState(0);
  const [page, setPage] = React.useState(1);
  // opened from a run: only that run's failure groups (?run=), one of them opened (?cluster=)
  const router = useRouter();
  const [runId, setRunId] = React.useState<string | null>(searchParams.get("run"));
  const wantedCluster = React.useRef<string | null>(searchParams.get("cluster"));
  const detailRef = React.useRef<HTMLDivElement>(null);
  /** Pick a run (null = all runs); kept in the URL so the view can be shared. */
  const chooseRun = (id: string | null) => {
    setRunId(id);
    const p = new URLSearchParams(searchParams.toString());
    if (id) p.set("run", id);
    else p.delete("run");
    p.delete("cluster");
    router.replace(`/failure-analysis?${p.toString()}`, { scroll: false });
  };
  /** No cluster in the project at all (not merely none matching the filters). */
  const nothingYet =
    !!facets && facets.status.all === 0 && !q.trim() && cls === "all" && !runId && !mine;
  const clearFilters = () => {
    setQ("");
    setCls("all");
    setStatusTab("all");
    setMine(false);
    if (runId) chooseRun(null);
  };
  /** the cluster the AI is reading right now */
  const [reanalyzing, setReanalyzing] = React.useState<string | null>(null);
  const [members, setMembers] = React.useState<WorkspaceMember[]>([]);

  React.useEffect(() => {
    if (!workspace?.id) return;
    membersApi.list(workspace.id).then(setMembers).catch(() => {});
  }, [workspace?.id]);

  const filters = React.useMemo(
    () => ({
      q: q.trim() || undefined,
      classification: cls === "all" ? undefined : cls,
      status: statusTab === "all" ? undefined : statusTab,
      runId: runId ?? undefined,
      assignee: mine ? ("me" as const) : undefined,
    }),
    [q, cls, statusTab, runId, mine],
  );

  React.useEffect(() => setPage(1), [projectId, filters, sort]);

  /** Only the newest request may fill the list: a slow answer to an earlier filter must not replace it. */
  const latestLoad = React.useRef(0);
  const loadClusters = React.useCallback(async () => {
    if (!projectId) return;
    const load = ++latestLoad.current;
    setLoadingList(true);
    try {
      const [res, counts] = await Promise.all([
        failureAnalysisApi.list(projectId, { ...filters, sort, page, pageSize: PAGE_SIZE }),
        failureAnalysisApi.facets(projectId, filters).catch(() => null),
      ]);
      if (load !== latestLoad.current) return;
      const all = (res.meta as { total?: number } | undefined)?.total ?? res.data.length;
      // fewer groups than before: this page no longer exists
      if (!res.data.length && page > 1) return setPage(Math.max(1, Math.ceil(all / PAGE_SIZE)));
      setList(res.data);
      setTotal(all);
      setFacets(counts);
      const wanted = wantedCluster.current;
      wantedCluster.current = null;
      setActiveId((prev) =>
        // a linked group opens even when it is on another page
        wanted
          ? wanted
          : prev && res.data.some((x) => x.id === prev)
            ? prev
            : res.data[0]?.id ?? null,
      );
    } catch (e) {
      if (load === latestLoad.current) toast.error(e instanceof Error ? e.message : t("Failed to load failures"));
    } finally {
      if (load === latestLoad.current) setLoadingList(false);
    }
  }, [projectId, filters, sort, page]);

  React.useEffect(() => {
    void loadClusters();
  }, [loadClusters]);

  React.useEffect(() => {
    if (!projectId || !activeId) {
      setDetail(null);
      return;
    }
    let cancelled = false;
    setLoadingDetail(true);
    failureAnalysisApi
      .get(projectId, activeId)
      .then((d) => {
        if (!cancelled) setDetail(d);
      })
      .catch(() => {
        if (!cancelled) setDetail(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingDetail(false);
      });
    return () => {
      cancelled = true;
    };
  }, [projectId, activeId]);

  /** Below the split the detail is under the list: bring it into view, else a tap seems to do nothing. */
  const openCluster = (id: string) => {
    setActiveId(id);
    if (!window.matchMedia("(min-width: 1024px)").matches) {
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      detailRef.current?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
    }
  };

  /** The changed row stays where it is, even when it no longer matches the filters; the counts follow at once. */
  const showUpdated = async (updated: FailureClusterDetail) => {
    // the AI takes a while: another cluster may be open by now
    setDetail((d) => (d?.id === updated.id ? updated : d));
    setList((xs) => xs.map((x) => (x.id === updated.id ? { ...x, ...updated } : x)));
    const load = latestLoad.current;
    const counts = await failureAnalysisApi.facets(updated.projectId, filters).catch(() => null);
    if (counts && load === latestLoad.current) setFacets(counts);
  };

  const updateCluster = async (patch: {
    status?: FailureStatusApi;
    classification?: FailureClassApi;
    assigneeId?: string | null;
  }) => {
    if (!projectId || !detail) return;
    try {
      void showUpdated(await failureAnalysisApi.update(projectId, detail.id, patch));
      toast.success(t("Failure cluster updated"));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("Update failed"));
    }
  };

  const handleReanalyze = async () => {
    if (!projectId || !detail) return;
    const { id } = detail;
    setReanalyzing(id);
    try {
      void showUpdated(await failureAnalysisApi.analyzeCluster(projectId, id));
      toast.success(t("Analysis refreshed"));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("Re-analyze failed"));
    } finally {
      setReanalyzing((now) => (now === id ? null : now));
    }
  };

  return (
    <PageContainer wide>
      <PageHeader
        title={t("AI Failure Analysis")}
        description={t("Failures are clustered by root cause. Facts from logs, traces and history are kept separate from AI reasoning so you can verify before acting.")}
        actions={
          <>
            {projectId && <FailureAutoSettings projectId={projectId} canEdit={canAdmin} />}
          </>
        }
      />

      <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)} className="mb-4">
        <TabsList aria-label={t("AI Failure Analysis")}>
          <TabsTrigger value="clusters">
            <Layers /> {t("Failure Clusters")}
            {!!facets?.status.open && <span className="tabular rounded-full bg-fail/10 px-1.5 text-2xs text-fail">{facets.status.open}</span>}
          </TabsTrigger>
          <TabsTrigger value="flaky">
            <AlertTriangle /> {t("Flaky & Quarantine")}
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {projLoading ? (
        <Skeleton className="h-64 rounded-xl" />
      ) : !projectId ? (
        <div className="rounded-xl border border-border bg-surface p-10 text-center text-sm text-muted-foreground">
          {t("Create a project first to analyze failures and track flaky tests.")}
        </div>
      ) : tab === "flaky" ? (
        <FlakyTests key={projectId} projectId={projectId} members={members} canEdit={canEdit} wanted={searchParams.get("case")} />
      ) : (
        <ResizableSplit storageKey="failure-analysis" breakpoint="lg" gap={16} quietDivider className="max-lg:gap-4" panes={PANES}>
          <ClusterList
            list={list}
            total={total}
            page={page}
            pageSize={PAGE_SIZE}
            onPage={setPage}
            facets={facets}
            loading={loadingList}
            nothingYet={nothingYet}
            members={members}
            activeId={activeId}
            onOpen={openCluster}
            status={statusTab}
            onStatus={setStatusTab}
            q={q}
            onSearch={setQ}
            runId={runId}
            onRun={chooseRun}
            cls={cls}
            onClass={setCls}
            sort={sort}
            onSort={setSort}
            mine={mine}
            onMine={setMine}
            onClear={clearFilters}
          />

          <div ref={detailRef} className="scroll-mt-4">
            {loadingDetail ? (
              <ClusterDetailSkeleton />
            ) : detail ? (
              <ClusterDetail
                cluster={detail}
                runs={list.find((x) => x.id === detail.id)?.runs ?? []}
                projectName={projects.find((p) => p.id === projectId)?.name}
                members={members}
                canEdit={canEdit}
                reanalyzing={reanalyzing === detail.id}
                onUpdate={(patch) => void updateCluster(patch)}
                onReanalyze={() => void handleReanalyze()}
              />
            ) : loadingList ? (
              <ClusterDetailSkeleton />
            ) : list.length === 0 && nothingYet ? (
              <GettingStarted
                icon={<Sparkles />}
                title={t("How failure analysis works")}
                description={t("Failed tests are grouped by their root cause, so one broken service shows up as one problem instead of fifty red tests.")}
                steps={[
                  {
                    title: t("Run your tests"),
                    text: t("Run them by hand in Veriqa, or send Playwright results from CI with the Veriqa reporter."),
                    action: (
                      <Button size="xs" variant="secondary" asChild>
                        <Link href="/executions">{t("Open Test Executions")}</Link>
                      </Button>
                    ),
                  },
                  {
                    title: t("Failures are grouped"),
                    text: t("When a run finishes with failures, they are grouped by root cause by themselves. Press Analyze failures on the run (or turn on Automation) to have the AI explain each group from the logs, screenshots and history."),
                  },
                  {
                    title: t("Act on each group"),
                    text: t("Mark it as a product bug, a test script issue or flaky; report a bug in one click or quarantine a flaky test."),
                  },
                ]}
              />
            ) : (
              <section className="rounded-xl border border-border bg-surface shadow-card">
                <EmptyState
                  icon={<Sparkles />}
                  title={t("No failure cluster selected")}
                  description={
                    list.length === 0
                      ? t("No failure clusters match these filters.")
                      : t("Select a failure cluster on the left or analyze a failed test run from Executions.")
                  }
                />
              </section>
            )}
          </div>
        </ResizableSplit>
      )}
    </PageContainer>
  );
}
