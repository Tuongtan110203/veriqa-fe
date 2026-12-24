"use client";
import * as React from "react";
import { toast } from "sonner";
import { AlertTriangle, Download, RotateCcw } from "lucide-react";
import { PageContainer } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader, Panel, SortHeader, useSort } from "@/components/shared/primitives";
import { analyticsApi, type AnalyticsOverview } from "@/lib/api/analytics.api";
import { errorMessage } from "@/lib/api/client";
import { useWorkspaceProjects } from "@/lib/projects/use-workspace-projects";
import { useSession } from "@/lib/session";
import { cn, formatDuration } from "@/lib/utils";
import { t } from "@/lib/i18n";
import { KindCards } from "./kind-charts";
import { KpiRow, PassRateTrend, ResultBreakdown } from "./overview-charts";
import { KIND_COLORS } from "./chart-bits";

export function AnalyticsView() {
  const { workspace } = useSession();
  const { projects } = useWorkspaceProjects();
  const [range, setRange] = React.useState("3");
  const [project, setProject] = React.useState("all");
  const [data, setData] = React.useState<AnalyticsOverview | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [reload, setReload] = React.useState(0);

  React.useEffect(() => {
    if (!workspace) return;
    let active = true;
    setLoading(true);
    setError(null);
    analyticsApi
      .overview(workspace.id, {
        days: Number(range),
        projectId: project === "all" ? undefined : project,
      })
      .then((res) => {
        if (active) setData(res);
      })
      .catch((e: unknown) => {
        if (!active) return;
        setData(null);
        setError(errorMessage(e));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [workspace, range, project, reload]);

  const rows = React.useMemo(
    () =>
      (data?.projects ?? []).map((p) => ({
        ...p,
        passRateVal: p.passRate ?? -1,
      })),
    [data],
  );
  const { sorted, sort, toggle } = useSort(rows, { key: "passRateVal", dir: "desc" });

  const exportCsv = () => {
    if (!data) return;
    const lines = [
      ["Project", "Key", "Test Cases", "Automated", "Automation %", "Runs", "Pass Rate %", "Flaky %", "Avg Duration (ms)"].join(","),
      ...data.projects.map((p) =>
        [
          `"${p.name.replace(/"/g, '""')}"`,
          p.key,
          p.testCases,
          p.automated,
          p.automationRate,
          p.runs,
          p.passRate ?? "",
          p.flakyRate,
          p.avgDurationMs,
        ].join(","),
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `veriqa-analytics-${range}d.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(t("Analytics CSV downloaded"));
  };

  return (
    <PageContainer wide>
      <PageHeader
        title={t("Reports & Analytics")}
        description={t("Quality trends across projects, runs and automation coverage.")}
        actions={
          <>
            <Tabs value={range} onValueChange={setRange}>
              <TabsList variant="segmented" aria-label={t("Time range")}>
                <TabsTrigger value="1">1D</TabsTrigger>
                <TabsTrigger value="3">3D</TabsTrigger>
                <TabsTrigger value="5">5D</TabsTrigger>
                <TabsTrigger value="7">7D</TabsTrigger>
                <TabsTrigger value="14">14D</TabsTrigger>
                <TabsTrigger value="30">30D</TabsTrigger>
                <TabsTrigger value="90">90D</TabsTrigger>
              </TabsList>
            </Tabs>
            <Select value={project} onValueChange={setProject}>
              <SelectTrigger className="w-44" aria-label={t("Project")}><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("All projects")}</SelectItem>
                {(projects ?? []).map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button variant="secondary" onClick={exportCsv} disabled={!data}>
              <Download />{" "}{t("Export CSV")}
            </Button>
          </>
        }
      />

      {error ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-border bg-surface px-6 py-16 text-center" role="alert">
          <span className="flex size-10 items-center justify-center rounded-full bg-elevated text-fail">
            <AlertTriangle className="size-5" />
          </span>
          <div>
            <p className="text-sm font-medium">{t("Could not load analytics")}</p>
            <p className="mt-1 text-xs text-muted-foreground">{error}</p>
          </div>
          <Button size="sm" variant="secondary" onClick={() => setReload((n) => n + 1)}>
            <RotateCcw /> {t("Try again")}
          </Button>
        </div>
      ) : (
        <>
          <KpiRow data={data} loading={loading} />

          <div className="mb-4 grid gap-4 xl:grid-cols-3">
            <PassRateTrend className="xl:col-span-2" data={data} loading={loading} days={Number(range)} />
            <ResultBreakdown data={data} loading={loading} />
          </div>

          {/* Manual, automation and flaky are shown apart on purpose: a blended number hides which one moved. */}
          <KindCards data={data} loading={loading} />

          <Panel title={t("Project comparison")} description={t("Select a column to sort")}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-sm">
                <thead className="border-b border-border bg-elevated/40">
                  <tr>
                    <SortHeader label={t("Project")} k="name" sort={sort} onSort={toggle} />
                    <SortHeader label={t("Test cases")} k="testCases" sort={sort} onSort={toggle} />
                    <SortHeader label={t("Runs")} k="runs" sort={sort} onSort={toggle} />
                    <SortHeader label={t("Pass rate")} k="passRateVal" sort={sort} onSort={toggle} />
                    <SortHeader label={t("Automation")} k="automationRate" sort={sort} onSort={toggle} />
                    <SortHeader label={t("Flaky %")} k="flakyRate" sort={sort} onSort={toggle} />
                    <SortHeader label={t("Avg duration")} k="avgDurationMs" sort={sort} onSort={toggle} />
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={7} className="p-4"><div className="skeleton h-24 w-full rounded-lg" aria-hidden /></td>
                    </tr>
                  ) : sorted.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-3 py-10 text-center text-sm text-muted-foreground">{t("No projects found.")}</td>
                    </tr>
                  ) : (
                    sorted.map((r) => (
                      <tr key={r.id} className="border-b border-border transition last:border-0 hover:bg-hover/40">
                        <td className="px-3 py-3">
                          <span className="inline-flex items-center gap-2.5 font-medium">
                            <span className="flex size-6 shrink-0 items-center justify-center rounded-md font-mono text-[9px] font-bold text-white" style={{ background: r.color }}>{r.key}</span>
                            {r.name}
                          </span>
                        </td>
                        <td className="tabular px-3 py-3">{r.testCases.toLocaleString()}</td>
                        <td className="tabular px-3 py-3">{r.runs.toLocaleString()}</td>
                        <td className="px-3 py-3">
                          {r.passRate != null ? (
                            <div className="flex items-center gap-2.5">
                              <div className="h-1.5 w-20 overflow-hidden rounded-full bg-elevated">
                                <div className="h-full rounded-full" style={{ width: `${r.passRate}%`, background: r.passRate < 85 ? "var(--chart-fail)" : "var(--chart-pass)" }} />
                              </div>
                              <span className={cn("tabular text-xs", r.passRate < 85 && "text-fail")}>{r.passRate}%</span>
                            </div>
                          ) : (
                            <span className="text-xs text-faint">—</span>
                          )}
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-2.5">
                            <div className="h-1.5 w-20 overflow-hidden rounded-full bg-elevated">
                              <div className="h-full rounded-full" style={{ width: `${r.automationRate}%`, background: KIND_COLORS.ci }} />
                            </div>
                            <span className="tabular text-xs">{r.automationRate}%</span>
                          </div>
                        </td>
                        <td className={cn("tabular px-3 py-3 text-xs", r.flakyRate > 3 && "text-flaky")}>{r.flakyRate}%</td>
                        <td className="tabular px-3 py-3 text-xs text-muted-foreground">
                          {r.avgDurationMs ? formatDuration(Math.round(r.avgDurationMs / 1000)) : "—"}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Panel>
        </>
      )}
    </PageContainer>
  );
}
