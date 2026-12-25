/* BE module: explorer — the AI that explores a website, under `/projects/:projectId/explorer`. */
import { API_URL, api, apiWithMeta } from "./client";
import type { PageMeta } from "./types";

export type ExplorationStatus = "queued" | "running" | "succeeded" | "failed" | "cancelled";
export type FindingSeverity = "critical" | "high" | "medium" | "low";
export type FindingKind = "bug" | "console_error" | "accessibility" | "ux" | "performance";

export interface Exploration {
  id: string;
  targetUrl: string;
  goal: string;
  signedIn: boolean;
  maxSteps: number;
  timeBudgetS: number;
  blockedWords: string[];
  status: ExplorationStatus;
  stopReason: "done" | "max_steps" | "time" | "stopped" | null;
  summary: string | null;
  error: string | null;
  createdAt: string;
  finishedAt: string | null;
  startedById: string | null;
  startedBy: string | null;
  steps: number;
  findings: number;
}

export interface ExplorationStep {
  id: string;
  seq: number;
  url: string;
  action: string;
  /** why it failed or was blocked */
  outcome: string | null;
  /** 0–1 position on the screenshot */
  x: number | null;
  y: number | null;
  hasScreenshot: boolean;
  createdAt: string;
}

export interface ExplorationFinding {
  id: string;
  stepId: string | null;
  severity: FindingSeverity;
  kind: FindingKind;
  /** false = measured by the browser */
  fromAi: boolean;
  title: string;
  page: string;
  evidence: string;
  bugId: string | null;
  dismissedAt: string | null;
}

export interface ProposedCase {
  id: string;
  title: string;
  preconditions: string;
  priority: FindingSeverity;
  steps: { action: string; expected: string }[];
  testCaseId: string | null;
}

export type ExplorationDetail = Omit<Exploration, "steps" | "findings"> & {
  steps: ExplorationStep[];
  findings: ExplorationFinding[];
  cases: ProposedCase[];
};

export interface LiveActivity {
  phase: "opening" | "thinking" | "acting";
  label: string;
  /** 0–1 position on the screen */
  point: { x: number; y: number } | null;
}

export interface LiveView {
  seq: number;
  /** JPEG, base64; null when the screen has not changed */
  frame: string | null;
  url: string | null;
  activity: LiveActivity;
}

export interface ExplorationBody {
  url: string;
  goal?: string;
  login?: { url?: string; username: string; password: string };
  maxSteps?: number;
  minutes?: number;
  blockedWords?: string[];
}

const base = (projectId: string) => `/projects/${projectId}/explorer`;

export const explorerApi = {
  list: (projectId: string, query: { page?: number; pageSize?: number } = {}) => apiWithMeta<Exploration[], PageMeta>(base(projectId), { query }),
  get: (projectId: string, id: string) => api<ExplorationDetail>(`${base(projectId)}/${id}`),
  /** the browser right now; waits up to 10 s for something newer than `after`. 409 EXPLORER_NOT_RUNNING once it ended */
  live: (projectId: string, id: string, after: number) => api<LiveView>(`${base(projectId)}/${id}/live`, { query: { after } }),
  start: (projectId: string, body: ExplorationBody) => api<ExplorationDetail>(base(projectId), { method: "POST", body }),
  stop: (projectId: string, id: string) => api<ExplorationDetail>(`${base(projectId)}/${id}/stop`, { method: "POST" }),
  remove: (projectId: string, id: string) => api<void>(`${base(projectId)}/${id}`, { method: "DELETE" }),
  imageUrl: (projectId: string, id: string, stepId: string) => `${API_URL}${base(projectId)}/${id}/steps/${stepId}/image`,
  reportBug: (projectId: string, id: string, findingId: string) => api<ExplorationDetail>(`${base(projectId)}/${id}/findings/${findingId}/bug`, { method: "POST" }),
  dismiss: (projectId: string, id: string, findingId: string, dismissed: boolean) =>
    api<ExplorationDetail>(`${base(projectId)}/${id}/findings/${findingId}/${dismissed ? "dismiss" : "restore"}`, { method: "POST" }),
  addCase: (projectId: string, id: string, caseId: string) => api<ExplorationDetail>(`${base(projectId)}/${id}/cases/${caseId}/accept`, { method: "POST" }),
};
