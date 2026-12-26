import type { BugResolution, BugSeverity, BugStatus } from "@/lib/api/bugs.api";

export const STATUS_LABEL: Record<BugStatus, string> = {
  open: "Open",
  in_progress: "In progress",
  resolved: "Resolved",
  closed: "Closed",
  rejected: "Rejected",
};

export const SEVERITY_LABEL: Record<BugSeverity, string> = {
  critical: "Critical",
  high: "High",
  medium: "Medium",
  low: "Low",
};

export const STATUS_CLASS: Record<BugStatus, string> = {
  open: "border-transparent bg-run/10 text-run",
  in_progress: "border-transparent bg-flaky/10 text-flaky",
  resolved: "border-transparent bg-pass/10 text-pass",
  closed: "border-transparent bg-elevated text-muted-foreground",
  rejected: "border-transparent bg-elevated text-muted-foreground",
};

export const SEVERITY_CLASS: Record<BugSeverity, string> = {
  critical: "border-transparent bg-fail/10 text-fail",
  high: "border-border bg-surface text-fail",
  medium: "border-border bg-surface text-flaky",
  low: "border-border bg-surface text-muted-foreground",
};

export const BUG_STATUSES = Object.keys(STATUS_LABEL) as BugStatus[];
export const BUG_SEVERITIES = Object.keys(SEVERITY_LABEL) as BugSeverity[];

export const RESOLUTION_LABEL: Record<BugResolution, string> = {
  fixed: "Fixed",
  duplicate: "Duplicate",
  cannot_reproduce: "Cannot reproduce",
  wont_fix: "Won't fix",
  not_a_bug: "Not a bug",
};
export const BUG_RESOLUTIONS = Object.keys(RESOLUTION_LABEL) as BugResolution[];

/** statuses that end the work on a bug; only these carry a resolution */
export const DONE_STATUSES: BugStatus[] = ["resolved", "closed", "rejected"];

/** file types the API accepts as evidence */
export const EVIDENCE_ACCEPT = ".png,.jpg,.jpeg,.gif,.webp,.mp4,.webm,.mov,.pdf,.txt,.log,.csv,.md,.json,.har,.zip";
export const MAX_EVIDENCE_BYTES = 25 * 1024 * 1024;
