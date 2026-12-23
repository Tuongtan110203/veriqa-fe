/**
 * The admin site's API client. Calls go to /admin-api on the admin site's own domain (Next rewrites them to the
 * API), so the admin cookie `veriqa_admin_session` is first-party. Same envelope and ApiError as the product.
 */
import { ApiError } from "@/lib/api/client";

type Query = Record<string, string | number | boolean | undefined | null>;
type Init = { method?: string; body?: unknown; query?: Query };
export type PageMeta = { page: number; pageSize: number; total: number };

async function call<T, M = Record<string, unknown>>(path: string, init: Init = {}): Promise<{ data: T; meta: M }> {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(init.query ?? {})) if (v !== undefined && v !== null && v !== "") qs.set(k, String(v));
  let res: Response;
  try {
    res = await fetch(`/admin-api${path}${qs.size ? `?${qs}` : ""}`, {
      method: init.method ?? (init.body === undefined ? "GET" : "POST"),
      credentials: "include",
      headers: init.body === undefined ? undefined : { "Content-Type": "application/json" },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
  } catch {
    throw new ApiError(0, "NETWORK_ERROR", "Can't reach the Veriqa server. Check your connection and try again.");
  }
  if (res.status === 204) return { data: undefined as T, meta: {} as M };
  const body = (await res.json().catch(() => null)) as
    | { success: true; data: T; meta?: M }
    | { success: false; error: { code: string; message: string; details?: Record<string, unknown> } }
    | null;
  if (body?.success) return { data: body.data, meta: (body.meta ?? {}) as M };
  if (body && !body.success) {
    if (res.status === 401 && path !== "/admin/auth/login" && typeof window !== "undefined") window.dispatchEvent(new CustomEvent("veriqa-admin:unauthorized"));
    throw new ApiError(res.status, body.error.code, body.error.message, body.error.details);
  }
  throw new ApiError(res.status, "UNEXPECTED_RESPONSE", "The server sent an unexpected response. Please try again.");
}
const get = <T,>(path: string, query?: Query) => call<T>(path, { query }).then((r) => r.data);
const list = <T,>(path: string, query?: Query) => call<T[], PageMeta>(path, { query });

export type AdminUser = { id: string; email: string; name: string };
export type UserRow = AdminUser & { avatarUrl: string | null; createdAt: string; emailVerifiedAt: string | null; lockedAt: string | null; isAdmin: boolean; workspaces: number; lastSignInAt: string | null };
export type UserDetail = UserRow & {
  lockedReason: string | null;
  locale: string | null;
  timezone: string | null;
  hasPassword: boolean;
  activeSessions: number;
  providers: string[];
  workspaces: { id: string; name: string; slug: string; plan: string; suspendedAt: string | null; role: string; joinedAt: string; members: number }[];
};
export type WorkspaceRow = { id: string; name: string; slug: string; plan: string; planCycle: string | null; planExpiresAt: string | null; createdAt: string; suspendedAt: string | null; ownerEmail: string | null; members: number; projects: number; testCases: number; aiCostMonthUsd: number };
export type ProjectRow = { id: string; key: string; name: string; workspaceId: string; workspaceName: string; archivedAt: string | null; createdAt: string; testCases: number; runs: number; bugs: number; lastRunAt: string | null };
export type OrderRow = { id: string; orderCode: string; plan: string; cycle: string; amountVnd: number; status: string; provider?: string; paidAt: string | null; createdAt: string; workspaceId?: string; workspaceName?: string; createdBy?: string };
export type WorkspaceDetail = Omit<WorkspaceRow, "members" | "projects" | "testCases" | "ownerEmail"> & {
  suspendedReason: string | null;
  ssoDomain: string | null;
  aiModel: string | null;
  runs: number;
  bugs: number;
  aiJobsMonth: number;
  members: { id: string; email: string; name: string; role: string; joinedAt: string; lockedAt: string | null }[];
  projects: ProjectRow[];
  orders: OrderRow[];
};
export type Overview = {
  totals: Record<string, number>;
  daily: { day: string; signUps: number; workspaces: number; runs: number; aiJobs: number; aiCostUsd: number }[];
};
export type AiJobRow = { id: string; kind: string; status: string; model: string | null; inputTokens: number | null; outputTokens: number | null; costUsd: number | null; error: string | null; createdAt: string; seconds: number | null; workspaceId: string | null; workspaceName: string | null; requestedBy: string | null };
export type AiGroup = { key: string; jobs: number; failed: number; costUsd: number; inputTokens: number; outputTokens: number; avgSeconds: number | null; p95Seconds: number | null };
export type AiStats = { byModel: AiGroup[]; byKind: AiGroup[]; byWorkspace: { workspaceId: string | null; workspaceName: string; jobs: number; costUsd: number }[] };
export type ActivityRow = { id: string; action: string; entityType: string; entityId: string | null; actorType: string; metadata: unknown; createdAt: string; workspaceId: string | null; workspaceName: string | null; actorEmail: string | null };
export type AdminActionRow = { id: string; action: string; targetType: string; targetId: string | null; targetLabel: string | null; details: Record<string, unknown>; createdAt: string; adminEmail: string | null };
export type Health = { status: string; checkedAt: string; uptimeS: number; version: string; checks: Record<string, { status: string; latencyMs?: number; delivery?: string }> };

export const adminApi = {
  login: (email: string, password: string) => call<{ user: AdminUser }>("/admin/auth/login", { body: { email, password } }).then((r) => r.data),
  logout: () => call<void>("/admin/auth/logout", { method: "POST" }),
  me: () => get<{ user: AdminUser }>("/admin/auth/me"),

  overview: (days: number) => get<Overview>("/admin/overview", { days }),
  health: () => get<Health>("/admin/health"),

  users: (q: Query) => list<UserRow>("/admin/users", q),
  user: (id: string) => get<UserDetail>(`/admin/users/${id}`),
  lock: (id: string, reason?: string) => call<UserDetail>(`/admin/users/${id}/lock`, { body: { reason } }).then((r) => r.data),
  unlock: (id: string) => call<UserDetail>(`/admin/users/${id}/unlock`, { method: "POST" }).then((r) => r.data),
  signOut: (id: string) => call<UserDetail>(`/admin/users/${id}/sign-out`, { method: "POST" }).then((r) => r.data),
  setAdmin: (id: string, isAdmin: boolean) => call<UserDetail>(`/admin/users/${id}/admin`, { method: "PUT", body: { isAdmin } }).then((r) => r.data),
  removeUser: (id: string) => call<void>(`/admin/users/${id}`, { method: "DELETE" }),
  impersonate: (id: string) => call<{ url: string; expiresAt: string }>(`/admin/users/${id}/impersonate`, { method: "POST" }).then((r) => r.data),

  workspaces: (q: Query) => list<WorkspaceRow>("/admin/workspaces", q),
  workspace: (id: string) => get<WorkspaceDetail>(`/admin/workspaces/${id}`),
  setPlan: (id: string, body: { plan: string; cycle?: string; expiresAt?: string }) => call<WorkspaceDetail>(`/admin/workspaces/${id}/plan`, { method: "PATCH", body }).then((r) => r.data),
  suspend: (id: string, reason?: string) => call<WorkspaceDetail>(`/admin/workspaces/${id}/suspend`, { body: { reason } }).then((r) => r.data),
  restore: (id: string) => call<WorkspaceDetail>(`/admin/workspaces/${id}/restore`, { method: "POST" }).then((r) => r.data),
  removeWorkspace: (id: string) => call<void>(`/admin/workspaces/${id}`, { method: "DELETE" }),

  projects: (q: Query) => list<ProjectRow>("/admin/projects", q),
  removeProject: (id: string) => call<void>(`/admin/projects/${id}`, { method: "DELETE" }),

  aiJobs: (q: Query) => list<AiJobRow>("/admin/ai/jobs", q),
  aiStats: (days: number) => get<AiStats>("/admin/ai/stats", { days }),
  orders: (q: Query) => list<OrderRow>("/admin/billing/orders", q),
  activity: (q: Query) => list<ActivityRow>("/admin/activity", q),
  actions: (q: Query) => list<AdminActionRow>("/admin/actions", q),
};
