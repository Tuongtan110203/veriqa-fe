/* BE module: pr-impact — pull requests and what they may break, under `/projects/:projectId/pull-requests`. */
import { api } from "./client";

export type RiskLevel = "low" | "medium" | "high";

export interface PrListItem {
  id: string;
  /** owner/name of the repository it was read from */
  repo: string;
  number: number;
  title: string;
  branch: string;
  baseBranch: string;
  author: string;
  url: string;
  state: "open" | "closed" | "merged";
  /** not ready for review: Auto-analyze waits until it is */
  draft: boolean;
  /** an analysis is running (Auto-analyze, or one started from the page) */
  analyzing: boolean;
  additions: number;
  deletions: number;
  openedByVeriqa: boolean;
  updatedAt: string;
  analysis: { riskScore: number; riskLevel: RiskLevel; selectedTests: number; totalTests: number; outdated: boolean; /** names of the services it changes */ services: string[] } | null;
  /** pull requests of other repositories made together with this one */
  changeSet: { id: string; size: number } | null;
}

export type PrList =
  | { connected: false; items: [] }
  | {
      connected: true;
      /** every repository read: one per service, or the tests repository */
      repos: string[];
      items: PrListItem[];
      /** only after a sync: repositories GitHub refused while the others synced */
      failed?: { repo: string; message: string }[];
    };

/** A service the pull request changes, or one that depends on a changed one (from the declared graph). */
export interface ServiceImpact {
  id: string;
  name: string;
  role: "changed" | "dependent";
  depth: number;
  /** names from this service to the changed one: ["checkout", "order", "payment"] */
  via: string[];
  kind: "calls" | "library" | "contract" | "event" | null;
  files: number;
  /** tests of this service the analysis added */
  tests: number;
  /** changed repositories: the contract files the pull request changes */
  contract?: string[];
  /** a direct dependent of a changed contract with no pull request alongside */
  missing?: boolean;
}

export interface ChangeSetMember {
  id: string;
  repo: string;
  number: number;
  title: string;
  branch: string;
  state: "open" | "closed" | "merged";
  url: string;
  analysis: { riskScore: number; riskLevel: RiskLevel; outdated: boolean } | null;
}

export interface PrChangeSet {
  id: string;
  /** how the pull requests were tied together */
  by: "branch" | "ticket" | "hand";
  key: string;
  /** the other pull requests of the change set */
  members: ChangeSetMember[];
  /** what the AI saw comparing them */
  ai: { verdict: "consistent" | "mismatch" | "unrelated"; note: string } | null;
}

export interface PrWarning {
  kind: "missing_pull_request" | "half_merged" | "mismatch" | "unrelated" | string;
  message: string;
}

export interface ImpactedTest {
  testCaseId: string;
  code: string;
  title: string;
  automated: boolean;
  /** a script written in Veriqa covers it, so CI can run it */
  hasScript: boolean;
  lastResult: string;
  area: string;
  kind: "direct" | "indirect";
  reason: string;
}

export interface PrChange {
  id: string;
  title: string;
  kind: "new_feature" | "behavior_change" | "bug_fix" | "security" | "config" | string;
  description: string;
  files: string[];
  /** existing tests that check this change */
  /** existing tests that check it; deleted ones are left out */
    covered: { code: string; reason: string; testCaseId: string; title: string }[];
}

export interface ProposedTest {
  id: string;
  changeId: string;
  changeTitle: string;
  title: string;
  preconditions: string;
  steps: { action: string; expected: string }[];
  priority: "critical" | "high" | "medium" | "low";
  type: string;
  status: "proposed" | "accepted";
  /** the test case it became, once accepted */
  testCaseId: string | null;
}

export interface PrAnalysis {
  /** done = the AI read the change; otherwise the tests are a rough match by words */
  aiStatus: "done" | "skipped" | "failed" | null;
  aiNote: string | null;
  changes: PrChange[];
  proposed: ProposedTest[];
  riskScore: number;
  riskLevel: RiskLevel;
  factors: { label: string; weight: number }[];
  areas: { id: string; label: string; tests: number }[];
  selectedTests: number;
  totalTests: number;
  smartDurationMs: number | null;
  fullDurationMs: number | null;
  summary: string | null;
  /** services changed, and the ones that depend on them; empty when the project lists no services */
  services: ServiceImpact[];
  commentPosted: boolean;
  /** the pull request has new commits since */
  outdated: boolean;
  analyzedAt: string;
  files: { path: string; additions: number; deletions: number; areas: string[]; covered: boolean; kind: "source" | "test" | "config" | "docs" }[];
  tests: ImpactedTest[];
}

export interface PrDetail {
  id: string;
  repo: string;
  changeSet: PrChangeSet | null;
  /** what to watch across repositories */
  warnings: PrWarning[];
  number: number;
  title: string;
  branch: string;
  baseBranch: string;
  author: string;
  url: string;
  state: "open" | "closed" | "merged";
  draft: boolean;
  analyzing: boolean;
  /** why the last analysis failed; null once one succeeds or a new one starts */
  analyzeError: string | null;
  additions: number;
  deletions: number;
  analysis: PrAnalysis | null;
}

export interface PrRun {
  triggered: boolean;
  /** false: the pull request is not in the tests repository, so the tests ran on the tests repository's default branch */
  onPullBranch: boolean;
  scripts: number;
  testsWithoutScript: number;
  runId: string;
  actionsUrl: string;
}

const base = (projectId: string) => `/projects/${projectId}/pull-requests`;

export interface PrWebhook {
  enabled: boolean;
  url: string;
  lastEventAt: string | null;
}

export interface PrSettings {
  /** true: "veriqa/impact" stays pending while proposed tests or cross-repository warnings are left, so a required check holds the merge */
  blockMerge: boolean;
}

export const pullRequestsApi = {
  settings: (projectId: string) => api<PrSettings>(`${base(projectId)}/settings`),
  updateSettings: (projectId: string, body: PrSettings) => api<PrSettings>(`${base(projectId)}/settings`, { method: "PATCH", body }),
  webhook: (projectId: string) => api<PrWebhook>(`${base(projectId)}/webhook`),
  /** the secret is returned only here */
  enableWebhook: (projectId: string) => api<PrWebhook & { secret: string }>(`${base(projectId)}/webhook`, { method: "POST" }),
  disableWebhook: (projectId: string) => api<void>(`${base(projectId)}/webhook`, { method: "DELETE" }),
  list: (projectId: string, state: "open" | "all" = "open") => api<PrList>(base(projectId), { query: { state } }),
  sync: (projectId: string) => api<PrList>(`${base(projectId)}/sync`, { method: "POST" }),
  get: (projectId: string, id: string) => api<PrDetail>(`${base(projectId)}/${id}`),
  /** starts the analysis and answers at once with analyzing: true (the AI may take minutes) */
  analyze: (projectId: string, id: string) => api<PrDetail>(`${base(projectId)}/${id}/analyze?background=true`, { method: "POST" }),
  /** a proposed test becomes a draft test case tagged "new" */
  acceptProposed: (projectId: string, id: string, proposedId: string) => api<PrDetail>(`${base(projectId)}/${id}/proposed/${proposedId}/accept`, { method: "POST" }),
  acceptAllProposed: (projectId: string, id: string) => api<PrDetail>(`${base(projectId)}/${id}/proposed/accept-all`, { method: "POST" }),
  rejectProposed: (projectId: string, id: string, proposedId: string) => api<PrDetail>(`${base(projectId)}/${id}/proposed/${proposedId}/reject`, { method: "POST" }),
  run: (projectId: string, id: string) => api<PrRun>(`${base(projectId)}/${id}/run`, { method: "POST" }),
  status: (projectId: string, id: string) => api<{ state: "pending" | "success"; description: string }>(`${base(projectId)}/${id}/status`, { method: "POST" }),
  comment: (projectId: string, id: string) => api<PrDetail>(`${base(projectId)}/${id}/comment`, { method: "POST" }),
  /** group with a pull request of another repository */
  joinChangeSet: (projectId: string, id: string, pullRequestId: string) =>
    api<PrDetail>(`${base(projectId)}/${id}/change-set`, { method: "POST", body: { pullRequestId } }),
  /** leave the change set; it is not grouped again by itself */
  leaveChangeSet: (projectId: string, id: string) => api<PrDetail>(`${base(projectId)}/${id}/change-set`, { method: "DELETE" }),
};
