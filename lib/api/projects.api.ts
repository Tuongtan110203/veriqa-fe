/* BE module: projects — `/workspaces/:id/projects` and `/projects/:id`. */
import { API_URL, api } from "./client";
import type { UserRef } from "./types";

export type ApiEnvironment = "production" | "staging" | "uat" | "development";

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
