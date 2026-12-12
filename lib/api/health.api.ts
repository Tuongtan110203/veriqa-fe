/* BE module: health — public `GET /health` for the status page. */
import { api } from "./client";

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
