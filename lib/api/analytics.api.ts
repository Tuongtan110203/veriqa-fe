/* BE module: analytics — workspace overview & quality trends under `/workspaces/:workspaceId/analytics`. */
import { api } from "./client";
import type { ApiRunKind, ApiRunStatus, ApiRunTrigger } from "./executions.api";
import type { ApiEnvironment } from "./projects.api";

export type QualityPreset = "balanced" | "manual" | "cicd";

export interface QualityScoreBreakdown {
  score: number;
  preset: QualityPreset;
  passRate: number;
  automationRate: number;
  flakyRate: number;
  stability: number;
  passContrib: number;
  autoContrib: number;
  stabContrib: number;
  weights: { pass: number; auto: number; stab: number };
}

/** Runs of one kind (manual or automated) in the chosen window. Rates use executed results. */
export interface KindStats {
  totalRuns: number;
  passedRuns: number;
  failedRuns: number;
  passed: number;
  failed: number;
  skipped: number;
  flaky: number;
  blocked: number;
  retest: number;
  executed: number;
  passRate: number | null;
  flakyRate: number | null;
  avgDurationMs: number;
}

export interface KindDay {
  runs: number;
  passed: number;
  failed: number;
  flaky: number;
  blocked: number;
  skipped: number;
  executed: number;
  passRate: number | null;
  flakyRate: number | null;
}

export interface CaseStatusCounts {
  total: number;
  passed: number;
  failed: number;
  flaky: number;
  blocked: number;
  retest: number;
  skipped: number;
  notRun: number;
}

export interface AnalyticsOverview {
  days: number;
  byKind: { manual: KindStats; automated: KindStats };
  /** One row per day that had runs, manual and automated side by side. */
  dailyByKind: Array<{ date: string; manual: KindDay; automated: KindDay }>;
  /** Tests with at least one flaky result in the window, most flaky first. */
  topFlaky: Array<{
    title: string;
    caseCode: string | null;
    projectKey: string;
    projectName: string;
    executed: number;
    flaky: number;
    flakyRate: number;
  }>;
  /** Test cases by their latest result. notRun = never executed. */
  caseStatus: CaseStatusCounts;
  summary: {
    totalCases: number;
    automatedCases: number;
    manualCases: number;
    automationRate: number;
    totalRuns: number;
    passedRuns: number;
    failedRuns: number;
    activeRuns: number;
    passRate: number | null;
    flakyRate: number;
    avgDurationMs: number;
  };
  qualityScore: QualityScoreBreakdown | null;
  distribution: {
    executedTotal: number;
    passed: number;
    passedPct: number;
    failed: number;
    failedPct: number;
    skipped: number;
    skippedPct: number;
    flaky: number;
    flakyPct: number;
    blocked: number;
    blockedPct: number;
    retest: number;
    retestPct: number;
    untested: number;
  };
  liveRuns: Array<{
    id: string;
    projectId: string;
    projectKey: string;
    projectName: string;
    number: number;
    kind: ApiRunKind;
    name: string;
    status: ApiRunStatus;
    environment: ApiEnvironment;
    branch: string | null;
    commitSha: string | null;
    total: number;
    passed: number;
    failed: number;
    progress: number | null;
    startedAt: string | null;
    createdAt: string;
  }>;
  recentRuns: Array<{
    id: string;
    projectId: string;
    projectKey: string;
    projectName: string;
    number: number;
    kind: ApiRunKind;
    name: string;
    status: ApiRunStatus;
    trigger: ApiRunTrigger;
    environment: ApiEnvironment;
    branch: string | null;
    commitSha: string | null;
    browsers: string[];
    total: number;
    passed: number;
    failed: number;
    skipped: number;
    flaky: number;
    blocked: number;
    retest: number;
    untested: number;
    progress: number | null;
    durationMs: number | null;
    startedAt: string | null;
    finishedAt: string | null;
    createdAt: string;
  }>;
  trends: Array<{
    date: string;
    runs: number;
    passed: number;
    failed: number;
    skipped: number;
    flaky: number;
    passRate: number | null;
    avgDurationMs: number;
  }>;
  projects: Array<{
    id: string;
    key: string;
    name: string;
    color: string;
    testCases: number;
    automated: number;
    automationRate: number;
    runs: number;
    passRate: number | null;
    flakyRate: number;
    avgDurationMs: number;
  }>;
}

export const analyticsApi = {
  overview: (
    workspaceId: string,
    opts?: { projectId?: string; days?: number; preset?: QualityPreset },
  ) => {
    const qs = new URLSearchParams();
    if (opts?.projectId) qs.set("projectId", opts.projectId);
    if (opts?.days) qs.set("days", String(opts.days));
    if (opts?.preset) qs.set("preset", opts.preset);
    const q = qs.toString();
    return api<AnalyticsOverview>(
      `/workspaces/${workspaceId}/analytics/overview${q ? `?${q}` : ""}`,
    );
  },
};
