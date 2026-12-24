import { api, apiWithMeta } from "./client";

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
  lastRunAt: string | null;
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

export interface AssistantConversationSummary {
  id: string;
  title: string | null;
  /** waiting = a Veriqa expert was asked; active = one is answering (the AI is quiet); resolved = back to the AI */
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
  /** null while a Veriqa expert is in the conversation: they answer instead */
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
}

/** 3 runs in a row passing since it last failed, while still open: probably fixed */
export const LIKELY_FIXED_RUNS = 3;

export const failureAnalysisApi = {
  settings: (projectId: string) => api<FailureSettings>(`/projects/${projectId}/failures/settings`),
  saveSettings: (projectId: string, autoAnalyzeWithAi: boolean) =>
    api<FailureSettings>(`/projects/${projectId}/failures/settings`, { method: "PATCH", body: { autoAnalyzeWithAi } }),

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
    params?: {
      minScore?: number;
      quarantinedOnly?: boolean;
      page?: number;
      pageSize?: number;
    },
  ) => {
    const sp = new URLSearchParams();
    if (params?.minScore !== undefined)
      sp.set("minScore", String(params.minScore));
    if (params?.quarantinedOnly) sp.set("quarantinedOnly", "true");
    if (params?.page) sp.set("page", String(params.page));
    if (params?.pageSize) sp.set("pageSize", String(params.pageSize));
    const qs = sp.toString();
    return apiWithMeta<FlakyTestItem[]>(
      `/projects/${projectId}/flaky-tests${qs ? `?${qs}` : ""}`,
    );
  },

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

  listConversations: (workspaceId: string) =>
    api<AssistantConversationSummary[]>(
      `/workspaces/${workspaceId}/assistant/conversations`,
    ),

  getConversation: (workspaceId: string, conversationId: string) =>
    api<{
      conversation: AssistantConversationSummary;
      messages: AssistantMessageItem[];
      actions?: AssistantActionItem[];
    }>(`/workspaces/${workspaceId}/assistant/conversations/${conversationId}`),

  /** Ask a Veriqa expert to answer in this conversation. */
  askHuman: (workspaceId: string, conversationId: string) =>
    api<{ conversation: AssistantConversationSummary; messages: AssistantMessageItem[]; actions?: AssistantActionItem[] }>(
      `/workspaces/${workspaceId}/assistant/conversations/${conversationId}/human`,
      { method: "POST" },
    ),

  deleteConversation: (workspaceId: string, conversationId: string) =>
    api<{ deleted: boolean }>(`/workspaces/${workspaceId}/assistant/conversations/${conversationId}`, { method: "DELETE" }),

  chat: (
    workspaceId: string,
    body: { message: string; conversationId?: string; pathname?: string },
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
