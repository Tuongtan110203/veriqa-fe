"use client";
import { confirmDelete } from "@/lib/confirm";
import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Bot,
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  Eye,
  FolderInput,
  GitPullRequest,
  Hand,
  Loader2,
  MoreHorizontal,
  Pencil,
  Play,
  Save,
  Sparkles,
  Trash2,
  X,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/controls";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip } from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, EmptyState } from "@/components/shared/primitives";
import { CaseStatusBadge, PriorityIndicator, ResultBadge, ScriptStatusBadge, TypeTag } from "@/components/shared/status";
import { CodeView } from "@/components/shared/code-view";
import { RunSuiteDialog } from "@/components/shared/run-dialog";
import { errorMessage } from "@/lib/api/client";
import { type ApiCaseRunEntry, runsApi } from "@/lib/api/executions.api";
import type { ApiProject } from "@/lib/api/projects.api";
import { type ApiPriority, type ApiTestCaseDetail, type TestCaseInput, testCasesApi } from "@/lib/api/test-management.api";
import { caseText, parseMarkdownSteps } from "@/lib/test-cases/case-text";
import { PRIORITY_LABEL, RESULT_LABEL, STATUS_LABEL, TYPE_LABEL } from "@/lib/test-cases/labels";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";
import { CaseRunsList } from "./case-runs-list";
import { Gherkin, Markdown } from "./case-text-view";

export type CaseToMove = { id: string; title: string; suiteId: string | null };

/** One test beside the tree: read it, edit it, see its code and its runs. */
export function CaseDetail({
  project,
  caseId,
  canEdit,
  version,
  startEditing,
  onEditing,
  onPick,
  onClose,
  onMove,
  onRunOnCi,
  onChanged,
  onOpenDetails,
}: {
  project: ApiProject;
  caseId: string;
  canEdit: boolean;
  version: number;
  /** A test made a moment ago opens with its text ready to write. */
  startEditing: boolean;
  onEditing: (editing: boolean) => void;
  onPick: (id: string) => void;
  onClose: () => void;
  onMove: (c: CaseToMove) => void;
  /** Missing when the plan does not run tests on GitHub. */
  onRunOnCi?: (test: { id: string; code: string; title: string }) => void;
  onChanged: () => void;
  onOpenDetails: (id: string) => void;
}) {
  const router = useRouter();
  const [active, setActive] = React.useState<ApiTestCaseDetail | null>(null);
  const [runs, setRuns] = React.useState<ApiCaseRunEntry[] | null>(null);
  const [runOpen, setRunOpen] = React.useState(false);
  const [format, setFormat] = React.useState<"classic" | "bdd">("classic");
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState("");
  const [draftTitle, setDraftTitle] = React.useState("");
  const [preview, setPreview] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    onEditing(editing);
    return () => onEditing(false);
  }, [editing, onEditing]);

  const latest = React.useRef({ onClose, startEditing });
  React.useEffect(() => {
    latest.current = { onClose, startEditing };
  });

  React.useEffect(() => {
    let alive = true;
    runsApi
      .caseHistory(project.id, caseId)
      .then((r) => alive && setRuns(r))
      .catch(() => alive && setRuns([]));
    testCasesApi
      .get(project.id, caseId)
      .then((c) => {
        if (!alive) return;
        setActive(c);
        if (latest.current.startEditing) {
          latest.current.startEditing = false;
          setDraft(caseText(c, "classic"));
          setDraftTitle(c.title);
          setEditing(true);
        }
      })
      // gone by now (deleted, or moved out of reach)
      .catch(() => alive && latest.current.onClose());
    return () => {
      alive = false;
    };
  }, [project.id, caseId, version]);

  const startEdit = (c: ApiTestCaseDetail) => {
    setDraft(caseText(c, format));
    setDraftTitle(c.title);
    setEditing(true);
    setPreview(false);
  };

  const save = async () => {
    if (!active) return;
    const title = draftTitle.trim();
    if (title.length < 3) {
      toast.error(t("Title must be at least 3 characters"));
      return;
    }
    let patch: Partial<TestCaseInput>;
    if (format === "bdd") patch = { title, format: "gherkin", body: draft };
    else {
      const parsed = parseMarkdownSteps(draft);
      patch = parsed
        ? { title, format: "steps", body: null, preconditions: parsed.preconditions, steps: parsed.steps }
        : { title, format: "markdown", body: draft };
    }
    setSaving(true);
    try {
      const saved = await testCasesApi.update(project.id, active.id, patch);
      setActive(saved);
      setEditing(false);
      onChanged();
      toast.success(t("{0} saved", { 0: String(saved.code) }), {
        description: patch.format === "steps" ? t("{0} structured steps", { 0: String(saved.steps.length) }) : t("Saved as {0}", { 0: String(patch.format === "gherkin" ? "Gherkin" : "free Markdown") }),
      });
    } catch (e) {
      toast.error(t("Couldn't save"), { description: errorMessage(e) });
    } finally {
      setSaving(false);
    }
  };

  const setPriority = async (p: ApiPriority) => {
    if (!active) return;
    try {
      setActive(await testCasesApi.update(project.id, active.id, { priority: p }));
      onChanged();
      toast.success(t("Priority: {0}", { 0: String(PRIORITY_LABEL[p]) }));
    } catch (e) {
      toast.error(t("Couldn't change priority"), { description: errorMessage(e) });
    }
  };

  const setAutomated = async (automated: boolean) => {
    if (!active || active.automated === automated) return;
    try {
      setActive(await testCasesApi.update(project.id, active.id, { automated }));
      onChanged();
      toast.success(automated ? t("Marked as automated") : t("Marked as manual"), {
        description: automated ? undefined : t("Runs on GitHub CI for its suite or tags leave it out."),
      });
    } catch (e) {
      toast.error(t("Couldn't save"), { description: errorMessage(e) });
    }
  };

  const duplicate = async (c: ApiTestCaseDetail) => {
    try {
      const copy = await testCasesApi.create(project.id, {
        title: `${c.title} (copy)`.slice(0, 300),
        suiteId: c.suite?.id ?? null,
        module: c.module,
        priority: c.priority,
        type: c.type,
        format: c.format,
        preconditions: c.preconditions,
        body: c.body,
        steps: c.steps,
        tags: c.tags,
      });
      onChanged();
      onPick(copy.id);
      toast.success(t("Duplicated as {0}", { 0: String(copy.code) }));
    } catch (e) {
      toast.error(t("Couldn't duplicate"), { description: errorMessage(e) });
    }
  };

  const remove = async (c: ApiTestCaseDetail) => {
    if (!(await confirmDelete(String(c.code), t("It moves to the archive; you can restore it from there.")))) return;
    try {
      await testCasesApi.remove(project.id, c.id);
      onClose();
      onChanged();
      toast(t("Deleted {0}", { 0: String(c.code) }), {
        action: {
          label: t("Undo"),
          onClick: async () => {
            try {
              await testCasesApi.restore(project.id, c.id);
              onChanged();
              onPick(c.id);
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
    <>
      <section className="@container flex h-full min-h-0 min-w-0 flex-col">
        {!active ? (
          <div className="space-y-3 p-5"><Skeleton className="h-4 w-40" /><Skeleton className="h-6 w-3/4" /><Skeleton className="mt-4 h-48" /></div>
        ) : (
          <>
            <div className="border-b border-border px-5 pb-3 pt-4">
              <div className="mb-1.5 flex items-center gap-2 text-xs text-muted-foreground">
                <span className="shrink-0 whitespace-nowrap font-mono">@{active.code}</span>
                <span className="text-faint">·</span>
                <span className="truncate">{project.name} / {active.suite?.name ?? t("No suite")}</span>
                <div className="ml-auto flex shrink-0 items-center gap-1">
                  {editing ? (
                    <>
                      <Button size="xs" variant="ghost" onClick={() => setEditing(false)} disabled={saving}><X />{" "}{t("Cancel")}</Button>
                      <Button size="xs" onClick={() => void save()} disabled={saving}>{saving ? <Loader2 className="animate-spin" /> : <Save />}{" "}{t("Save")}</Button>
                    </>
                  ) : (
                    <>
                      {canEdit && <Button size="xs" variant="ghost" onClick={() => startEdit(active)} aria-label={t("Edit")}><Pencil /><span className="hidden @md:inline">{t("Edit")}</span></Button>}
                      {canEdit && (
                        <Button
                          size="xs"
                          variant="ghost"
                          onClick={() =>
                            onMove({ id: active.id, title: active.title, suiteId: active.suite?.id ?? null })
                          }
                          aria-label={t("Move")}
                        >
                          <FolderInput /><span className="hidden @md:inline">{t("Move")}</span>
                        </Button>
                      )}
                      {canEdit && <Button size="xs" variant="secondary" onClick={() => setRunOpen(true)}><Play />{" "}{t("Run")}</Button>}
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild><Button size="icon-xs" variant="ghost" aria-label={t("More")}><MoreHorizontal /></Button></DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => onOpenDetails(active.id)}><Eye />{" "}{t("Details & history")}</DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => { void navigator.clipboard?.writeText(caseText(active, format)); toast.success("Copied as " + (format === "bdd" ? "Gherkin" : "Markdown")); }}><Copy />{" "}{t("Copy as")}{" "}{format === "bdd" ? t("Gherkin") : t("Markdown")}</DropdownMenuItem>
                          {canEdit && onRunOnCi && active.automated && active.status !== "deprecated" && (
                            <DropdownMenuItem onSelect={() => onRunOnCi({ id: active.id, code: active.code, title: active.title })}><Play /> {t("Run on GitHub CI")}</DropdownMenuItem>
                          )}
                          {canEdit && (
                            <>
                              <DropdownMenuItem onSelect={() => void duplicate(active)}><Copy />{" "}{t("Duplicate")}</DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem variant="destructive" onSelect={() => void remove(active)}><Trash2 />{" "}{t("Delete")}</DropdownMenuItem>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                      <Tooltip content={t("Close")}>
                        <Button size="icon-xs" variant="ghost" onClick={onClose} aria-label={t("Close test")}><X /></Button>
                      </Tooltip>
                    </>
                  )}
                </div>
              </div>
              {editing ? (
                <input value={draftTitle} onChange={(e) => setDraftTitle(e.target.value)} maxLength={300} aria-label={t("Title")} className="w-full rounded-md border border-ring bg-surface px-2 py-1 text-[1.0625rem] font-semibold outline-none" />
              ) : (
                <h2 className="text-[1.0625rem] font-semibold leading-6">{active.title}</h2>
              )}
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <CaseStatusBadge status={STATUS_LABEL[active.status]} />
                {canEdit ? (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button className="rounded-sm px-1 transition hover:bg-hover" aria-label={t("Change priority")}><PriorityIndicator priority={PRIORITY_LABEL[active.priority]} /></button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      {(Object.keys(PRIORITY_LABEL) as ApiPriority[]).map((p) => (
                        <DropdownMenuItem key={p} onSelect={() => void setPriority(p)}><PriorityIndicator priority={PRIORITY_LABEL[p]} /></DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                ) : (
                  <PriorityIndicator priority={PRIORITY_LABEL[active.priority]} />
                )}
                <TypeTag type={TYPE_LABEL[active.type]} />
                {canEdit ? (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button className="rounded-sm transition hover:bg-hover" aria-label={t("Change to automated or manual, now {0}", { 0: active.automated ? t("Automated") : t("Manual") })}>
                        <HowTag automated={active.automated} menu />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      <DropdownMenuItem onSelect={() => void setAutomated(true)}><Zap /> {t("Automated")}{active.automated && <Check className="ml-auto" />}</DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => void setAutomated(false)}><Hand /> {t("Manual")}{!active.automated && <Check className="ml-auto" />}</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                ) : (
                  <HowTag automated={active.automated} />
                )}
                <span className="ml-auto flex items-center gap-1.5 text-xs text-muted-foreground"><Avatar name={active.owner?.name ?? t("Unassigned")} size={18} /> {active.owner?.name ?? t("Unassigned")}</span>
              </div>
            </div>

            <Tabs defaultValue="desc" key={active.id} className="flex min-h-0 flex-1 flex-col">
              <div className="flex items-center justify-between gap-3 border-b border-border px-5">
                <TabsList className="border-b-0">
                  <TabsTrigger value="desc">{t("Description")}</TabsTrigger>
                  <TabsTrigger value="code">
                    {t("Code")}{" "}
                    {(active.linkedScripts.length > 0 || active.automated) && (
                      <span className="ml-1 inline-flex items-center gap-1">
                        <span className="size-1.5 rounded-full bg-run" />
                        {active.linkedScripts.length > 0 && <span className="text-faint">{active.linkedScripts.length}</span>}
                      </span>
                    )}
                  </TabsTrigger>
                  <TabsTrigger value="runs">{t("Runs")}{" "}{runs && <span className="text-faint">{runs.length}</span>}</TabsTrigger>
                </TabsList>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button size="xs" variant="ghost" className="shrink-0" disabled={editing} aria-label={t("Test description format")}>
                      {format === "classic" ? t("Classic") : "BDD"} <ChevronDown />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuLabel>{t("Test description format")}</DropdownMenuLabel>
                    <DropdownMenuRadioGroup value={format} onValueChange={(v) => setFormat(v as "classic" | "bdd")}>
                      <DropdownMenuRadioItem value="classic">{t("Classic (Markdown steps)")}</DropdownMenuRadioItem>
                      <DropdownMenuRadioItem value="bdd">{t("BDD (Gherkin)")}</DropdownMenuRadioItem>
                    </DropdownMenuRadioGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
              <div className="relative min-h-0 flex-1 overflow-y-auto">
                <TabsContent value="desc" className="p-5">
                  {editing ? (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-2xs text-faint">
                          {format === "bdd"
                            ? t("Gherkin · Feature / Scenario / Given / When / Then / And, @tags — saved as text")
                            : t("Markdown · keep “### Steps” and “### Expected Result” to save structured steps")}
                        </span>
                        <div className="flex shrink-0 gap-0.5 rounded-md border border-border bg-elevated p-0.5 text-xs">
                          {([["Write", false], ["Preview", true]] as const).map(([l, v]) => (
                            <button key={l} onClick={() => setPreview(v)} className={cn("rounded-md px-2 py-0.5", preview === v ? "bg-surface text-foreground" : "text-muted-foreground")}>{l}</button>
                          ))}
                        </div>
                      </div>
                      {preview ? (
                        format === "bdd" ? <Gherkin text={draft} /> : <div className="rounded-md border border-border p-3"><Markdown text={draft} /></div>
                      ) : (
                        <Textarea value={draft} onChange={(e) => setDraft(e.target.value)} spellCheck={false} maxLength={50_000} className="min-h-[20rem] font-mono text-[0.78125rem] leading-5" autoFocus aria-label={t("Description")} />
                      )}
                    </div>
                  ) : format === "bdd" ? (
                    <Gherkin text={caseText(active, "bdd")} />
                  ) : (
                    <Markdown text={caseText(active, "classic")} />
                  )}
                </TabsContent>

                <TabsContent value="code" className="space-y-4 p-5">
                  {active.linkedScripts.length ? (
                    active.linkedScripts.map((s) => (
                      <div key={s.id} className="overflow-hidden rounded-xl border border-border bg-surface">
                        <div className="flex flex-wrap items-center gap-2 border-b border-border px-3.5 py-2.5 text-xs">
                          <Zap className="size-3.5 shrink-0 text-primary" />
                          <span className="truncate font-mono font-medium">{s.path}</span>
                          <ScriptStatusBadge status={s.status === "ai_generated" ? "AI Generated" : s.status === "in_review" ? "In Review" : s.status === "approved" ? "Approved" : "Draft"} />
                          <ResultBadge result={RESULT_LABEL[s.lastResult]} />
                          {s.pullRequest && (
                            <a href={s.pullRequest.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
                              <GitPullRequest className="size-3" /> #{s.pullRequest.number} <ExternalLink className="size-2.5" />
                            </a>
                          )}
                          <div className="ml-auto flex items-center gap-1">
                            <Button
                              size="xs"
                              variant="ghost"
                              onClick={() => {
                                void navigator.clipboard?.writeText(s.content);
                                toast.success(t("Copied to clipboard"));
                              }}
                            >
                              <Copy className="size-3" /> {t("Copy")}
                            </Button>
                            <Button size="xs" variant="secondary" onClick={() => router.push(`/automation?project=${project.id}&script=${s.id}`)}>
                              {t("Open in Automation")}
                            </Button>
                          </div>
                        </div>
                        <CodeView code={s.content} compact className="max-h-96" />
                      </div>
                    ))
                  ) : (
                    <EmptyState
                      icon={<Bot />}
                      title={active.automated ? t("Script not linked yet") : t("This is a manual test")}
                      description={t("Generate a Playwright script for this test case with AI, review it, and open a pull request.")}
                      action={
                        canEdit ? (
                          <Button variant="ai" size="sm" onClick={() => router.push(`/automation?project=${project.id}&generateFor=${active.id}`)}>
                            <Sparkles />{" "}{t("Generate Playwright script")}
                          </Button>
                        ) : (
                          <Button variant="secondary" size="sm" onClick={() => router.push(`/automation?project=${project.id}`)}>
                            {t("Open Automation")}
                          </Button>
                        )
                      }
                    />
                  )}
                </TabsContent>

                <TabsContent value="runs" className="p-5">
                  <CaseRunsList projectId={project.id} runs={runs} />
                </TabsContent>
              </div>
            </Tabs>
            {editing && (
              <div className="flex items-center gap-2 border-t border-border bg-elevated/40 px-5 py-2 text-xs text-muted-foreground">
                <Check className="size-3.5" />{" "}{t("Saving adds a version to the test's history.")}
              </div>
            )}
          </>
        )}
      </section>
      {active && <RunSuiteDialog open={runOpen} onOpenChange={setRunOpen} defaultProject={project.id} caseIds={[active.id]} />}
    </>
  );
}

function HowTag({ automated, menu }: { automated: boolean; menu?: boolean }) {
  return (
    <span className={cn("inline-flex h-5 items-center gap-1 rounded-sm border px-1.5 text-2xs", automated ? "border-run/30 text-run" : "border-border text-muted-foreground")}>
      {automated ? <Zap className="size-3 text-primary" /> : <Hand className="size-3" />} {automated ? t("Automated") : t("Manual")}
      {menu && <ChevronDown className="size-3 text-faint" />}
    </span>
  );
}
