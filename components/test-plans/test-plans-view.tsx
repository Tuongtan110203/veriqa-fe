"use client";

import { confirmAction, confirmDelete } from "@/lib/confirm";
import * as React from "react";
import Link from "next/link";
import {
  ChevronDown,
  ChevronRight,
  Flag,
  FolderClosed,
  Hand,
  Link2,
  Pencil,
  Plus,
  Trash2,
  Unlink,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { PageContainer } from "@/components/layout/app-shell";
import { EmptyState, PageHeader, SearchInput, Th } from "@/components/shared/primitives";
import { PaginationBar } from "@/components/shared/pagination";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Progress } from "@/components/ui/controls";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { type ApiTestPlan, projectQaApi } from "@/lib/api/projects.api";
import { type ApiRun, type ApiRunGroup, runGroupsApi, runsApi } from "@/lib/api/executions.api";
import { errorMessage } from "@/lib/api/client";
import { useTestProject } from "@/lib/test-cases/use-test-project";
import { atLeast, useAuthed } from "@/lib/session";
import { formatDate, t } from "@/lib/i18n";
import { readinessBadge } from "./readiness";

type PlanStatusFilter = "all" | "active" | "completed" | "archived";
type ReadinessFilter = "all" | "ready" | "at_risk" | "blocked";
type PlanSort = "recent" | "name" | "due_date";

export function TestPlansView() {
  const { workspace } = useAuthed();
  const canEdit = atLeast(workspace?.role, "member");
  const { project } = useTestProject();

  const [plans, setPlans] = React.useState<ApiTestPlan[]>([]);
  const [total, setTotal] = React.useState(0);
  const [runs, setRuns] = React.useState<ApiRun[]>([]);
  const [runGroups, setRunGroups] = React.useState<ApiRunGroup[]>([]);
  const [attachKind, setAttachKind] = React.useState<"all" | "manual" | "automated">("all");
  const [attachSearch, setAttachSearch] = React.useState("");
  const [debouncedAttachSearch, setDebouncedAttachSearch] = React.useState("");
  const [attachLoading, setAttachLoading] = React.useState(false);
  const [loading, setLoading] = React.useState(false);

  const [query, setQuery] = React.useState("");
  const [debouncedQuery, setDebouncedQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<PlanStatusFilter>("all");
  const [readinessFilter, setReadinessFilter] = React.useState<ReadinessFilter>("all");
  const [sortBy, setSortBy] = React.useState<PlanSort>("recent");
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);
  const [expanded, setExpanded] = React.useState<Set<string>>(new Set());

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<ApiTestPlan | null>(null);
  const [name, setName] = React.useState("");
  const [targetVersion, setTargetVersion] = React.useState("");
  const [dueDate, setDueDate] = React.useState("");
  const [status, setStatus] = React.useState<"active" | "completed" | "archived">("active");
  const [description, setDescription] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  const [attachPlan, setAttachPlan] = React.useState<ApiTestPlan | null>(null);
  const [selectedRuns, setSelectedRuns] = React.useState<string[]>([]);

  React.useEffect(() => {
    const id = setTimeout(() => setDebouncedQuery(query.trim()), 250);
    return () => clearTimeout(id);
  }, [query]);

  React.useEffect(() => {
    const tmr = setTimeout(() => setDebouncedAttachSearch(attachSearch.trim()), 250);
    return () => clearTimeout(tmr);
  }, [attachSearch]);

  React.useEffect(() => {
    if (!attachPlan || !project?.id) return;
    let alive = true;
    const cleanQ = debouncedAttachSearch.replace(/^#/, "").trim();
    setAttachLoading(true);
    runsApi
      .list(project.id, {
        kind: attachKind === "all" ? undefined : attachKind,
        q: cleanQ || undefined,
        pageSize: 50,
      })
      .then((res) => {
        if (alive) setRuns(res.data);
      })
      .catch((e) => {
        if (alive) toast.error(errorMessage(e));
      })
      .finally(() => {
        if (alive) setAttachLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [attachPlan, project?.id, attachKind, debouncedAttachSearch]);

  React.useEffect(() => {
    setPage(1);
  }, [debouncedQuery, statusFilter, readinessFilter, sortBy, pageSize]);

  const load = React.useCallback(async () => {
    if (!project?.id) return;
    setLoading(true);
    try {
      const [pRes, rList, gList] = await Promise.all([
        projectQaApi.listPlans(project.id, {
          q: debouncedQuery || undefined,
          status: statusFilter === "all" ? undefined : statusFilter,
          readiness: readinessFilter === "all" ? undefined : readinessFilter,
          sort: sortBy,
          page,
          pageSize,
        }),
        runsApi.list(project.id, { pageSize: 50 }),
        runGroupsApi.list(project.id).catch(() => []),
      ]);
      setPlans(pRes.items);
      setTotal(pRes.total);
      setRuns(rList.data);
      setRunGroups(gList);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [project?.id, debouncedQuery, statusFilter, readinessFilter, sortBy, page, pageSize]);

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

  const openCreate = () => {
    setEditing(null);
    setName("");
    setTargetVersion("");
    setDueDate("");
    setStatus("active");
    setDescription("");
    setDialogOpen(true);
  };

  const openEdit = (plan: ApiTestPlan) => {
    setEditing(plan);
    setName(plan.name);
    setTargetVersion(plan.targetVersion ?? "");
    setDueDate(plan.dueDate ? plan.dueDate.slice(0, 10) : "");
    setStatus(plan.status);
    setDescription(plan.description ?? "");
    setDialogOpen(true);
  };

  const savePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!project?.id || !name.trim()) return;
    setSaving(true);
    try {
      if (editing) {
        await projectQaApi.updatePlan(project.id, editing.id, {
          name: name.trim(),
          targetVersion: targetVersion.trim() || undefined,
          dueDate: dueDate || undefined,
          status,
          description: description.trim(),
        });
        toast.success(t("Test plan updated"));
      } else {
        await projectQaApi.createPlan(project.id, {
          name: name.trim(),
          targetVersion: targetVersion.trim() || undefined,
          dueDate: dueDate || undefined,
          description: description.trim() || undefined,
        });
        toast.success(t("Test plan created"));
      }
      setDialogOpen(false);
      await load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleAttach = async () => {
    if (!project?.id || !attachPlan || !selectedRuns.length) return;
    try {
      await projectQaApi.attachRuns(project.id, attachPlan.id, selectedRuns);
      setAttachPlan(null);
      setSelectedRuns([]);
      toast.success(t("Runs attached to test plan"));
      await load();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const handleDetach = async (planId: string, runId: string) => {
    if (!project?.id) return;
    if (!(await confirmAction({ title: t("Remove this run from the plan?"), description: t("The run itself is kept."), confirmLabel: t("Remove"), tone: "danger" }))) return;
    try {
      await projectQaApi.detachRun(project.id, planId, runId);
      await load();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const handleDelete = async (planId: string) => {
    if (!project?.id) return;
    if (!(await confirmDelete(plans.find((p) => p.id === planId)?.name ?? t("this test plan")))) return;
    try {
      await projectQaApi.deletePlan(project.id, planId);
      toast.success(t("Test plan deleted"));
      await load();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <PageContainer>
      <PageHeader
        title={t("Test Plans & Milestones")}
        description={t("Group multiple test runs under a release milestone and track Go / No-Go readiness.")}
      />

      {!project ? (
        <EmptyState
          icon={<Flag />}
          title={t("No project selected")}
          description={t("Select a project to manage test plans and release milestones.")}
        />
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <SearchInput
              value={query}
              onChange={setQuery}
              placeholder={t("Search test plans or version…")}
              className="w-full sm:w-72"
            />
            <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as PlanStatusFilter)}>
              <SelectTrigger className="w-[calc(50%-4px)] sm:w-[140px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("All statuses")}</SelectItem>
                <SelectItem value="active">{t("Active")}</SelectItem>
                <SelectItem value="completed">{t("Completed")}</SelectItem>
                <SelectItem value="archived">{t("Archived")}</SelectItem>
              </SelectContent>
            </Select>
            <Select value={readinessFilter} onValueChange={(v) => setReadinessFilter(v as ReadinessFilter)}>
              <SelectTrigger className="w-[calc(50%-4px)] sm:w-[190px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="min-w-[190px]">
                <SelectItem value="all" className="whitespace-nowrap">{t("All readiness")}</SelectItem>
                <SelectItem value="ready" className="whitespace-nowrap">{t("Go · Ready")}</SelectItem>
                <SelectItem value="at_risk" className="whitespace-nowrap">{t("At risk")}</SelectItem>
                <SelectItem value="blocked" className="whitespace-nowrap">{t("No-Go · Blocked")}</SelectItem>
              </SelectContent>
            </Select>
            <Select value={sortBy} onValueChange={(v) => setSortBy(v as PlanSort)}>
              <SelectTrigger className="w-[calc(50%-4px)] sm:w-[160px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="recent">{t("Sort: Recent")}</SelectItem>
                <SelectItem value="name">{t("Sort: Name")}</SelectItem>
                <SelectItem value="due_date">{t("Sort: Due date")}</SelectItem>
              </SelectContent>
            </Select>
            {canEdit && (
              <Button size="sm" className="ml-auto" onClick={openCreate}>
                <Plus /> {t("New Test Plan")}
              </Button>
            )}
          </div>

          {loading ? (
            <div className="rounded-xl border border-border bg-surface p-6 text-sm text-muted-foreground">
              {t("Loading test plans...")}
            </div>
          ) : plans.length === 0 && !debouncedQuery && statusFilter === "all" && readinessFilter === "all" ? (
            <div className="rounded-xl border border-dashed border-border-strong">
              <EmptyState
                icon={<Flag />}
                title={t("No test plans yet")}
                description={t("Create a release milestone (e.g. v2.4.0) and attach test runs to track overall readiness.")}
                action={
                  canEdit ? (
                    <Button onClick={openCreate}>
                      <Plus /> {t("New Test Plan")}
                    </Button>
                  ) : undefined
                }
              />
            </div>
          ) : plans.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border-strong">
              <EmptyState
                icon={<Flag />}
                title={t("No test plans match your filters")}
                description={t("Try another search term or reset the status filter.")}
                action={
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setQuery("");
                      setStatusFilter("all");
                      setReadinessFilter("all");
                    }}
                  >
                    {t("Clear filters")}
                  </Button>
                }
              />
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-border bg-surface">
              {/* phones: one card per plan instead of a 760 px wide table */}
              <ul className="divide-y divide-border md:hidden">
                {plans.map((plan) => {
                  const badge = readinessBadge(plan.stats);
                  return (
                    <li key={plan.id} className="px-4 py-3">
                      <div className="flex items-start gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-medium">{plan.name}</span>
                            {plan.targetVersion && (
                              <span className="rounded bg-elevated px-1.5 py-0.5 font-mono text-2xs text-muted-foreground">{plan.targetVersion}</span>
                            )}
                          </div>
                          {plan.description && <p className="mt-0.5 truncate text-xs text-muted-foreground">{plan.description}</p>}
                        </div>
                        <span className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-2xs font-medium ${badge.cls}`}>
                          <badge.Icon className="size-3" />
                          {badge.label}
                        </span>
                      </div>
                      {badge.reason && <p className="mt-1 text-right text-2xs text-muted-foreground">{badge.reason}</p>}
                      {plan.stats.total > 0 && <Progress value={plan.stats.passRate ?? 0} className="mt-2 h-1.5" />}
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-2xs text-muted-foreground">
                        <span>
                          {t("Pass rate")} <span className="tabular font-medium text-foreground">{plan.stats.passRate === null ? "—" : `${plan.stats.passRate}%`}</span>
                        </span>
                        <span>{plan.stats.runCount} {t("runs")}</span>
                        <span className={plan.stats.blockerBugs > 0 ? "text-fail" : ""}>
                          {plan.stats.blockerBugs} {t("blocker bugs")}
                        </span>
                        {plan.dueDate && <span>{formatDate(plan.dueDate)}</span>}
                        {canEdit && (
                          <span className="ml-auto inline-flex items-center gap-1">
                            <Button size="icon-xs" variant="ghost" onClick={() => { setAttachPlan(plan); setSelectedRuns([]); }} title={t("Attach runs")}>
                              <Link2 className="size-3.5" />
                            </Button>
                            <Button size="icon-xs" variant="ghost" onClick={() => openEdit(plan)} title={t("Edit")}>
                              <Pencil className="size-3.5" />
                            </Button>
                            <Button size="icon-xs" variant="ghost" className="text-muted-foreground hover:text-fail" onClick={() => void handleDelete(plan.id)} title={t("Delete")}>
                              <Trash2 className="size-3.5" />
                            </Button>
                          </span>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[760px] text-sm">
                  <thead className="border-b border-border bg-elevated/40">
                    <tr>
                      <Th>{t("Test Plan / Release")}</Th>
                      <Th className="w-44">{t("Pass rate")}</Th>
                      <Th className="w-32">{t("Runs / Bugs")}</Th>
                      <Th className="w-28">{t("Due date")}</Th>
                      <Th className="w-44">{t("Readiness")}</Th>
                      <Th className="w-28">{t("Status")}</Th>
                      {canEdit && <Th className="w-28 text-right">{t("Actions")}</Th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {plans.map((plan) => {
                      const isOpen = expanded.has(plan.id);
                      const badge = readinessBadge(plan.stats);

                      return (
                        <React.Fragment key={plan.id}>
                          <tr
                            onClick={() => toggleExpand(plan.id)}
                            className="cursor-pointer transition-colors hover:bg-hover/60"
                          >
                            <td className="px-3 py-3">
                              <div className="flex items-center gap-2">
                                {isOpen ? (
                                  <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
                                ) : (
                                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                                )}
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-medium text-foreground">{plan.name}</span>
                                    {plan.targetVersion && (
                                      <span className="rounded bg-elevated px-1.5 py-0.5 font-mono text-2xs text-muted-foreground">
                                        {plan.targetVersion}
                                      </span>
                                    )}
                                  </div>
                                  {plan.description && (
                                    <p className="mt-0.5 truncate text-xs text-muted-foreground">{plan.description}</p>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="px-3 py-3">
                              {plan.stats.total > 0 ? (
                                <div className="space-y-1">
                                  <div className="flex justify-between text-xs">
                                    <span className="tabular font-medium">{plan.stats.passRate ?? 0}%</span>
                                    <span className="text-muted-foreground">
                                      {plan.stats.passed}/{plan.stats.total}
                                    </span>
                                  </div>
                                  <Progress value={plan.stats.passRate ?? 0} className="h-1.5" />
                                </div>
                              ) : (
                                <span className="text-xs text-faint">—</span>
                              )}
                            </td>
                            <td className="px-3 py-3 text-xs text-muted-foreground">
                              <div>{plan.stats.runCount} {t("runs")}</div>
                              <div className={plan.stats.blockerBugs > 0 ? "text-fail" : ""}>
                                {plan.stats.blockerBugs} {t("blocker bugs")}
                              </div>
                            </td>
                            <td className="px-3 py-3 text-xs text-muted-foreground">
                              {plan.dueDate ? formatDate(plan.dueDate) : "—"}
                            </td>
                            <td className="px-3 py-3">
                              <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${badge.cls}`}>
                                <badge.Icon className="size-3.5 shrink-0" />
                                {badge.label}
                              </span>
                              {badge.reason && <div className="mt-1 text-2xs text-muted-foreground">{badge.reason}</div>}
                            </td>
                            <td className="px-3 py-3">
                              <span
                                className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                                  plan.status === "completed"
                                    ? "bg-pass/15 text-pass"
                                    : plan.status === "archived"
                                      ? "bg-elevated text-muted-foreground"
                                      : "bg-primary/10 text-primary"
                                }`}
                              >
                                {t(plan.status === "active" ? "Active" : plan.status === "completed" ? "Completed" : "Archived")}
                              </span>
                            </td>
                            {canEdit && (
                              <td className="px-3 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                                <div className="inline-flex items-center gap-1">
                                  <Button
                                    size="icon-xs"
                                    variant="ghost"
                                    onClick={() => {
                                      setAttachPlan(plan);
                                      setSelectedRuns([]);
                                    }}
                                    title={t("Attach runs")}
                                  >
                                    <Link2 className="size-3.5" />
                                  </Button>
                                  <Button size="icon-xs" variant="ghost" onClick={() => openEdit(plan)} title={t("Edit")}>
                                    <Pencil className="size-3.5" />
                                  </Button>
                                  <Button
                                    size="icon-xs"
                                    variant="ghost"
                                    className="text-muted-foreground hover:text-fail"
                                    onClick={() => void handleDelete(plan.id)}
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
                              <td colSpan={canEdit ? 7 : 6} className="p-0">
                                {plan.runs.length === 0 ? (
                                  <div className="flex items-center justify-between px-9 py-2.5 text-xs text-muted-foreground">
                                    <span>{t("No runs attached to this test plan yet.")}</span>
                                    {canEdit && (
                                      <Button
                                        size="xs"
                                        variant="outline"
                                        onClick={() => {
                                          setAttachPlan(plan);
                                          setSelectedRuns([]);
                                        }}
                                      >
                                        <Link2 className="mr-1 size-3" /> {t("Attach runs")}
                                      </Button>
                                    )}
                                  </div>
                                ) : (
                                  <table className="w-full text-xs">
                                    <thead className="border-b border-border bg-elevated/50 text-muted-foreground">
                                      <tr>
                                        <th className="py-2 pl-9 pr-3 text-left font-medium">{t("Linked Run")}</th>
                                        <th className="px-3 py-2 text-left font-medium">{t("Environment")}</th>
                                        <th className="px-3 py-2 text-left font-medium">{t("Results")}</th>
                                        {canEdit && <th className="w-16 px-3 py-2 text-right font-medium" />}
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border">
                                      {plan.runs.map((run) => (
                                        <tr key={run.id} className="hover:bg-hover/40">
                                          <td className="py-2 pl-9 pr-3 font-medium">
                                            <Link
                                              href={`/executions/${run.id}?project=${project.id}`}
                                              className="text-primary hover:underline"
                                            >
                                              #{run.number} · {run.name}
                                            </Link>
                                          </td>
                                          <td className="px-3 py-2 capitalize text-muted-foreground">
                                            {run.environment}
                                          </td>
                                          <td className="px-3 py-2">
                                            <span className="text-pass">{run.passed} pass</span>
                                            <span className="mx-1.5 text-faint">·</span>
                                            <span className="text-fail">{run.failed} fail</span>
                                          </td>
                                          {canEdit && (
                                            <td className="px-3 py-2 text-right">
                                              <button
                                                type="button"
                                                onClick={() => void handleDetach(plan.id, run.id)}
                                                className="rounded p-1 text-muted-foreground hover:bg-hover hover:text-foreground"
                                                title={t("Detach run")}
                                              >
                                                <Unlink className="size-3.5" />
                                              </button>
                                            </td>
                                          )}
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                )}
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

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? t("Edit Test Plan") : t("New Test Plan")}</DialogTitle>
          </DialogHeader>
          <form onSubmit={savePlan}>
            <div className="space-y-3.5 px-6 py-4">
              <div className="space-y-1.5">
                <Label>{t("Name")}</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Release v2.4.0" required />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>{t("Target version")}</Label>
                  <Input value={targetVersion} onChange={(e) => setTargetVersion(e.target.value)} placeholder="v2.4.0" />
                </div>
                <div className="space-y-1.5">
                  <Label>{t("Due date")}</Label>
                  <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
                </div>
              </div>
              {editing && (
                <div className="space-y-1.5">
                  <Label>{t("Status")}</Label>
                  <Select value={status} onValueChange={(v) => setStatus(v as "active" | "completed" | "archived")}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">{t("Active")}</SelectItem>
                      <SelectItem value="completed">{t("Completed")}</SelectItem>
                      <SelectItem value="archived">{t("Archived")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div className="space-y-1.5">
                <Label>{t("Description")}</Label>
                <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                {t("Cancel")}
              </Button>
              <Button type="submit" disabled={saving || !name.trim()}>
                {saving ? t("Saving...") : t("Save")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={attachPlan !== null}
        onOpenChange={(o) => {
          if (!o) {
            setAttachPlan(null);
            setAttachKind("all");
            setAttachSearch("");
            setDebouncedAttachSearch("");
          }
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{t("Attach runs to")} {attachPlan?.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-2.5 border-b border-border px-6 pt-3 pb-3">
            <SearchInput
              value={attachSearch}
              onChange={setAttachSearch}
              placeholder={t("Search by run #number, name, branch, or build...")}
            />
            <div className="flex items-center gap-1.5">
              {(["all", "manual", "automated"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setAttachKind(k)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                    attachKind === k
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-hover hover:text-foreground"
                  }`}
                >
                  {k === "all" ? t("All") : k === "manual" ? t("Manual") : t("Automated")}
                </button>
              ))}
              {attachLoading && (
                <span className="ml-auto text-2xs text-muted-foreground">{t("Searching...")}</span>
              )}
            </div>
          </div>
          <div className="max-h-80 space-y-1.5 overflow-y-auto px-6 py-4">
            {(() => {
              const groupById = new Map(runGroups.map((g) => [g.id, g]));
              const groupPath = (id: string | null | undefined): string => {
                if (!id) return t("Ungrouped");
                const parts: string[] = [];
                const seen = new Set<string>();
                let cur = groupById.get(id);
                while (cur && !seen.has(cur.id)) {
                  seen.add(cur.id);
                  parts.unshift(cur.name);
                  cur = cur.parentId ? groupById.get(cur.parentId) : undefined;
                }
                return parts.length ? parts.join(" / ") : t("Ungrouped");
              };
              if (!attachLoading && runs.length === 0) {
                return <p className="text-xs text-muted-foreground">{t("No matching test runs found.")}</p>;
              }
              return runs.map((run) => {
                const checked = selectedRuns.includes(run.id);
                const isAuto = run.kind === "automated";
                return (
                  <label key={run.id} className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-border px-3 py-2.5 text-xs hover:bg-hover">
                    <input
                      type="checkbox"
                      className="mt-0.5"
                      checked={checked}
                      onChange={(e) =>
                        setSelectedRuns((prev) =>
                          e.target.checked ? [...prev, run.id] : prev.filter((id) => id !== run.id),
                        )
                      }
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-medium text-foreground">#{run.number} · {run.name}</span>
                        <span className="shrink-0 font-mono text-muted-foreground">{run.passed}/{run.total}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-2xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1 rounded bg-elevated px-1.5 py-0.5 font-medium text-foreground">
                          {isAuto ? <Zap className="size-3 text-primary" /> : <Hand className="size-3" />}
                          {isAuto ? t("Automated") : t("Manual")}
                        </span>
                        <span className="inline-flex items-center gap-1 truncate">
                          <FolderClosed className="size-3 shrink-0" />
                          <span className="truncate">{groupPath(run.runGroupId)}</span>
                        </span>
                      </div>
                    </div>
                  </label>
                );
              });
            })()}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAttachPlan(null)}>{t("Cancel")}</Button>
            <Button onClick={() => void handleAttach()} disabled={selectedRuns.length === 0}>
              {t("Attach selected")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}
