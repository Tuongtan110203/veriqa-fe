/** Labels and options for test runs (Executions screens). */
import type { ApiManualResult, ApiRun, ApiRunStatus } from "@/lib/api/executions.api";
import type { ApiTestResult } from "@/lib/api/test-management.api";
import { RESULT_LABEL } from "@/lib/test-cases/labels";
import type { RunStatus, TestResult } from "@/lib/types";
import { getTimeZone, t } from "@/lib/i18n";

export const RUN_STATUS_LABEL: Record<ApiRunStatus, RunStatus> = {
  queued: "Queued",
  running: "Running",
  passed: "Passed",
  failed: "Failed",
  cancelled: "Cancelled",
};

/** Manual results show "Untested" instead of "Not run". */
export const resultLabel = (r: ApiTestResult): TestResult => RESULT_LABEL[r];
/** Getters, so each read is in the current interface language. */
export const MANUAL_LABEL: Record<ApiManualResult, string> = {
  get passed() { return t("Passed"); },
  get failed() { return t("Failed"); },
  get blocked() { return t("Blocked"); },
  get skipped() { return t("Skipped"); },
  get retest() { return t("Retest"); },
  get not_run() { return t("Untested"); },
};
/** Order of the status buttons in the runner. Keyboard: 1–5 (and 0 = Untested). */
export const MARKS: ApiManualResult[] = ["passed", "failed", "blocked", "skipped", "retest"];

export const isOpen = (run: Pick<ApiRun, "status">) => run.status === "running" || run.status === "queued";

/** "1h 05m", "4m 12s", "38s" */
export function formatMs(ms: number | null | undefined) {
  if (!ms) return "—";
  const s = Math.round(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h) return `${h}h ${String(m).padStart(2, "0")}m`;
  if (m) return `${m}m ${String(s % 60).padStart(2, "0")}s`;
  return `${s}s`;
}

export function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

const CI_PROVIDER_LABELS: Record<string, string> = {
  github_actions: "GitHub Actions",
  gitlab_ci: "GitLab CI",
  jenkins: "Jenkins",
  junit: "JUnit XML",
};

export function formatCiSource(ciProvider?: string | null, trigger?: string | null) {
  if (ciProvider) return CI_PROVIDER_LABELS[ciProvider] ?? ciProvider;
  if (trigger === "api") return "Playwright CLI";
  return "CI";
}

const RAW_PW_ISO = /^Playwright Run (\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?)$/;

function formatNumericDateTime(iso: string | null | undefined) {
  if (!iso) return "—";
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: getTimeZone(),
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(iso));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}, ${get("hour")}:${get("minute")}`;
}

/** One title for every CI run: "Admin login #86 - 2026-12-29, 10:08". #86 is the run's number on the CI, once it is known. */
export function formatRunTitle(run: Pick<ApiRun, "kind" | "name" | "build"> & Partial<Pick<ApiRun, "startedAt" | "createdAt">>) {
  if (run.kind !== "automated") return run.name;
  const raw = RAW_PW_ISO.exec(run.name);
  // the reporter's default name already carries the number of the CI run
  const own = /^(.*\S)\s+#(\d+)$/.exec(run.name);
  const build = /^#?(\d+)$/.exec(run.build?.trim() ?? "")?.[1] ?? (own?.[1] === "Playwright Run" ? own[2] : undefined);
  const name = raw ? "Playwright Run" : own && own[2] === build ? own[1] : run.name;
  const at = run.startedAt ?? (raw ? `${raw[1]}Z` : run.createdAt);
  return `${name}${build ? ` #${build}` : ""}${at ? ` - ${formatNumericDateTime(at)}` : ""}`;
}
