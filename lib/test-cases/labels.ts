/** API enum values ↔ the labels the Test Cases UI shows, and the option lists for filters / selects. */
import type { ApiCaseStatus, ApiPriority, ApiTestResult, ApiTestType } from "@/lib/api/test-management.api";
import type { CaseStatus, Priority, TestResult, TestType } from "@/lib/types";

const invert = <K extends string, V extends string>(m: Record<K, V>) =>
  Object.fromEntries(Object.entries(m).map(([k, v]) => [v, k])) as Record<V, K>;

export const PRIORITY_LABEL: Record<ApiPriority, Priority> = { critical: "Critical", high: "High", medium: "Medium", low: "Low" };
export const TYPE_LABEL: Record<ApiTestType, TestType> = {
  functional: "Functional",
  regression: "Regression",
  smoke: "Smoke",
  api: "API",
  ui: "UI",
  e2e: "E2E",
  performance: "Performance",
  security: "Security",
};
export const STATUS_LABEL: Record<ApiCaseStatus, CaseStatus> = { draft: "Draft", in_review: "In Review", active: "Active", deprecated: "Deprecated" };
export const RESULT_LABEL: Record<ApiTestResult, TestResult> = { passed: "Passed", failed: "Failed", flaky: "Flaky", skipped: "Skipped", blocked: "Blocked", retest: "Retest", not_run: "Not run" };

export const PRIORITY_VALUE = invert(PRIORITY_LABEL);
export const TYPE_VALUE = invert(TYPE_LABEL);
export const STATUS_VALUE = invert(STATUS_LABEL);
export const RESULT_VALUE = invert(RESULT_LABEL);

export const PRIORITIES = Object.keys(PRIORITY_LABEL) as ApiPriority[];
export const TYPES = Object.keys(TYPE_LABEL) as ApiTestType[];
export const STATUSES: ApiCaseStatus[] = ["active", "draft", "in_review", "deprecated"];
export const RESULTS = Object.keys(RESULT_LABEL) as ApiTestResult[];
