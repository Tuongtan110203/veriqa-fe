/* BE module: bugs — bug tracking under `/projects/:projectId/bugs`. */
import { api, apiWithMeta, API_URL } from "./client";
import type { ApiAttachmentKind } from "./executions.api";
import type { PageMeta } from "./types";

export type BugStatus = "open" | "in_progress" | "resolved" | "closed" | "rejected";
export type BugSeverity = "critical" | "high" | "medium" | "low";
export type BugResolution = "fixed" | "duplicate" | "cannot_reproduce" | "wont_fix" | "not_a_bug";

export interface BugPerson {
  id: string;
  name: string;
  color: string | null;
}

export interface BugItem {
  id: string;
  projectId: string;
  number: number;
  code: string; // "BUG-3"
  title: string;
  severity: BugSeverity;
  priority: BugSeverity;
  status: BugStatus;
  resolution: BugResolution | null;
  foundInVersion: string;
  fixedInVersion: string;
  environment: string;
  /** the developer who fixes it */
  assignee: BugPerson | null;
  /** the tester who verifies the fix */
  qaAssignee: BugPerson | null;
  reporter: BugPerson | null;
  testCaseId: string | null;
  testCaseCode: string | null;
  runId: string | null;
  runNumber: number | null;
  resultId: string | null;
  failureClusterId: string | null;
  /** the Jira / Linear issue it was pushed to or imported from */
  externalProvider: "jira" | "linear" | null;
  externalIssueKey: string | null;
  externalIssueUrl: string | null;
  externalStatus: string | null;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BugAttachment {
  id: string;
  kind: ApiAttachmentKind;
  name: string;
  contentType: string;
  size: number;
  uploadedBy: BugPerson | null;
  createdAt: string;
}

export interface BugDetail extends BugItem {
  stepsToReproduce: string;
  expectedResult: string;
  actualResult: string;
  /** error log, stack trace and notes */
  description: string;
  attachments: BugAttachment[];
  /** externalAuthor: the writer's name for a comment copied from Jira (author is then null) */
  comments: { id: string; body: string; author: BugPerson | null; externalAuthor: string | null; createdAt: string }[];
}

/** What a report from a failed test, cluster or test case starts with. */
export interface BugDraft {
  title: string;
  description: string;
  environment: string;
  stepsToReproduce: string;
  expectedResult: string;
  actualResult: string;
  /** files of the failed test that will be copied to the bug */
  evidence: { name: string; kind: ApiAttachmentKind; size: number }[];
}

type Editable = Pick<
  BugDetail,
  | "title"
  | "description"
  | "stepsToReproduce"
  | "expectedResult"
  | "actualResult"
  | "severity"
  | "priority"
  | "environment"
  | "foundInVersion"
  | "fixedInVersion"
>;

export type CreateBugBody = Partial<Omit<Editable, "fixedInVersion">> & {
  assigneeId?: string | null;
  /** omitted = the reporter */
  qaAssigneeId?: string | null;
  testCaseId?: string;
  resultId?: string;
  clusterId?: string;
  /** a Visual Regression screenshot; reporting it also rejects it */
  snapshotId?: string;
  /** copy the failed test's files, or the screenshots (default true) */
  copyEvidence?: boolean;
};

export type UpdateBugBody = Partial<
  Editable & { status: BugStatus; resolution: BugResolution | null; assigneeId: string | null; qaAssigneeId: string | null }
>;

export type ListBugsQuery = {
  q?: string;
  status?: string;
  severity?: BugSeverity;
  /** a member id (developer), "me" (developer or QA) or "none" */
  assignee?: string;
  resultId?: string;
  clusterId?: string;
  snapshotId?: string;
  page?: number;
  pageSize?: number;
};

const base = (projectId: string) => `/projects/${projectId}/bugs`;

export interface JiraIssueItem {
  key: string;
  url: string;
  title: string;
  type: string;
  status: string;
  /** new | indeterminate | done */
  statusCategory: string;
  priority: string | null;
  assignee: string | null;
  updatedAt: string;
  /** the Veriqa bug already made from it */
  bug: { id: string; code: string } | null;
}

export interface JiraImportResult {
  created: number;
  updated: number;
  imported: { key: string; bugId: string; code: string; created: boolean; comments: number; files: number; filesSkipped: number }[];
  failed: { key: string; message: string }[];
}

/** Jira → bugs through the project's Jira connection (Settings → Jira & Linear). */
export const jiraImportApi = {
  issues: (projectId: string, query: { status?: "open" | "done" | "all"; type?: "bug" | "all"; q?: string; pageToken?: string }) =>
    api<{ projectKey: string; items: JiraIssueItem[]; nextPageToken: string | null }>(`/projects/${projectId}/jira/issues`, { query }),
  import: (projectId: string, keys: string[]) =>
    api<JiraImportResult>(`/projects/${projectId}/jira/import`, { method: "POST", body: { keys } }),
  sync: (projectId: string, bugId: string) =>
    api<JiraImportResult["imported"][number] & { bug: BugDetail }>(`${base(projectId)}/${bugId}/jira-sync`, { method: "POST" }),
};

export const bugsApi = {
  list: (projectId: string, query: ListBugsQuery = {}) => apiWithMeta<BugItem[], PageMeta>(base(projectId), { query }),
  draft: (projectId: string, source: { resultId?: string; clusterId?: string; testCaseId?: string; snapshotId?: string }) =>
    api<BugDraft>(`${base(projectId)}/draft`, { query: source }),
  get: (projectId: string, bugId: string) => api<BugDetail>(`${base(projectId)}/${bugId}`),
  create: (projectId: string, body: CreateBugBody) => api<BugDetail>(base(projectId), { method: "POST", body }),
  update: (projectId: string, bugId: string, body: UpdateBugBody) =>
    api<BugDetail>(`${base(projectId)}/${bugId}`, { method: "PATCH", body }),
  remove: (projectId: string, bugId: string) => api<void>(`${base(projectId)}/${bugId}`, { method: "DELETE" }),
  upload: (projectId: string, bugId: string, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return api<BugAttachment>(`${base(projectId)}/${bugId}/attachments`, { body: form });
  },
  fileUrl: (projectId: string, bugId: string, attachmentId: string) =>
    `${API_URL}${base(projectId)}/${bugId}/attachments/${attachmentId}`,
  removeAttachment: (projectId: string, bugId: string, attachmentId: string) =>
    api<void>(`${base(projectId)}/${bugId}/attachments/${attachmentId}`, { method: "DELETE" }),
  comment: (projectId: string, bugId: string, body: string) =>
    api<BugDetail>(`${base(projectId)}/${bugId}/comments`, { method: "POST", body: { body } }),
  removeComment: (projectId: string, bugId: string, commentId: string) =>
    api<void>(`${base(projectId)}/${bugId}/comments/${commentId}`, { method: "DELETE" }),
};
