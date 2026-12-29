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
  summary: {
    totalCases: number;
    automatedCases: number;
    manualCases: number;
    /** Cases whose last result is failed / flaky (as the Test Cases header). */
    failingCases?: number;
    flakyCases?: number;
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
    build: string | null;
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
    build: string | null;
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
    blocked?: number;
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

type Severity = "critical" | "high" | "medium" | "low";

/** GET /projects/:projectId/attention — the Overview's "what needs attention" panels. */
export interface ProjectAttention {
  days: number;
  bugs: {
    /** open + in progress */
    open: number;
    bySeverity: Record<Severity, number>;
    latest: { id: string; code: string; title: string; severity: Severity; status: string; createdAt: string }[];
  };
  myWork: {
    /** results assigned to me, still to do (not run / retest) in runs that are open */
    tests: {
      total: number;
      items: { resultId: string; runId: string; runNumber: number; runName: string; title: string; caseCode: string | null; status: string }[];
    };
    /** bugs I fix (developer) that are open / in progress */
    bugsToFix: number;
    /** bugs I verify (QA) that were resolved */
    bugsToVerify: number;
  };
  /** live cases with failed results in the window, most failures first */
  topFailing: { testCaseId: string; code: string; title: string; failures: number; executed: number; failRate: number; lastResult: string; lastFailedAt: string | null }[];
  /** acceptance criteria with a live linked test case */
  coverage: { requirements: number; criteria: number; covered: number; percent: number | null };
}

/** GET /projects/:projectId/quality — the suites and the most failing tests of Reports & Analytics. */
export interface ProjectQuality {
  days: number;
  /** steps CI runs before the tests (sign-in), in no other number of the page; an older API does not send it */
  setup?: { executed: number; passed: number; failed: number; flaky: number; blocked: number };
  suites: {
    /** no_suite: live cases outside any suite; no_test_case: results that belong to no live test case */
    kind: "suite" | "no_suite" | "no_test_case";
    suiteId: string | null;
    name: string;
    /** names of the suites above, outermost first */
    parents: string[];
    testCases: number;
    automated: number;
    automationRate: number | null;
    executed: number;
    passed: number;
    failed: number;
    flaky: number;
    blocked: number;
    passRate: number | null;
  }[];
  topFailing: {
    testCaseId: string | null;
    code: string | null;
    title: string;
    /** only for tests without a test case */
    filePath: string | null;
    failures: number;
    executed: number;
    failRate: number;
    lastFailedAt: string;
  }[];
}

export type LooseKind = "no_test_case" | "setup";

/** GET /projects/:projectId/quality/loose-tests — most failures first, at most 200 of `total`. */
export interface LooseTests {
  total: number;
  tests: {
    title: string;
    filePath: string | null;
    executed: number;
    passed: number;
    failed: number;
    caseDeleted: boolean;
    lastStatus: "passed" | "failed" | "flaky" | "blocked";
    lastRunId: string;
    lastRunNumber: number;
  }[];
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
  /** One project in a window: quality per suite and the tests that failed most. */
  quality: (projectId: string, days: number) => api<ProjectQuality>(`/projects/${projectId}/quality?days=${days}`),
  /** The tests behind the results that belong to no test case, or the setup steps. */
  looseTests: (projectId: string, days: number, kind: LooseKind) =>
    api<LooseTests>(`/projects/${projectId}/quality/loose-tests?days=${days}&kind=${kind}`),
  /** What needs attention in one project: open bugs, my work, most failing tests (30 days), coverage. */
  attention: (projectId: string) => api<ProjectAttention>(`/projects/${projectId}/attention`),
};
