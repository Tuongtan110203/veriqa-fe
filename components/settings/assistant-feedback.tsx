"use client";
import * as React from "react";
import { ThumbsDown, ThumbsUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PaginationBar } from "@/components/shared/pagination";
import { assistantApi, type AssistantRating, type AssistantRatingMeta } from "@/lib/api/failure-analysis.api";
import { errorMessage } from "@/lib/api/client";
import { formatDate, t } from "@/lib/i18n";
import { atLeast, useSession } from "@/lib/session";

type Filter = "all" | "up" | "down";

/** Admins only: what people thought of the assistant's answers. */
export function AssistantFeedback() {
  const { workspace } = useSession();
  const [filter, setFilter] = React.useState<Filter>("all");
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);
  const [data, setData] = React.useState<{ data: AssistantRating[]; meta: AssistantRatingMeta } | null>(null);
  const [error, setError] = React.useState("");
  const isAdmin = atLeast(workspace?.role, "admin");
  const workspaceId = workspace?.id;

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

  if (!isAdmin) return null;

  return (
    <section className="rounded-xl border border-border bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold">{t("Assistant feedback")}</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {data ? t("{0} helpful · {1} not helpful", { 0: data.meta.up, 1: data.meta.down }) : t("Answers your team rated in the AI assistant.")}
          </p>
        </div>
        <Tabs value={filter} onValueChange={(v) => { setFilter(v as Filter); setPage(1); }}>
          <TabsList>
            <TabsTrigger value="all">{t("All")}</TabsTrigger>
            <TabsTrigger value="up">{t("Helpful")}</TabsTrigger>
            <TabsTrigger value="down">{t("Not helpful")}</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>
      <div className="p-5">
        {error ? (
          <div className="flex items-center gap-3 text-sm text-fail">
            {error}
            <Button variant="outline" size="sm" onClick={() => load()}>{t("Try again")}</Button>
          </div>
        ) : !data ? (
          <p className="text-sm text-muted-foreground">{t("Loading…")}</p>
        ) : data.data.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("No rated answers yet.")}</p>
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
                    <span className="ml-2 text-xs text-muted-foreground">{r.askedBy} · {formatDate(r.createdAt)}</span>
                  </summary>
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
