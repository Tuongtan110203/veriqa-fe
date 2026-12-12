/* BE module: integrations — Slack run notifications under `/workspaces/:workspaceId/slack`. */
import { api } from "./client";

export interface SlackStatus {
  connected: boolean;
  channel: string | null;
  status: "connected" | "error" | "disconnected" | null;
  lastError: string | null;
  connectedAt: string | null;
  connectedBy: string | null;
}

export const slackApi = {
  get: (workspaceId: string) => api<SlackStatus>(`/workspaces/${workspaceId}/slack`),
  connect: (workspaceId: string, body: { webhookUrl: string; channel?: string }) =>
    api<SlackStatus>(`/workspaces/${workspaceId}/slack`, { method: "PUT", body }),
  test: (workspaceId: string) => api<SlackStatus>(`/workspaces/${workspaceId}/slack/test`, { method: "POST" }),
  disconnect: (workspaceId: string) => api<void>(`/workspaces/${workspaceId}/slack`, { method: "DELETE" }),
};
