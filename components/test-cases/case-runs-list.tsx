"use client";

import Link from "next/link";
import { ClipboardCheck } from "lucide-react";
import { EmptyState } from "@/components/shared/primitives";
import { EnvBadge, ResultBadge } from "@/components/shared/status";
import { Skeleton } from "@/components/ui/controls";
import { type ApiCaseRunEntry, userOf } from "@/lib/api/executions.api";
import { formatRunTitle } from "@/lib/executions/labels";
import { timeAgo } from "@/lib/format";
import { ENV_LABEL } from "@/lib/projects/use-workspace-projects";
import { RESULT_LABEL } from "@/lib/test-cases/labels";
import { t } from "@/lib/i18n";

/** Shared run-history list for a test case; clicking any run navigates to `/executions/<runId>`. */
export function CaseRunsList({
  projectId,
  runs,
}: {
  projectId: string;
  runs: ApiCaseRunEntry[] | null;
}) {
  if (!runs) return <Skeleton className="h-24" />;
  if (!runs.length) {
    return (
      <EmptyState
        icon={<ClipboardCheck />}
        title={t("Not run yet")}
        description={t("Results appear here once this case is part of a test run.")}
      />
    );
  }

  return (
    <ul className="divide-y divide-border rounded-md border border-border">
      {runs.map((h) => {
        const by = userOf(h.executedBy);
        return (
          <li key={h.id}>
            <Link
              href={`/executions/${h.run.id}?project=${projectId}`}
              className="flex items-start gap-3 px-3 py-2.5 transition hover:bg-hover"
            >
              <ResultBadge result={RESULT_LABEL[h.status]} className="mt-0.5 shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 text-sm">
                  <span className="font-mono text-xs text-faint">#{h.run.number}</span>
                  <span className="truncate">{formatRunTitle(h.run)}</span>
                </span>
                <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-2xs text-faint">
                  <EnvBadge env={ENV_LABEL[h.run.environment]} />
                  {h.run.build && <span className="font-mono">{h.run.build}</span>}
                  {by && <span>· {by.name}</span>}
                  <span suppressHydrationWarning>· {timeAgo(h.executedAt ?? h.run.createdAt)}</span>
                </span>
                {h.actualResult && (
                  <span className="mt-1 line-clamp-2 block text-xs text-muted-foreground">
                    {h.actualResult}
                  </span>
                )}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
