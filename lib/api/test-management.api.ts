/* BE module: test-management — suites, test cases, tags, history, stats under `/projects/:projectId/…`. */
import { api, apiWithMeta } from "./client";
import type { PageMeta, UserRef } from "./types";

export type ApiPriority = "critical" | "high" | "medium" | "low";
export type ApiTestType = "functional" | "regression" | "smoke" | "api" | "ui" | "e2e" | "performance" | "security";
export type ApiCaseStatus = "draft" | "in_review" | "active" | "deprecated";
export type ApiCaseFormat = "steps" | "markdown" | "gherkin";
export type ApiTestResult = "passed" | "failed" | "flaky" | "skipped" | "blocked" | "retest" | "not_run";

/* ---------- Suites ---------- */

/** Flat; build the tree from parentId + position. caseCount = cases directly in the suite. */
export type ApiSuiteKind = "folder" | "suite";

export interface ApiSuite {
  id: string;
  parentId: string | null;
  kind: ApiSuiteKind;
  name: string;
  description: string;
  position: number;
  caseCount: number;
  /** Those of caseCount that a CI run can take: automated and not deprecated. */
  automatedCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface SuiteInput {
  name: string;
  description?: string;
  parentId?: string | null;
  kind?: ApiSuiteKind;
}

export interface SuitePatch {
  name?: string;
  description?: string;
  parentId?: string | null;
  position?: number;
  kind?: ApiSuiteKind;
}

export const suitesApi = {
  list: (projectId: string) => api<ApiSuite[]>(`/projects/${projectId}/suites`),
  create: (projectId: string, body: SuiteInput) => api<ApiSuite>(`/projects/${projectId}/suites`, { body }),
  update: (projectId: string, suiteId: string, patch: SuitePatch) =>
    api<ApiSuite>(`/projects/${projectId}/suites/${suiteId}`, { method: "PATCH", body: patch }),
  /** Sub-suites and all test cases inside are deleted too. */
  remove: (projectId: string, suiteId: string) =>
    api<void>(`/projects/${projectId}/suites/${suiteId}`, { method: "DELETE" }),
};

/* ---------- Test cases ---------- */

export interface ApiStep {
  action: string;
  data: string | null;
  expected: string;
}

/** List row (no steps / text fields). `code` = "<project key>-<number>", e.g. VPW-1042. */
export interface ApiTestCase {
  id: string;
  projectId: string;
  number: number;
  code: string;
  title: string;
  module: string | null;
  suite: { id: string; name: string } | null;
  priority: ApiPriority;
  type: ApiTestType;
  status: ApiCaseStatus;
  format: ApiCaseFormat;
  automated: boolean;
  lastResult: ApiTestResult;
  lastRunAt: string | null;
  owner: UserRef | null;
  tags: string[];
  stepCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface LinkedRequirementRef {
  id: string;
  code: string;
  title: string;
  status: string;
  criteria: { id: string; code: string; text: string }[];
}

export interface LinkedScriptRef {
  id: string;
  path: string;
  status: "ai_generated" | "draft" | "in_review" | "approved";
  lineCount: number;
  lastResult: ApiTestResult;
  content: string;
  pullRequest: { number: number; url: string; state: "open" | "closed" | "merged" } | null;
  updatedAt: string;
}

export interface ApiTestCaseDetail extends ApiTestCase {
  preconditions: string;
  body: string | null;
  steps: ApiStep[];
  createdBy: string | null;
  deletedAt: string | null;
  linkedRequirements: LinkedRequirementRef[];
  linkedScripts: LinkedScriptRef[];
}

export interface TestCaseInput {
  title: string;
  suiteId?: string | null;
  module?: string | null;
  priority?: ApiPriority;
  type?: ApiTestType;
  status?: ApiCaseStatus;
  format?: ApiCaseFormat;
  preconditions?: string;
  body?: string | null;
  steps?: { action: string; data?: string | null; expected?: string }[];
  /** Replaces the whole tag set on update. Case-insensitive, ≤ 20. */
  tags?: string[];
  automated?: boolean;
  ownerId?: string | null;
}

export type CaseSort = "number" | "title" | "priority" | "status" | "type" | "lastResult" | "updatedAt";

export interface ListCasesQuery {
  q?: string;
  /** A suite id (includes sub-suites) or "none" for cases without a suite. */
  suiteId?: string;
  /** With suiteId: only the cases of that suite itself. */
  direct?: boolean;
  status?: ApiCaseStatus[];
  priority?: ApiPriority[];
  type?: ApiTestType[];
  lastResult?: ApiTestResult[];
  tags?: string[];
  automated?: boolean;
  unautomated?: boolean;
  ownerId?: string;
  sort?: CaseSort;
  order?: "asc" | "desc";
  page?: number;
  /** ≤ 200, default 50 */
  pageSize?: number;
}

export interface BulkPatch {
  status?: ApiCaseStatus;
  priority?: ApiPriority;
  type?: ApiTestType;
  suiteId?: string | null;
  ownerId?: string | null;
  automated?: boolean;
  addTags?: string[];
  removeTags?: string[];
}

export interface ApiRevision {
  version: number;
  /** Field names, or "created" / "deleted" / "restored". */
  changedFields: string[];
  changedBy: UserRef | null;
  createdAt: string;
  snapshot: Omit<TestCaseInput, "steps"> & { steps: ApiStep[]; tags: string[] };
}

export interface ApiTag {
  id: string;
  name: string;
  color: string | null;
  enabled: boolean;
  caseCount: number;
  /** Those of caseCount that are automated. */
  automatedCount: number;
}

/** Live cases of a project, counted in one query. */
export interface ApiCaseStats {
  total: number;
  automated: number;
  byResult: Record<ApiTestResult, number>;
  byStatus: Record<ApiCaseStatus, number>;
}

export interface ApiArchivedTestCase {
  id: string;
  number: number;
  code: string;
  title: string;
  priority: ApiPriority;
  type: ApiTestType;
  status: ApiCaseStatus;
  automated: boolean;
  deletedAt: string;
  updatedAt: string;
}

const csv = (xs?: string[]) => (xs?.length ? xs.join(",") : undefined);

export const testCasesApi = {
  list: (projectId: string, q: ListCasesQuery = {}) =>
    apiWithMeta<ApiTestCase[], PageMeta>(`/projects/${projectId}/test-cases`, {
      query: {
        ...q,
        status: csv(q.status),
        priority: csv(q.priority),
        type: csv(q.type),
        lastResult: csv(q.lastResult),
        tags: csv(q.tags),
      },
    }),
  /** Where the cases that match are: how many each suite holds itself (suites without any are left out). */
  perSuite: (projectId: string, q: Pick<ListCasesQuery, "q" | "tags"> = {}) =>
    api<{ total: number; noSuite: number; suites: { id: string; count: number }[] }>(`/projects/${projectId}/test-cases/per-suite`, {
      query: { q: q.q, tags: csv(q.tags) },
    }),
  get: (projectId: string, caseId: string) => api<ApiTestCaseDetail>(`/projects/${projectId}/test-cases/${caseId}`),
  create: (projectId: string, body: TestCaseInput) =>
    api<ApiTestCaseDetail>(`/projects/${projectId}/test-cases`, { body }),
  update: (projectId: string, caseId: string, patch: Partial<TestCaseInput>) =>
    api<ApiTestCaseDetail>(`/projects/${projectId}/test-cases/${caseId}`, { method: "PATCH", body: patch }),
  /** Soft delete — undo with restore(). */
  remove: (projectId: string, caseId: string) =>
    api<void>(`/projects/${projectId}/test-cases/${caseId}`, { method: "DELETE" }),
  restore: (projectId: string, caseId: string) =>
    api<ApiTestCaseDetail>(`/projects/${projectId}/test-cases/${caseId}/restore`, { method: "POST" }),
  bulkUpdate: (projectId: string, ids: string[], patch: BulkPatch) =>
    api<{ updated: number }>(`/projects/${projectId}/test-cases/bulk`, { body: { ids, patch } }),
  bulkDelete: (projectId: string, ids: string[]) =>
    api<{ deleted: number }>(`/projects/${projectId}/test-cases/bulk-delete`, { body: { ids } }),
  /** Soft delete all live cases in "No suite" (restorable one by one). */
  deleteUnsuited: (projectId: string) =>
    api<{ deleted: number }>(`/projects/${projectId}/test-cases/delete-unsuited`, { method: "POST" }),
  /** Soft-deleted (archived) test cases, paginated, newest deletion first. */
  listArchived: (projectId: string, q: { q?: string; page?: number; pageSize?: number } = {}) =>
    apiWithMeta<ApiArchivedTestCase[], PageMeta>(`/projects/${projectId}/test-cases/archive`, { query: q }),
  /** Restore many archived test cases at once. */
  bulkRestore: (projectId: string, ids: string[]) =>
    api<{ restored: number }>(`/projects/${projectId}/test-cases/bulk-restore`, { body: { ids } }),
  /** Permanently delete all archived test cases in the project. */
  emptyArchive: (projectId: string) =>
    api<{ deleted: number }>(`/projects/${projectId}/test-cases/archive`, { method: "DELETE" }),
  /** Permanently delete a single archived test case. */
  permanentDelete: (projectId: string, caseId: string) =>
    api<{ deleted: boolean }>(`/projects/${projectId}/test-cases/${caseId}/permanent`, { method: "DELETE" }),
  /** ≤ 1000 rows, all or nothing. */
  import: (projectId: string, cases: TestCaseInput[], suiteId?: string | null) =>
    api<{ created: number; ids: string[] }>(`/projects/${projectId}/test-cases/import`, { body: { suiteId, cases } }),
  revisions: (projectId: string, caseId: string) =>
    api<ApiRevision[]>(`/projects/${projectId}/test-cases/${caseId}/revisions`),
  restoreRevision: (projectId: string, caseId: string, version: number) =>
    api<ApiTestCaseDetail>(`/projects/${projectId}/test-cases/${caseId}/revisions/${version}/restore`, {
      method: "POST",
    }),
  stats: (projectId: string) => api<ApiCaseStats>(`/projects/${projectId}/test-cases/stats`),
};

/* ---------- Tags ---------- */

export const tagsApi = {
  list: (projectId: string) => api<ApiTag[]>(`/projects/${projectId}/tags`),
  create: (projectId: string, body: { name: string; color?: string | null; enabled?: boolean }) =>
    api<ApiTag>(`/projects/${projectId}/tags`, { body }),
  update: (projectId: string, tagId: string, patch: { name?: string; color?: string | null; enabled?: boolean }) =>
    api<ApiTag>(`/projects/${projectId}/tags/${tagId}`, { method: "PATCH", body: patch }),
  remove: (projectId: string, tagId: string) =>
    api<void>(`/projects/${projectId}/tags/${tagId}`, { method: "DELETE" }),
};

/* ---------- Testomat.io import ---------- */

export interface TestomatProjectInfo {
  id: string;
  title: string;
  framework: string | null;
  language: string | null;
}

export interface TestomatSuiteNode {
  id: string;
  title: string;
  fileType: "folder" | "file";
  parentId: string | null;
  testCount: number;
  /** How many of them are in this project already; sub-suites included, like testCount. */
  importedCount: number;
  file: string | null;
  children: TestomatSuiteNode[];
}

export interface TestomatSuitesResponse {
  project: TestomatProjectInfo;
  suites: TestomatSuiteNode[];
}

export interface TestomatConnectionStatus {
  connected: boolean;
  testomatProjectId: string | null;
  baseUrl: string | null;
  branch: string | null;
  connectedAt: string | null;
}

export interface TestomatConnectionInput {
  apiToken?: string;
  testomatProjectId?: string;
  baseUrl?: string;
  branch?: string;
}

export interface TestomatImportInput extends TestomatConnectionInput {
  suiteIds: string[];
  includeChildSuites?: boolean;
  preserveHierarchy?: boolean;
  targetSuiteId?: string | null;
  defaultStatus?: "draft" | "active";
}

export interface TestomatImportResult {
  suitesCreated: number;
  casesCreated: number;
  /** Tests that were imported before. */
  casesSkipped: number;
  suiteIds: string[];
  caseIds: string[];
}

export const testomatApi = {
  getConnection: (projectId: string) =>
    api<TestomatConnectionStatus>(`/projects/${projectId}/testomat/connection`),
  disconnect: (projectId: string) =>
    api<void>(`/projects/${projectId}/testomat/connection`, { method: "DELETE" }),
  listSuites: (projectId: string, body: TestomatConnectionInput = {}) =>
    api<TestomatSuitesResponse>(`/projects/${projectId}/testomat/suites`, { body }),
  importSuites: (projectId: string, body: TestomatImportInput) =>
    api<TestomatImportResult>(`/projects/${projectId}/testomat/import`, { body }),
};
