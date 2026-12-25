/* BE module: healing — broken locators and the fixes proposed for them, under `/projects/:projectId/healing`. */
import { api } from "./client";

export type HealStatus = "pending_review" | "auto_applied" | "approved" | "rejected";
export type HealMode = "off" | "suggest" | "auto_apply";

export interface HealPolicy {
  mode: HealMode;
  autoApplyMinConfidence: number;
  requireRerun: boolean;
  openPullRequest: boolean;
  /** scan by itself when a CI run fails */
  autoScan: boolean;
}

export interface HealListItem {
  id: string;
  status: HealStatus;
  filePath: string;
  line: number | null;
  brokenLocator: string;
  cause: string | null;
  createdAt: string;
  /** when the test failed on CI; the suggestion itself may be newer */
  failedAt: string;
  testTitle: string;
  caseCode: string | null;
  runId: string;
  resultId: string;
  topLocator: string | null;
  /** 0–1 */
  topConfidence: number | null;
  pullNumber: number | null;
  pullUrl: string | null;
}

export interface HealList {
  items: HealListItem[];
  counts: Record<HealStatus, number>;
}

export interface HealCandidate {
  id: string;
  rank: number;
  locator: string;
  strategy: string;
  /** 0–1 */
  confidence: number;
  rationale: string;
  /** 1-based lines of the snapshot that show the element. */
  snapshotLines: number[];
}

export interface HealDetail {
  /** the CI run that checks the fix, once "Verify on CI" was pressed */
  verification: { runId: string; status: string; passed: number; failed: number } | null;
  id: string;
  status: HealStatus;
  testTitle: string;
  caseCode: string | null;
  browser: string | null;
  runId: string;
  resultId: string;
  filePath: string;
  line: number | null;
  brokenLocator: string;
  cause: string | null;
  evidence: string[];
  error: string | null;
  hasSnapshot: boolean;
  /** Playwright's ARIA text of the page when the test failed. */
  snapshot: string | null;
  candidates: HealCandidate[];
  chosenCandidateId: string | null;
  pull: { number: number; url: string; state: string; branch: string } | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface HealScan {
  scanned: number;
  created: number;
  analyzed: number;
  autoApplied: number;
  /** suggestions nobody needs any more: repeated, the test passes again, its file was deleted */
  removed: number;
  /** why the AI stopped early (not set up, over budget) */
  note: string | null;
}

const base = (projectId: string) => `/projects/${projectId}/healing`;

export const healingApi = {
  policy: (projectId: string) => api<HealPolicy>(`${base(projectId)}/policy`),
  setPolicy: (projectId: string, patch: Partial<HealPolicy>) => api<HealPolicy>(`${base(projectId)}/policy`, { method: "PATCH", body: patch }),
  /** `counts` are of the whole project, `items` one page of the asked status */
  list: (projectId: string, query: { status?: HealStatus; page?: number; pageSize?: number } = {}) => api<HealList>(base(projectId), { query }),
  scan: (projectId: string) => api<HealScan>(`${base(projectId)}/scan`, { method: "POST" }),
  get: (projectId: string, id: string) => api<HealDetail>(`${base(projectId)}/${id}`),
  analyze: (projectId: string, id: string) => api<HealDetail>(`${base(projectId)}/${id}/analyze`, { method: "POST" }),
  approve: (projectId: string, id: string, candidateId?: string) => api<HealDetail>(`${base(projectId)}/${id}/approve`, { method: "POST", body: { candidateId } }),
  reject: (projectId: string, id: string) => api<HealDetail>(`${base(projectId)}/${id}/reject`, { method: "POST" }),
  verify: (projectId: string, id: string, browser?: string) => api<{ triggered: boolean; runId: string; actionsUrl: string }>(`${base(projectId)}/${id}/verify`, { method: "POST", body: { browser } }),
};
