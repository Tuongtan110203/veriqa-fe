"use client";
import * as React from "react";
import { toast } from "sonner";
import { AlertTriangle, Download, RotateCcw } from "lucide-react";
import { NoProject } from "@/components/shared/no-project";
import { PageContainer } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader } from "@/components/shared/primitives";
import { analyticsApi, type AnalyticsOverview, type ProjectQuality } from "@/lib/api/analytics.api";
import { errorMessage } from "@/lib/api/client";
import { useSession } from "@/lib/session";
import { useTestProject } from "@/lib/test-cases/use-test-project";
import { t } from "@/lib/i18n";
import { KindCards } from "./kind-charts";
import { KpiRow, PassRateTrend, ResultBreakdown } from "./overview-charts";
import { SuiteQuality, TestRankings, suiteLabel } from "./project-quality";

export function AnalyticsView() {
  const { workspace } = useSession();
  // the project chosen in the sidebar, as on every other project page
  const { project, projects, loading: projectsLoading } = useTestProject();
  const projectId = project?.id;
  const [range, setRange] = React.useState("30");
  const [data, setData] = React.useState<AnalyticsOverview | null>(null);
  const [quality, setQuality] = React.useState<ProjectQuality | null>(null);
  const [fetching, setFetching] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [reload, setReload] = React.useState(0);

  React.useEffect(() => {
    if (!workspace || !projectId) return;
    let active = true;
    setFetching(true);
    setError(null);
    Promise.all([
      analyticsApi.overview(workspace.id, { days: Number(range), projectId }),
      analyticsApi.quality(projectId, Number(range)),
    ])
      .then(([overview, bySuite]) => {
        if (!active) return;
        setData(overview);
        setQuality(bySuite);
      })
      .catch((e: unknown) => {
        if (!active) return;
        setData(null);
        setQuality(null);
        setError(errorMessage(e));
      })
      .finally(() => {
        if (active) setFetching(false);
      });
    return () => {
      active = false;
    };
  }, [workspace, range, projectId, reload]);

  // nothing is being loaded when the workspace has no project
  const loading = projectsLoading || (!!projectId && fetching);

  const exportCsv = () => {
    if (!quality || !project) return;
    const cell = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const lines = [
      ["Suite", "Test Cases", "Automated", "Automation %", "Results", "Passed", "Failed", "Flaky", "Blocked", "Pass Rate %"].join(","),
      ...quality.suites.map((s) =>
        [
          cell(suiteLabel(s)),
          s.testCases,
          s.automated,
          s.automationRate ?? "",
          s.executed,
          s.passed,
          s.failed,
          s.flaky,
          s.blocked,
          s.passRate ?? "",
        ].join(","),
      ),
    ];
    const blob = new Blob(["\ufeff" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `veriqa-analytics-${project.key.toLowerCase()}-${range}d.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(t("Analytics CSV downloaded"));
  };

  if (!projectsLoading && !projects.length) {
    return (
      <PageContainer wide>
        <PageHeader title={t("Reports & Analytics")} description={t("Quality trends, automation coverage and weak spots of this project.")} />
        <NoProject description={t("Reports are made from the runs of a project.")} />
      </PageContainer>
    );
  }

  return (
    <PageContainer wide>
      <PageHeader
        title={t("Reports & Analytics")}
        description={t("Quality trends, automation coverage and weak spots of this project.")}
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
            <Button variant="secondary" onClick={exportCsv} disabled={!quality || loading}>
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

          <TestRankings projectId={project?.id ?? null} flaky={data?.topFlaky ?? []} failing={quality?.topFailing ?? []} loading={loading} />
          <SuiteQuality projectId={project?.id ?? null} days={Number(range)} suites={quality?.suites ?? []} setup={quality?.setup} loading={loading} />
        </>
      )}
    </PageContainer>
  );
}
