/* BE module: automation — Playwright scripts under `/projects/:projectId/scripts`. */
import { api } from "./client";

export type ApiScriptStatus = "ai_generated" | "draft" | "in_review" | "approved";

export interface ScriptItem {
  id: string;
  projectId: string;
  path: string;
  status: ApiScriptStatus;
  lineCount: number;
  author: { id: string; name: string; color: string | null } | null;
  approvedAt: string | null;
  pullRequest: { repo: string; number: number; url: string; state: "open" | "closed" | "merged"; branch: string } | null;
  testCases: { id: string; code: string; title: string }[];
  /** the CI run last started from here */
  lastRun: { id: string; number: number; status: "queued" | "running" | "passed" | "failed" | "cancelled"; passed: number; failed: number; ciUrl: string | null } | null;
  createdAt: string;
  updatedAt: string;
}

export interface ScriptDetail extends ScriptItem {
  content: string;
  /** what the AI assumed and a person has to check */
  notes: string[];
  /** repository files the AI read */
  contextFiles: string[];
  /** page objects / fixtures that go into the same pull request */
  files: { path: string; content: string; isNew: boolean }[];
}

export type RepoSummary =
  | { connected: false }
  | { connected: true; repo: string; branch: string; testDir: string; config: string | null; specs: number; supportFiles: number };

export interface ScriptJob {
  status: "queued" | "running" | "succeeded" | "failed";
  error: string | null;
  scriptId: string | null;
}

const base = (projectId: string) => `/projects/${projectId}/scripts`;

export const scriptsApi = {
  list: (projectId: string) => api<ScriptItem[]>(base(projectId)),
  repository: (projectId: string) => api<RepoSummary>(`${base(projectId)}/repo`),
  get: (projectId: string, id: string) => api<ScriptDetail>(`${base(projectId)}/${id}`),
  generate: (projectId: string, body: { caseIds: string[]; path?: string; hints?: string; useRepo?: boolean }) =>
    api<{ jobId: string }>(`${base(projectId)}/generate`, { body }),
  job: (projectId: string, jobId: string) => api<ScriptJob>(`${base(projectId)}/jobs/${jobId}`),
  update: (projectId: string, id: string, body: { content?: string; path?: string; files?: { path: string; content: string }[] }) =>
    api<ScriptDetail>(`${base(projectId)}/${id}`, { method: "PATCH", body }),
  approve: (projectId: string, id: string) => api<ScriptDetail>(`${base(projectId)}/${id}/approve`, { method: "POST" }),
  pullRequest: (projectId: string, id: string) => api<ScriptDetail>(`${base(projectId)}/${id}/pull-request`, { method: "POST" }),
  /** run this one spec on the repository's CI */
  run: (projectId: string, id: string) => api<ScriptDetail>(`${base(projectId)}/${id}/run`, { method: "POST" }),
  /** ask GitHub whether the pull request was merged */
  sync: (projectId: string, id: string) => api<ScriptDetail>(`${base(projectId)}/${id}/sync`, { method: "POST" }),
  remove: (projectId: string, id: string) => api<void>(`${base(projectId)}/${id}`, { method: "DELETE" }),
};
