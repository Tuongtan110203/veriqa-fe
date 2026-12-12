/* BE module: ai — the platform sets keys, models and the budget on the server; the app only asks if AI is ready. */
import { api } from "./client";

export interface ApiAiStatus {
  /** AI features (analysis, test generation) can be used. */
  ready: boolean;
}

export const aiStatusApi = {
  get: (workspaceId: string) => api<ApiAiStatus>(`/workspaces/${workspaceId}/ai-status`),
};
