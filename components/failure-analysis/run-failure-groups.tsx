"use client";
import * as React from "react";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { ClassificationBadge } from "@/components/shared/status";
import { type FailureClassApi, type FailureClusterItem, failureAnalysisApi, LIKELY_FIXED_RUNS } from "@/lib/api/failure-analysis.api";
import { cn } from "@/lib/utils";
import type { FailureClass } from "@/lib/types";
import { t } from "@/lib/i18n";

const CLASS_LABELS: Record<FailureClassApi, FailureClass> = {
  product_bug: "Product Bug",
  test_script_issue: "Test Script Issue",
  environment: "Environment",
  flaky_timing: "Flaky / Timing",
  test_data: "Test Data",
};

/** The URL of AI Failure Analysis showing only this run's failure groups (and one of them opened). */
export const runAnalysisHref = (projectId: string, runId: string, clusterId?: string) =>
  `/failure-analysis?project=${projectId}&run=${runId}${clusterId ? `&cluster=${clusterId}` : ""}`;

/**
 * What AI Failure Analysis found in this run: one line per failure group (root cause), with its class and how many
 * tests it hit. Shown once the run has been analyzed; `version` reloads it after a new analysis.
 */
export function RunFailureGroups({
  projectId,
  runId,
  version,
  onLoaded,
}: {
  projectId: string;
  runId: string;
  version: number;
  /** the groups once loaded (the page uses it for its Analyze button) */
  onLoaded?: (groups: FailureClusterItem[]) => void;
}) {
  const [groups, setGroups] = React.useState<FailureClusterItem[] | null>(null);

  React.useEffect(() => {
    let stale = false;
    failureAnalysisApi
      .list(projectId, { runId, pageSize: 50 })
      .then((r) => {
        if (stale) return;
        setGroups(r.data);
        onLoaded?.(r.data);
      })
      .catch(() => !stale && setGroups([]));
    return () => {
      stale = true;
    };
    // onLoaded is a callback of the page, not a reason to load again
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, runId, version]);

  if (!groups?.length) return null;
  const analyzed = groups.filter((g) => g.aiJobId).length;
  return (
    <section className="mb-6 rounded-xl border border-primary/20 bg-primary/[0.03] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <Sparkles className="size-4 text-primary" />
          {t("AI failure analysis")}
          <span className="text-xs font-normal text-muted-foreground">
            {t("{0} root causes · {1} analyzed by AI", { 0: String(groups.length), 1: String(analyzed) })}
          </span>
        </h2>
        <Link href={runAnalysisHref(projectId, runId)} className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
          {t("Open in AI Failure Analysis")} <ArrowRight className="size-3.5" />
        </Link>
      </div>
      <ul className="mt-3 divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface">
        {groups.map((g) => (
          <li key={g.id}>
            <Link
              href={runAnalysisHref(projectId, runId, g.id)}
              className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2.5 transition-colors hover:bg-hover/60"
            >
              <span className="font-mono text-xs text-muted-foreground">{g.code}</span>
              <span className="min-w-0 flex-1 truncate text-sm font-medium">{g.title}</span>
              <FailureFlags c={g} />
              {g.classification ? (
                <ClassificationBadge c={CLASS_LABELS[g.classification]} />
              ) : (
                <span className="text-2xs text-faint">{t("Not analyzed yet")}</span>
              )}
              <span className="text-xs text-muted-foreground">{t("{0} tests", { 0: String(g.affectedTests) })}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Next to a run's status in lists: AI Failure Analysis already grouped this run's failures. */
export function AiAnalyzedChip({ count }: { count?: number }) {
  if (!count) return null;
  return (
    <span
      title={t("Failures grouped into {0} root causes (AI Failure Analysis)", { 0: String(count) })}
      className="inline-flex h-[22px] shrink-0 items-center gap-1 rounded-full bg-primary/10 px-2 text-2xs font-medium text-primary"
    >
      <Sparkles className="size-3" /> {count === 1 ? t("1 root cause") : t("{0} root causes", { 0: String(count) })}
    </span>
  );
}

const FLAG = "inline-flex h-5 shrink-0 items-center rounded-full px-2 text-2xs font-medium";

/**
 * What a team needs to know at a glance: it failed again after being resolved, a bug is already open for it,
 * or its tests have passed since (probably fixed). Plain labels: they sit inside clickable rows.
 */
export function FailureFlags({ c, className }: { c: FailureClusterItem; className?: string }) {
  const open = c.status === "new" || c.status === "investigating";
  const bug = c.bugs?.[0];
  const fixed = open && (c.passedSince ?? 0) >= LIKELY_FIXED_RUNS;
  if (!(open && c.regressedAt) && !bug && !fixed) return null;
  return (
    <span className={cn("inline-flex flex-wrap items-center gap-1", className)}>
      {open && c.regressedAt && (
        <span className={cn(FLAG, "bg-fail/10 text-fail")} title={t("It was resolved and is failing again")}>
          {t("Regression")}
        </span>
      )}
      {bug && (
        <span className={cn(FLAG, "bg-flaky/10 text-flaky")} title={t("A bug is already open for it")}>
          {t("Known issue · {0}", { 0: bug.code })}
          {c.bugs!.length > 1 && ` +${c.bugs!.length - 1}`}
        </span>
      )}
      {fixed && (
        <span
          className={cn(FLAG, "bg-pass/10 text-pass")}
          title={t("Its tests passed in {0} runs since it last failed", { 0: String(c.passedSince) })}
        >
          {t("Likely fixed")}
        </span>
      )}
    </span>
  );
}
