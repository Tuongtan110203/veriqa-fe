"use client";
import * as React from "react";
import { RefreshCw, ShieldAlert, ShieldCheck, Timer } from "lucide-react";
import { toast } from "sonner";
import { EmptyState, Panel } from "@/components/shared/primitives";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/controls";
import { flakyApi, type FlakyTestItem } from "@/lib/api/failure-analysis.api";
import { timeAgo } from "@/lib/format";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** Columns once there is room; below that each test stacks its values. */
const ROW = "px-5 @2xl:grid @2xl:grid-cols-[minmax(0,1fr)_10rem_7.5rem_9rem] @2xl:items-center @2xl:gap-4";

/** Tests that pass and fail without a change, and the switch that takes them out of the results that count. */
export function FlakyTests({ projectId, canEdit }: { projectId: string; canEdit: boolean }) {
  const [list, setList] = React.useState<FlakyTestItem[] | null>(null);
  const [recomputing, setRecomputing] = React.useState(false);

  const load = React.useCallback(async () => {
    try {
      const res = await flakyApi.list(projectId, { pageSize: 50 });
      setList(res.data);
    } catch (e) {
      setList((prev) => prev ?? []);
      toast.error(e instanceof Error ? e.message : t("Failed to load flaky tests"));
    }
  }, [projectId]);

  React.useEffect(() => {
    setList(null);
    void load();
  }, [load]);

  const recompute = async () => {
    setRecomputing(true);
    try {
      const res = await flakyApi.recompute(projectId);
      toast.success(t("Recomputed flaky scores for {0} test cases", { 0: String(res.updated) }));
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("Failed to recompute"));
    } finally {
      setRecomputing(false);
    }
  };

  const quarantine = async (item: FlakyTestItem, next: boolean) => {
    try {
      await flakyApi.quarantine(projectId, item.id, next);
      toast.success(next ? t("{0} quarantined", { 0: item.code }) : t("{0} removed from quarantine", { 0: item.code }));
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("Action failed"));
    }
  };

  return (
    <Panel
      title={t("Flaky test detection & quarantine")}
      description={t("Computed statistically from recent pass/fail transitions and retries.")}
      actions={
        canEdit && (
          <Button size="sm" variant="secondary" disabled={recomputing} onClick={() => void recompute()}>
            <RefreshCw className={cn(recomputing && "animate-spin")} />
            {recomputing ? t("Recomputing…") : t("Recompute scores")}
          </Button>
        )
      }
      className="overflow-hidden shadow-card"
      bodyClassName="@container"
    >
      {!list ? (
        <div className="space-y-2 p-5">
          <Skeleton className="h-12" />
          <Skeleton className="h-12" />
          <Skeleton className="h-12" />
        </div>
      ) : list.length === 0 ? (
        <EmptyState
          icon={<Timer />}
          title={t("No flaky tests")}
          description={t("No flaky or quarantined test cases detected in this project yet. Click “Recompute scores” after running tests.")}
        />
      ) : (
        <>
          <div aria-hidden className={cn(ROW, "hidden h-10 border-b border-border bg-elevated/40 text-xs font-medium text-muted-foreground")}>
            <span>{t("Test case")}</span>
            <span>{t("Flaky score")}</span>
            <span>{t("Last run")}</span>
            <span />
          </div>
          <ul className="divide-y divide-border">
            {list.map((item) => {
              const score = Math.round((item.flakyScore ?? 0) * 100);
              const quarantined = Boolean(item.quarantinedAt);
              return (
                <li key={item.id} className={cn(ROW, "space-y-2 py-3 transition-colors hover:bg-hover/40 @2xl:space-y-0")}>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium" title={item.title}>{item.title}</div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-2xs text-muted-foreground">
                      <span className="font-mono">{item.code}</span>
                      {quarantined && (
                        <span className="inline-flex h-5 items-center gap-1 rounded-full bg-flaky/10 px-2 font-medium text-flaky">
                          <ShieldAlert className="size-3" /> {t("Quarantined")}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-muted-foreground @2xl:sr-only">{t("Flaky score")}</span>
                    <span aria-hidden className="h-1.5 w-16 overflow-hidden rounded-full bg-flaky/15">
                      <span className="block h-full rounded-full bg-flaky" style={{ width: `${score}%` }} />
                    </span>
                    <span className="tabular font-semibold text-flaky">{score}%</span>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    <span className="@2xl:sr-only">{t("Last run")} </span>
                    {item.lastRunAt ? timeAgo(item.lastRunAt) : "—"}
                  </div>
                  {canEdit && (
                    <div className="@2xl:justify-self-end">
                      <Button size="sm" variant={quarantined ? "secondary" : "outline"} onClick={() => void quarantine(item, !quarantined)}>
                        {quarantined ? <ShieldCheck /> : <ShieldAlert />}
                        {quarantined ? t("Unquarantine") : t("Quarantine")}
                      </Button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </Panel>
  );
}
