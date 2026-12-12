/* BE module: api-tokens — workspace/project API tokens under `/workspaces/:workspaceId/api-tokens`. */
import { api, apiWithMeta } from "./client";
import type { PageMeta } from "./types";

export type ApiTokenScope = "results:write" | "runs:write" | "cases:read" | "mcp:read" | "mcp:run" | "mcp:write";

export interface ApiTokenItem {
  id: string;
  workspaceId: string;
  projectId: string | null;
  projectName: string | null;
  projectKey: string | null;
  name: string;
  prefix: string;
  scopes: ApiTokenScope[];
  createdBy: { id: string | null; name: string | null } | null;
  lastUsedAt: string | null;
  expiresAt: string | null;
  revokedAt: string | null;
  createdAt: string;
}

export interface CreateApiTokenBody {
  name: string;
  projectId?: string;
  scopes?: ApiTokenScope[];
  expiresAt?: string;
}

export const apiTokensApi = {
  list: (workspaceId: string, query: { page?: number; pageSize?: number } = {}) =>
    apiWithMeta<ApiTokenItem[], PageMeta>(`/workspaces/${workspaceId}/api-tokens`, { query }),

  create: (workspaceId: string, body: CreateApiTokenBody) =>
    api<{ token: string; apiToken: ApiTokenItem }>(
      `/workspaces/${workspaceId}/api-tokens`,
      { method: "POST", body },
    ),

  revoke: (workspaceId: string, tokenId: string) =>
    api<void>(`/workspaces/${workspaceId}/api-tokens/${tokenId}`, {
      method: "DELETE",
    }),
};
