/* BE module: workspaces — workspaces, their members and invitations. */
import { API_URL, api } from "./client";
import type { AssignableRole, Plan, Role } from "./types";

export interface WorkspaceSummary {
  id: string;
  slug: string;
  name: string;
  plan: Plan;
  color: string;
  /** API path of the logo (prefix with API_URL), or null = coloured initials */
  logoUrl: string | null;
  role: Role;
}

export interface WorkspaceDetail extends WorkspaceSummary {
  ssoDomain: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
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

/** `/workspaces` */
export const workspacesApi = {
  list: () => api<WorkspaceSummary[]>("/workspaces"),
  create: (name: string, color?: string) => api<WorkspaceDetail>("/workspaces", { body: { name, color } }),
  get: (id: string) => api<WorkspaceDetail>(`/workspaces/${id}`),
  update: (id: string, patch: { name?: string; color?: string }) =>
    api<WorkspaceDetail>(`/workspaces/${id}`, { method: "PATCH", body: patch }),
  remove: (id: string) => api<void>(`/workspaces/${id}`, { method: "DELETE" }),
  /** PNG/JPEG/WebP ≤ 1 MB (admin+). Errors: UNSUPPORTED_IMAGE · PAYLOAD_TOO_LARGE */
  uploadLogo: (id: string, file: Blob) => {
    const form = new FormData();
    form.append("file", file, "logo.png");
    return api<WorkspaceDetail>(`/workspaces/${id}/logo`, { method: "PUT", body: form });
  },
  removeLogo: (id: string) => api<WorkspaceDetail>(`/workspaces/${id}/logo`, { method: "DELETE" }),
};

/** Absolute URL of a workspace logo (logoUrl is an API path). */
export const logoSrc = (logoUrl: string | null | undefined) => (logoUrl ? API_URL + logoUrl : null);

/** `/workspaces/:id/members` */
export const membersApi = {
  list: (workspaceId: string) => api<WorkspaceMember[]>(`/workspaces/${workspaceId}/members`),
  changeRole: (workspaceId: string, userId: string, role: AssignableRole) =>
    api<unknown>(`/workspaces/${workspaceId}/members/${userId}`, { method: "PATCH", body: { role } }),
  remove: (workspaceId: string, userId: string) =>
    api<void>(`/workspaces/${workspaceId}/members/${userId}`, { method: "DELETE" }),
};

/** `/workspaces/:id/invitations` (admin side) and `/invitations/*` (invitee side, by token). */
export const invitationsApi = {
  list: (workspaceId: string) => api<Invitation[]>(`/workspaces/${workspaceId}/invitations`),
  create: (workspaceId: string, email: string, role: AssignableRole) =>
    api<Invitation & { inviteUrl: string }>(`/workspaces/${workspaceId}/invitations`, { body: { email, role } }),
  revoke: (workspaceId: string, invitationId: string) =>
    api<void>(`/workspaces/${workspaceId}/invitations/${invitationId}`, { method: "DELETE" }),

  check: (token: string) => api<InvitationPreview>("/invitations/check", { body: { token } }),
  accept: (token: string) =>
    api<{ workspaceId: string; workspaceName: string; role: AssignableRole }>("/invitations/accept", { body: { token } }),
};
