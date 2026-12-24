"use client";
import { confirmAction, confirmDelete } from "@/lib/confirm";
import * as React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { useRealtime } from "@/lib/realtime";
import { ArrowUpRight, CheckCircle2, ChevronDown, ChevronRight, Copy, Download, FileCode2, FolderClosed, FolderOpen, GitPullRequest, Loader2, MoreHorizontal, Pencil, Play, Save, ShieldCheck, Sparkles, Trash2, TriangleAlert, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tooltip } from "@/components/ui/tooltip";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { EmptyState, PageHeader, SearchInput } from "@/components/shared/primitives";
import { ScriptStatusBadge } from "@/components/shared/status";
import { useAiStatus, usePoll } from "@/lib/ai/use-ai-status";
import { errorMessage, isApiError } from "@/lib/api/client";
import { scriptsApi, type ApiScriptStatus, type ScriptDetail, type ScriptItem } from "@/lib/api/scripts.api";
import { atLeast, useSession } from "@/lib/session";
import { useTestProject } from "@/lib/test-cases/use-test-project";
import type { ScriptStatus } from "@/lib/types";
import { t, timeAgo } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { GenerateScriptDialog } from "./generate-script-dialog";
import { useProjectRole } from "@/lib/projects/use-project-role";

const CodeEditor = dynamic(() => import("./code-editor"), { ssr: false });
const RUN_STATUS = { queued: "Queued", running: "Running", passed: "Passed", failed: "Failed", cancelled: "Cancelled" } as const;

const STATUS: Record<ApiScriptStatus, ScriptStatus> = {
  ai_generated: "AI Generated",
  draft: "Draft",
  in_review: "In Review",
  approved: "Approved",
};
const WORKFLOW_SNIPPET = `on:
  workflow_dispatch:
    inputs:
      spec:
        description: Run only this spec file
        required: false

# in the test step:
      - run: npx playwright test "$SPEC"
        env:
          SPEC: \${{ inputs.spec }}
`;
const fileName = (path: string) => path.split("/").pop()!;

type ScriptTreeFolder = {
  kind: "folder";
  name: string;
  fullPath: string;
  children: ScriptTreeNode[];
  count: number;
};
type ScriptTreeFile = {
  kind: "file";
  name: string;
  script: ScriptItem;
};
type ScriptTreeNode = ScriptTreeFolder | ScriptTreeFile;

type MutableTreeDir = {
  name: string;
  fullPath: string;
  folders: Map<string, MutableTreeDir>;
  files: ScriptTreeFile[];
};

function buildScriptTree(items: ScriptItem[]): ScriptTreeNode[] {
  const root: MutableTreeDir = { name: "", fullPath: "", folders: new Map(), files: [] };
  for (const s of items) {
    const parts = s.path.split("/").filter(Boolean);
    const name = parts.pop() ?? s.path;
    let cur = root;
    let acc = "";
    for (const dir of parts) {
      acc = acc ? `${acc}/${dir}` : dir;
      let next = cur.folders.get(dir);
      if (!next) {
        next = { name: dir, fullPath: acc, folders: new Map(), files: [] };
        cur.folders.set(dir, next);
      }
      cur = next;
    }
    cur.files.push({ kind: "file", name, script: s });
  }
  const toNodes = (node: MutableTreeDir): ScriptTreeNode[] => {
    const folderNodes: ScriptTreeFolder[] = Array.from(node.folders.values())
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((f) => {
        const children = toNodes(f);
        const count = children.reduce((sum, ch) => sum + (ch.kind === "file" ? 1 : ch.count), 0);
        return { kind: "folder", name: f.name, fullPath: f.fullPath, children, count };
      });
    const fileNodes = [...node.files].sort((a, b) => a.name.localeCompare(b.name));
    return [...folderNodes, ...fileNodes];
  };
  return toNodes(root);
}
const PR_STATE = { open: "Open", closed: "Closed", merged: "Merged" } as const;

export function AutomationView() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { workspace } = useSession();
  const { projects, project, loading: projectsLoading } = useTestProject(params.get("project"));
  const projectId = project?.id ?? null;
  const role = useProjectRole(projectId);
  const canEdit = atLeast(role, "member");
  const ai = useAiStatus();

  const [list, setList] = React.useState<ScriptItem[] | null>(null);
  const [search, setSearch] = React.useState("");
  const [activeId, setActiveId] = React.useState<string | null>(params.get("script"));
  const [script, setScript] = React.useState<ScriptDetail | null>(null);
  const [draft, setDraft] = React.useState<{ path: string; content: string; files: ScriptDetail["files"] } | null>(null);
  /** the support file being shown; null = the spec */
  const [tab, setTab] = React.useState<string | null>(null);
  const [jobId, setJobId] = React.useState<string | null>(null);
  const generateFor = params.get("generateFor");
  const [preselected, setPreselected] = React.useState<string[]>([]);
  const [generating, setGenerating] = React.useState(false);

  React.useEffect(() => {
    if (generateFor && canEdit && projectId) {
      setPreselected([generateFor]);
      setGenerating(true);
      router.replace(`${pathname}?project=${projectId}`, { scroll: false });
    }
  }, [generateFor, canEdit, projectId, pathname, router]);
  const [busy, setBusy] = React.useState("");
  const [version, setVersion] = React.useState(0);
  const [collapsedDirs, setCollapsedDirs] = React.useState<Set<string>>(new Set());
  const toggleDir = (dir: string) =>
    setCollapsedDirs((prev) => {
      const next = new Set(prev);
      if (next.has(dir)) next.delete(dir);
      else next.add(dir);
      return next;
    });

  useRealtime("automation", () => setVersion((v) => v + 1));

  React.useEffect(() => {
    setList(null);
    setScript(null);
    setDraft(null);
    setJobId(null);
  }, [projectId]);

  React.useEffect(() => {
    if (!projectId) return;
    let stale = false;
    scriptsApi
      .list(projectId)
      .then((rows) => {
        if (stale) return;
        setList(rows);
        setActiveId((cur) => (cur && rows.some((r) => r.id === cur) ? cur : (rows[0]?.id ?? null)));
      })
      .catch((e) => !stale && toast.error(errorMessage(e)));
    return () => {
      stale = true;
    };
  }, [projectId, version]);

  React.useEffect(() => setTab(null), [activeId]);

  React.useEffect(() => {
    setDraft(null);
    if (!projectId || !activeId || !list?.some((r) => r.id === activeId)) return setScript(null);
    let stale = false;
    scriptsApi
      .get(projectId, activeId)
      .then((s) => !stale && setScript(s))
      .catch((e) => !stale && toast.error(errorMessage(e)));
    return () => {
      stale = true;
    };
    // `list === null` only matters for the first load; later list refreshes must not drop an edit
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, activeId, list === null]);

  // an open pull request may have been merged on GitHub since the last visit
  const syncId = canEdit && script?.pullRequest?.state === "open" ? script.id : null;
  React.useEffect(() => {
    if (!projectId || !syncId) return;
    scriptsApi
      .sync(projectId, syncId)
      .then((s) => {
        setScript((cur) => (cur?.id === s.id ? s : cur));
        setList((rows) => rows?.map((r) => (r.id === s.id ? s : r)) ?? null);
      })
      .catch(() => undefined); // the stored state stays
  }, [projectId, syncId]);

  // results of a started run arrive from CI through the reporter
  const waiting = script?.lastRun?.status === "queued" || script?.lastRun?.status === "running";
  usePoll(
    waiting,
    async () => {
      if (!projectId || !script) return;
      const next = await scriptsApi.get(projectId, script.id).catch(() => null);
      if (!next) return;
      setScript((cur) => (cur?.id === next.id ? next : cur));
      setList((rows) => rows?.map((r) => (r.id === next.id ? next : r)) ?? null);
    },
    5000,
  );

  usePoll(!!jobId, async () => {
    if (!projectId || !jobId) return;
    const job = await scriptsApi.job(projectId, jobId).catch(() => null);
    if (!job || job.status === "queued" || job.status === "running") return;
    setJobId(null);
    if (job.status === "failed") return void toast.error(t("Could not generate the script"), { description: job.error ?? undefined });
    toast.success(t("Script generated"));
    const rows = await scriptsApi.list(projectId);
    setList(rows);
    if (job.scriptId) setActiveId(job.scriptId);
  });

  const open = async (id: string) => {
    if (draft && !(await confirmAction({ title: t("Discard your unsaved changes?"), confirmLabel: t("Discard"), tone: "danger" }))) return;
    setActiveId(id);
  };

  /** Replace the open script (and its row in the list) with what the server returned. */
  const apply = (s: ScriptDetail) => {
    setScript(s);
    setList((rows) => rows?.map((r) => (r.id === s.id ? s : r)) ?? null);
  };

  const run = async (name: string, work: () => Promise<void>) => {
    setBusy(name);
    try {
      await work();
    } catch (e) {
      if (isApiError(e, "SCRIPT_WORKFLOW_NO_SPEC_INPUT"))
        toast.error(errorMessage(e), { duration: 12000, action: { label: t("Copy YAML"), onClick: () => void navigator.clipboard?.writeText(WORKFLOW_SNIPPET) } });
      else if (isApiError(e, "SCRIPT_REPO_NOT_CONNECTED"))
        toast.error(errorMessage(e), { action: { label: t("Connect CI"), onClick: () => router.push("/executions") } });
      else toast.error(isApiError(e) && e.fields.path ? e.fields.path : errorMessage(e));
    } finally {
      setBusy("");
    }
  };

  const save = () =>
    run("save", async () => {
      apply(
        await scriptsApi.update(projectId!, script!.id, {
          path: draft!.path.trim(),
          content: draft!.content,
          files: draft!.files.map(({ path, content }) => ({ path, content })),
        }),
      );
      setDraft(null);
    });
  const approve = () => run("approve", async () => apply(await scriptsApi.approve(projectId!, script!.id)));
  const pullRequest = () =>
    run("pr", async () => {
      const s = await scriptsApi.pullRequest(projectId!, script!.id);
      apply(s);
      toast.success(t("Pull request #{n} is up to date", { n: s.pullRequest!.number }), {
        action: { label: t("Open"), onClick: () => window.open(s.pullRequest!.url, "_blank", "noopener") },
      });
    });
  const runOnCi = () => {
    // GitHub can only run code that is in the repository
    if (!script!.pullRequest) {
      toast.info(t("Open a pull request first"), {
        description: script!.status === "approved" ? t("Run uses the code that is in your repository.") : t("Approve the script, open a pull request, then run it."),
      });
      return;
    }
    if (script!.status !== "approved" && script!.pullRequest.state === "open") toast.info(t("Running the last pushed version — your newer edits are not on GitHub yet."));
    void run("run", async () => {
      apply(await scriptsApi.run(projectId!, script!.id));
      toast.success(t("Started on GitHub CI"), { description: t("Results show up here and in Test Executions when the run finishes.") });
    });
  };
  const remove = async () => {
    if (!(await confirmDelete(fileName(script!.path)))) return;
    void run("delete", async () => {
      await scriptsApi.remove(projectId!, script!.id);
      setActiveId(null);
      setScript(null);
      setVersion((v) => v + 1);
    });
  };
  // what the editor area shows: the spec, or one of the support files
  const files = draft?.files ?? script?.files ?? [];
  const support = files.find((f) => f.path === tab) ?? null;
  const code = support ? support.content : (draft?.content ?? script?.content ?? "");
  const edit = (content: string) =>
    setDraft((d) => d && (support ? { ...d, files: d.files.map((f) => (f.path === support.path ? { ...f, content } : f)) } : { ...d, content }));
  const download = () => {
    const url = URL.createObjectURL(new Blob([code], { type: "text/plain" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName(support?.path ?? script!.path);
    a.click();
    URL.revokeObjectURL(url);
  };

  const shown = list?.filter((s) => `${s.path} ${s.testCases.map((c) => c.code).join(" ")}`.toLowerCase().includes(search.trim().toLowerCase()));
  const canGenerate = canEdit && !!projectId && ai.ready && !jobId;

  return (
    // same header, margins and AI notice as the other pages; the editor fills the rest of the screen
    <div className="flex h-full min-h-[560px] flex-col px-4 pb-4 pt-4 sm:px-6 sm:pt-5 lg:px-8 xl:px-10">
      <PageHeader
        className="pb-4"
        title={t("Automation Scripts")}
        description={t("Playwright tests written from your test cases, reviewed here and sent to GitHub as pull requests.")}
        actions={
          canEdit && (
            <Button variant="ai" onClick={() => setGenerating(true)} disabled={!canGenerate}>
              {jobId ? <Loader2 className="animate-spin" /> : <Sparkles />} {jobId ? t("AI is writing…") : t("Generate with AI")}
            </Button>
          )
        }
      />
      {canEdit && !ai.loading && !ai.ready && (
        <div className="mb-4 flex items-center gap-3 rounded-xl border border-ai-border bg-ai-soft px-4 py-3 text-sm">
          <Sparkles className="size-4 shrink-0 text-ai" />
          <span className="min-w-0 flex-1">
            <span className="font-medium">{t("AI is coming soon.")}</span>{" "}
            <span className="text-muted-foreground">{t("Script generation will be ready as soon as AI is switched on.")}</span>
          </span>
        </div>
      )}

      {!projectsLoading && !projects.length ? (
        <EmptyState icon={<FileCode2 />} title={t("Create a project first")} description={t("Scripts belong to a project.")} />
      ) : (
        <div className="grid min-h-0 flex-1 grid-cols-1 grid-rows-[minmax(0,35%)_minmax(0,1fr)] overflow-hidden rounded-xl border border-border bg-surface md:grid-cols-[300px_1fr] md:grid-rows-1">
          <aside className="flex min-h-0 flex-col border-b border-border md:border-b-0 md:border-r">
            <div className="flex h-14 shrink-0 items-center border-b border-border px-3">
              <SearchInput value={search} onChange={setSearch} placeholder={t("Filter by file or case")} className="w-full [&_input]:h-9" />
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-2">
              {!shown ? (
                <p className="px-2 py-6 text-center text-xs text-muted-foreground">{t("Loading…")}</p>
              ) : !shown.length ? (
                <p className="px-2 py-6 text-center text-xs text-muted-foreground">{list?.length ? t("No files match.") : t("No scripts yet. Generate one from your test cases.")}</p>
              ) : (
                (() => {
                  const tree = buildScriptTree(shown);
                  const renderNodes = (nodes: ScriptTreeNode[], depth = 0): React.ReactNode =>
                    nodes.map((node) => {
                      if (node.kind === "folder") {
                        const closed = !search.trim() && collapsedDirs.has(node.fullPath);
                        return (
                          <div key={`dir:${node.fullPath}`}>
                            <button
                              type="button"
                              onClick={() => toggleDir(node.fullPath)}
                              style={{ paddingLeft: `${8 + depth * 12}px` }}
                              className="flex h-8 w-full items-center gap-1.5 rounded-md pr-2 text-left text-xs font-medium text-muted-foreground transition hover:bg-hover/60 hover:text-foreground"
                            >
                              {closed ? (
                                <ChevronRight className="size-3.5 shrink-0" />
                              ) : (
                                <ChevronDown className="size-3.5 shrink-0" />
                              )}
                              {closed ? (
                                <FolderClosed className="size-3.5 shrink-0 text-muted-foreground" />
                              ) : (
                                <FolderOpen className="size-3.5 shrink-0 text-primary" />
                              )}
                              <span className="truncate font-mono">{node.name}</span>
                              <span className="ml-auto text-2xs text-faint">{node.count}</span>
                            </button>
                            {!closed && renderNodes(node.children, depth + 1)}
                          </div>
                        );
                      }
                      const s = node.script;
                      return (
                        <button
                          key={s.id}
                          onClick={() => open(s.id)}
                          aria-current={s.id === activeId}
                          style={{ paddingLeft: `${8 + depth * 12}px` }}
                          className={cn(
                            "mb-0.5 flex w-full flex-col rounded-md py-2 pr-2 text-left transition focus-visible:-outline-offset-2",
                            s.id === activeId ? "bg-primary-soft" : "hover:bg-hover/60",
                          )}
                        >
                          <div className="flex items-center gap-1.5">
                            <FileCode2 className={cn("size-3.5 shrink-0", s.id === activeId ? "text-primary" : "text-muted-foreground")} />
                            <span className="truncate font-mono text-xs font-medium" title={s.path}>{node.name}</span>
                          </div>
                          <div className="mt-1.5 flex items-center gap-2 pl-5">
                            <ScriptStatusBadge status={STATUS[s.status]} />
                            {/* the first case and how many more: a cut-off list of codes says less */}
                            {s.testCases.length > 0 && (
                              <span className="ml-auto shrink-0 font-mono text-2xs text-faint" title={s.testCases.map((c) => c.code).join(", ")}>
                                {s.testCases[0].code}{s.testCases.length > 1 && ` +${s.testCases.length - 1}`}
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    });
                  return renderNodes(tree);
                })()
              )}
            </div>
          </aside>

          <section className="flex min-h-0 min-w-0 flex-col bg-code">
            {!script ? (
              <div className="flex flex-1 items-center justify-center p-6 text-center text-sm text-muted-foreground">
                {jobId ? <span className="flex items-center gap-2 text-ai"><Loader2 className="size-4 animate-spin" /> {t("AI is writing…")}</span> : t("Pick a script, or generate one from your test cases.")}
              </div>
            ) : (
              <>
                <div className="flex min-h-14 flex-wrap items-center gap-2 border-b border-border bg-surface px-4 py-2">
                  {draft ? (
                    <Input value={draft.path} onChange={(e) => setDraft({ ...draft, path: e.target.value })} aria-label={t("File path")} className="h-8 min-w-0 flex-1 font-mono text-xs" />
                  ) : (
                    <div className="flex min-w-0 flex-1 items-center gap-1 max-sm:min-w-full">
                      <span className="truncate font-mono text-[13px] font-medium" title={script.path}>{script.path}</span>
                      <Tooltip content={t("Copy code")}>
                        <Button size="icon-xs" variant="ghost" className="shrink-0" aria-label={t("Copy code")} onClick={() => void navigator.clipboard?.writeText(code).then(() => toast.success(t("Code copied")))}>
                          <Copy />
                        </Button>
                      </Tooltip>
                    </div>
                  )}
                  {draft ? (
                    <>
                      <Button size="sm" variant="ghost" onClick={() => setDraft(null)}>{t("Discard")}</Button>
                      <Button size="sm" onClick={() => void save()} disabled={!draft.content.trim() || !!busy}>
                        {busy === "save" ? <Loader2 className="animate-spin" /> : <Save />} {t("Save")}
                      </Button>
                    </>
                  ) : (
                    <>
                      {canEdit && (
                        <>
                          <Button size="sm" variant="ghost" onClick={() => setDraft({ path: script.path, content: script.content, files: script.files })}><Pencil /> {t("Edit")}</Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={runOnCi}
                            disabled={!!busy || waiting}
                            title={!script.pullRequest ? t("Open a pull request first") : script.pullRequest.state === "open" ? t("Runs on the pull request branch") : t("Runs on the main branch")}
                          >
                            {busy === "run" || waiting ? <Loader2 className="animate-spin" /> : <Play />} {t("Run")}
                          </Button>
                          {script.status !== "approved" ? (
                            <Button size="sm" onClick={() => void approve()} disabled={!!busy}>
                              {busy === "approve" ? <Loader2 className="animate-spin" /> : <ShieldCheck />} {t("Approve")}
                            </Button>
                          ) : (
                            <Button size="sm" onClick={() => void pullRequest()} disabled={!!busy}>
                              {busy === "pr" ? <Loader2 className="animate-spin" /> : <GitPullRequest />}
                              {script.pullRequest?.state === "open" ? t("Update pull request") : t("Open pull request")}
                            </Button>
                          )}
                        </>
                      )}
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button size="icon-sm" variant="ghost" aria-label={t("More actions")}><MoreHorizontal /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={download}><Download /> {t("Download")}</DropdownMenuItem>
                          {canEdit && (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem variant="destructive" disabled={!!busy} onSelect={() => void remove()}><Trash2 /> {t("Delete script")}</DropdownMenuItem>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-border bg-surface px-4 py-2 text-xs text-muted-foreground">
                  <ScriptStatusBadge status={STATUS[script.status]} />
                  {script.testCases.map((c) => (
                    <Link key={c.id} href={`/test-cases?project=${script.projectId}&open=${c.id}`} title={c.title} className="font-mono text-primary hover:underline">
                      {c.code}
                    </Link>
                  ))}
                  {script.pullRequest && (
                    <a href={script.pullRequest.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-foreground">
                      <GitPullRequest className="size-3.5" /> {script.pullRequest.repo} #{script.pullRequest.number} · {t(PR_STATE[script.pullRequest.state])}
                    </a>
                  )}
                  {script.lastRun && (
                    <Link
                      href={`/executions/${script.lastRun.id}?project=${script.projectId}`}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-2xs font-medium transition hover:opacity-90",
                        script.lastRun.status === "passed"
                          ? "border-pass/30 bg-pass/10 text-pass"
                          : script.lastRun.status === "failed"
                            ? "border-fail/30 bg-fail/10 text-fail"
                            : "border-run/30 bg-run/10 text-run",
                      )}
                    >
                      {script.lastRun.status === "passed" ? (
                        <CheckCircle2 className="size-3 shrink-0" />
                      ) : script.lastRun.status === "failed" ? (
                        <XCircle className="size-3 shrink-0" />
                      ) : (
                        <Loader2 className="size-3 shrink-0 animate-spin" />
                      )}
                      <span>
                        {t("Run #{n}", { n: script.lastRun.number })} · {t(RUN_STATUS[script.lastRun.status])}
                      </span>
                      {(script.lastRun.passed > 0 || script.lastRun.failed > 0) && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-background/80 px-2 py-0.5 text-2xs font-medium text-foreground">
                          <span className="text-pass">{t("{n} passed", { n: script.lastRun.passed })}</span>
                          <span className="text-faint">·</span>
                          <span className={script.lastRun.failed > 0 ? "text-fail" : "text-muted-foreground"}>
                            {t("{n} failed", { n: script.lastRun.failed })}
                          </span>
                        </span>
                      )}
                      <ArrowUpRight className="size-3 shrink-0 opacity-70" />
                    </Link>
                  )}
                  <span className="ml-auto text-faint">{t("{n} lines", { n: script.lineCount })} · {timeAgo(script.updatedAt)}</span>
                </div>

                {script.notes.length > 0 && !draft && (
                  <details className="group border-b border-border bg-ai-soft px-4 py-2 text-xs" open={script.status === "ai_generated"}>
                    <summary className="flex cursor-pointer list-none items-center gap-1.5 font-medium [&::-webkit-details-marker]:hidden">
                      <ChevronRight className="size-3.5 shrink-0 text-faint transition-transform group-open:rotate-90" />
                      <TriangleAlert className="size-3.5 text-warn" /> {t("Check before approving ({n})", { n: script.notes.length })}
                    </summary>
                    <ul className="mt-1.5 max-h-32 list-disc space-y-0.5 overflow-y-auto pl-5 text-muted-foreground">
                      {script.notes.map((n, i) => <li key={i}>{n}</li>)}
                    </ul>
                  </details>
                )}

                {script.contextFiles.length > 0 && !draft && (
                  <details className="group border-b border-border bg-surface px-4 py-2 text-xs text-muted-foreground">
                    <summary className="flex cursor-pointer list-none items-center gap-1.5 hover:text-foreground [&::-webkit-details-marker]:hidden"><ChevronRight className="size-3.5 shrink-0 text-faint transition-transform group-open:rotate-90" />{t("Written after reading {n} files of your repository", { n: script.contextFiles.length })}</summary>
                    <ul className="mt-1.5 max-h-28 overflow-y-auto pl-5 font-mono text-2xs">
                      {script.contextFiles.map((p) => <li key={p}>{p}</li>)}
                    </ul>
                  </details>
                )}
                {files.length > 0 && (
                  <div className="flex shrink-0 items-center overflow-x-auto border-b border-border bg-surface" role="tablist" aria-label={t("Files in this change")}>
                    <span className="shrink-0 border-r border-border px-3 py-2 text-2xs font-medium text-muted-foreground">
                      {t("Files changed ({n})", { n: files.length + 1 })}
                    </span>
                    {[{ path: script.path, isNew: !script.pullRequest, spec: true }, ...files.map((f) => ({ ...f, spec: false }))].map((f) => {
                      const on = f.spec ? !support : support?.path === f.path;
                      return (
                        <button
                          key={f.path}
                          role="tab"
                          aria-selected={on}
                          title={f.path}
                          onClick={() => setTab(f.spec ? null : f.path)}
                          className={cn(
                            "flex shrink-0 items-center gap-1.5 border-r border-border px-3 py-2 font-mono text-xs transition",
                            on
                              ? "border-b-2 border-b-primary bg-code font-semibold text-foreground"
                              : "text-muted-foreground hover:bg-hover/40 hover:text-foreground",
                          )}
                        >
                          <FileCode2 className={cn("size-3.5 shrink-0", on ? "text-primary" : "text-muted-foreground")} />
                          <span>{fileName(f.path)}</span>
                          <span
                            className={cn(
                              "rounded-full border px-1.5 py-0.2 font-sans text-2xs font-medium",
                              f.spec
                                ? "border-primary/30 bg-primary/10 text-primary"
                                : f.isNew
                                  ? "border-pass/30 bg-pass/10 text-pass"
                                  : "border-warn/30 bg-warn/15 text-warn",
                            )}
                          >
                            {f.spec ? t("Spec") : f.isNew ? t("New") : t("Changed")}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="min-h-0 flex-1">
                  <CodeEditor path={`${script.id}/${support?.path ?? script.path}`} value={code} readOnly={!draft} onChange={edit} label={t("Script code")} />
                </div>
              </>
            )}
          </section>
        </div>
      )}

      {projectId && <GenerateScriptDialog open={generating} onOpenChange={(v) => { setGenerating(v); if (!v) setPreselected([]); }} projectId={projectId} initialCaseIds={preselected} onStarted={setJobId} />}
    </div>
  );
}
