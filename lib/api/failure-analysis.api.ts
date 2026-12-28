import type { BugStatus } from "./bugs.api";
import { api, apiWithMeta } from "./client";
import type { PageMeta } from "./types";

export type FailureClassApi =
  | "product_bug"
  | "test_script_issue"
  | "environment"
  | "flaky_timing"
  | "test_data";

export type FailureStatusApi = "new" | "investigating" | "resolved" | "ignored";

export interface FailureClusterItem {
  id: string;
  projectId: string;
  number: number;
  code: string;
  title: string;
  errorMessage: string;
  stackTrace: string;
  classification: FailureClassApi | null;
  classifiedBy: "ai" | "user" | null;
  confidence: number | null;
  status: FailureStatusApi;
  evidence: Array<{ label: string; detail: string; source: string }>;
  hypotheses: Array<{ title: string; detail: string; confidence: number }>;
  investigationSteps: string[];
  /** positions of the steps already ticked */
  investigationDone: number[];
  fixes: Array<{ title: string; detail: string; code?: string; target: string }>;
  aiJobId: string | null;
  occurrences: number;
  affectedTests: number;
  testCaseId: string | null;
  caseCode: string | null;
  testTitle: string | null;
  /** runs it was seen in, newest first (at most 5); runCount = all of them */
  runs: { id: string; number: number; name: string }[];
  runCount: number;
  firstSeenAt: string;
  lastSeenAt: string;
  assignee: { id: string; name: string; email: string } | null;
  resolvedBy: string | null;
  resolvedAt: string | null;
  updatedAt: string;
  /** last time it failed again after being resolved (null = never), and how many times */
  regressedAt: string | null;
  regressions: number;
  /** list only: bugs reported for it and not closed (a known issue) */
  bugs?: { id: string; code: string; status: string }[];
  /** list only: runs since it last failed in which its tests passed */
  passedSince?: number;
}

export interface RelatedRunItem {
  runId: string;
  number: number;
  code: string;
  name: string;
  status: string;
  environment: string;
  branch: string | null;
  createdAt: string;
}

export interface FailureClusterDetail extends FailureClusterItem {
  relatedRuns: RelatedRunItem[];
}

export interface FlakyTestItem {
  id: string;
  number: number;
  code: string;
  title: string;
  priority: string;
  lastResult: string;
  flakyScore: number | null;
  quarantinedAt: string | null;
  quarantinedBy: string | null;
  quarantinedByName: string | null;
  lastRunAt: string | null;
  assignee: { id: string; name: string; color: string | null } | null;
  /** the AI has explained it */
  analyzed: boolean;
  openBugs: number;
  /** one outcome per run, newest first (at most 20) */
  recent: FlakyOutcome[];
  /** clean passes in a row, newest run backwards */
  passStreak: number;
  /** this many clean passes make a test stable again */
  stableAfter: number;
  /** quarantined and stable again: it can come back */
  readyToRelease: boolean;
}

export type FlakyOutcome = "passed" | "failed" | "flaky";
/** active = unstable and still counted; ready = quarantined and stable again; mine = assigned to me */
export type FlakyState = "active" | "quarantined" | "ready" | "mine";

export type FlakyCause =
  | "missing_wait"
  | "shared_data"
  | "test_order"
  | "unstable_locator"
  | "slow_network"
  | "environment"
  | "product_bug"
  | "unknown";

export interface FlakyHistoryItem {
  resultId: string;
  runId: string;
  runNumber: number;
  runName: string;
  kind: string;
  branch: string | null;
  commitSha: string | null;
  environment: string;
  browser: string | null;
  status: string;
  retries: number;
  durationMs: number;
  /** it ran while quarantined: not counted in the run */
  quarantined: boolean;
  error: string | null;
  filePath: string | null;
  line: number | null;
  at: string;
}

export interface FlakyTestDetail extends FlakyTestItem {
  history: FlakyHistoryItem[];
  bugs: { id: string; code: string; title: string; status: BugStatus }[];
  analysis: {
    cause: FlakyCause;
    /** 0–1 */
    confidence: number;
    summary: string;
    evidence: string[];
    fixes: { title: string; detail: string; code?: string }[];
    at: string;
  } | null;
}

export interface FlakyListMeta extends PageMeta {
  counts: Record<FlakyState | "all", number>;
}

export type AssistantFeedbackReason =
  | "inaccurate"
  | "incomplete"
  | "wrong_action"
  | "outdated_docs"
  | "wrong_language"
  | "other";

export interface AssistantMessageItem {
  id: string;
  /** agent = a Veriqa expert answering in person */
  role: "user" | "assistant" | "agent";
  authorName?: string | null;
  content: string;
  createdAt: string;
  /** 1 = helpful, -1 = not helpful, null = not rated (only set when listed from a saved conversation). */
  feedback?: number | null;
  feedbackReason?: AssistantFeedbackReason | null;
  feedbackNote?: string | null;
}

export type SupportStatus = "waiting" | "active" | "resolved";
/** Who a conversation is with: the AI, or only the people of the Veriqa team. */
export type AssistantChannel = "ai" | "expert";

export interface AssistantConversationSummary {
  id: string;
  title: string | null;
  channel: AssistantChannel;
  /** waiting = a Veriqa expert was asked; active = one is answering; resolved = closed until the person writes again */
  supportStatus?: SupportStatus | null;
  createdAt: string;
  updatedAt: string;
}

export interface AssistantActionItem {
  id: string;
  messageId: string | null;
  tool: string;
  title: string;
  summary: string;
  preview: Record<string, unknown>;
  status: "pending" | "executed" | "cancelled" | "failed";
  result: Record<string, unknown> | null;
  error: string | null;
  executedAt: string | null;
  createdAt: string;
}

export interface AssistantChatResponse {
  conversationId: string;
  userMessage: AssistantMessageItem;
  /** null in a conversation with the Veriqa experts: people answer later */
  assistantMessage: AssistantMessageItem | null;
  proposedActions?: AssistantActionItem[];
  followUps: string[];
  support?: { status: SupportStatus } | null;
}

/** recent = last seen first; occurrences = most failures; tests = most tests affected */
export type FailureSortApi = "recent" | "occurrences" | "tests";

export interface FailureFacets {
  status: Record<FailureStatusApi | "open" | "all", number>;
  classification: Record<FailureClassApi | "unclassified" | "all", number>;
  /** runs with failure clusters, newest first (at most 50) */
  runs: { id: string; number: number; name: string; createdAt: string; clusters: number }[];
}

export interface FailureSettings {
  /** explain new CI failures with AI by itself (grouping is always automatic) */
  autoAnalyzeWithAi: boolean;
  enabledBy: string | null;
  /** new groups the AI explains by itself per CI run */
  maxGroupsPerRun: number;
}

/** 3 runs in a row passing since it last failed, while still open: probably fixed */
export const LIKELY_FIXED_RUNS = 3;

export const failureAnalysisApi = {
  settings: (projectId: string) => api<FailureSettings>(`/projects/${projectId}/failures/settings`),
  saveSettings: (projectId: string, change: Partial<Pick<FailureSettings, "autoAnalyzeWithAi" | "maxGroupsPerRun">>) =>
    api<FailureSettings>(`/projects/${projectId}/failures/settings`, { method: "PATCH", body: change }),

  facets: (
    projectId: string,
    params: { q?: string; classification?: FailureClassApi | "unclassified"; status?: FailureStatusApi | "open"; runId?: string; assignee?: "me" },
  ) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) sp.set(k, v);
    const qs = sp.toString();
    return api<FailureFacets>(`/projects/${projectId}/failures/facets${qs ? `?${qs}` : ""}`);
  },

  list: (
    projectId: string,
    params?: {
      q?: string;
      classification?: FailureClassApi | "unclassified";
      /** open = new or investigating */
      status?: FailureStatusApi | "open";
      runId?: string;
      assignee?: "me";
      sort?: FailureSortApi;
      page?: number;
      pageSize?: number;
    },
  ) => {
    const sp = new URLSearchParams();
    if (params?.q) sp.set("q", params.q);
    if (params?.classification) sp.set("classification", params.classification);
    if (params?.status) sp.set("status", params.status);
    if (params?.runId) sp.set("runId", params.runId);
    if (params?.assignee) sp.set("assignee", params.assignee);
    if (params?.sort) sp.set("sort", params.sort);
    if (params?.page) sp.set("page", String(params.page));
    if (params?.pageSize) sp.set("pageSize", String(params.pageSize));
    const qs = sp.toString();
    return apiWithMeta<FailureClusterItem[]>(
      `/projects/${projectId}/failures${qs ? `?${qs}` : ""}`,
    );
  },

  get: (projectId: string, clusterId: string) =>
    api<FailureClusterDetail>(`/projects/${projectId}/failures/${clusterId}`),

  analyzeRun: (projectId: string, runId: string, reanalyze = false) =>
    api<{
      clusteredCount: number;
      analyzedCount: number;
      /** groups still without an AI explanation: analyze again for them */
      pending: number;
      clusters: FailureClusterDetail[];
    }>(`/projects/${projectId}/runs/${runId}/analyze-failures`, {
      method: "POST",
      body: { reanalyze },
    }),

  analyzeCluster: (projectId: string, clusterId: string) =>
    api<FailureClusterDetail>(
      `/projects/${projectId}/failures/${clusterId}/analyze`,
      { method: "POST" },
    ),

  update: (
    projectId: string,
    clusterId: string,
    patch: {
      status?: FailureStatusApi;
      classification?: FailureClassApi;
      assigneeId?: string | null;
      investigationDone?: number[];
    },
  ) =>
    api<FailureClusterDetail>(`/projects/${projectId}/failures/${clusterId}`, {
      method: "PATCH",
      body: patch,
    }),
};

export const flakyApi = {
  list: (
    projectId: string,
    query: { state?: FlakyState; page?: number; pageSize?: number } = {},
  ) => apiWithMeta<FlakyTestItem[], FlakyListMeta>(`/projects/${projectId}/flaky-tests`, { query }),

  get: (projectId: string, caseId: string) => api<FlakyTestDetail>(`/projects/${projectId}/flaky-tests/${caseId}`),

  assign: (projectId: string, caseId: string, assigneeId: string | null) =>
    api<FlakyTestDetail>(`/projects/${projectId}/flaky-tests/${caseId}`, { method: "PATCH", body: { assigneeId } }),

  /** Asks the AI why it is flaky (one AI turn). Errors: FLAKY_NO_HISTORY · AI_FAILED */
  analyze: (projectId: string, caseId: string) =>
    api<FlakyTestDetail>(`/projects/${projectId}/flaky-tests/${caseId}/analyze`, { method: "POST" }),

  recompute: (projectId: string) =>
    api<{ updated: number }>(`/projects/${projectId}/flaky-tests/recompute`, {
      method: "POST",
    }),

  quarantine: (projectId: string, caseId: string, quarantined: boolean) =>
    api<{
      id: string;
      flakyScore: number | null;
      quarantinedAt: string | null;
      quarantinedBy: string | null;
    }>(`/projects/${projectId}/test-cases/${caseId}/quarantine`, {
      method: "POST",
      body: { quarantined },
    }),
};

export interface AssistantRating {
  id: string;
  rating: "up" | "down";
  question: string | null;
  answer: string;
  reason?: AssistantFeedbackReason | null;
  note?: string | null;
  askedBy: string;
  createdAt: string;
}

export type AssistantRatingMeta = { page: number; pageSize: number; total: number; up: number; down: number };

export interface AssistantFeedbackSummary {
  total: number;
  up: number;
  down: number;
  helpfulRate: number | null;
  last30Days: { total: number; up: number; down: number };
  actions: { pending: number; executed: number; cancelled: number; failed: number };
  ragChunks: number;
  ragModel: string;
  topReasons?: { reason: AssistantFeedbackReason | string; count: number }[];
}

export interface AssistantReindexResult {
  total: number;
  embedded: number;
  skipped: number;
  removed: number;
  model: string;
  dimensions: number | null;
}

export const assistantApi = {
  feedbackSummary: (workspaceId: string) =>
    api<AssistantFeedbackSummary>(`/workspaces/${workspaceId}/assistant/feedback/summary`),

  reindex: (workspaceId: string) =>
    api<AssistantReindexResult>(`/workspaces/${workspaceId}/assistant/reindex`, { method: "POST" }),

  ratings: (workspaceId: string, query: { rating?: "up" | "down"; page?: number; pageSize?: number }) =>
    apiWithMeta<AssistantRating[], AssistantRatingMeta>(`/workspaces/${workspaceId}/assistant/feedback`, { query }),

  feedback: (
    workspaceId: string,
    messageId: string,
    rating: "up" | "down" | null,
    detail?: { reason?: AssistantFeedbackReason | null; note?: string | null },
  ) =>
    api<{ id: string }>(`/workspaces/${workspaceId}/assistant/messages/${messageId}/feedback`, {
      method: "PUT",
      body: { rating, ...(detail ?? {}) },
    }),

  listConversations: (workspaceId: string, channel: AssistantChannel) =>
    api<AssistantConversationSummary[]>(`/workspaces/${workspaceId}/assistant/conversations`, { query: { channel } }),

  getConversation: (workspaceId: string, conversationId: string) =>
    api<{
      conversation: AssistantConversationSummary;
      messages: AssistantMessageItem[];
      actions?: AssistantActionItem[];
    }>(`/workspaces/${workspaceId}/assistant/conversations/${conversationId}`),

  /** Hand this conversation to the Veriqa experts: its channel becomes "expert". */
  askHuman: (workspaceId: string, conversationId: string) =>
    api<{ conversation: AssistantConversationSummary; messages: AssistantMessageItem[]; actions?: AssistantActionItem[] }>(
      `/workspaces/${workspaceId}/assistant/conversations/${conversationId}/human`,
      { method: "POST" },
    ),

  deleteConversation: (workspaceId: string, conversationId: string) =>
    api<{ deleted: boolean }>(`/workspaces/${workspaceId}/assistant/conversations/${conversationId}`, { method: "DELETE" }),

  chat: (
    workspaceId: string,
    body: { message: string; conversationId?: string; channel?: AssistantChannel; pathname?: string },
  ) =>
    api<AssistantChatResponse>(`/workspaces/${workspaceId}/assistant/chat`, {
      method: "POST",
      body,
    }),

  confirmAction: (workspaceId: string, actionId: string) =>
    api<AssistantActionItem>(`/workspaces/${workspaceId}/assistant/actions/${actionId}/confirm`, {
      method: "POST",
    }),

  cancelAction: (workspaceId: string, actionId: string) =>
    api<AssistantActionItem>(`/workspaces/${workspaceId}/assistant/actions/${actionId}/cancel`, {
      method: "POST",
    }),
};
