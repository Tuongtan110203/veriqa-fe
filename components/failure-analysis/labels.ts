import { Ban, CheckCircle2, CircleDot, Clock3, type LucideIcon } from "lucide-react";
import type { FailureClassApi, FailureStatusApi } from "@/lib/api/failure-analysis.api";
import type { Environment, FailureClass, TestResult } from "@/lib/types";

/** English source texts: wrap them in t() where they are shown. */
export const CLASS_LABELS: Record<FailureClassApi, FailureClass> = {
  product_bug: "Product Bug",
  test_script_issue: "Test Script Issue",
  environment: "Environment",
  flaky_timing: "Flaky / Timing",
  test_data: "Test Data",
};
export const CLASS_KEYS = Object.keys(CLASS_LABELS) as FailureClassApi[];

/** Status is always an icon plus a label, never colour alone. */
export const STATUS: Record<FailureStatusApi, { label: string; icon: LucideIcon; cls: string }> = {
  new: { label: "New", icon: CircleDot, cls: "text-ai" },
  investigating: { label: "Investigating", icon: Clock3, cls: "text-flaky" },
  resolved: { label: "Resolved", icon: CheckCircle2, cls: "text-pass" },
  ignored: { label: "Ignored", icon: Ban, cls: "text-muted-foreground" },
};
export const STATUS_KEYS = Object.keys(STATUS) as FailureStatusApi[];

export const RESULT_LABELS: Record<string, TestResult> = {
  passed: "Passed",
  failed: "Failed",
  flaky: "Flaky",
  skipped: "Skipped",
  blocked: "Blocked",
  retest: "Retest",
  not_run: "Not run",
};

export const ENV_LABELS: Record<string, Environment> = {
  production: "Production",
  staging: "Staging",
  uat: "UAT",
  development: "Development",
};
