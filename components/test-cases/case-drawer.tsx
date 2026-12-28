"use client";
import { confirmDelete } from "@/lib/confirm";
import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Bot, Copy, ExternalLink, FileText, GitPullRequest, History, Loader2, Play, Sparkles, Trash2, Zap } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/controls";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, EmptyState } from "@/components/shared/primitives";
import { CaseStatusBadge, PriorityIndicator, ResultBadge, ScriptStatusBadge, TypeTag } from "@/components/shared/status";
import { errorMessage, isApiError } from "@/lib/api/client";
import type { WorkspaceMember } from "@/lib/api/workspaces.api";
import { type ApiCaseStatus, type ApiPriority, type ApiRevision, type ApiSuite, type ApiTestCaseDetail, testCasesApi } from "@/lib/api/test-management.api";
import { timeAgo } from "@/lib/format";
import { PRIORITY_LABEL, RESULT_LABEL, STATUS_LABEL, STATUSES, TYPE_LABEL } from "@/lib/test-cases/labels";
import { diffRevision } from "@/lib/test-cases/revisions";
import { CaseProperties } from "./case-properties";
import { CaseRunsList } from "./case-runs-list";
import { RunSuiteDialog } from "@/components/shared/run-dialog";
import { type ApiCaseRunEntry, runsApi } from "@/lib/api/executions.api";
import { t } from "@/lib/i18n";

const FIELD_LABEL: Record<string, string> = {
  created: "Created",
  deleted: "Deleted",
  restored: "Restored",
  title: "title",
  suiteId: "suite",
  module: "module",
  priority: "priority",
  type: "type",
  status: "status",
  format: "format",
  preconditions: "preconditions",
  body: "description",
  automated: "automation",
  ownerId: "owner",
  steps: "steps",
  tags: "tags",
};

export function describeRevision(r: ApiRevision) {
  const [first] = r.changedFields;
  if (first === "created" || first === "deleted" || first === "restored") return FIELD_LABEL[first];
  return `Changed ${r.changedFields.map((f) => FIELD_LABEL[f] ?? f).join(", ")}`;
}

export function CaseDrawer({
  projectId,
  caseId,
  canEdit,
  suites,
  members,
  onOpenChange,
  onChanged,
  onOpenCase,
}: {
  projectId: string;
  caseId: string | null;
  canEdit: boolean;
  suites: ApiSuite[];
  members: WorkspaceMember[];
  onOpenChange: (v: boolean) => void;
  onChanged: () => void;
  onOpenCase: (id: string) => void;
}) {
  const router = useRouter();
  const names = React.useMemo(
    () => ({
      suite: (id: string) => suites.find((s) => s.id === id)?.name,
      user: (id: string) => members.find((m) => m.userId === id)?.name,
    }),
    [suites, members],
  );
  const [tc, setTc] = React.useState<ApiTestCaseDetail | null>(null);
  const [revisions, setRevisions] = React.useState<ApiRevision[] | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [runs, setRuns] = React.useState<ApiCaseRunEntry[] | null>(null);
  const [runOpen, setRunOpen] = React.useState(false);
  // Parents pass inline callbacks; keep the latest without re-fetching on every parent render.
  const closeRef = React.useRef(onOpenChange);
  React.useEffect(() => {
    closeRef.current = onOpenChange;
  }, [onOpenChange]);

  const loadRevisions = React.useCallback(
    (id: string) =>
      testCasesApi
        .revisions(projectId, id)
        .then(setRevisions)
        .catch(() => setRevisions([])),
    [projectId],
  );

  React.useEffect(() => {
    setTc(null);
    setRevisions(null);
    setRuns(null);
    if (!caseId) return;
    let alive = true;
    runsApi
      .caseHistory(projectId, caseId)
      .then((r) => alive && setRuns(r))
      .catch(() => alive && setRuns([]));
    testCasesApi
      .get(projectId, caseId)
      .then((c) => {
        if (!alive) return;
        setTc(c);
        void loadRevisions(c.id);
      })
      .catch((e) => {
        if (!alive) return;
        toast.error(isApiError(e, "TEST_CASE_NOT_FOUND") ? t("This test case no longer exists") : t("Couldn't open the test case"), {
          description: isApiError(e, "TEST_CASE_NOT_FOUND") ? undefined : errorMessage(e),
        });
        closeRef.current(false);
      });
    return () => {
      alive = false;
    };
  }, [projectId, caseId, loadRevisions]);

  const patch = async (p: { status?: ApiCaseStatus; priority?: ApiPriority }, msg: string) => {
    if (!tc) return;
    try {
      const saved = await testCasesApi.update(projectId, tc.id, p);
      setTc(saved);
      void loadRevisions(saved.id);
      onChanged();
      toast.success(msg);
    } catch (e) {
      toast.error(t("Couldn't save"), { description: errorMessage(e) });
    }
  };

  const duplicate = async () => {
    if (!tc) return;
    setBusy(true);
    try {
      const copy = await testCasesApi.create(projectId, {
        title: `${tc.title} (copy)`.slice(0, 300),
        suiteId: tc.suite?.id ?? null,
        module: tc.module,
        priority: tc.priority,
        type: tc.type,
        status: "draft",
        format: tc.format,
        preconditions: tc.preconditions,
        body: tc.body,
        steps: tc.steps,
        tags: tc.tags,
        automated: false,
      });
      onChanged();
      onOpenCase(copy.id);
      toast.success(t("Duplicated as {0}", { 0: String(copy.code) }));
    } catch (e) {
      toast.error(t("Couldn't duplicate"), { description: errorMessage(e) });
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!tc) return;
    const { id, code } = tc;
    if (!(await confirmDelete(String(code), t("It moves to the archive; you can restore it from there.")))) return;
    try {
      await testCasesApi.remove(projectId, id);
      onOpenChange(false);
      onChanged();
      toast(t("Deleted {0}", { 0: String(code) }), {
        action: {
          label: t("Undo"),
          onClick: async () => {
            try {
              await testCasesApi.restore(projectId, id);
              onChanged();
              toast.success(t("Restored {0}", { 0: String(code) }));
            } catch (e) {
              toast.error(t("Couldn't restore"), { description: errorMessage(e) });
            }
          },
        },
      });
    } catch (e) {
      toast.error(t("Couldn't delete"), { description: errorMessage(e) });
    }
  };

  return (
    <Sheet open={!!caseId} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-[38.75rem]">
        {!tc ? (
          <div className="space-y-3 p-5">
            <SheetTitle className="sr-only">{t("Loading test case")}</SheetTitle>
            <SheetDescription className="sr-only">{t("Test case details")}</SheetDescription>
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="mt-6 h-40" />
          </div>
        ) : (
          <>
            <div className="border-b border-border px-5 pb-4 pt-4 pr-12">
              <div className="mb-2 flex items-center gap-2 text-xs text-muted-foreground">
                <span className="font-mono">{tc.code}</span>
                {tc.suite && (
                  <>
                    <span className="text-faint">·</span>
                    <span>{tc.suite.name}</span>
                  </>
                )}
                {tc.module && (
                  <>
                    <span className="text-faint">·</span>
                    <span>{tc.module}</span>
                  </>
                )}
              </div>
              <SheetTitle className="text-lg leading-6">{tc.title}</SheetTitle>
              <SheetDescription className="sr-only">{t("Test case details")}</SheetDescription>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {canEdit ? (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button className="rounded-sm px-1 transition hover:bg-hover" aria-label={t("Change status")}><CaseStatusBadge status={STATUS_LABEL[tc.status]} /></button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      {STATUSES.map((s) => (
                        <DropdownMenuItem key={s} onSelect={() => void patch({ status: s }, t("Status: {0}", { 0: String(STATUS_LABEL[s]) }))}><CaseStatusBadge status={STATUS_LABEL[s]} /></DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                ) : (
                  <CaseStatusBadge status={STATUS_LABEL[tc.status]} />
                )}
                <span className="h-3 w-px bg-border" />
                {canEdit ? (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button className="rounded-sm px-1 transition hover:bg-hover" aria-label={t("Change priority")}><PriorityIndicator priority={PRIORITY_LABEL[tc.priority]} /></button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      {(Object.keys(PRIORITY_LABEL) as ApiPriority[]).map((p) => (
                        <DropdownMenuItem key={p} onSelect={() => void patch({ priority: p }, t("Priority: {0}", { 0: String(PRIORITY_LABEL[p]) }))}><PriorityIndicator priority={PRIORITY_LABEL[p]} /></DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                ) : (
                  <PriorityIndicator priority={PRIORITY_LABEL[tc.priority]} />
                )}
                <TypeTag type={TYPE_LABEL[tc.type]} />
                <ResultBadge result={RESULT_LABEL[tc.lastResult]} />
                {tc.automated && (
                  <span className="inline-flex h-5 items-center gap-1 rounded-sm border border-border px-1.5 text-2xs text-muted-foreground">
                    <Zap className="size-3 text-primary" />{" "}{t("Automated")}
                  </span>
                )}
              </div>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {canEdit && (
                  <Button size="sm" onClick={() => setRunOpen(true)}>
                    <Play />{" "}{t("Run")}
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="secondary"
                  className="text-ai"
                  onClick={() =>
                    router.push(
                      tc.linkedScripts.length
                        ? `/automation?project=${projectId}&script=${tc.linkedScripts[0].id}`
                        : `/automation?project=${projectId}&generateFor=${tc.id}`,
                    )
                  }
                >
                  <Bot />{" "}{tc.linkedScripts.length ? t("Open script") : t("Automate with AI")}
                </Button>
                {canEdit && (
                  <>
                    <Button size="sm" variant="ghost" onClick={() => void duplicate()} disabled={busy}>
                      {busy ? <Loader2 className="animate-spin" /> : <Copy />}{" "}{t("Duplicate")}
                    </Button>
                    <Button size="sm" variant="ghost" className="ml-auto text-fail hover:text-fail" onClick={() => void remove()}>
                      <Trash2 />{" "}{t("Delete")}
                    </Button>
                  </>
                )}
              </div>
            </div>

            <Tabs defaultValue="details" key={tc.id} className="flex min-h-0 flex-1 flex-col">
              <div className="px-5">
                <TabsList>
                  <TabsTrigger value="details">{t("Details")}</TabsTrigger>
                  <TabsTrigger value="runs">{t("Runs")}{" "}{runs && <span className="text-faint">{runs.length}</span>}</TabsTrigger>
                  <TabsTrigger value="history">{t("History")}{" "}{revisions && <span className="text-faint">{revisions.length}</span>}</TabsTrigger>
                  <TabsTrigger value="links">
                    {t("Traceability")}
                    {(tc.linkedRequirements.length + tc.linkedScripts.length) > 0 && (
                      <span className="ml-1 text-faint">{tc.linkedRequirements.length + tc.linkedScripts.length}</span>
                    )}
                  </TabsTrigger>
                </TabsList>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto">
                <TabsContent value="details" className="space-y-5 p-5">
                  <div>
                    <h4 className="mb-1.5 text-2xs font-medium text-faint">{t("Preconditions")}</h4>
                    <p className="whitespace-pre-wrap text-sm text-muted-foreground">{tc.preconditions || "—"}</p>
                  </div>
                  {tc.format !== "steps" && tc.body ? (
                    <div>
                      <h4 className="mb-2 text-2xs font-medium text-faint">{tc.format === "gherkin" ? t("Scenario (Gherkin)") : t("Description (Markdown)")}</h4>
                      <pre className="overflow-x-auto whitespace-pre-wrap rounded-md border border-border bg-code p-3 font-mono text-[0.78125rem] leading-5">{tc.body}</pre>
                    </div>
                  ) : (
                    <div>
                      <h4 className="mb-2 text-2xs font-medium text-faint">{t("Steps")}</h4>
                      {tc.steps.length ? (
                        <div className="overflow-hidden rounded-md border border-border">
                          <table className="w-full text-sm">
                            <thead className="bg-elevated/50">
                              <tr className="text-left text-2xs text-faint">
                                <th className="w-8 px-3 py-2 font-medium">#</th>
                                <th className="px-3 py-2 font-medium">{t("Action")}</th>
                                <th className="px-3 py-2 font-medium">{t("Expected result")}</th>
                              </tr>
                            </thead>
                            <tbody>
                              {tc.steps.map((s, i) => (
                                <tr key={i} className="border-t border-border align-top">
                                  <td className="px-3 py-2.5 font-mono text-xs text-faint">{i + 1}</td>
                                  <td className="px-3 py-2.5">
                                    {s.action}
                                    {s.data && <div className="mt-1 font-mono text-2xs text-muted-foreground">{s.data}</div>}
                                  </td>
                                  <td className="px-3 py-2.5 text-muted-foreground">{s.expected || "—"}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground">{t("No steps yet — edit the case in the Suites view.")}</p>
                      )}
                    </div>
                  )}
                  <CaseProperties
                    projectId={projectId}
                    tc={tc}
                    suites={suites}
                    members={members}
                    canEdit={canEdit}
                    onSaved={(saved) => {
                      setTc(saved);
                      void loadRevisions(saved.id);
                      onChanged();
                    }}
                  />
                </TabsContent>

                <TabsContent value="runs" className="p-5">
                  <CaseRunsList projectId={projectId} runs={runs} />
                </TabsContent>

                <TabsContent value="history" className="p-5">
                  {!revisions ? (
                    <Skeleton className="h-24" />
                  ) : !revisions.length ? (
                    <EmptyState icon={<History />} title={t("No history yet")} description={t("Every saved change appears here.")} />
                  ) : (
                    <ol className="relative space-y-4 border-l border-border pl-5">
                      {revisions.map((r, i) => (
                        <li key={r.version} className="relative">
                          <span className="absolute -left-[1.5625rem] top-1 size-2.5 rounded-full border-2 border-surface bg-border-strong" />
                          <div className="flex flex-wrap items-center gap-x-2 text-sm">
                            <span className="font-medium">{describeRevision(r)}</span>
                            <span className="font-mono text-2xs text-faint">v{r.version}</span>
                            {i > 0 && canEdit && (
                              <Button
                                size="xs"
                                variant="ghost"
                                className="ml-auto h-6 px-2 text-2xs"
                                disabled={busy}
                                onClick={async () => {
                                  if (!tc) return;
                                  setBusy(true);
                                  try {
                                    const restored = await testCasesApi.restoreRevision(projectId, tc.id, r.version);
                                    setTc(restored);
                                    void loadRevisions(restored.id);
                                    onChanged();
                                    toast.success(t("Restored to v{v}", { v: r.version }));
                                  } catch (e) {
                                    toast.error(errorMessage(e));
                                  } finally {
                                    setBusy(false);
                                  }
                                }}
                              >
                                {t("Restore")}
                              </Button>
                            )}
                          </div>
                          {diffRevision(r, revisions[i + 1], names).map((c) => (
                            <div key={c.label} className="mt-1 flex flex-wrap items-baseline gap-x-1.5 text-xs">
                              <span className="text-faint">{c.label}</span>
                              {c.lines ? (
                                <ul className="w-full space-y-0.5 pl-2">
                                  {c.lines.map((l) => (
                                    <li key={l} className="break-words font-mono text-muted-foreground">{l}</li>
                                  ))}
                                </ul>
                              ) : c.note ? (
                                <span className="font-mono text-muted-foreground">{c.note}</span>
                              ) : (
                                <>
                                  <span className="text-muted-foreground line-through decoration-faint/60">{c.from}</span>
                                  <span className="text-faint">→</span>
                                  <span className="text-foreground">{c.to}</span>
                                </>
                              )}
                            </div>
                          ))}
                          <div className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                            <Avatar name={r.changedBy?.name ?? t("Deleted user")} size={16} />
                            {r.changedBy?.name ?? t("Deleted user")}
                            <span className="text-faint">·</span>
                            <span suppressHydrationWarning title={new Date(r.createdAt).toLocaleString()}>{timeAgo(r.createdAt)}</span>
                          </div>
                        </li>
                      ))}
                    </ol>
                  )}
                </TabsContent>

                <TabsContent value="links" className="space-y-5 p-5">
                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <h4 className="text-2xs font-medium text-faint">{t("Requirements")}</h4>
                      <Button variant="ghost" size="xs" onClick={() => router.push(`/requirements?project=${projectId}`)}>
                        {t("Open Requirements")}
                      </Button>
                    </div>
                    {tc.linkedRequirements.length ? (
                      <div className="space-y-2">
                        {tc.linkedRequirements.map((r) => (
                          <button
                            key={r.id}
                            onClick={() => router.push(`/requirements?project=${projectId}&req=${r.id}`)}
                            className="flex w-full items-start gap-3 rounded-lg border border-border p-3 text-left transition hover:border-border-strong hover:bg-hover/40"
                          >
                            <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-elevated text-muted-foreground">
                              <FileText className="size-4" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="flex items-center gap-2 text-sm font-medium">
                                <span className="font-mono text-xs text-primary">{r.code}</span>
                                <span className="truncate">{r.title}</span>
                              </span>
                              {r.criteria.length > 0 && (
                                <span className="mt-1.5 flex flex-wrap gap-1.5">
                                  {r.criteria.map((c) => (
                                    <span key={c.id} title={c.text} className="inline-flex items-center gap-1 rounded-tag bg-elevated px-2 py-0.5 text-2xs text-muted-foreground">
                                      <span className="font-mono font-medium text-foreground">{c.code}</span>
                                      <span className="max-w-[12.5rem] truncate">{c.text}</span>
                                    </span>
                                  ))}
                                </span>
                              )}
                            </span>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                        {t("Not linked to a requirement yet. Link cases or generate them from Requirements.")}
                      </div>
                    )}
                  </div>

                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <h4 className="text-2xs font-medium text-faint">{t("Automation scripts")}</h4>
                      {canEdit && (
                        <Button
                          variant="ghost"
                          size="xs"
                          onClick={() => router.push(`/automation?project=${projectId}&generateFor=${tc.id}`)}
                        >
                          <Sparkles className="size-3 text-ai" /> {t("Generate script")}
                        </Button>
                      )}
                    </div>
                    {tc.linkedScripts.length ? (
                      <div className="space-y-2">
                        {tc.linkedScripts.map((s) => (
                          <div key={s.id} className="flex items-center gap-3 rounded-lg border border-border p-3 transition hover:border-border-strong hover:bg-hover/40">
                            <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-elevated text-run">
                              <Zap className="size-4 text-primary" />
                            </span>
                            <button
                              onClick={() => router.push(`/automation?project=${projectId}&script=${s.id}`)}
                              className="min-w-0 flex-1 text-left"
                            >
                              <span className="block truncate font-mono text-xs font-medium text-foreground">{s.path}</span>
                              <span className="mt-1 flex flex-wrap items-center gap-2 text-2xs text-muted-foreground">
                                <ScriptStatusBadge status={s.status === "ai_generated" ? "AI Generated" : s.status === "in_review" ? "In Review" : s.status === "approved" ? "Approved" : "Draft"} />
                                <ResultBadge result={RESULT_LABEL[s.lastResult]} />
                                <span>{t("{n} lines", { n: s.lineCount })}</span>
                              </span>
                            </button>
                            {s.pullRequest && (
                              <a
                                href={s.pullRequest.url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex shrink-0 items-center gap-1 rounded-md border border-border px-2 py-1 text-2xs text-muted-foreground hover:text-foreground"
                              >
                                <GitPullRequest className="size-3" /> #{s.pullRequest.number} <ExternalLink className="size-2.5" />
                              </a>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                        {tc.automated ? t("Marked automated — generate or link a Playwright spec in Automation.") : t("Manual test — generate a Playwright script when ready to automate.")}
                      </div>
                    )}
                  </div>
                </TabsContent>
              </div>
            </Tabs>
          </>
        )}
      </SheetContent>
      {tc && <RunSuiteDialog open={runOpen} onOpenChange={setRunOpen} defaultProject={projectId} caseIds={[tc.id]} />}
    </Sheet>
  );
}
