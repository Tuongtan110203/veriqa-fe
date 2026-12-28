"use client";
import * as React from "react";
import { ThumbsDown, ThumbsUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PaginationBar } from "@/components/shared/pagination";
import {
  assistantApi,
  type AssistantFeedbackSummary,
  type AssistantRating,
  type AssistantRatingMeta,
} from "@/lib/api/failure-analysis.api";
import { errorMessage } from "@/lib/api/client";
import { formatDate, t } from "@/lib/i18n";
import { atLeast, useSession } from "@/lib/session";

type Filter = "all" | "up" | "down";

const REASON_LABELS: Record<string, string> = {
  inaccurate: "Inaccurate",
  incomplete: "Incomplete",
  wrong_action: "Wrong action",
  outdated_docs: "Outdated docs",
  wrong_language: "Wrong language",
  other: "Other",
};

/** Workspace admins: what people thought of the assistant's answers (no internal RAG/infra info). */
export function AssistantFeedback() {
  const { workspace } = useSession();
  const [filter, setFilter] = React.useState<Filter>("all");
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);
  const [data, setData] = React.useState<{ data: AssistantRating[]; meta: AssistantRatingMeta } | null>(null);
  const [summary, setSummary] = React.useState<AssistantFeedbackSummary | null>(null);
  const [error, setError] = React.useState("");
  const isAdmin = atLeast(workspace?.role, "admin");
  const workspaceId = workspace?.id;

  const loadSummary = React.useCallback(() => {
    if (!workspaceId || !isAdmin) return () => {};
    let stale = false;
    assistantApi
      .feedbackSummary(workspaceId)
      .then((s) => { if (!stale) setSummary(s); })
      .catch(() => {});
    return () => { stale = true; };
  }, [workspaceId, isAdmin]);

  const load = React.useCallback(() => {
    if (!workspaceId || !isAdmin) return () => {};
    let stale = false;
    setError("");
    assistantApi
      .ratings(workspaceId, { rating: filter === "all" ? undefined : filter, page, pageSize })
      .then((r) => { if (!stale) setData(r); })
      .catch((e) => { if (!stale) setError(errorMessage(e)); });
    return () => { stale = true; };
  }, [workspaceId, isAdmin, filter, page, pageSize]);

  React.useEffect(() => load(), [load]);
  React.useEffect(() => loadSummary(), [loadSummary]);

  if (!isAdmin) return null;

  return (
    <section className="rounded-xl border border-border bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3">
        <div>
          <h2 className="text-sm font-semibold">{t("Assistant feedback")}</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {data ? t("{0} helpful · {1} not helpful", { 0: data.meta.up, 1: data.meta.down }) : t("Answers your team rated in the AI assistant.")}
          </p>
        </div>
        <Tabs value={filter} onValueChange={(v) => { setFilter(v as Filter); setPage(1); }}>
          <TabsList variant="segmented">
            <TabsTrigger value="all">{t("All")}</TabsTrigger>
            <TabsTrigger value="up">{t("Helpful")}</TabsTrigger>
            <TabsTrigger value="down">{t("Not helpful")}</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {summary && (summary.total > 0 || (summary.topReasons?.length ?? 0) > 0) && (
        <div className="grid grid-cols-2 gap-3 border-b border-border bg-elevated/30 px-5 py-3.5">
          <div>
            <div className="text-2xs text-faint">{t("Helpful rate")}</div>
            <div className="mt-0.5 text-base font-semibold tabular-nums">
              {summary.helpfulRate !== null ? `${summary.helpfulRate}%` : "—"}
            </div>
            <div className="text-2xs text-muted-foreground">
              {summary.total} {t("ratings total")}
            </div>
          </div>
          <div>
            <div className="text-2xs text-faint">{t("Last 30 days")}</div>
            <div className="mt-0.5 text-base font-semibold tabular-nums">
              {summary.last30Days.up}↑ / {summary.last30Days.down}↓
            </div>
            <div className="text-2xs text-muted-foreground">
              {summary.last30Days.total} {t("rated answers")}
            </div>
          </div>
          {summary.topReasons && summary.topReasons.length > 0 && (
            <div className="col-span-2 flex flex-wrap items-center gap-1.5 border-t border-border/60 pt-2.5">
              <span className="mr-1 text-2xs text-faint">{t("Top issues")}:</span>
              {summary.topReasons.map((tr) => (
                <span
                  key={tr.reason}
                  className="inline-flex items-center gap-1 rounded-tag bg-fail/10 px-2 py-0.5 text-2xs font-medium text-fail"
                >
                  {t(REASON_LABELS[tr.reason] ?? tr.reason)}
                  <span className="font-mono text-2xs opacity-80">{tr.count}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="p-5">
        {error ? (
          <div className="flex items-center gap-3 text-sm text-fail">
            {error}
            <Button variant="outline" size="sm" onClick={() => load()}>{t("Try again")}</Button>
          </div>
        ) : !data ? (
          <p className="text-sm text-muted-foreground">{t("Loading…")}</p>
        ) : data.data.length === 0 ? (
          <p className="py-2 text-center text-[0.8125rem] text-muted-foreground">{t("No rated answers yet.")}</p>
        ) : (
          <ul className="divide-y divide-border">
            {data.data.map((r) => (
              <li key={r.id} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                <span className={r.rating === "up" ? "text-pass" : "text-fail"} role="img" aria-label={r.rating === "up" ? t("Helpful") : t("Not helpful")}>
                  {r.rating === "up" ? <ThumbsUp className="size-4" /> : <ThumbsDown className="size-4" />}
                </span>
                <details className="min-w-0 flex-1">
                  <summary className="cursor-pointer text-sm">
                    <span className="break-words font-medium">{r.question ?? t("(question not kept)")}</span>
                    {r.rating === "down" && r.reason && (
                      <span className="ml-2 inline-flex rounded-tag bg-fail/10 px-2 py-0.5 align-middle text-2xs font-medium text-fail">
                        {t(REASON_LABELS[r.reason] ?? r.reason)}
                      </span>
                    )}
                    <span className="ml-2 text-xs text-muted-foreground">{r.askedBy} · {formatDate(r.createdAt)}</span>
                  </summary>
                  {r.note && (
                    <p className="mt-2 rounded-md bg-elevated/60 px-2.5 py-1.5 text-xs text-foreground">
                      “{r.note}”
                    </p>
                  )}
                  <p className="mt-2 whitespace-pre-wrap break-words text-sm text-muted-foreground">{r.answer}</p>
                </details>
              </li>
            ))}
          </ul>
        )}
        {data && data.meta.total > 10 && (
          <PaginationBar page={page} pageSize={pageSize} total={data.meta.total} onPageChange={setPage} onPageSizeChange={(s) => { setPageSize(s); setPage(1); }} className="mt-4" />
        )}
      </div>
    </section>
  );
}
