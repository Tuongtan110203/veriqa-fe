"use client";
import * as React from "react";
import { History, Loader2 } from "lucide-react";
import { Avatar, EmptyState } from "@/components/shared/primitives";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { errorMessage } from "@/lib/api/client";
import { type ApiRunActivity, runsApi } from "@/lib/api/executions.api";
import { timeAgo } from "@/lib/format";
import { formatDateTime, t } from "@/lib/i18n";

const ACTION: Record<string, string> = {
  "run.created": "created the run",
  "run.updated": "edited the run details",
  "run.completed": "completed the run",
  "run.reopened": "reopened the run",
  "result.updated": "updated a test",
  "result.bulk_updated": "updated several tests",
  "step.updated": "updated a step",
  "evidence.added": "attached a file",
  "evidence.removed": "removed a file",
  "comment.added": "added a comment",
  "comment.edited": "edited a comment",
  "comment.deleted": "deleted a comment",
  "run.deleted": "deleted the run",
};

/** Who did what on a run — each entry shows the field and its old → new value. */
export function RunActivityDialog({
  open,
  onOpenChange,
  projectId,
  runId,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  projectId: string;
  runId: string;
}) {
  const [items, setItems] = React.useState<ApiRunActivity[] | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open) return;
    let alive = true;
    setItems(null);
    setError(null);
    runsApi
      .activity(projectId, runId)
      .then((r) => alive && setItems(r))
      .catch((e) => alive && setError(errorMessage(e)));
    return () => {
      alive = false;
    };
  }, [open, projectId, runId]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("Run activity")}</DialogTitle>
          <DialogDescription>{t("Every change on this run: who did it, when, and what it was before.")}</DialogDescription>
        </DialogHeader>
        <div className="max-h-[60vh] overflow-y-auto pr-1">
          {error ? (
            <p className="py-6 text-center text-sm text-fail">{error}</p>
          ) : !items ? (
            <div className="flex justify-center py-8 text-muted-foreground"><Loader2 className="animate-spin" /></div>
          ) : items.length === 0 ? (
            <EmptyState icon={<History />} title={t("No activity yet")} description={t("Changes made from now on will appear here.")} />
          ) : (
            <ol className="space-y-3">
              {items.map((e) => (
                <li key={e.id} className="rounded-lg border border-border px-3 py-2.5">
                  <div className="flex items-center gap-2 text-sm">
                    <Avatar name={e.actor?.name ?? t("Deleted user")} size={20} />
                    <span className="font-medium">{e.actor?.name ?? t("Deleted user")}</span>
                    <span className="text-muted-foreground">{t(ACTION[e.action] ?? e.action)}</span>
                    <span className="ml-auto text-xs text-faint" suppressHydrationWarning title={formatDateTime(e.createdAt)}>{timeAgo(e.createdAt)}</span>
                  </div>
                  {e.target && <p className="mt-1 break-words text-xs text-muted-foreground">{e.target}</p>}
                  {e.changes.map((c) => (
                    <div key={c.field} className="mt-1 flex flex-wrap items-baseline gap-x-1.5 text-xs">
                      <span className="text-faint">{t(c.field)}</span>
                      {c.from != null && <span className="break-words text-muted-foreground line-through decoration-faint/60">{c.from}</span>}
                      {c.from != null && <span className="text-faint">→</span>}
                      <span className="break-words text-foreground">{c.to ?? "—"}</span>
                    </div>
                  ))}
                  {e.note && <p className="mt-1 text-xs text-faint">{e.note}</p>}
                </li>
              ))}
            </ol>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
