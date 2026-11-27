import { api, apiWithMeta } from "./client";

/* ---------- Shapes returned by the phase 0 API (inside `data`) ---------- */

export type Role = "owner" | "admin" | "member" | "viewer";
export type AssignableRole = Exclude<Role, "owner">;
export type Plan = "free" | "team" | "business" | "enterprise";
export type ApiEnvironment = "production" | "staging" | "uat" | "development";

export interface UserIdentity {
  id: string;
  email: string;
  name: string;
}

export interface Profile extends UserIdentity {
  avatarUrl: string | null;
  color: string | null;
  locale: "en" | "vi";
  theme: "system" | "light" | "dark";
  emailVerifiedAt: string | null;
  hasPassword: boolean;
  createdAt: string;
}

export interface WorkspaceSummary {
  id: string;
  slug: string;
  name: string;
  plan: Plan;
  color: string;
  role: Role;
}

export interface WorkspaceDetail extends WorkspaceSummary {
  ssoDomain: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface Me {
  user: Profile;
  workspaces: WorkspaceSummary[];
}

export interface WorkspaceMember {
  userId: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  color: string | null;
  role: Role;
  title: string | null;
  joinedAt: string;
}

export interface Invitation {
  id: string;
  email: string;
  role: AssignableRole;
  expiresAt: string;
  createdAt: string;
  invitedBy: { id: string; name: string } | null;
}

export interface InvitationPreview {
  workspaceName: string;
  invitedBy: string | null;
  email: string;
  role: AssignableRole;
  expiresAt: string;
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
  owner: { id: string; name: string; color: string | null } | null;
  starred: boolean;
  /** Live test cases / automated ones (phase 1). */
  testCaseCount: number;
  automatedCount: number;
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

/* ---------- Auth ---------- */

export const authApi = {
  /**
   * Normal sign-up needs `workspace` and returns verificationRequired: true (a code was emailed).
   * With `invitationToken` (from /invite) the account joins that workspace, is verified and signed in (cookie set).
   */
  register: (body: { name: string; email: string; password: string; workspace?: string; invitationToken?: string }) =>
    api<
      | { email: string; verificationRequired: true; resendAfter: number }
      | { verificationRequired: false; workspaceId: string; user: UserIdentity }
    >("/auth/register", { body }),
  verifyEmail: (email: string, code: string) => api<{ user: UserIdentity }>("/auth/verify-email", { body: { email, code } }),
  resendCode: (email: string) => api<{ sent: true; resendAfter: number }>("/auth/verify-email/resend", { body: { email } }),
  login: (email: string, password: string, remember: boolean) =>
    api<{ user: UserIdentity }>("/auth/login", { body: { email, password, remember } }),
  logout: () => api<void>("/auth/logout", { method: "POST" }),
  forgotPassword: (email: string) => api<{ sent: true; resendAfter: number }>("/auth/forgot-password", { body: { email } }),
  checkResetToken: (token: string) => api<{ valid: true; email: string }>("/auth/reset-password/check", { body: { token } }),
  resetPassword: (token: string, password: string) => api<{ reset: true }>("/auth/reset-password", { body: { token, password } }),
};

/* ---------- Me ---------- */

export const meApi = {
  get: () => api<Me>("/me"),
  update: (patch: Partial<Pick<Profile, "name" | "avatarUrl" | "color" | "locale" | "theme">>) =>
    api<Profile>("/me", { method: "PATCH", body: patch }),
  changePassword: (newPassword: string, currentPassword?: string) =>
    api<unknown>("/me/password", { method: "PUT", body: { newPassword, currentPassword } }),
};

/* ---------- Workspaces, members, invitations ---------- */

export const workspacesApi = {
  list: () => api<WorkspaceSummary[]>("/workspaces"),
  create: (name: string, color?: string) => api<WorkspaceDetail>("/workspaces", { body: { name, color } }),
  get: (id: string) => api<WorkspaceDetail>(`/workspaces/${id}`),
  update: (id: string, patch: { name?: string; color?: string }) =>
    api<WorkspaceDetail>(`/workspaces/${id}`, { method: "PATCH", body: patch }),
  remove: (id: string) => api<void>(`/workspaces/${id}`, { method: "DELETE" }),

  members: (id: string) => api<WorkspaceMember[]>(`/workspaces/${id}/members`),
  changeRole: (id: string, userId: string, role: AssignableRole) =>
    api<unknown>(`/workspaces/${id}/members/${userId}`, { method: "PATCH", body: { role } }),
  removeMember: (id: string, userId: string) => api<void>(`/workspaces/${id}/members/${userId}`, { method: "DELETE" }),

  invitations: (id: string) => api<Invitation[]>(`/workspaces/${id}/invitations`),
  invite: (id: string, email: string, role: AssignableRole) =>
    api<Invitation>(`/workspaces/${id}/invitations`, { body: { email, role } }),
  revokeInvitation: (id: string, invitationId: string) =>
    api<void>(`/workspaces/${id}/invitations/${invitationId}`, { method: "DELETE" }),
};

export const invitationsApi = {
  check: (token: string) => api<InvitationPreview>("/invitations/check", { body: { token } }),
  accept: (token: string) =>
    api<{ workspaceId: string; workspaceName: string; role: AssignableRole }>("/invitations/accept", { body: { token } }),
};

/* ---------- Projects ---------- */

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
};

/* ---------- Phase 1 — suites, test cases, tags, history ---------- */

export type ApiPriority = "critical" | "high" | "medium" | "low";
export type ApiTestType = "functional" | "regression" | "smoke" | "api" | "ui" | "e2e" | "performance" | "security";
export type ApiCaseStatus = "draft" | "in_review" | "active" | "deprecated";
export type ApiCaseFormat = "steps" | "markdown" | "gherkin";
export type ApiTestResult = "passed" | "failed" | "flaky" | "skipped" | "not_run";

/** Flat; build the tree from parentId + position. caseCount = cases directly in the suite. */
export interface ApiSuite {
  id: string;
  parentId: string | null;
  name: string;
  description: string;
  position: number;
  caseCount: number;
  createdAt: string;
  updatedAt: string;
}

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
  owner: { id: string; name: string; color: string | null } | null;
  tags: string[];
  stepCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ApiTestCaseDetail extends ApiTestCase {
  preconditions: string;
  body: string | null;
  steps: ApiStep[];
  createdBy: string | null;
  deletedAt: string | null;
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
  status?: ApiCaseStatus[];
  priority?: ApiPriority[];
  type?: ApiTestType[];
  lastResult?: ApiTestResult[];
  tags?: string[];
  automated?: boolean;
  ownerId?: string;
  sort?: CaseSort;
  order?: "asc" | "desc";
  page?: number;
  /** ≤ 200, default 50 */
  pageSize?: number;
}
export interface PageMeta {
  page: number;
  pageSize: number;
  total: number;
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
  changedBy: { id: string; name: string; color: string | null } | null;
  createdAt: string;
  snapshot: Omit<TestCaseInput, "steps"> & { steps: ApiStep[]; tags: string[] };
}

export interface ApiTag {
  id: string;
  name: string;
  color: string | null;
  caseCount: number;
}

/** Live cases of a project, counted in one query. */
export interface ApiCaseStats {
  total: number;
  automated: number;
  byResult: Record<ApiTestResult, number>;
  byStatus: Record<ApiCaseStatus, number>;
}

const csv = (xs?: string[]) => (xs?.length ? xs.join(",") : undefined);

export const suitesApi = {
  list: (projectId: string) => api<ApiSuite[]>(`/projects/${projectId}/suites`),
  create: (projectId: string, body: { name: string; description?: string; parentId?: string | null }) =>
    api<ApiSuite>(`/projects/${projectId}/suites`, { body }),
  update: (
    projectId: string,
    suiteId: string,
    patch: { name?: string; description?: string; parentId?: string | null; position?: number },
  ) => api<ApiSuite>(`/projects/${projectId}/suites/${suiteId}`, { method: "PATCH", body: patch }),
  /** Sub-suites go too; their cases stay, without a suite. */
  remove: (projectId: string, suiteId: string) =>
    api<void>(`/projects/${projectId}/suites/${suiteId}`, { method: "DELETE" }),
};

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
  /** ≤ 1000 rows, all or nothing. */
  import: (projectId: string, cases: TestCaseInput[], suiteId?: string | null) =>
    api<{ created: number; ids: string[] }>(`/projects/${projectId}/test-cases/import`, { body: { suiteId, cases } }),
  revisions: (projectId: string, caseId: string) =>
    api<ApiRevision[]>(`/projects/${projectId}/test-cases/${caseId}/revisions`),
  tags: (projectId: string) => api<ApiTag[]>(`/projects/${projectId}/tags`),
  stats: (projectId: string) => api<ApiCaseStats>(`/projects/${projectId}/test-cases/stats`),
};

/* ---------- Health (public) ---------- */

export type HealthStatus = "operational" | "degraded" | "down";
export interface ApiHealth {
  status: HealthStatus;
  checkedAt: string;
  uptimeS: number;
  version: string;
  checks: {
    api: { status: HealthStatus };
    database: { status: HealthStatus; latencyMs: number | null };
    /** "log" = emails are written to the server log, not delivered. */
    email: { status: HealthStatus; delivery: "smtp" | "log" };
  };
}

export const healthApi = {
  get: () => api<ApiHealth>("/health"),
};
