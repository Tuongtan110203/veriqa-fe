/* BE module: mcp — MCP server settings and activity under `/workspaces/:workspaceId/mcp`. */
import { api, apiWithMeta, API_URL } from "./client";
import type { PageMeta } from "./types";

/** What AI assistants connect to (Streamable HTTP, authenticated with an API key). */
export const MCP_ENDPOINT = `${API_URL}/mcp`;

export type McpPermission = "read" | "run" | "write";

export interface McpCommand {
  name: string;
  access: McpPermission;
  description: string;
}

/** One tool per kind of data; a tool with one command takes no `command` argument. */
export interface McpTool {
  name: string;
  description: string;
  commands: McpCommand[];
}

export interface McpSettings {
  enabled: boolean;
  permission: McpPermission;
  /** "tests" switches off the whole tool, "tests.delete" one command. */
  disabledTools: string[];
  updatedAt: string | null;
  tools: McpTool[];
}

export interface McpActivity {
  id: number;
  action: string; // "mcp.<tool>.<command>"
  metadata: { ok: boolean; detail: string; client: string; tokenName: string };
  user: { id: string; name: string } | null;
  tokenPrefix: string | null;
  createdAt: string;
}

export const mcpApi = {
  get: (workspaceId: string) => api<McpSettings>(`/workspaces/${workspaceId}/mcp`),

  update: (workspaceId: string, body: Partial<Pick<McpSettings, "enabled" | "permission" | "disabledTools">>) =>
    api<McpSettings>(`/workspaces/${workspaceId}/mcp`, { method: "PATCH", body }),

  activity: (workspaceId: string, query: { page?: number; pageSize?: number } = {}) =>
    apiWithMeta<McpActivity[], PageMeta>(`/workspaces/${workspaceId}/mcp/activity`, { query }),
};

export interface OAuthConsentInfo {
  clientName: string;
  returnsTo: string;
  workspaces: { id: string; name: string; mcpEnabled: boolean; permission: McpPermission }[];
}

export const oauthConsentApi = {
  info: (clientId: string, redirectUri: string) => api<OAuthConsentInfo>("/oauth/consent", { query: { clientId, redirectUri } }),
  decide: (body: { clientId: string; redirectUri: string; codeChallenge: string; state?: string; approve: boolean; workspaceId?: string; scope?: string }) =>
    api<{ redirectTo: string }>("/oauth/consent", { method: "POST", body }),
};
