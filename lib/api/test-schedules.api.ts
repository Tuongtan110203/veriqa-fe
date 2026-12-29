/** `/projects/:id/test-schedules` and `/projects/:id/test-report`: tests that start on their own, and what they found. */
import { api } from "./client";
import type { ApiRunStatus } from "./executions.api";

/** A local time on some days of the week (1 = Monday … 7 = Sunday). */
export interface When {
  /** HH:MM */
  atTime: string;
  timezone: string;
  days: number[];
}

export interface ApiTestSchedule extends When {
  id: string;
  name: string;
  enabled: boolean;
  /** null = the default branch of the CI connection */
  branch: string | null;
  /** only tests whose title or tag matches; null = all */
  grep: string | null;
  /** only the automated tests in these suites and folders; empty = not limited to suites. Never together with grep */
  suiteIds: string[];
  /** those of suiteIds that still exist */
  suites: { id: string; name: string }[];
  nextRunAt: string;
  lastRunAt: string | null;
  /** why the last start failed */
  lastError: string | null;
  updatedBy: string | null;
  lastRun: { id: string; number: number; status: ApiRunStatus; total: number; passed: number; failed: number } | null;
}

export type TestScheduleInput = When & Pick<ApiTestSchedule, "name" | "enabled" | "branch" | "grep" | "suiteIds">;

/** Errors: CI_NOT_CONNECTED · TEST_SCHEDULE_LIMIT · TEST_SCHEDULE_ONE_SELECTION · TEST_SCHEDULE_SUITE_NOT_FOUND · run: CI_SELECTION_EMPTY · WORKFLOW_INPUT_MISSING · GITHUB_API_ERROR */
export const testSchedulesApi = {
  list: (projectId: string) => api<ApiTestSchedule[]>(`/projects/${projectId}/test-schedules`),
  create: (projectId: string, body: TestScheduleInput) => api<ApiTestSchedule>(`/projects/${projectId}/test-schedules`, { body }),
  update: (projectId: string, id: string, patch: Partial<TestScheduleInput>) =>
    api<ApiTestSchedule>(`/projects/${projectId}/test-schedules/${id}`, { method: "PATCH", body: patch }),
  remove: (projectId: string, id: string) => api<void>(`/projects/${projectId}/test-schedules/${id}`, { method: "DELETE" }),
  runNow: (projectId: string, id: string) => api<ApiTestSchedule>(`/projects/${projectId}/test-schedules/${id}/run`, { method: "POST" }),
};

export interface TestReportInput extends When {
  enabled: boolean;
  /** null = every branch */
  branch: string | null;
  /** user ids */
  recipients: string[];
  slack: boolean;
  /** true = not sent when everything passed */
  onlyFailures: boolean;
}

export interface ApiTestReportSettings {
  /** null = never set up */
  report: (TestReportInput & { nextSendAt: string; lastSentAt: string | null }) | null;
  slackConnected: boolean;
  /** false = no mail server is set up */
  emailDelivers: boolean;
}

export interface ApiReportTest {
  title: string;
  code: string | null;
  suiteName: string | null;
  filePath: string | null;
  browsers: string[];
  error: string | null;
  runId: string;
}
type Tests = { count: number; items: ApiReportTest[] };

export interface ApiTestReport {
  from: string;
  to: string;
  branch: string | null;
  totals: { tests: number; passed: number; failed: number; flaky: number; passRate: number | null };
  runs: { count: number };
  newFailures: Tests;
  stillFailing: Tests;
  fixed: Tests;
  problems: { name: string; kind: "not_started" | "no_results" | "waiting" | "running"; at: string; reason: string | null }[];
}

/** Errors: TEST_REPORT_NO_RECIPIENT · TEST_REPORT_RECIPIENT_NOT_MEMBER · SLACK_NOT_CONNECTED */
export const testReportApi = {
  get: (projectId: string) => api<ApiTestReportSettings>(`/projects/${projectId}/test-report`),
  save: (projectId: string, body: TestReportInput) => api<ApiTestReportSettings>(`/projects/${projectId}/test-report`, { method: "PUT", body }),
  /** what a report sent now would say */
  preview: (projectId: string) => api<ApiTestReport>(`/projects/${projectId}/test-report/preview`),
  /** to the caller only */
  sendTest: (projectId: string) => api<{ sentTo: string }>(`/projects/${projectId}/test-report/send-test`, { method: "POST" }),
};
