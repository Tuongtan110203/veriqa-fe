"use client";
import * as React from "react";
import { toast } from "sonner";
import { Archive, Hand, Loader2, RotateCcw, Trash2, X, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/controls";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tooltip } from "@/components/ui/tooltip";
import { EmptyState, SearchInput } from "@/components/shared/primitives";
import { errorMessage } from "@/lib/api/client";
import type { ApiProject } from "@/lib/api/projects.api";
import { type ApiArchivedTestCase, testCasesApi } from "@/lib/api/test-management.api";
import { t } from "@/lib/i18n";

const LIST_LIMIT = 200;

/** Deleted test cases of the project, beside the tree: bring them back or remove them for good. */
export function ArchiveList({
  project,
  canEdit,
  version,
  onChanged,
  onClose,
}: {
  project: ApiProject;
  canEdit: boolean;
  version: number;
  onChanged: () => void;
  onClose: () => void;
}) {
  const [q, setQ] = React.useState("");
  const [query, setQuery] = React.useState("");
  const [rows, setRows] = React.useState<ApiArchivedTestCase[] | null>(null);
  const [total, setTotal] = React.useState(0);
  const [restoringId, setRestoringId] = React.useState<string | null>(null);
  const [restoringAll, setRestoringAll] = React.useState(false);
  const [emptyArchiveOpen, setEmptyArchiveOpen] = React.useState(false);
  const [emptyingArchive, setEmptyingArchive] = React.useState(false);
  const [permanentDeleteTarget, setPermanentDeleteTarget] = React.useState<ApiArchivedTestCase | null>(null);
  const [deletingPermanent, setDeletingPermanent] = React.useState(false);

  React.useEffect(() => {
    const timer = setTimeout(() => setQuery(q.trim()), 300);
    return () => clearTimeout(timer);
  }, [q]);

  React.useEffect(() => {
    let alive = true;
    testCasesApi
      .listArchived(project.id, { q: query || undefined, pageSize: LIST_LIMIT })
      .then((res) => {
        if (!alive) return;
        setRows(res.data);
        setTotal(res.meta.total);
      })
      .catch((e) => {
        if (!alive) return;
        setRows([]);
        toast.error(t("Couldn't load archived test cases"), { description: errorMessage(e) });
      });
    return () => {
      alive = false;
    };
  }, [project.id, query, version]);

  const restoreArchived = async (id: string) => {
    setRestoringId(id);
    try {
      await testCasesApi.restore(project.id, id);
      setRows((prev) => prev?.filter((r) => r.id !== id) ?? null);
      setTotal((n) => Math.max(0, n - 1));
      onChanged();
      toast.success(t("Test case restored"));
    } catch (e) {
      toast.error(t("Couldn't restore test case"), { description: errorMessage(e) });
    } finally {
      setRestoringId(null);
    }
  };

  const restoreAllArchived = async () => {
    if (!rows?.length) return;
    setRestoringAll(true);
    try {
      const res = await testCasesApi.bulkRestore(
        project.id,
        rows.map((r) => r.id),
      );
      onChanged();
      toast.success(
        t("Restored {0} test case{1}", {
          0: String(res.restored),
          1: res.restored === 1 ? "" : "s",
        }),
      );
    } catch (e) {
      toast.error(t("Couldn't restore test cases"), { description: errorMessage(e) });
    } finally {
      setRestoringAll(false);
    }
  };

  const emptyArchive = async () => {
    setEmptyingArchive(true);
    try {
      const res = await testCasesApi.emptyArchive(project.id);
      setEmptyArchiveOpen(false);
      setRows([]);
      setTotal(0);
      onChanged();
      toast.success(
        t("Permanently deleted {0} test case{1}", {
          0: String(res.deleted),
          1: res.deleted === 1 ? "" : "s",
        }),
      );
    } catch (e) {
      toast.error(t("Couldn't empty archive"), { description: errorMessage(e) });
    } finally {
      setEmptyingArchive(false);
    }
  };

  const permanentDeleteArchived = async () => {
    if (!permanentDeleteTarget) return;
    const target = permanentDeleteTarget;
    setDeletingPermanent(true);
    try {
      await testCasesApi.permanentDelete(project.id, target.id);
      setRows((prev) => prev?.filter((r) => r.id !== target.id) ?? null);
      setTotal((n) => Math.max(0, n - 1));
      setPermanentDeleteTarget(null);
      onChanged();
      toast.success(t("Permanently deleted @{0}", { 0: target.code }));
    } catch (e) {
      toast.error(t("Couldn't permanently delete test case"), {
        description: errorMessage(e),
      });
    } finally {
      setDeletingPermanent(false);
    }
  };

  return (
    <section className="flex h-full min-h-0 min-w-0 flex-col" aria-label={t("Archive")}>
      <div className="flex h-14 shrink-0 items-center gap-2 border-b border-border pl-5 pr-3">
        <Archive className="size-4 shrink-0 text-muted-foreground" />
        <h2 className="text-sm font-semibold">{t("Archive")}</h2>
        <span className="tabular text-xs text-muted-foreground">{total}</span>
        <div className="ml-auto flex items-center gap-1">
          {canEdit && !!rows?.length && (
            <>
              <Button
                size="xs"
                variant="ghost"
                disabled={restoringAll || emptyingArchive}
                onClick={() => void restoreAllArchived()}
              >
                {restoringAll ? <Loader2 className="size-3 animate-spin" /> : <RotateCcw className="size-3" />} {t("Restore all")}
              </Button>
              <Button
                size="xs"
                variant="ghost"
                className="text-fail hover:bg-fail/10 hover:text-fail"
                disabled={restoringAll || emptyingArchive || deletingPermanent}
                onClick={() => setEmptyArchiveOpen(true)}
              >
                <Trash2 className="size-3" /> {t("Delete permanently all")}
              </Button>
            </>
          )}
          <Tooltip content={t("Close")}>
            <Button size="icon-xs" variant="ghost" onClick={onClose} aria-label={t("Close archive")}><X /></Button>
          </Tooltip>
        </div>
      </div>
      <div className="shrink-0 border-b border-border p-3">
        <SearchInput value={q} onChange={setQ} placeholder={t("Search {0}…", { 0: t("Archive").toLowerCase() })} />
      </div>
      <div className="relative min-h-0 flex-1 overflow-y-auto">
        {rows === null ? (
        <div className="space-y-2 p-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-9" />)}</div>
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<Archive />}
          title={query ? t("No archived tests match your search") : t("Archive is empty")}
          description={t("Deleted test cases appear here and are excluded from all counts and summaries.")}
        />
      ) : (
        <div>
          <p className="border-b border-border bg-elevated/30 px-3 py-1.5 text-2xs text-muted-foreground">
            {t("Deleted test cases are excluded from all counts, overviews, and summaries. Restore any case to bring it back.")}
          </p>
          {rows.map((r) => (
            <div
              key={r.id}
              className="flex items-center gap-2.5 border-b border-border px-4 py-2.5 hover:bg-hover/40"
            >
              <Tooltip content={r.automated ? t("Automated") : t("Manual")}>
                {r.automated ? <Zap className="size-3.5 shrink-0 text-faint" /> : <Hand className="size-3.5 shrink-0 text-faint" />}
              </Tooltip>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium text-muted-foreground">{r.title}</div>
                <div className="mt-0.5 flex items-center gap-2 text-2xs text-faint">
                  <span className="font-mono">@{r.code}</span>
                  <span>·</span>
                  <span>{t("Deleted")} {new Date(r.deletedAt).toLocaleDateString()}</span>
                </div>
              </div>
              {canEdit && (
                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    size="xs"
                    variant="outline"
                    disabled={restoringId === r.id || restoringAll || emptyingArchive || deletingPermanent}
                    onClick={() => void restoreArchived(r.id)}
                  >
                    {restoringId === r.id ? <Loader2 className="size-3 animate-spin" /> : <RotateCcw className="size-3" />}
                    {t("Restore")}
                  </Button>
                  <Tooltip content={t("Delete permanently")}>
                    <Button
                      size="icon-xs"
                      variant="ghost"
                      className="text-faint hover:bg-fail/10 hover:text-fail"
                      disabled={restoringId === r.id || restoringAll || emptyingArchive || deletingPermanent}
                      onClick={() => setPermanentDeleteTarget(r)}
                      aria-label={t("Delete permanently")}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </Tooltip>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
      </div>

      <Dialog open={emptyArchiveOpen} onOpenChange={(v) => !emptyingArchive && setEmptyArchiveOpen(v)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t("Delete all archived test cases permanently?")}</DialogTitle>
            <DialogDescription>
              {t("This will permanently delete all {0} archived test case{1}. This action cannot be undone.", {
                0: String(total),
                1: total === 1 ? "" : "s",
              })}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setEmptyArchiveOpen(false)} disabled={emptyingArchive}>
              {t("Cancel")}
            </Button>
            <Button variant="destructive" onClick={() => void emptyArchive()} disabled={emptyingArchive}>
              {emptyingArchive ? <Loader2 className="animate-spin" /> : <Trash2 />} {t("Delete permanently all")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!permanentDeleteTarget}
        onOpenChange={(v) => !v && !deletingPermanent && setPermanentDeleteTarget(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t("Delete test case permanently?")}</DialogTitle>
            <DialogDescription>
              {t("This will permanently delete “{0}” (@{1}). This action cannot be undone.", {
                0: String(permanentDeleteTarget?.title ?? ""),
                1: String(permanentDeleteTarget?.code ?? ""),
              })}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => setPermanentDeleteTarget(null)}
              disabled={deletingPermanent}
            >
              {t("Cancel")}
            </Button>
            <Button
              variant="destructive"
              onClick={() => void permanentDeleteArchived()}
              disabled={deletingPermanent}
            >
              {deletingPermanent ? <Loader2 className="animate-spin" /> : <Trash2 />} {t("Delete permanently")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
