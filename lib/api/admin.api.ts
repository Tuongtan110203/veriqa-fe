/**
 * The admin site's API client. Calls go to /admin-api on the admin site's own domain (Next rewrites them to the
 * API), so the admin cookie `veriqa_admin_session` is first-party. Same envelope and ApiError as the product.
 */
import { ApiError } from "@/lib/api/client";

type Query = Record<string, string | number | boolean | undefined | null>;
type Init = { method?: string; body?: unknown; query?: Query };
export type PageMeta = { page: number; pageSize: number; total: number; /** more lines than total (the count stopped) */ more?: boolean };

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
    if (res.status === 401 && !path.startsWith("/admin/auth/") && typeof window !== "undefined") window.dispatchEvent(new CustomEvent("veriqa-admin:unauthorized"));
    throw new ApiError(res.status, body.error.code, body.error.message, body.error.details);
  }
  throw new ApiError(res.status, "UNEXPECTED_RESPONSE", "The server sent an unexpected response. Please try again.");
}
const get = <T,>(path: string, query?: Query) => call<T>(path, { query }).then((r) => r.data);
const list = <T,>(path: string, query?: Query) => call<T[], PageMeta>(path, { query });

export type AdminUser = { id: string; email: string; name: string };
export type MfaChallenge = { mfa: "setup"; ticket: string; secret: string; otpauthUrl: string } | { mfa: "verify"; ticket: string };
export type UserRow = AdminUser & { avatarUrl: string | null; createdAt: string; emailVerifiedAt: string | null; lockedAt: string | null; isAdmin: boolean; workspaces: number; lastSignInAt: string | null; /** last signed-in request; online = within 5 minutes */ lastSeenAt: string | null };
export type UserDetail = UserRow & {
  lockedReason: string | null;
  mfaEnabledAt: string | null;
  recoveryCodesLeft: number;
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
  activeProjects: number;
  testCases: number;
  editors: number;
  /** keys set by an admin: a number, or null = unlimited */
  limitOverrides: Partial<Record<LimitKey, number | null>>;
  planLimits: Limits;
  limits: Limits;
  members: { id: string; email: string; name: string; role: string; joinedAt: string; lockedAt: string | null }[];
  projects: ProjectRow[];
  orders: OrderRow[];
};
export type LimitKey = "editors" | "projects" | "testCases" | "aiTurnsPerMonth" | "storageBytes";
export type Limits = Record<LimitKey, number | null> & { aiTurnsPerEditor: boolean; retentionDays: number | null };
export type KeyValue = { key: string; value: number };

export type OpsSettings = {
  digest: { enabled: boolean; hour: number };
  alerts: {
    payment: boolean;
    unmatchedPayment: boolean;
    aiCost: { enabled: boolean; usdPerDay: number };
    errors: { enabled: boolean; perTenMinutes: number };
    signIns: { enabled: boolean; failedPerIp: number };
  };
};
export type AlertRow = { id: string; kind: string; title: string; body: string; details: Record<string, unknown>; createdAt: string };
export type DigestItem = { label: string; value: string; flag?: boolean };
export type Digest = { date: string; headline: string; sections: { title: string; items: DigestItem[] }[]; notes: string[] };
export type SystemEventKind = "http" | "mail" | "webhook" | "job";
export type SystemEventRow = { id: string; kind: SystemEventKind; message: string; details: Record<string, unknown>; createdAt: string };
export type SystemEventSummary = {
  totals: { kind: SystemEventKind; day: number; week: number }[];
  daily: { date: string; kind: SystemEventKind; n: number }[];
  top: { kind: SystemEventKind; message: string; n: number; last: string }[];
};
export type CouponRow = {
  id: string;
  code: string;
  percentOff: number | null;
  amountOffVnd: number | null;
  plans: string[] | null;
  cycles: string[] | null;
  maxRedemptions: number | null;
  redemptions: number;
  expiresAt: string | null;
  active: boolean;
  note: string;
  createdAt: string;
  createdBy: string | null;
  revenueVnd: number;
  discountVnd: number;
};
export type NewCoupon = { code: string; percentOff?: number; amountOffVnd?: number; plans?: string[]; cycles?: string[]; maxRedemptions?: number; expiresAt?: string; note?: string };
export type AnnouncementTone = "info" | "warning" | "success";
export type AnnouncementRow = {
  id: string;
  title: string;
  body: string;
  tone: AnnouncementTone;
  linkUrl: string | null;
  linkLabel: string | null;
  workspaceId: string | null;
  workspaceName: string | null;
  startsAt: string;
  endsAt: string | null;
  createdAt: string;
  createdBy: string | null;
};
export type NewAnnouncement = { title: string; body?: string; tone?: AnnouncementTone; linkUrl?: string; linkLabel?: string; workspaceId?: string; startsAt?: string; endsAt?: string };
export type OverviewDay = {
  day: string;
  signUps: number;
  workspaces: number;
  projects: number;
  activeUsers: number;
  runs: number;
  manualRuns: number;
  ciRuns: number;
  passed: number;
  failed: number;
  testCases: number;
  bugs: number;
  pullRequests: number;
  aiJobs: number;
  aiFailed: number;
  aiCostUsd: number;
  revenueVnd: number;
};
export type Overview = {
  totals: Record<string, number>;
  /** what needs an admin now */
  attention: { supportWaiting: number; supportReplied: number; ordersPending: number; serverErrors24h: number; otherErrors24h: number; plansEnding7d: number; trials: number };
  daily: OverviewDay[];
  breakdowns: {
    plans: KeyValue[];
    runStatus: KeyValue[];
    runKind: KeyValue[];
    bugSeverity: KeyValue[];
    bugStatus: KeyValue[];
    aiByModel: KeyValue[];
    aiByKind: KeyValue[];
    accounts: KeyValue[];
    automation: KeyValue[];
    topWorkspaces: { id: string; name: string; plan: string; runs: number; members: number; aiCostUsd: number }[];
  };
};
export type AiJobRow = { id: string; kind: string; status: string; model: string | null; inputTokens: number | null; outputTokens: number | null; costUsd: number | null; error: string | null; createdAt: string; seconds: number | null; workspaceId: string | null; workspaceName: string | null; requestedBy: string | null };
export type AiGroup = { key: string; jobs: number; failed: number; costUsd: number; inputTokens: number; outputTokens: number; avgSeconds: number | null; p95Seconds: number | null };
export type AiStats = { byModel: AiGroup[]; byKind: AiGroup[]; byWorkspace: { workspaceId: string | null; workspaceName: string; jobs: number; costUsd: number }[] };
export type ActivityMeta = {
  method?: string;
  path?: string;
  route?: string;
  status?: number;
  error?: string;
  label?: string | null;
  ip?: string | null;
  userAgent?: string | null;
  body?: unknown;
  file?: { name?: string; size?: number; type?: string };
  impersonatedBy?: string;
  apiToken?: string;
  parent?: { param: string; id: string };
  [k: string]: unknown;
};
export type ActivityRow = {
  id: string;
  action: string | null;
  entityType: string | null;
  entityId: string | null;
  actorType: string;
  metadata: ActivityMeta | null;
  createdAt: string;
  workspaceId: string | null;
  workspaceName: string | null;
  actorUserId: string | null;
  actorEmail: string | null;
  actorName: string | null;
};
export type AdminActionRow = { id: string; action: string; targetType: string; targetId: string | null; targetLabel: string | null; details: Record<string, unknown>; createdAt: string; adminEmail: string | null };
export type Retention = { days: number; lastRunAt: string | null; deletedLines: number; deletedSessions: number };
export type Health = {
  retention?: Retention; status: string; checkedAt: string; uptimeS: number; version: string; checks: Record<string, { status: string; latencyMs?: number; delivery?: string }> };

export type SupportStatus = "waiting" | "active" | "resolved";
export type SupportReason = "ai_unanswered" | "asked_for_human" | "ai_failed";
export type SupportRow = {
  id: string;
  title: string | null;
  status: SupportStatus;
  reason: SupportReason | null;
  question: string | null;
  requestedAt: string | null;
  updatedAt: string | null;
  workspaceId: string;
  workspaceName: string;
  userId: string;
  userName: string;
  userEmail: string;
  adminName: string | null;
  messages: number;
  lastMessage: string | null;
  lastRole: "user" | "assistant" | "agent" | null;
};
export type SupportMessage = { id: string; role: "user" | "assistant" | "agent"; content: string; createdAt: string; feedback: number | null; authorName: string | null };
export type SupportDetail = Omit<SupportRow, "messages" | "lastMessage" | "lastRole"> & { createdAt: string; workspacePlan: string; adminId: string | null; messages: SupportMessage[] };
export type KnowledgeRow = { id: string; question: string; answer: string; createdAt: string; indexed: boolean; conversationId: string | null; createdBy: string | null };

export const adminApi = {
  support: (q: Query) => list<SupportRow>("/admin/support", q),
  supportCounts: () => get<{ waiting: number; active: number; replied: number }>("/admin/support/counts"),
  supportDetail: (id: string) => get<SupportDetail>(`/admin/support/${id}`),
  supportReply: (id: string, body: { message: string; teach?: boolean; question?: string }) => call<SupportDetail>(`/admin/support/${id}/reply`, { body }).then((r) => r.data),
  supportResolve: (id: string) => call<SupportDetail>(`/admin/support/${id}/resolve`, { method: "POST" }).then((r) => r.data),
  knowledge: (q: Query) => list<KnowledgeRow>("/admin/knowledge", q),
  teach: (body: { question: string; answer: string }) => call<{ id: string }>("/admin/knowledge", { body }).then((r) => r.data),
  forget: (id: string) => call<void>(`/admin/knowledge/${id}`, { method: "DELETE" }),
  setMemberRole: (id: string, userId: string, role: string) => call<WorkspaceDetail>(`/admin/workspaces/${id}/members/${userId}`, { method: "PATCH", body: { role } }).then((r) => r.data),
  removeMember: (id: string, userId: string) => call<WorkspaceDetail>(`/admin/workspaces/${id}/members/${userId}`, { method: "DELETE" }).then((r) => r.data),
  markPaid: (id: string) => call<OrderRow>(`/admin/billing/orders/${id}/mark-paid`, { method: "POST" }).then((r) => r.data),
  cancelOrder: (id: string) => call<OrderRow>(`/admin/billing/orders/${id}/cancel`, { method: "POST" }).then((r) => r.data),
  refundOrder: (id: string, downgrade: boolean) => call<OrderRow>(`/admin/billing/orders/${id}/refund`, { body: { downgrade } }).then((r) => r.data),
  prune: () => call<Retention>("/admin/health/prune", { method: "POST" }).then((r) => r.data),

  /** Step 1: the password. "setup" = add this key to an authenticator app first; "verify" = ask for a code. */
  login: (email: string, password: string) => call<MfaChallenge>("/admin/auth/login", { body: { email, password } }).then((r) => r.data),
  /** Step 2: a 6-digit code or a recovery code; sets the admin cookie. recoveryCodes only right after setup. */
  verifyMfa: (ticket: string, code: string) => call<{ user: AdminUser; recoveryCodes: string[] | null }>("/admin/auth/mfa", { body: { ticket, code } }).then((r) => r.data),
  resetMfa: (id: string) => call<UserDetail>(`/admin/users/${id}/reset-mfa`, { method: "POST" }).then((r) => r.data),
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

  ops: () => get<{ settings: OpsSettings; recent: AlertRow[] }>("/admin/ops"),
  saveOps: (settings: OpsSettings) => call<OpsSettings>("/admin/ops/settings", { method: "PUT", body: settings }).then((r) => r.data),
  digest: () => get<Digest & { numbers: Record<string, unknown> }>("/admin/ops/digest"),
  sendDigest: (everyone: boolean) => call<{ sent: number }>("/admin/ops/digest/send", { body: { everyone } }).then((r) => r.data),
  runChecks: () => call<AlertRow[]>("/admin/ops/checks", { method: "POST" }).then((r) => r.data),

  errors: (q: Query) => list<SystemEventRow>("/admin/errors", q),
  errorSummary: () => get<SystemEventSummary>("/admin/errors/summary"),

  coupons: (q: Query) => list<CouponRow>("/admin/coupons", q),
  createCoupon: (body: NewCoupon) => call<CouponRow>("/admin/coupons", { body }).then((r) => r.data),
  setCouponActive: (id: string, active: boolean) => call<CouponRow>(`/admin/coupons/${id}`, { method: "PATCH", body: { active } }).then((r) => r.data),

  announcements: (q: Query) => list<AnnouncementRow>("/admin/announcements", q),
  createAnnouncement: (body: NewAnnouncement) => call<AnnouncementRow>("/admin/announcements", { body }).then((r) => r.data),
  endAnnouncement: (id: string) => call<AnnouncementRow>(`/admin/announcements/${id}/end`, { method: "POST" }).then((r) => r.data),
  removeAnnouncement: (id: string) => call<void>(`/admin/announcements/${id}`, { method: "DELETE" }),

  setLimits: (id: string, limits: Partial<Record<LimitKey, number | null>>) => call<WorkspaceDetail>(`/admin/workspaces/${id}/limits`, { method: "PUT", body: limits }).then((r) => r.data),
};
