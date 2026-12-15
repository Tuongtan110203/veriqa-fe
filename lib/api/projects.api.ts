/* BE module: projects — `/workspaces/:id/projects` and `/projects/:id`. */
import { API_URL, api } from "./client";
import type { UserRef, ProjectRole, ProjectRoleOverride, Role } from "./types";

export type ApiEnvironment = "production" | "staging" | "uat" | "development";

export interface ApiProjectLastRun {
  id: string;
  number: number;
  status: "queued" | "running" | "passed" | "failed" | "cancelled";
  environment: ApiEnvironment;
  branch: string | null;
  finishedAt: string | null;
  createdAt: string;
}

export interface ApiProject {
  id: string;
  workspaceId: string;
  key: string;
  name: string;
  description: string | null;
  defaultEnvironment: ApiEnvironment;
  appUrl: string | null;
  stack: string[];
  color: string;
  avatarUrl?: string | null;
  owner: UserRef | null;
  starred: boolean;
  /** The caller's role in this project. */
  myRole: Role;
  /** Live test cases / automated ones (phase 1). */
  testCaseCount: number;
  automatedCount: number;
  passRate: number | null;
  passTrend: number[];
  lastRun: ApiProjectLastRun | null;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectInput {
  key: string;
  name: string;
  description?: string;
  defaultEnvironment?: ApiEnvironment;
  appUrl?: string;
  stack?: string[];
  color?: string;
  ownerId?: string;
}

export interface ProjectMember {
  userId: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  color: string;
  title: string | null;
  joinedAt: string;
  workspaceRole: Role;
  /** Set only when this project differs from the workspace ("none" = hidden). */
  projectRole: ProjectRoleOverride | null;
  role: ProjectRole;
}

export const projectMembersApi = {
  list: (projectId: string) => api<ProjectMember[]>(`/projects/${projectId}/members`),
  assignable: (projectId: string) =>
    api<ProjectMember[]>(`/projects/${projectId}/members`).then((xs) =>
      xs.filter((m): m is ProjectMember & { role: Role } => m.role !== "none"),
    ),
  setRole: (projectId: string, userId: string, role: ProjectRoleOverride | null) =>
    api<Pick<ProjectMember, "userId" | "workspaceRole" | "projectRole" | "role">>(`/projects/${projectId}/members/${userId}`, { method: "PUT", body: { role } }),
};

export const projectsApi = {
  list: (workspaceId: string, opts: { archived?: boolean; q?: string } = {}) =>
    api<ApiProject[]>(`/workspaces/${workspaceId}/projects`, { query: opts }),
  create: (workspaceId: string, body: ProjectInput) => api<ApiProject>(`/workspaces/${workspaceId}/projects`, { body }),
  get: (id: string) => api<ApiProject>(`/projects/${id}`),
  update: (id: string, patch: Partial<ProjectInput>) => api<ApiProject>(`/projects/${id}`, { method: "PATCH", body: patch }),
  remove: (id: string) => api<void>(`/projects/${id}`, { method: "DELETE" }),
  archive: (id: string) => api<ApiProject>(`/projects/${id}/archive`, { method: "POST" }),
  restore: (id: string) => api<ApiProject>(`/projects/${id}/restore`, { method: "POST" }),
  star: (id: string) => api<unknown>(`/projects/${id}/star`, { method: "PUT" }),
  unstar: (id: string) => api<unknown>(`/projects/${id}/star`, { method: "DELETE" }),
  uploadAvatar: (id: string, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return api<ApiProject>(`/projects/${id}/avatar`, { body: form });
  },
  removeAvatar: (id: string) => api<ApiProject>(`/projects/${id}/avatar`, { method: "DELETE" }),
};

export function projectAvatarSrc(avatarUrl?: string | null): string | null {
  if (!avatarUrl) return null;
  return avatarUrl.startsWith("http") ? avatarUrl : `${API_URL}${avatarUrl}`;
}

export interface CustomStatusesMap {
  passed: string[];
  failed: string[];
  skipped: string[];
}

export const projectSettingsApi = {
  getCustomStatuses: (projectId: string) =>
    api<CustomStatusesMap>(`/projects/${projectId}/custom-statuses`),
  setCustomStatuses: (projectId: string, body: CustomStatusesMap) =>
    api<CustomStatusesMap>(`/projects/${projectId}/custom-statuses`, {
      method: "PUT",
      body,
    }),
};

export interface ApiTestPlanRun {
  id: string;
  number: number;
  name: string;
  status: string;
  total: number;
  passed: number;
  failed: number;
  skipped: number;
  environment: ApiEnvironment;
  createdAt: string;
}

export interface ApiTestPlan {
  id: string;
  projectId: string;
  name: string;
  description: string;
  targetVersion: string | null;
  dueDate: string | null;
  status: "active" | "completed" | "archived";
  createdAt: string;
  updatedAt: string;
  runs: ApiTestPlanRun[];
  stats: {
    runCount: number;
    total: number;
    passed: number;
    failed: number;
    skipped: number;
    passRate: number | null;
    blockerBugs: number;
    readiness: "ready" | "at_risk" | "blocked";
  };
}

export interface SharedStepItem {
  action: string;
  data?: string | null;
  expected?: string;
}

export interface ApiSharedStep {
  id: string;
  projectId: string;
  title: string;
  steps: SharedStepItem[];
  createdAt: string;
  updatedAt: string;
}

export interface ApiProjectEnvironment {
  id: string;
  projectId: string;
  name: string;
  environment: ApiEnvironment;
  browser: string;
  os: string;
  baseUrl: string | null;
  variables: Record<string, string>;
  createdAt: string;
  updatedAt: string;
}

export type IssueProvider = "jira" | "linear";

export interface ApiIssueIntegration {
  id: string;
  projectId: string;
  provider: IssueProvider;
  baseUrl: string;
  projectKey: string;
  email: string;
  enabled: boolean;
  hasToken: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ProjectQaListQuery {
  q?: string;
  status?: "active" | "completed" | "archived";
  readiness?: "ready" | "at_risk" | "blocked";
  sort?: "recent" | "name" | "steps" | "due_date";
  page?: number;
  pageSize?: number;
}

export const projectQaApi = {
  listPlans: (projectId: string, query?: ProjectQaListQuery) =>
    api<PaginatedResult<ApiTestPlan>>(`/projects/${projectId}/test-plans`, {
      query: query as Record<string, string | number | undefined>,
    }),
  createPlan: (
    projectId: string,
    body: { name: string; description?: string; targetVersion?: string; dueDate?: string },
  ) => api<ApiTestPlan>(`/projects/${projectId}/test-plans`, { body }),
  updatePlan: (
    projectId: string,
    planId: string,
    body: Partial<{ name: string; description: string; targetVersion: string; dueDate: string; status: "active" | "completed" | "archived" }>,
  ) => api<ApiTestPlan>(`/projects/${projectId}/test-plans/${planId}`, { method: "PATCH", body }),
  deletePlan: (projectId: string, planId: string) =>
    api<{ deleted: boolean }>(`/projects/${projectId}/test-plans/${planId}`, { method: "DELETE" }),
  attachRuns: (projectId: string, planId: string, runIds: string[]) =>
    api<{ attached: number }>(`/projects/${projectId}/test-plans/${planId}/runs`, { body: { runIds } }),
  detachRun: (projectId: string, planId: string, runId: string) =>
    api<{ detached: boolean }>(`/projects/${projectId}/test-plans/${planId}/runs/${runId}`, { method: "DELETE" }),

  listSharedSteps: (projectId: string, query?: ProjectQaListQuery) =>
    api<PaginatedResult<ApiSharedStep>>(`/projects/${projectId}/shared-steps`, {
      query: query as Record<string, string | number | undefined>,
    }),
  createSharedStep: (projectId: string, body: { title: string; steps: SharedStepItem[] }) =>
    api<ApiSharedStep>(`/projects/${projectId}/shared-steps`, { body }),
  updateSharedStep: (
    projectId: string,
    stepId: string,
    body: Partial<{ title: string; steps: SharedStepItem[] }>,
  ) => api<ApiSharedStep>(`/projects/${projectId}/shared-steps/${stepId}`, { method: "PATCH", body }),
  deleteSharedStep: (projectId: string, stepId: string) =>
    api<{ deleted: boolean }>(`/projects/${projectId}/shared-steps/${stepId}`, { method: "DELETE" }),

  listEnvironments: (projectId: string) =>
    api<ApiProjectEnvironment[]>(`/projects/${projectId}/environments`),
  createEnvironment: (
    projectId: string,
    body: { name: string; environment?: ApiEnvironment; browser?: string; os?: string; baseUrl?: string },
  ) => api<ApiProjectEnvironment>(`/projects/${projectId}/environments`, { body }),
  updateEnvironment: (
    projectId: string,
    envId: string,
    body: Partial<{ name: string; environment: ApiEnvironment; browser: string; os: string; baseUrl: string }>,
  ) => api<ApiProjectEnvironment>(`/projects/${projectId}/environments/${envId}`, { method: "PATCH", body }),
  deleteEnvironment: (projectId: string, envId: string) =>
    api<{ deleted: boolean }>(`/projects/${projectId}/environments/${envId}`, { method: "DELETE" }),

  listIssueIntegrations: (projectId: string) =>
    api<ApiIssueIntegration[]>(`/projects/${projectId}/issue-integrations`),
  upsertIssueIntegration: (
    projectId: string,
    body: { provider: IssueProvider; baseUrl?: string; projectKey: string; email?: string; apiToken?: string; enabled?: boolean },
  ) => api<ApiIssueIntegration>(`/projects/${projectId}/issue-integrations`, { method: "PUT", body }),
  deleteIssueIntegration: (projectId: string, provider: IssueProvider) =>
    api<{ deleted: boolean }>(`/projects/${projectId}/issue-integrations/${provider}`, { method: "DELETE" }),
  pushBugToIssue: (projectId: string, bugId: string, provider: IssueProvider) =>
    api<{ externalProvider: string; externalIssueKey: string; externalIssueUrl: string; externalStatus: string }>(
      `/projects/${projectId}/bugs/${bugId}/push-issue`,
      { body: { provider } },
    ),
};
