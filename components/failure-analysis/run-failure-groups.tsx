"use client";
import * as React from "react";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { ClassificationBadge } from "@/components/shared/status";
import { type FailureClassApi, type FailureClusterItem, failureAnalysisApi } from "@/lib/api/failure-analysis.api";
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
export function RunFailureGroups({ projectId, runId, version }: { projectId: string; runId: string; version: number }) {
  const [groups, setGroups] = React.useState<FailureClusterItem[] | null>(null);

  React.useEffect(() => {
    let stale = false;
    failureAnalysisApi
      .list(projectId, { runId, pageSize: 50 })
      .then((r) => !stale && setGroups(r.data))
      .catch(() => !stale && setGroups([]));
    return () => {
      stale = true;
    };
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
      title={t("{0} root causes found by AI Failure Analysis", { 0: String(count) })}
      className="inline-flex h-[22px] shrink-0 items-center gap-1 rounded-full bg-primary/10 px-2 text-2xs font-medium text-primary"
    >
      <Sparkles className="size-3" /> {t("AI analyzed")}
    </span>
  );
}
