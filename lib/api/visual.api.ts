/* BE module: visual — screenshot comparison under `/projects/:projectId/visual`. */
import { api, apiWithMeta, API_URL } from "./client";
import type { ApiRun } from "./executions.api";
import type { PageMeta } from "./types";

export type SnapshotStatus = "new" | "changed" | "passed" | "approved" | "rejected";
export type SnapshotFilter = "review" | "all" | "passed" | "approved" | "rejected";
export type SnapshotSort = "newest" | "name" | "difference";
export type RegionKind = "regression" | "intentional" | "noise";

export interface SnapshotItem {
  id: string;
  projectId: string;
  /** null for a screenshot taken by a site check */
  runId: string | null;
  runNumber: number | null;
  checkId: string | null;
  resultId: string | null;
  testTitle: string | null;
  name: string;
  browser: "chromium" | "firefox" | "webkit";
  viewport: string; // width in px
  device: "desktop" | "mobile";
  status: SnapshotStatus;
  diffRatio: number;
  hasBaseline: boolean;
  hasDiff: boolean;
  verdict: string | null;
  createdAt: string;
  reviewedAt: string | null;
}

export interface SnapshotQuery {
  filter?: SnapshotFilter;
  /** name, test title, or a run number like "#16" */
  q?: string;
  source?: "ci" | "website";
  runId?: string;
  browser?: string;
  viewport?: string;
  sort?: SnapshotSort;
  page?: number;
  pageSize?: number;
}

/** What the screenshots of a project can be filtered by. */
export interface SnapshotOptions {
  /** the latest 50 with screenshots */
  runs: (Pick<ApiRun, "id" | "number" | "name" | "kind" | "build" | "startedAt" | "createdAt"> & { screenshots: number })[];
  browsers: string[];
  viewports: string[];
  hasWebsite: boolean;
}

/** A rectangle in percent of the screenshot. */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface SnapshotRegion extends Rect {
  code: string;
  pixels: number;
  /** measured from the pixels; null when it was compared before moves were told apart */
  change: "moved" | "content" | null;
  /** how far moved content went, in pixels (positive = right / down) */
  move: { x: number; y: number } | null;
  /** what the AI makes of it */
  kind: RegionKind | null;
  title: string;
  reasoning: string | null;
  confidence: number | null;
}

export interface SnapshotDetail extends SnapshotItem {
  regions: SnapshotRegion[];
  masks: (Rect & { id: string; reason: string | null })[];
}

export interface SiteTarget {
  id: string;
  name: string;
  url: string;
  width: number;
  fullPage: boolean;
  /** false = shown before signing in, like the login page */
  signedIn: boolean;
  waitMs: number;
}

export interface SiteLogin {
  loginUrl: string;
  username: string;
  usernameSelector: string | null;
  passwordSelector: string | null;
  submitSelector: string | null;
  /** the password itself is never sent back */
  hasPassword: boolean;
}

export type ScheduleEvery = "off" | "hourly" | "daily" | "weekly";

export interface SiteSettings {
  login: SiteLogin | null;
  targets: SiteTarget[];
  lastCheckId: string | null;
  schedule: { every: ScheduleEvery; nextRunAt: string } | null;
  /** development servers may open localhost; production refuses private addresses */
  allowsPrivateHosts: boolean;
  /** how many pages a project can watch, and how many of them on an hourly schedule */
  limits: { targets: number; hourlyTargets: number };
}

export interface SiteCheck {
  id: string;
  status: "running" | "done" | "failed";
  total: number;
  done: number;
  error: string | null;
  errors: { page: string; message: string }[];
  startedAt: string;
  finishedAt: string | null;
  outcomes: Record<SnapshotStatus, number>;
}

export type TargetBody = { name: string; url: string; width?: number; fullPage?: boolean; signedIn?: boolean; waitMs?: number };
export type LoginBody = {
  loginUrl: string;
  username: string;
  /** leave out to keep the saved one */
  password?: string;
  usernameSelector?: string | null;
  passwordSelector?: string | null;
  submitSelector?: string | null;
};

const base = (projectId: string) => `/projects/${projectId}/visual`;
const site = (projectId: string) => `${base(projectId)}/site`;

export const siteApi = {
  get: (projectId: string) => api<SiteSettings>(site(projectId)),
  saveLogin: (projectId: string, body: LoginBody) => api<SiteSettings>(`${site(projectId)}/login`, { method: "PUT", body }),
  /** tries only the sign-in; throws VISUAL_LOGIN_FAILED with what the site said */
  testLogin: (projectId: string) => api<{ ok: true }>(`${site(projectId)}/login/test`, { method: "POST" }),
  removeLogin: (projectId: string) => api<void>(`${site(projectId)}/login`, { method: "DELETE" }),
  addTarget: (projectId: string, body: TargetBody) => api<SiteSettings>(`${site(projectId)}/targets`, { body }),
  updateTarget: (projectId: string, id: string, body: Partial<TargetBody>) =>
    api<SiteSettings>(`${site(projectId)}/targets/${id}`, { method: "PATCH", body }),
  schedule: (projectId: string, every: ScheduleEvery) => api<SiteSettings>(`/projects/${projectId}/visual/site/schedule`, { method: "PUT", body: { every } }),
  removeTarget: (projectId: string, id: string) => api<SiteSettings>(`${site(projectId)}/targets/${id}`, { method: "DELETE" }),
  checks: (projectId: string) => api<SiteCheck[]>(`${site(projectId)}/checks`),
  startCheck: (projectId: string) => api<SiteCheck>(`${site(projectId)}/checks`, { method: "POST" }),
  check: (projectId: string, id: string) => api<SiteCheck>(`${site(projectId)}/checks/${id}`),
  approveNew: (projectId: string, id: string) => api<SiteCheck>(`${site(projectId)}/checks/${id}/approve-new`, { method: "POST" }),
};
const action = (projectId: string, id: string, name: string) => api<SnapshotDetail>(`${base(projectId)}/${id}/${name}`, { method: "POST" });

export const visualApi = {
  /** meta.counts: how many match per status; meta.pending: to review in the whole project */
  list: (projectId: string, query: SnapshotQuery = {}) =>
    apiWithMeta<SnapshotItem[], PageMeta & { pending: number; counts?: Record<SnapshotFilter, number> }>(base(projectId), { query: { ...query } }),
  options: (projectId: string) => api<SnapshotOptions>(`${base(projectId)}/filters`),
  get: (projectId: string, id: string) => api<SnapshotDetail>(`${base(projectId)}/${id}`),
  /** `version` only busts the browser cache when the image was recomputed */
  imageUrl: (projectId: string, id: string, which: "current" | "baseline" | "diff", version: string | number = "") =>
    `${API_URL}${base(projectId)}/${id}/image/${which}${version === "" ? "" : `?v=${version}`}`,
  approve: (projectId: string, id: string) => action(projectId, id, "approve"),
  reject: (projectId: string, id: string) => action(projectId, id, "reject"),
  analyze: (projectId: string, id: string) => action(projectId, id, "analyze"),
  addMask: (projectId: string, id: string, rect: Rect & { reason?: string }) =>
    api<SnapshotDetail>(`${base(projectId)}/${id}/masks`, { body: rect }),
  removeMask: (projectId: string, id: string, maskId: string) =>
    api<SnapshotDetail>(`${base(projectId)}/${id}/masks/${maskId}`, { method: "DELETE" }),
};
