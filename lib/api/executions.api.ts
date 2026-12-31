/* BE module: executions — test runs (manual execution), their results, steps, evidence and comments under `/projects/:projectId/runs`. */
import { effectiveTimeZone } from "@/lib/i18n";
import { API_URL, api, apiWithMeta } from "./client";
import type { ApiEnvironment } from "./projects.api";
import type { ApiCaseFormat, ApiPriority, ApiTestResult } from "./test-management.api";
import type { PageMeta, UserRef } from "./types";

export type ApiRunStatus = "queued" | "running" | "passed" | "failed" | "cancelled";
export type ApiRunKind = "manual" | "automated";
export type ApiRunTrigger = "manual" | "ci" | "schedule" | "api";
/** Statuses a tester can set ("not_run" is shown as Untested). */
export type ApiManualResult = Exclude<ApiTestResult, "flaky">;
export type ApiAttachmentKind = "screenshot" | "trace" | "video" | "log" | "dom_snapshot" | "other";

/** A left-joined user comes back with null fields when there is none. */
export type MaybeUser = UserRef | { id: null; name: null; color: null } | null;
export const userOf = (u: MaybeUser): UserRef | null => (u && u.id ? (u as UserRef) : null);

/* ---------- Runs ---------- */

export interface ApiRun {
  id: string;
  projectId: string;
  /** Shown as #number */
  number: number;
  kind: ApiRunKind;
  name: string;
  description: string;
  /** Manual: running while open; passed / failed once completed. */
  status: ApiRunStatus;
  trigger: ApiRunTrigger;
  environment: ApiEnvironment;
  build: string | null;
  branch: string | null;
  commitSha: string | null;
  ciProvider: string | null;
  ciUrl: string | null;
  /** the Allure report the CI job published */
  reportUrl: string | null;
  browsers: string[];
  rerunOfId: string | null;
  runGroupId: string | null;
  createdBy: MaybeUser;
  total: number;
  passed: number;
  failed: number;
  skipped: number;
  flaky: number;
  blocked: number;
  retest: number;
  untested: number;
  /** results of tests in quarantine: in the total, but in none of the other numbers */
  quarantined: number;
  /** % of tests with a status other than Untested */
  progress: number | null;
  durationMs: number | null;
  /** failure clusters with a failure in this run (AI Failure Analysis); 0 = not analyzed yet */
  failureClusters?: number;
  startedAt: string | null;
  finishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RunListQuery {
  kind?: ApiRunKind;
  /** comma-separated */
  status?: string;
  environment?: ApiEnvironment;
  runGroupId?: string;
  q?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateRunInput {
  name: string;
  description?: string;
  environment: ApiEnvironment;
  build?: string | null;
  caseIds?: string[];
  suiteIds?: string[];
  /** Every live case with any of these tags. */
  tags?: string[];
  all?: boolean;
  assigneeId?: string | null;
  runGroupId?: string | null;
}

export type RunPatch = Partial<Pick<CreateRunInput, "name" | "description" | "environment" | "build" | "runGroupId">>;

export interface ApiRunGroup {
  id: string;
  projectId: string;
  parentId: string | null;
  /** The suite or folder it was made after; CI runs of its tests go into this group. */
  suiteId: string | null;
  kind: ApiRunKind;
  name: string;
  position: number;
  runCount: number;
  testCount: number;
  createdAt: string;
  updatedAt: string;
}

export const runGroupsApi = {
  list: (projectId: string, kind?: ApiRunKind) =>
    api<ApiRunGroup[]>(`/projects/${projectId}/run-groups`, { query: kind ? { kind } : undefined }),
  create: (projectId: string, body: { name: string; kind?: ApiRunKind; parentId?: string | null; position?: number }) =>
    api<ApiRunGroup>(`/projects/${projectId}/run-groups`, { body }),
  /** Groups after the ticked suites and folders; those that have one already are counted in `existing`. */
  fromSuites: (projectId: string, body: { kind: ApiRunKind; suiteIds: string[]; sortRuns?: boolean }) =>
    api<{ created: number; existing: number; sortedRuns: number }>(`/projects/${projectId}/run-groups/from-suites`, { body }),
  update: (projectId: string, groupId: string, patch: { name?: string; parentId?: string | null; position?: number }) =>
    api<ApiRunGroup>(`/projects/${projectId}/run-groups/${groupId}`, { method: "PATCH", body: patch }),
  remove: (projectId: string, groupId: string) =>
    api<{ deleted: boolean; id: string }>(`/projects/${projectId}/run-groups/${groupId}`, { method: "DELETE" }),
};

export interface ApiRunActivity {
  id: number;
  action: string;
  actor: { id: string; name: string } | null;
  target: string | null;
  note: string | null;
  changes: { field: string; from: string | null; to: string | null }[];
  createdAt: string;
}

export const runsApi = {
  activity: (projectId: string, runId: string) => api<ApiRunActivity[]>(`/projects/${projectId}/runs/${runId}/activity`),
  list: (projectId: string, query: RunListQuery = {}) =>
    apiWithMeta<ApiRun[], PageMeta>(`/projects/${projectId}/runs`, { query: { ...query } }),
  get: (projectId: string, runId: string) => api<ApiRun>(`/projects/${projectId}/runs/${runId}`),
  /** Errors: RUN_HAS_NO_CASES · RUN_TOO_MANY_CASES · ASSIGNEE_NOT_MEMBER */
  create: (projectId: string, body: CreateRunInput) => api<ApiRun>(`/projects/${projectId}/runs`, { body }),
  update: (projectId: string, runId: string, patch: RunPatch) =>
    api<ApiRun>(`/projects/${projectId}/runs/${runId}`, { method: "PATCH", body: patch }),
  complete: (projectId: string, runId: string) => api<ApiRun>(`/projects/${projectId}/runs/${runId}/complete`, { method: "POST" }),
  reopen: (projectId: string, runId: string) => api<ApiRun>(`/projects/${projectId}/runs/${runId}/reopen`, { method: "POST" }),
  /** Errors: NOTHING_TO_RERUN */
  rerun: (projectId: string, runId: string, body: { statuses?: ApiManualResult[]; name?: string } = {}) =>
    api<ApiRun>(`/projects/${projectId}/runs/${runId}/rerun`, { body }),
  /** Errors: NOT_YOUR_RUN */
  remove: (projectId: string, runId: string) => api<void>(`/projects/${projectId}/runs/${runId}`, { method: "DELETE" }),
  share: (projectId: string, runId: string) =>
    api<{ token: string; shareUrl: string }>(`/projects/${projectId}/runs/${runId}/share`, { method: "POST" }),
  /** JUnit XML files of any test tool → one automated run. Errors: JUNIT_INVALID · JUNIT_EMPTY · JUNIT_TOO_MANY_TESTS · JUNIT_TOO_LARGE */
  importJunit: (projectId: string, files: File[], fields: { name?: string; branch?: string; environment?: ApiEnvironment }) => {
    const form = new FormData();
    for (const [key, value] of Object.entries(fields)) if (value) form.append(key, value);
    for (const file of files) form.append("file", file);
    return api<{ run: Pick<ApiRun, "id">; tests: number; linkedToCases: number }>(`/projects/${projectId}/runs/import-junit`, { method: "POST", body: form });
  },
  /** Everything for the printable report (PDF via the browser). */
  report: (projectId: string, runId: string) => api<ApiRunReport>(`/projects/${projectId}/runs/${runId}/report`),
  /** Excel workbook (Summary, Results, Steps); dates in the browser's time zone. */
  downloadXlsx: async (projectId: string, runId: string) => {
    const tz = effectiveTimeZone();
    let res: Response;
    try {
      res = await fetch(`${API_URL}/projects/${projectId}/runs/${runId}/report/xlsx?tz=${encodeURIComponent(tz)}`, { credentials: "include" });
    } catch {
      throw new Error("Can't reach the Veriqa server.");
    }
    if (!res.ok) throw new Error(res.status === 404 ? "Run not found." : `Export failed (${res.status}).`);
    const name = /filename="([^"]+)"/.exec(res.headers.get("content-disposition") ?? "")?.[1] ?? "run-report.xlsx";
    const url = URL.createObjectURL(await res.blob());
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  },
  /** Drawer "Runs" tab: results of one case across runs, newest first. */
  caseHistory: (projectId: string, caseId: string) => api<ApiCaseRunEntry[]>(`/projects/${projectId}/test-cases/${caseId}/runs`),
};

export interface ApiCaseRunEntry {
  id: string;
  status: ApiTestResult;
  executedAt: string | null;
  executedBy: MaybeUser;
  durationMs: number;
  browser: string | null;
  actualResult: string;
  run: {
    id: string;
    number: number;
    name: string;
    kind: ApiRunKind;
    status: ApiRunStatus;
    environment: ApiEnvironment;
    build: string | null;
    createdAt: string;
  };
}

/* ---------- Results (one test in a run) ---------- */

export interface ApiRunResult {
  id: string;
  runId: string;
  testCaseId: string | null;
  position: number;
  /** "PAY-12" when the run was created */
  caseCode: string | null;
  title: string;
  suiteName: string | null;
  priority: ApiPriority | null;
  status: ApiTestResult;
  customStatus?: string | null;
  browser: string | null;
  filePath: string | null;
  /** its test case was in quarantine when it ran: not counted in the run */
  quarantined: boolean;
  assignee: MaybeUser;
  executedBy: MaybeUser;
  executedAt: string | null;
  durationMs: number;
  stepCount: number;
  commentCount: number;
  attachmentCount: number;
  updatedAt: string;
}

export interface ApiResultStep {
  id: string;
  position: number;
  action: string;
  data: string | null;
  expected: string;
  status: ApiTestResult;
  actual: string;
  updatedAt: string;
}

export interface ApiAttachment {
  id: string;
  stepId: string | null;
  kind: ApiAttachmentKind;
  name: string;
  contentType: string;
  size: number;
  uploadedBy: MaybeUser;
  createdAt: string;
}

export interface ApiComment {
  id: string;
  body: string;
  author: MaybeUser;
  createdAt: string;
  updatedAt: string;
}

export interface ApiRunResultDetail extends ApiRunResult {
  preconditions: string;
  format: ApiCaseFormat | null;
  body: string | null;
  actualResult: string;
  line: number | null;
  retries: number;
  errorMessage: string | null;
  stackTrace: string | null;
  stdout: string | null;
  steps: ApiResultStep[];
  attachments: ApiAttachment[];
  comments: ApiComment[];
}

export interface ResultPatch {
  status?: ApiManualResult;
  actualResult?: string;
  assigneeId?: string | null;
  durationMs?: number;
  customStatus?: string | null;
}

const base = (projectId: string, runId: string) => `/projects/${projectId}/runs/${runId}/results`;

export const runResultsApi = {
  /** assignee: member id, "me" or "none"; status: comma-separated */
  list: (projectId: string, runId: string, query: { status?: string; assignee?: string; q?: string; page?: number; pageSize?: number } = {}) =>
    api<ApiRunResult[]>(base(projectId, runId), { query }),
  listPage: (projectId: string, runId: string, query: { status?: string; quarantined?: boolean; assignee?: string; q?: string; page?: number; pageSize?: number } = {}) =>
    apiWithMeta<ApiRunResult[], PageMeta>(base(projectId, runId), { query }),
  get: (projectId: string, runId: string, resultId: string) =>
    api<ApiRunResultDetail>(`${base(projectId, runId)}/${resultId}`),
  /** Errors: RUN_CLOSED · ASSIGNEE_NOT_MEMBER */
  update: (projectId: string, runId: string, resultId: string, patch: ResultPatch) =>
    api<ApiRunResultDetail>(`${base(projectId, runId)}/${resultId}`, { method: "PATCH", body: patch }),
  bulk: (projectId: string, runId: string, body: { ids: string[]; status?: ApiManualResult; assigneeId?: string | null }) =>
    api<{ updated: number }>(`${base(projectId, runId)}/bulk`, { body }),
  /** Returns the whole test: a failed/blocked step (or all steps done) also sets the test status. */
  updateStep: (projectId: string, runId: string, resultId: string, stepId: string, patch: { status?: ApiManualResult; actual?: string }) =>
    api<ApiRunResultDetail>(`${base(projectId, runId)}/${resultId}/steps/${stepId}`, { method: "PATCH", body: patch }),

  /** Errors: UNSUPPORTED_FILE · TOO_MANY_ATTACHMENTS · PAYLOAD_TOO_LARGE (> 25 MB) · RUN_CLOSED */
  upload: (projectId: string, runId: string, resultId: string, file: File, stepId?: string) => {
    const form = new FormData();
    form.append("file", file);
    if (stepId) form.append("stepId", stepId);
    return api<ApiAttachment>(`${base(projectId, runId)}/${resultId}/attachments`, { body: form });
  },
  /** URL for <img src> / links — the browser sends the session cookie. */
  fileUrl: (projectId: string, runId: string, resultId: string, attachmentId: string) =>
    `${API_URL}${base(projectId, runId)}/${resultId}/attachments/${attachmentId}`,
  removeAttachment: (projectId: string, runId: string, resultId: string, attachmentId: string) =>
    api<void>(`${base(projectId, runId)}/${resultId}/attachments/${attachmentId}`, { method: "DELETE" }),

  addComment: (projectId: string, runId: string, resultId: string, body: string) =>
    api<ApiComment>(`${base(projectId, runId)}/${resultId}/comments`, { body: { body } }),
  editComment: (projectId: string, runId: string, resultId: string, commentId: string, body: string) =>
    api<ApiComment>(`${base(projectId, runId)}/${resultId}/comments/${commentId}`, { method: "PATCH", body: { body } }),
  removeComment: (projectId: string, runId: string, resultId: string, commentId: string) =>
    api<void>(`${base(projectId, runId)}/${resultId}/comments/${commentId}`, { method: "DELETE" }),
};

/* ---------- Report ---------- */

export interface ApiRunReport {
  project: { key: string; name: string } | null;
  run: ApiRun;
  summary: { executed: number; passRate: number | null };
  results: {
    id: string;
    position: number;
    caseCode: string | null;
    title: string;
    suiteName: string | null;
    priority: ApiPriority | null;
    status: ApiTestResult;
    preconditions: string;
    format: ApiCaseFormat | null;
    body: string | null;
    actualResult: string;
    durationMs: number;
    assignee: string | null;
    executedBy: string | null;
    executedAt: string | null;
    steps: { position: number; action: string; data: string | null; expected: string; status: ApiTestResult; actual: string }[];
    comments: { author: string | null; body: string; createdAt: string }[];
    attachments: { id: string; stepId: string | null; name: string; kind: ApiAttachmentKind; contentType: string; size: number }[];
  }[];
}

/* ---------- GitHub Actions CI connection ---------- */

export interface ApiCiConnection {
  id: string;
  projectId: string;
  provider: string;
  repoOwner: string;
  repoName: string;
  workflowId: string;
  defaultBranch: string;
  tokenLast4: string | null;
  connectedBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ApiWorkspaceGithubStatus {
  connected: boolean;
  oauthEnabled: boolean;
  apiUrl?: string;
  connection: {
    id: string;
    workspaceId: string;
    githubLogin: string;
    avatarUrl: string | null;
    tokenLast4: string;
    connectedBy: string | null;
    createdAt: string;
    updatedAt: string;
  } | null;
}

export interface ApiGithubRepo {
  id: number;
  name: string;
  fullName: string;
  owner: string;
  defaultBranch: string;
  private: boolean;
}

export interface ApiGithubBranch {
  name: string;
}

export interface ApiGithubWorkflow {
  id: number;
  name: string;
  path: string;
  state: string;
}

export interface ApiGithubWorkflowRun {
  id: number;
  runNumber: number;
  name: string;
  status: string;
  conclusion: string | null;
  branch: string;
  commitSha: string;
  url: string;
  createdAt: string;
  updatedAt: string;
}

export const workspaceGithubApi = {
  get: (workspaceId: string) =>
    api<ApiWorkspaceGithubStatus>(`/workspaces/${workspaceId}/github`),
  connectToken: (workspaceId: string, token: string) =>
    api<ApiWorkspaceGithubStatus>(`/workspaces/${workspaceId}/github/token`, {
      body: { token },
    }),
  disconnect: (workspaceId: string) =>
    api<void>(`/workspaces/${workspaceId}/github`, { method: "DELETE" }),
  oauthStart: (workspaceId: string, returnTo?: string) =>
    api<{ url: string }>(`/workspaces/${workspaceId}/github/oauth/start`, {
      query: returnTo ? { returnTo } : undefined,
    }),
  repos: (workspaceId: string) =>
    api<ApiGithubRepo[]>(`/workspaces/${workspaceId}/github/repos`),
  repoWorkflows: (workspaceId: string, owner: string, repo: string) =>
    api<ApiGithubWorkflow[]>(
      `/workspaces/${workspaceId}/github/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/workflows`,
    ),
  repoBranches: (workspaceId: string, owner: string, repo: string) =>
    api<ApiGithubBranch[]>(
      `/workspaces/${workspaceId}/github/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/branches`,
    ),
};

/** Details of the WORKFLOW_EXISTS error: what the workflow lacks, as lines to add by hand. */
export type ApiWorkflowExists = {
  path: string;
  missing: { part: "inputs" | "command" | "secrets"; code: string }[];
};

export interface ApiCiTag {
  name: string;
  /** automated test cases with it; null = only known from an earlier run */
  tests: number | null;
}

export const ciConnectionApi = {
  get: (projectId: string) =>
    api<ApiCiConnection | null>(`/projects/${projectId}/ci-connection`),
  upsert: (
    projectId: string,
    body: {
      repoOwner: string;
      repoName: string;
      workflowId?: string;
      defaultBranch?: string;
      githubToken?: string;
    },
  ) =>
    api<{ connection: ApiCiConnection; workflows: ApiGithubWorkflow[] }>(
      `/projects/${projectId}/ci-connection`,
      { method: "PUT", body },
    ),
  remove: (projectId: string) =>
    api<void>(`/projects/${projectId}/ci-connection`, { method: "DELETE" }),
  workflows: (projectId: string) =>
    api<ApiGithubWorkflow[]>(`/projects/${projectId}/ci-connection/workflows`),
  runs: (projectId: string) =>
    api<ApiGithubWorkflowRun[]>(`/projects/${projectId}/ci-connection/runs`),
  /** With suites or tags: only their automated tests (sub-suites included); `tests` and `manual` then say how many run and how many cannot. */
  /** Branches of the connected repository, the default one first. */
  branches: (projectId: string) =>
    api<ApiGithubBranch[]>(`/projects/${projectId}/ci-connection/branches`),
  /** Tags to choose from, for `codeTag` and schedules. */
  tags: (projectId: string) => api<ApiCiTag[]>(`/projects/${projectId}/ci-connection/tags`),
  /** testCaseIds: at most 200. codeTag: the tests with this tag in the code or on their test case; not together with suites, test cases or tags. */
  trigger: (projectId: string, body: { branch?: string; suiteIds?: string[]; testCaseIds?: string[]; tags?: string[]; codeTag?: string } = {}) =>
    api<{ triggered: boolean; branch: string; workflowId: string; actionsUrl: string; runId: string; tests?: number; manual?: number }>(
      `/projects/${projectId}/ci-connection/trigger`,
      { method: "POST", body },
    ),
  /** Refused with WORKFLOW_EXISTS (details: ApiWorkflowExists) when the repository already has the file. */
  setupWorkflow: (projectId: string) =>
    api<{ number: number; url: string; branch: string; path: string }>(
      `/projects/${projectId}/ci-connection/setup-workflow`,
      { method: "POST" },
    ),
};
