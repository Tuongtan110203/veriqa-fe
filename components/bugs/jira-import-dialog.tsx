"use client";
import * as React from "react";
import Link from "next/link";
import { ExternalLink, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox, Progress } from "@/components/ui/controls";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SearchInput } from "@/components/shared/primitives";
import { type JiraIssueItem, jiraImportApi } from "@/lib/api/bugs.api";
import { errorMessage, isApiError } from "@/lib/api/client";
import { t, timeAgo } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** Issues sent per import call: each one is read from Jira with its comments and files. */
const BATCH = 5;

const CATEGORY_CLASS: Record<string, string> = {
  new: "bg-muted text-muted-foreground",
  indeterminate: "bg-primary/10 text-primary",
  done: "bg-pass/10 text-pass",
};

/**
 * Pick issues of the project's Jira and bring them in as bugs (comments and files included).
 * One already imported shows its bug; importing it again updates that bug.
 */
export function JiraImportDialog({
  open,
  onOpenChange,
  projectId,
  onImported,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  projectId: string;
  onImported: () => void;
}) {
  const [status, setStatus] = React.useState<"open" | "done" | "all">("open");
  const [type, setType] = React.useState<"bug" | "all">("bug");
  const [search, setSearch] = React.useState("");
  const [query, setQuery] = React.useState("");
  const [items, setItems] = React.useState<JiraIssueItem[] | null>(null);
  const [projectKey, setProjectKey] = React.useState("");
  const [next, setNext] = React.useState<string | null>(null);
  const [error, setError] = React.useState<{ code?: string; message: string } | null>(null);
  const [loadingMore, setLoadingMore] = React.useState(false);
  const [picked, setPicked] = React.useState<Set<string>>(new Set());
  const [progress, setProgress] = React.useState<{ done: number; total: number } | null>(null);

  // search as one types, after a short pause
  React.useEffect(() => {
    const id = setTimeout(() => setQuery(search.trim()), 400);
    return () => clearTimeout(id);
  }, [search]);

  React.useEffect(() => {
    if (!open) return;
    let stale = false;
    setItems(null);
    setError(null);
    setPicked(new Set());
    jiraImportApi
      .issues(projectId, { status, type, q: query || undefined })
      .then((r) => {
        if (stale) return;
        setItems(r.items);
        setProjectKey(r.projectKey);
        setNext(r.nextPageToken);
      })
      .catch((e) => {
        if (stale) return;
        setItems([]);
        setError({ code: isApiError(e) ? e.code : undefined, message: errorMessage(e) });
      });
    return () => {
      stale = true;
    };
  }, [open, projectId, status, type, query]);

  const loadMore = async () => {
    if (!next) return;
    setLoadingMore(true);
    try {
      const r = await jiraImportApi.issues(projectId, { status, type, q: query || undefined, pageToken: next });
      setItems((cur) => [...(cur ?? []), ...r.items.filter((i) => !cur?.some((c) => c.key === i.key))]);
      setNext(r.nextPageToken);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setLoadingMore(false);
    }
  };

  const toggle = (key: string, on: boolean) =>
    setPicked((cur) => {
      const n = new Set(cur);
      if (on) n.add(key);
      else n.delete(key);
      return n;
    });
  const newOnes = (items ?? []).filter((i) => !i.bug);
  const allPicked = newOnes.length > 0 && newOnes.every((i) => picked.has(i.key));

  const run = async () => {
    const keys = [...picked];
    if (!keys.length) return;
    setProgress({ done: 0, total: keys.length });
    let created = 0;
    let updated = 0;
    let skippedFiles = 0;
    const failed: { key: string; message: string }[] = [];
    try {
      for (let i = 0; i < keys.length; i += BATCH) {
        const part = keys.slice(i, i + BATCH);
        const r = await jiraImportApi.import(projectId, part);
        created += r.created;
        updated += r.updated;
        skippedFiles += r.imported.reduce((n, x) => n + x.filesSkipped, 0);
        failed.push(...r.failed);
        setProgress({ done: Math.min(i + part.length, keys.length), total: keys.length });
      }
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setProgress(null);
    }
    if (created || updated) {
      toast.success(
        [
          created ? t("{0} bugs imported from Jira", { 0: String(created) }) : "",
          updated ? t("{0} updated", { 0: String(updated) }) : "",
        ]
          .filter(Boolean)
          .join(" · "),
        skippedFiles ? { description: t("Files not copied: {0} (type not accepted, too large or over the limit).", { 0: String(skippedFiles) }) } : undefined,
      );
      onImported();
    }
    if (failed.length) toast.error(t("{0} issues could not be imported", { 0: String(failed.length) }), { description: failed.map((f) => `${f.key}: ${f.message}`).join("\n") });
    if (!failed.length && (created || updated)) onOpenChange(false);
    else setPicked(new Set(failed.map((f) => f.key)));
  };

  const busy = !!progress;
  return (
    <Dialog open={open} onOpenChange={(v) => !busy && onOpenChange(v)}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>{t("Import bugs from Jira")}</DialogTitle>
          <DialogDescription>
            {projectKey
              ? t("Issues of Jira project {0}. Comments and files come along; an issue imported again updates its bug.", { 0: projectKey })
              : t("Comments and files come along; an issue imported again updates its bug.")}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 p-5 pt-0">
          <div className="flex flex-wrap items-center gap-2">
            <SearchInput value={search} onChange={setSearch} placeholder={t("Search words or KAN-12")} className="w-full sm:w-64" />
            <Select value={status} onValueChange={(v) => setStatus(v as typeof status)}>
              <SelectTrigger className="w-40" aria-label={t("Status")}><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="open">{t("Not done")}</SelectItem>
                <SelectItem value="done">{t("Done")}</SelectItem>
                <SelectItem value="all">{t("All statuses")}</SelectItem>
              </SelectContent>
            </Select>
            <Select value={type} onValueChange={(v) => setType(v as typeof type)}>
              <SelectTrigger className="w-40" aria-label={t("Issue type")}><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="bug">{t("Bugs only")}</SelectItem>
                <SelectItem value="all">{t("All issue types")}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {error ? (
            <div className="rounded-md border border-fail/30 bg-fail/5 px-3 py-3 text-sm">
              <p>{error.code === "JIRA_NOT_CONNECTED" ? t("Jira is not connected for this project yet.") : error.message}</p>
              {(error.code === "JIRA_NOT_CONNECTED" || error.code === "JIRA_FAILED") && (
                <Link href="/settings?tab=issues" className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
                  {t("Open Settings → Jira & Linear")}
                </Link>
              )}
            </div>
          ) : !items ? (
            <p className="flex items-center gap-2 py-10 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> {t("Reading Jira…")}</p>
          ) : !items.length ? (
            <p className="py-10 text-center text-sm text-muted-foreground">{t("No issues match.")}</p>
          ) : (
            <div className="max-h-[52vh] overflow-y-auto rounded-md border border-border">
              <label className="sticky top-0 z-10 flex items-center gap-3 border-b border-border bg-surface px-3 py-2 text-xs text-muted-foreground">
                <Checkbox
                  checked={allPicked}
                  disabled={!newOnes.length || busy}
                  onCheckedChange={(v) => setPicked(v ? new Set(newOnes.map((i) => i.key)) : new Set())}
                  aria-label={t("Select all not yet imported")}
                />
                {picked.size ? t("{0} selected", { 0: String(picked.size) }) : t("Select all not yet imported")}
              </label>
              <ul>
                {items.map((i) => (
                  <li key={i.key} className="flex items-start gap-3 border-b border-border px-3 py-2.5 last:border-0">
                    <Checkbox className="mt-0.5" checked={picked.has(i.key)} disabled={busy} onCheckedChange={(v) => toggle(i.key, !!v)} aria-label={i.key} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <a href={i.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground hover:text-primary">
                          {i.key} <ExternalLink className="size-3" />
                        </a>
                        <span className={cn("rounded-full px-2 py-0.5 text-2xs", CATEGORY_CLASS[i.statusCategory] ?? CATEGORY_CLASS.new)}>{i.status}</span>
                        {type === "all" && i.type && <span className="text-2xs text-faint">{i.type}</span>}
                        {i.bug && (
                          <Link href={`/bugs?project=${projectId}&bug=${i.bug.id}`} className="rounded-full bg-primary/10 px-2 py-0.5 text-2xs font-medium text-primary">
                            {t("Imported as {0}", { 0: i.bug.code })}
                          </Link>
                        )}
                      </div>
                      <div className="mt-0.5 truncate text-sm font-medium">{i.title}</div>
                      <div className="text-xs text-muted-foreground">
                        {[i.priority, i.assignee ?? t("Unassigned"), i.updatedAt ? t("updated {0}", { 0: timeAgo(i.updatedAt) }) : ""].filter(Boolean).join(" · ")}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
              {next && (
                <div className="p-2 text-center">
                  <Button size="sm" variant="ghost" disabled={loadingMore} onClick={() => void loadMore()}>
                    {loadingMore && <Loader2 className="animate-spin" />} {t("Load more")}
                  </Button>
                </div>
              )}
            </div>
          )}

          {progress && (
            <div className="space-y-1">
              <Progress value={(progress.done / progress.total) * 100} />
              <p className="text-xs text-muted-foreground">{t("Importing {0} of {1}…", { 0: String(progress.done), 1: String(progress.total) })}</p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="ghost" disabled={busy} onClick={() => onOpenChange(false)}>{t("Cancel")}</Button>
          <Button disabled={!picked.size || busy} onClick={() => void run()}>
            {busy && <Loader2 className="animate-spin" />}
            {picked.size ? t("Import {0}", { 0: String(picked.size) }) : t("Import")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
