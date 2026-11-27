import { api } from "./client";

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
