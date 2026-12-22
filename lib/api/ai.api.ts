/* BE module: ai — AI readiness, active workspace model, and plan-gated model selection. */
import { api } from "./client";

export interface ApiSelectableAiModel {
  id: string;
  label: string;
  tier: "best" | "balanced" | "fast";
  vision: boolean;
  minPlan: "free" | "team" | "business" | "enterprise";
  multiplier: number;
  allowed: boolean;
}

export interface ApiAiStatus {
  /** AI features (analysis, test generation) can be used. */
  ready: boolean;
  plan?: "free" | "team" | "business" | "enterprise";
  selectedModel?: string | null;
  effectiveModel?: string | null;
  models?: ApiSelectableAiModel[];
}

export const aiStatusApi = {
  get: (workspaceId: string) => api<ApiAiStatus>(`/workspaces/${workspaceId}/ai-status`),
  setModel: (workspaceId: string, model: string | null) =>
    api<ApiAiStatus>(`/workspaces/${workspaceId}/ai-model`, { method: "PATCH", body: { model } }),
};
