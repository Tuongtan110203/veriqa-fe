/* BE module: requirements — documents, AI analysis, traceability and AI test generation under `/projects/:projectId/…`. */
import { api } from "./client";
import type { ApiPriority, ApiTestResult, ApiTestType } from "./test-management.api";
import type { UserRef } from "./types";

export type AnalysisStatusApi = "pending" | "analyzing" | "analyzed" | "failed";
export type DocumentFormatApi = "pdf" | "docx" | "txt" | "md" | "notion";

/* ---------- Requirements ---------- */

/** List row. Coverage = coveredCount / criteriaCount (criteria with ≥ 1 linked live test case). */
export interface ApiRequirement {
  id: string;
  projectId: string;
  number: number;
  /** "REQ-<number>" */
  code: string;
  title: string;
  module: string | null;
  source: "upload" | "notion";
  format: DocumentFormatApi;
  fileName: string | null;
  fileSizeBytes: number | null;
  notionPageId: string | null;
  notionUrl: string | null;
  notionPath: string | null;
  lastSyncedAt: string | null;
  sourceChangedAt: string | null;
  status: AnalysisStatusApi;
  progress: number | null;
  summary: string | null;
  risks: string[];
  /** Why analysis failed or did not start (e.g. AI not set up). */
  error: string | null;
  uploadedBy: UserRef | null;
  criteriaCount: number;
  coveredCount: number;
  linkedCaseCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ApiCriterion {
  id: string;
  /** "AC1", "AC2"… */
  code: string;
  text: string;
  covered: boolean;
  testCaseIds: string[];
}

export interface ApiLinkedCase {
  id: string;
  code: string;
  title: string;
  priority: ApiPriority;
  status: string;
  lastResult: ApiTestResult;
  automated: boolean;
}

export interface ApiRequirementDetail extends ApiRequirement {
  criteria: ApiCriterion[];
  linkedCases: ApiLinkedCase[];
  /** Extracted document text. */
  contentText: string | null;
}

export const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;
export const UPLOAD_EXTENSIONS = ["pdf", "docx", "txt", "md"] as const;

export const requirementsApi = {
  list: (projectId: string) => api<ApiRequirement[]>(`/projects/${projectId}/requirements`),
  get: (projectId: string, id: string) => api<ApiRequirementDetail>(`/projects/${projectId}/requirements/${id}`),
  /** Extracts the text; starts AI analysis unless autoAnalyze is false. */
  upload: (projectId: string, file: File, opts: { title?: string; autoAnalyze?: boolean } = {}) => {
    const form = new FormData();
    form.append("file", file);
    if (opts.title) form.append("title", opts.title);
    if (opts.autoAnalyze !== undefined) form.append("autoAnalyze", String(opts.autoAnalyze));
    return api<ApiRequirementDetail>(`/projects/${projectId}/requirements`, { body: form });
  },
  update: (projectId: string, id: string, patch: { title?: string; module?: string | null }) =>
    api<ApiRequirementDetail>(`/projects/${projectId}/requirements/${id}`, { method: "PATCH", body: patch }),
  remove: (projectId: string, id: string) => api<void>(`/projects/${projectId}/requirements/${id}`, { method: "DELETE" }),
  /** Runs in the background — poll get() until status leaves "analyzing". */
  analyze: (projectId: string, id: string) =>
    api<ApiRequirementDetail>(`/projects/${projectId}/requirements/${id}/analyze`, { method: "POST" }),
  /** Link a test case to the requirement and the criteria it covers (replaces earlier criteria for this pair). */
  linkCase: (projectId: string, id: string, caseId: string, criteria: string[] = []) =>
    api<ApiRequirementDetail>(`/projects/${projectId}/requirements/${id}/test-cases/${caseId}`, {
      method: "PUT",
      body: { criteria },
    }),
  unlinkCase: (projectId: string, id: string, caseId: string) =>
    api<ApiRequirementDetail>(`/projects/${projectId}/requirements/${id}/test-cases/${caseId}`, { method: "DELETE" }),
  importNotion: (projectId: string, body: { pageIds: string[]; autoAnalyze?: boolean }) =>
    api<ApiRequirementDetail[]>(`/projects/${projectId}/requirements/import-notion`, {
      method: "POST",
      body,
    }),
  syncNotion: (projectId: string, id: string, body: { reanalyze?: boolean } = {}) =>
    api<ApiRequirementDetail>(`/projects/${projectId}/requirements/${id}/sync-notion`, {
      method: "POST",
      body,
    }),
  previewSyncNotion: (projectId: string, id: string, suggestWithAi = true) =>
    api<ApiNotionSyncPreview>(`/projects/${projectId}/requirements/${id}/sync-notion/preview`, {
      method: "POST",
      body: { suggestWithAi },
    }),
  applySyncNotion: (projectId: string, id: string, body: ApiApplyNotionSync) =>
    api<ApiRequirementDetail>(`/projects/${projectId}/requirements/${id}/sync-notion/apply`, {
      method: "POST",
      body,
    }),
  addCriteria: (projectId: string, id: string, texts: string[]) =>
    api<ApiRequirementDetail>(`/projects/${projectId}/requirements/${id}/criteria`, {
      method: "POST",
      body: { texts },
    }),
};

export interface ApiNotionDiffLine {
  kind: "same" | "add" | "remove";
  text: string;
  oldLine?: number;
  newLine?: number;
}

export interface ApiNotionSyncPreview {
  hasChanges: boolean;
  titleChanged: boolean;
  oldTitle: string;
  newTitle: string;
  notionUrl: string;
  notionPath: string;
  sourceChangedAt: string;
  oldContentText: string;
  newContentText: string;
  diff: {
    hasChanges: boolean;
    addedLines: number;
    removedLines: number;
    lines: ApiNotionDiffLine[];
  };
  suggestedCriteria: string[];
  updatedSummary: string | null;
  newRisks: string[];
  aiError: string | null;
}

export interface ApiApplyNotionSync {
  title: string;
  contentText: string;
  notionUrl: string;
  notionPath: string;
  sourceChangedAt: string;
  approvedCriteria?: string[];
  summary?: string | null;
  addRisks?: string[];
}

/* ---------- Workspace Notion Integration ---------- */

export interface ApiWorkspaceNotionConnection {
  id: string;
  workspaceId: string;
  notionWorkspaceId: string;
  notionWorkspaceName: string;
  notionWorkspaceIcon: string | null;
  tokenLast4: string;
  createdAt: string;
  updatedAt: string;
}

export interface ApiWorkspaceNotionStatus {
  connected: boolean;
  oauthEnabled: boolean;
  apiUrl: string;
  connection: ApiWorkspaceNotionConnection | null;
}

export interface ApiNotionSearchPage {
  id: string;
  title: string;
  path: string;
  kind: "page" | "row";
  status: string | null;
  url: string;
  lastEditedTime: string;
  importedRequirementId: string | null;
  importedRequirementCode: string | null;
  outOfSync: boolean;
}

export interface ApiNotionPagePreview {
  id: string;
  title: string;
  path: string;
  url: string;
  lastEditedTime: string;
  markdown: string;
  excerpt: string;
  charCount: number;
}

export const notionApi = {
  get: (workspaceId: string) =>
    api<ApiWorkspaceNotionStatus>(`/workspaces/${workspaceId}/notion`),
  connectToken: (workspaceId: string, token: string) =>
    api<ApiWorkspaceNotionStatus>(`/workspaces/${workspaceId}/notion/token`, {
      method: "POST",
      body: { token },
    }),
  disconnect: (workspaceId: string) =>
    api<void>(`/workspaces/${workspaceId}/notion`, { method: "DELETE" }),
  oauthStart: (workspaceId: string, returnTo?: string) =>
    api<{ url: string }>(`/workspaces/${workspaceId}/notion/oauth/start`, {
      query: returnTo ? { returnTo } : undefined,
    }),
  listPages: (workspaceId: string, query: { q?: string; projectId?: string } = {}) =>
    api<ApiNotionSearchPage[]>(`/workspaces/${workspaceId}/notion/pages`, {
      query,
    }),
  previewPage: (workspaceId: string, pageId: string) =>
    api<ApiNotionPagePreview>(`/workspaces/${workspaceId}/notion/pages/${encodeURIComponent(pageId)}`),
};

/* ---------- AI test generation ---------- */

export type ScenarioKind =
  | "positive"
  | "negative"
  | "boundary"
  | "equivalence_partitioning"
  | "decision_table"
  | "state_transition"
  | "error_guessing"
  | "security";
export const SCENARIO_KINDS: ScenarioKind[] = [
  "positive",
  "negative",
  "boundary",
  "equivalence_partitioning",
  "decision_table",
  "state_transition",
  "error_guessing",
  "security",
];
export type CoverageDepth = "smoke" | "standard" | "deep";
export type GenerationStatus = "queued" | "running" | "succeeded" | "failed" | "cancelled";

export interface ApiGeneratedScenario {
  id: string;
  /** "SC-1"… */
  code: string;
  title: string;
  description: string;
  kind: ScenarioKind;
  criteriaCodes: string[];
}

export interface ApiGeneratedCase {
  id: string;
  scenarioId: string;
  title: string;
  priority: ApiPriority;
  type: ApiTestType;
  status: "new" | "accepted" | "rejected";
  /** 0–1 */
  confidence: number;
  criteriaCodes: string[];
  preconditions: string;
  steps: { action: string; data: string | null; expected: string }[];
  testData: string | null;
  acceptedTestCaseId: string | null;
  reviewedAt: string | null;
}

export interface ApiGenerationSummary {
  id: string;
  requirementId: string | null;
  status: GenerationStatus;
  model: string | null;
  options: { kinds?: ScenarioKind[]; depth?: CoverageDepth; maxCases?: number | null; instructions?: string | null };
  error: string | null;
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
  createdAt: string;
  finishedAt: string | null;
}

export interface ApiGeneration extends ApiGenerationSummary {
  scenarios: ApiGeneratedScenario[];
  cases: ApiGeneratedCase[];
}

export interface GenerateOptions {
  kinds?: ScenarioKind[];
  depth?: CoverageDepth;
  /** Optional cap — omit to display all cases generated by the AI. */
  maxCases?: number;
  instructions?: string;
}

export interface ReviewInput {
  accept?: string[];
  reject?: string[];
  /** rejected → new */
  restore?: string[];
  suiteId?: string | null;
  status?: "draft" | "active";
}

export const generationsApi = {
  /** Runs in the background — poll get() until status is succeeded or failed. */
  start: (projectId: string, requirementId: string, opts: GenerateOptions = {}) =>
    api<ApiGeneration>(`/projects/${projectId}/requirements/${requirementId}/generations`, { body: opts }),
  listForRequirement: (projectId: string, requirementId: string) =>
    api<ApiGenerationSummary[]>(`/projects/${projectId}/requirements/${requirementId}/generations`),
  get: (projectId: string, id: string) => api<ApiGeneration>(`/projects/${projectId}/generations/${id}`),
  review: (projectId: string, id: string, input: ReviewInput) =>
    api<{
      accepted: { generatedCaseId: string; testCaseId: string }[];
      rejected: number;
      restored: number;
      generation: ApiGeneration;
    }>(`/projects/${projectId}/generations/${id}/review`, { body: input }),
};
