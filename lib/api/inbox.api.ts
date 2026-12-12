/* BE module: notifications — the bell and the sidebar counts, under `/workspaces/:workspaceId/inbox`. */
import { api } from "./client";

export interface InboxItem {
  id: string;
  kind: "fail" | "pass" | "ai" | "mention" | "info";
  /** a fixed English phrase: pass it through t() */
  title: string;
  body: string;
  href: string | null;
  readAt: string | null;
  createdAt: string;
}

export interface Inbox {
  unread: number;
  badges: { runningRuns: number; newFailures: number };
  items: InboxItem[];
}

export type NotificationEvent = "run_failed" | "assigned" | "bug_activity" | "ai_finished" | "workspace";
export interface Preference {
  event: NotificationEvent;
  app: boolean;
  email: boolean;
}
export interface Preferences {
  /** false = the server has no mail set up */
  emailDelivers: boolean;
  events: Preference[];
}

const base = (workspaceId: string) => `/workspaces/${workspaceId}/inbox`;

export const inboxApi = {
  get: (workspaceId: string) => api<Inbox>(base(workspaceId)),
  /** omit `ids` to mark everything as read */
  read: (workspaceId: string, ids?: string[]) => api<Inbox>(`${base(workspaceId)}/read`, { method: "POST", body: ids ? { ids } : {} }),
  preferences: (workspaceId: string) => api<Preferences>(`${base(workspaceId)}/preferences`),
  savePreferences: (workspaceId: string, events: Preference[]) => api<Preferences>(`${base(workspaceId)}/preferences`, { method: "PUT", body: { events } }),
};
