/* BE module: notifications — the bell and the sidebar counts, under `/workspaces/:workspaceId/inbox`. */
import { api } from "./client";

export interface InboxItem {
  id: string;
  projectId: string | null;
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

export type NotificationEvent = "run_failed" | "assigned" | "test_activity" | "bug_activity" | "ai_finished" | "workspace" | "billing";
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
  get: (workspaceId: string, projectId?: string | null) =>
    api<Inbox>(projectId ? `${base(workspaceId)}?projectId=${encodeURIComponent(projectId)}` : base(workspaceId)),
  /** omit `ids` to mark everything (in scope) as read */
  read: (workspaceId: string, ids?: string[], projectId?: string | null) =>
    api<Inbox>(`${base(workspaceId)}/read`, {
      method: "POST",
      body: {
        ...(ids ? { ids } : {}),
        ...(projectId ? { projectId } : {}),
      },
    }),
  preferences: (workspaceId: string) => api<Preferences>(`${base(workspaceId)}/preferences`),
  savePreferences: (workspaceId: string, events: Preference[]) => api<Preferences>(`${base(workspaceId)}/preferences`, { method: "PUT", body: { events } }),
};
