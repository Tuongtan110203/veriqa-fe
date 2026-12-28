"use client";

import { confirmDelete } from "@/lib/confirm";
import * as React from "react";
import { ChevronRight, ChevronsDownUp, ChevronsUpDown, Layers, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageContainer } from "@/components/layout/app-shell";
import { EmptyState, ListSkeleton, PageHeader, SearchInput } from "@/components/shared/primitives";
import { PaginationBar } from "@/components/shared/pagination";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { type ApiSharedStep, projectQaApi, type SharedStepItem } from "@/lib/api/projects.api";
import { errorMessage } from "@/lib/api/client";
import { useTestProject } from "@/lib/test-cases/use-test-project";
import { atLeast, useAuthed } from "@/lib/session";
import { t, timeAgo } from "@/lib/i18n";
import { NoProject } from "@/components/shared/no-project";
import { cn } from "@/lib/utils";

const blank = (): SharedStepItem => ({ action: "", data: "", expected: "" });
type SortBy = "recent" | "name" | "steps";

export function SharedStepsView() {
  const { workspace } = useAuthed();
  const canEdit = atLeast(workspace?.role, "member");
  const { project, loading: projectsLoading } = useTestProject();

  const [items, setItems] = React.useState<ApiSharedStep[]>([]);
  const [total, setTotal] = React.useState(0);
  const [loading, setLoading] = React.useState(true);

  const [query, setQuery] = React.useState("");
  const [debouncedQuery, setDebouncedQuery] = React.useState("");
  const [sortBy, setSortBy] = React.useState<SortBy>("recent");
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);
  const [expanded, setExpanded] = React.useState<Set<string>>(new Set());

  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<ApiSharedStep | null>(null);
  const [title, setTitle] = React.useState("");
  const [steps, setSteps] = React.useState<SharedStepItem[]>([blank()]);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    const id = setTimeout(() => setDebouncedQuery(query.trim()), 250);
    return () => clearTimeout(id);
  }, [query]);

  React.useEffect(() => {
    setPage(1);
  }, [debouncedQuery, sortBy, pageSize]);

  const load = React.useCallback(async () => {
    if (!project?.id) return;
    setLoading(true);
    try {
      const res = await projectQaApi.listSharedSteps(project.id, {
        q: debouncedQuery || undefined,
        sort: sortBy,
        page,
        pageSize,
      });
      setItems(res.items);
      setTotal(res.total);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [project?.id, debouncedQuery, sortBy, page, pageSize]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const toggleExpand = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const allExpanded = items.length > 0 && items.every((item) => expanded.has(item.id));
  const toggleAll = () => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (allExpanded) {
        items.forEach((item) => next.delete(item.id));
      } else {
        items.forEach((item) => next.add(item.id));
      }
      return next;
    });
  };

  const openCreate = () => {
    setEditing(null);
    setTitle("");
    setSteps([blank()]);
    setOpen(true);
  };

  const openEdit = (item: ApiSharedStep) => {
    setEditing(item);
    setTitle(item.title);
    setSteps(item.steps.length ? item.steps : [blank()]);
    setOpen(true);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!project?.id || !title.trim()) return;
    const valid = steps.filter((s) => s.action.trim());
    if (!valid.length) return toast.error(t("Add at least one step action."));
    setSaving(true);
    try {
      if (editing) {
        await projectQaApi.updateSharedStep(project.id, editing.id, {
          title: title.trim(),
          steps: valid,
        });
        toast.success(t("Shared step updated"));
      } else {
        await projectQaApi.createSharedStep(project.id, {
          title: title.trim(),
          steps: valid,
        });
        toast.success(t("Shared step created"));
      }
      setOpen(false);
      await load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    if (!project?.id) return;
    if (!(await confirmDelete(items.find((x) => x.id === id)?.title ?? t("this shared step")))) return;
    try {
      await projectQaApi.deleteSharedStep(project.id, id);
      toast.success(t("Shared step deleted"));
      await load();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <PageContainer wide>
      <PageHeader
        title={t("Shared Steps")}
        description={t("Reusable step blocks (e.g. Login, Checkout) that can be referenced across multiple test cases.")}
        actions={
          project && canEdit ? (
            <Button onClick={openCreate}>
              <Plus /> {t("New shared step")}
            </Button>
          ) : undefined
        }
      />

      {!project ? (
        projectsLoading ? <ListSkeleton className="rounded-xl border border-border bg-surface" /> : <NoProject description={t("Shared steps belong to a project.")} />
      ) : (
        <section className="overflow-hidden rounded-xl border border-border bg-surface">
          <div className="flex flex-wrap items-center gap-2 border-b border-border p-3">
            <SearchInput
              value={query}
              onChange={setQuery}
              placeholder={t("Search shared steps or step actions…")}
              className="w-full sm:w-80"
            />
            <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortBy)}>
              <SelectTrigger className="w-auto min-w-0 flex-1 sm:w-[11.875rem] sm:flex-none" aria-label={t("Sort")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="recent">{t("Sort: Recent")}</SelectItem>
                <SelectItem value="name">{t("Sort: Name")}</SelectItem>
                <SelectItem value="steps">{t("Sort: Most steps")}</SelectItem>
              </SelectContent>
            </Select>
            {items.length > 0 && (
              <Button variant="ghost" className="sm:ml-auto" onClick={toggleAll}>
                {allExpanded ? <ChevronsDownUp /> : <ChevronsUpDown />}
                {allExpanded ? t("Collapse all") : t("Expand all")}
              </Button>
            )}
          </div>

          {loading && items.length === 0 ? (
            <ListSkeleton rows={4} />
          ) : items.length === 0 && !debouncedQuery ? (
            <EmptyState
              icon={<Layers />}
              title={t("No shared steps yet")}
              description={t("Create reusable step blocks so common flows only need to be maintained in one place.")}
              action={
                canEdit ? (
                  <Button onClick={openCreate}>
                    <Plus /> {t("New shared step")}
                  </Button>
                ) : undefined
              }
            />
          ) : items.length === 0 ? (
            <EmptyState
              icon={<Layers />}
              title={t("No shared steps match your search")}
              description={t("Try another keyword or clear the search filter.")}
              action={<Button variant="secondary" onClick={() => setQuery("")}>{t("Clear search")}</Button>}
            />
          ) : (
            <ul className={cn("divide-y divide-border transition-opacity", loading && "opacity-60")} aria-busy={loading}>
              {items.map((item) => (
                <SharedStepRow
                  key={item.id}
                  item={item}
                  open={expanded.has(item.id)}
                  onToggle={() => toggleExpand(item.id)}
                  onEdit={canEdit ? () => openEdit(item) : undefined}
                  onDelete={canEdit ? () => void remove(item.id) : undefined}
                />
              ))}
            </ul>
          )}
          <PaginationBar page={page} pageSize={pageSize} total={total} onPageChange={setPage} onPageSizeChange={setPageSize} />
        </section>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? t("Edit shared step") : t("New shared step")}</DialogTitle>
          </DialogHeader>
          <form onSubmit={save}>
            <div className="space-y-4 px-5 py-4">
              <div className="space-y-1.5">
                <Label>{t("Title")}</Label>
                <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Login as Admin" required />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>{t("Steps")}</Label>
                  <Button type="button" size="xs" variant="outline" onClick={() => setSteps((s) => [...s, blank()])}>
                    <Plus className="size-3" /> {t("Add step")}
                  </Button>
                </div>
                <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                  {steps.map((s, idx) => (
                    <div key={idx} className="grid gap-2 rounded-lg border border-border p-2.5 sm:grid-cols-[1fr_0.7fr_1fr_auto]">
                      <Input
                        value={s.action}
                        onChange={(e) => setSteps((xs) => xs.map((x, i) => (i === idx ? { ...x, action: e.target.value } : x)))}
                        placeholder={t("Action")}
                      />
                      <Input
                        value={s.data ?? ""}
                        onChange={(e) => setSteps((xs) => xs.map((x, i) => (i === idx ? { ...x, data: e.target.value } : x)))}
                        placeholder={t("Test data")}
                        className="font-mono text-xs"
                      />
                      <Input
                        value={s.expected ?? ""}
                        onChange={(e) => setSteps((xs) => xs.map((x, i) => (i === idx ? { ...x, expected: e.target.value } : x)))}
                        placeholder={t("Expected result")}
                      />
                      <Button
                        type="button"
                        size="icon-xs"
                        variant="ghost"
                        disabled={steps.length <= 1}
                        onClick={() => setSteps((xs) => xs.filter((_, i) => i !== idx))}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>{t("Cancel")}</Button>
              <Button type="submit" disabled={saving || !title.trim()}>{saving ? t("Saving...") : t("Save")}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}

/** One block: its name and the flow in a line; open it to read every step with its data and expected result. */
function SharedStepRow({ item, open, onToggle, onEdit, onDelete }: { item: ApiSharedStep; open: boolean; onToggle: () => void; onEdit?: () => void; onDelete?: () => void }) {
  const panelId = `shared-step-${item.id}`;
  return (
    <li>
      <div className="flex items-center gap-1 pr-3 transition-colors hover:bg-hover/60 sm:pr-4">
        <button type="button" onClick={onToggle} aria-expanded={open} aria-controls={panelId} className="flex min-w-0 flex-1 items-center gap-3 py-3 pl-3 pr-2 text-left focus-visible:-outline-offset-2 sm:pl-4">
          <ChevronRight className={cn("size-4 shrink-0 text-faint transition-transform", open && "rotate-90")} />
          <span className="hidden size-8 shrink-0 place-items-center sm:grid rounded-lg border border-border bg-surface text-muted-foreground">
            <Layers className="size-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium max-sm:whitespace-normal">{item.title}</span>
            {!open && <span className="block truncate text-xs text-muted-foreground">{item.steps.map((s) => s.action).join(" → ")}</span>}
          </span>
          <span className="shrink-0 rounded-tag bg-elevated px-2.5 py-0.5 text-2xs font-medium text-muted-foreground">
            {item.steps.length === 1 ? t("1 step") : t("{0} steps", { 0: item.steps.length })}
          </span>
          <span className="hidden w-28 shrink-0 text-right text-xs text-muted-foreground md:block">{timeAgo(item.updatedAt)}</span>
        </button>
        {onEdit && (
          <Button size="icon-sm" variant="ghost" onClick={onEdit} title={t("Edit")} aria-label={t("Edit")}>
            <Pencil className="size-3.5" />
          </Button>
        )}
        {onDelete && (
          <Button size="icon-sm" variant="ghost" className="hover:text-fail" onClick={onDelete} title={t("Delete")} aria-label={t("Delete")}>
            <Trash2 className="size-3.5" />
          </Button>
        )}
      </div>
      {open && (
        <ol id={panelId} className="divide-y divide-border border-t border-border bg-elevated/30 sm:pl-[4.75rem]">
          {item.steps.map((s, idx) => (
            <li key={idx} className="grid gap-x-5 gap-y-1 px-4 py-2.5 text-[0.8125rem] leading-5 sm:grid-cols-[1.5rem_minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1.3fr)] sm:px-2 sm:pr-5">
              <span className="tabular hidden size-5 place-items-center rounded-full border border-border bg-surface text-2xs text-muted-foreground sm:grid">{idx + 1}</span>
              <span className="font-medium wrap-anywhere">
                <span className="text-faint sm:hidden">{idx + 1}. </span>
                {s.action}
              </span>
              <Detail label={t("Test data")} mono value={s.data} />
              <Detail label={t("Expected result")} value={s.expected} />
            </li>
          ))}
        </ol>
      )}
    </li>
  );
}

function Detail({ label, value, mono }: { label: string; value?: string | null; mono?: boolean }) {
  return (
    <span className={cn("text-muted-foreground", !value && "hidden sm:block")}>
      <span className="block text-2xs text-faint">{label}</span>
      <span className={cn("wrap-anywhere", mono && value && "font-mono text-xs")}>{value || "—"}</span>
    </span>
  );
}
