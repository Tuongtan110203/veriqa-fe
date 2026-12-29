/* BE module: integrations — Slack run notifications under `/workspaces/:workspaceId/slack`. */
import { api } from "./client";

export interface SlackStatus {
  connected: boolean;
  channel: string | null;
  status: "connected" | "error" | "disconnected" | null;
  lastError: string | null;
  connectedAt: string | null;
  connectedBy: string | null;
  /** true = passed and failed runs are posted, false = failed runs only */
  notifyAll: boolean;
  /** also when a schedule starts a run; a scheduled run that cannot start is always posted */
  notifyStarted: boolean;
}

/** What is left out stays as it is. */
export type SlackChoices = Partial<Pick<SlackStatus, "notifyAll" | "notifyStarted">>;

export const slackApi = {
  get: (workspaceId: string) => api<SlackStatus>(`/workspaces/${workspaceId}/slack`),
  connect: (workspaceId: string, body: { webhookUrl: string; channel?: string }) =>
    api<SlackStatus>(`/workspaces/${workspaceId}/slack`, { method: "PUT", body }),
  update: (workspaceId: string, body: SlackChoices) =>
    api<SlackStatus>(`/workspaces/${workspaceId}/slack`, { method: "PATCH", body }),
  test: (workspaceId: string) => api<SlackStatus>(`/workspaces/${workspaceId}/slack/test`, { method: "POST" }),
  disconnect: (workspaceId: string) => api<void>(`/workspaces/${workspaceId}/slack`, { method: "DELETE" }),
};
