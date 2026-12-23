"use client";

import { confirmDelete } from "@/lib/confirm";
import * as React from "react";
import { ChevronDown, ChevronRight, Layers, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageContainer } from "@/components/layout/app-shell";
import { EmptyState, PageHeader, SearchInput, Th } from "@/components/shared/primitives";
import { PaginationBar } from "@/components/shared/pagination";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { type ApiSharedStep, projectQaApi, type SharedStepItem } from "@/lib/api/projects.api";
import { errorMessage } from "@/lib/api/client";
import { useTestProject } from "@/lib/test-cases/use-test-project";
import { atLeast, useAuthed } from "@/lib/session";
import { formatDate, t } from "@/lib/i18n";

const blank = (): SharedStepItem => ({ action: "", data: "", expected: "" });
type SortBy = "recent" | "name" | "steps";

export function SharedStepsView() {
  const { workspace } = useAuthed();
  const canEdit = atLeast(workspace?.role, "member");
  const { project } = useTestProject();

  const [items, setItems] = React.useState<ApiSharedStep[]>([]);
  const [total, setTotal] = React.useState(0);
  const [loading, setLoading] = React.useState(false);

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

  const paged = items;

  const toggleExpand = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const allExpanded = paged.length > 0 && paged.every((item) => expanded.has(item.id));
  const toggleAll = () => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (allExpanded) {
        paged.forEach((item) => next.delete(item.id));
      } else {
        paged.forEach((item) => next.add(item.id));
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
    <PageContainer>
      <PageHeader
        title={t("Shared Steps")}
        description={t("Reusable step blocks (e.g. Login, Checkout) that can be referenced across multiple test cases.")}
      />

      {!project ? (
        <EmptyState icon={<Layers />} title={t("No project selected")} description={t("Select a project to manage shared steps.")} />
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <SearchInput
              value={query}
              onChange={setQuery}
              placeholder={t("Search shared steps or step actions…")}
              className="w-full sm:w-80"
            />
            <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortBy)}>
              <SelectTrigger className="w-full sm:w-[170px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="recent">{t("Sort: Recent")}</SelectItem>
                <SelectItem value="name">{t("Sort: Name")}</SelectItem>
                <SelectItem value="steps">{t("Sort: Most steps")}</SelectItem>
              </SelectContent>
            </Select>
            {paged.length > 0 && (
              <Button variant="outline" size="sm" onClick={toggleAll}>
                {allExpanded ? t("Collapse all") : t("Expand all")}
              </Button>
            )}
            {canEdit && (
              <Button size="sm" className="ml-auto" onClick={openCreate}>
                <Plus /> {t("New Shared Step")}
              </Button>
            )}
          </div>

          {loading ? (
            <div className="rounded-xl border border-border bg-surface p-6 text-sm text-muted-foreground">
              {t("Loading shared steps...")}
            </div>
          ) : items.length === 0 && !debouncedQuery ? (
            <div className="rounded-xl border border-dashed border-border-strong">
              <EmptyState
                icon={<Layers />}
                title={t("No shared steps yet")}
                description={t("Create reusable step blocks so common flows only need to be maintained in one place.")}
                action={
                  canEdit ? (
                    <Button onClick={openCreate}>
                      <Plus /> {t("New Shared Step")}
                    </Button>
                  ) : undefined
                }
              />
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border-strong">
              <EmptyState
                icon={<Layers />}
                title={t("No shared steps match your search")}
                description={t("Try another keyword or clear the search filter.")}
                action={<Button variant="secondary" onClick={() => setQuery("")}>{t("Clear search")}</Button>}
              />
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-border bg-surface">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] text-sm">
                  <thead className="border-b border-border bg-elevated/40">
                    <tr>
                      <Th>{t("Shared Step")}</Th>
                      <Th className="w-28">{t("Steps")}</Th>
                      <Th className="w-40">{t("Updated")}</Th>
                      {canEdit && <Th className="w-24 text-right">{t("Actions")}</Th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {paged.map((item) => {
                      const isOpen = expanded.has(item.id);
                      return (
                        <React.Fragment key={item.id}>
                          <tr
                            onClick={() => toggleExpand(item.id)}
                            className="cursor-pointer transition-colors hover:bg-hover/60"
                          >
                            <td className="px-3 py-3">
                              <div className="flex items-center gap-2 font-medium text-foreground">
                                {isOpen ? (
                                  <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
                                ) : (
                                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                                )}
                                <span className="truncate">{item.title}</span>
                              </div>
                            </td>
                            <td className="px-3 py-3">
                              <span className="rounded-full bg-elevated px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                                {item.steps.length} {t("steps")}
                              </span>
                            </td>
                            <td className="px-3 py-3 text-xs text-muted-foreground">
                              {formatDate(item.updatedAt)}
                            </td>
                            {canEdit && (
                              <td className="px-3 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                                <div className="inline-flex items-center gap-1">
                                  <Button size="icon-xs" variant="ghost" onClick={() => openEdit(item)} title={t("Edit")}>
                                    <Pencil className="size-3.5" />
                                  </Button>
                                  <Button
                                    size="icon-xs"
                                    variant="ghost"
                                    className="text-muted-foreground hover:text-fail"
                                    onClick={() => void remove(item.id)}
                                    title={t("Delete")}
                                  >
                                    <Trash2 className="size-3.5" />
                                  </Button>
                                </div>
                              </td>
                            )}
                          </tr>
                          {isOpen && (
                            <tr className="bg-elevated/30">
                              <td colSpan={canEdit ? 4 : 3} className="p-0">
                                <table className="w-full text-xs">
                                  <thead className="border-b border-border bg-elevated/50 text-muted-foreground">
                                    <tr>
                                      <th className="w-12 py-2 pl-9 pr-3 text-left font-medium">#</th>
                                      <th className="px-3 py-2 text-left font-medium">{t("Action")}</th>
                                      <th className="px-3 py-2 text-left font-medium">{t("Test data")}</th>
                                      <th className="px-3 py-2 text-left font-medium">{t("Expected result")}</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-border">
                                    {item.steps.map((s, idx) => (
                                      <tr key={idx} className="hover:bg-hover/40">
                                        <td className="py-2 pl-9 pr-3 font-mono text-faint">{idx + 1}</td>
                                        <td className="px-3 py-2 font-medium text-foreground">{s.action}</td>
                                        <td className="px-3 py-2 font-mono text-muted-foreground">{s.data || "—"}</td>
                                        <td className="px-3 py-2 text-muted-foreground">{s.expected || "—"}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <PaginationBar
                page={page}
                pageSize={pageSize}
                total={total}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
                className="border-t border-border px-4 py-3"
              />
            </div>
          )}
        </>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? t("Edit Shared Step") : t("New Shared Step")}</DialogTitle>
          </DialogHeader>
          <form onSubmit={save}>
            <div className="space-y-4 px-6 py-4">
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
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>{t("Cancel")}</Button>
              <Button type="submit" disabled={saving || !title.trim()}>{saving ? t("Saving...") : t("Save")}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}
