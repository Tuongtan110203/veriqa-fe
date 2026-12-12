export type Environment = "Production" | "Staging" | "UAT" | "Development";
export type Priority = "Critical" | "High" | "Medium" | "Low";
export type TestType = "Functional" | "Regression" | "Smoke" | "API" | "UI" | "E2E" | "Performance" | "Security";
export type TestResult = "Passed" | "Failed" | "Flaky" | "Skipped" | "Blocked" | "Retest" | "Not run";
export type CaseStatus = "Active" | "Draft" | "In Review" | "Deprecated";
export type RunStatus = "Passed" | "Failed" | "Running" | "Cancelled" | "Queued";
export type AnalysisStatus = "Analyzed" | "Analyzing" | "Pending" | "Failed";
export type ScriptStatus = "Approved" | "In Review" | "Draft" | "AI Generated";
export type FailureClass = "Product Bug" | "Test Script Issue" | "Environment" | "Flaky / Timing" | "Test Data";

export interface Member {
  id: string;
  name: string;
  initials: string;
  role: string;
  email: string;
  color: string;
}

export interface Project {
  id: string;
  key: string;
  name: string;
  description: string;
  environment: Environment;
  testCases: number;
  automated: number;
  passRate: number;
  passTrend: number[];
  lastExecution: string;
  lastStatus: RunStatus;
  owner: string;
  stack: string[];
  starred?: boolean;
  color: string;
}

export interface Requirement {
  id: string;
  title: string;
  projectId: string;
  fileName: string;
  format: "PDF" | "DOCX" | "TXT" | "MD" | "NOTION";
  /** Set when the requirement is synced from Notion via MCP */
  source?: { kind: "notion"; path: string; url: string; lastSynced: string; changed?: string };
  size: string;
  uploadedBy: string;
  uploadedAt: string;
  status: AnalysisStatus;
  progress?: number;
  module: string;
  summary: string;
  acceptanceCriteria: { id: string; text: string; covered: boolean }[];
  linkedCases: string[];
  coverage: number;
  risks?: string[];
  error?: string;
}

export interface TestStep {
  action: string;
  data?: string;
  expected: string;
}

export interface TestCase {
  id: string;
  title: string;
  projectId: string;
  module: string;
  priority: Priority;
  type: TestType;
  status: CaseStatus;
  lastResult: TestResult;
  automated: boolean;
  owner: string;
  updated: string;
  requirementId?: string;
  preconditions: string;
  steps: TestStep[];
  tags: string[];
  /** Set when imported from another test tool via MCP */
  external?: { source: string; key: string };
}

export interface ScriptFile {
  id: string;
  path: string;
  name: string;
  projectId: string;
  status: ScriptStatus;
  linkedCases: string[];
  author: string;
  updated: string;
  lines: number;
  lastRun: TestResult;
  code: string;
}

export interface TestRunResult {
  id: string;
  caseId: string;
  title: string;
  file: string;
  browser: string;
  status: TestResult;
  duration: number;
  retries: number;
  error?: string;
}

export interface Execution {
  id: string;
  name: string;
  projectId: string;
  status: RunStatus;
  passed: number;
  failed: number;
  skipped: number;
  flaky: number;
  duration: number;
  environment: Environment;
  triggeredBy: string;
  trigger: "Manual" | "CI" | "Schedule" | "API";
  branch: string;
  commit: string;
  startedAt: string;
  browsers: string[];
  progress?: number;
}

export interface FailureAnalysis {
  id: string;
  title: string;
  testCaseId: string;
  testTitle: string;
  projectId: string;
  executionId: string;
  classification: FailureClass;
  confidence: number;
  status: "New" | "Investigating" | "Resolved" | "Ignored";
  occurrences: number;
  firstSeen: string;
  lastSeen: string;
  affectedTests: number;
  errorMessage: string;
  stackTrace: string;
  evidence: { label: string; detail: string; source: string }[];
  hypotheses: { title: string; detail: string; confidence: number }[];
  steps: string[];
  fixes: { title: string; detail: string; code?: string; target: string }[];
  relatedRuns: { id: string; status: TestResult; when: string; env: Environment }[];
}

export interface Notification {
  id: string;
  title: string;
  body: string;
  time: string;
  kind: "fail" | "pass" | "ai" | "mention" | "info";
  unread: boolean;
  href: string;
}
