"use client";
/**
 * PR Impact: the pull requests of the project's repositories, and for each what it may break, which tests to
 * run, which tests are missing, and what to watch across repositories (change sets, contracts).
 */
import { confirmAction } from "@/lib/confirm";
import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { useRealtime } from "@/lib/realtime";
import {
  AlertTriangle,
  Boxes,
  Check,
  CheckCircle2,
  ChevronRight,
  CircleCheck,
  ExternalLink,
  FileCode2,
  GitBranch,
  GitMerge,
  GitPullRequest,
  GitPullRequestClosed,
  Link2,
  ListChecks,
  ListPlus,
  Loader2,
  MessageSquare,
  MoreHorizontal,
  Play,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShieldX,
  Sparkles,
  Timer,
  Unlink,
  X,
} from "lucide-react";
import { PageContainer } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState, PageHeader } from "@/components/shared/primitives";
import { RunSuiteDialog } from "@/components/shared/run-dialog";
import { WebhookDialog } from "@/components/pull-requests/webhook-dialog";
import { ServicesDialog } from "@/components/pull-requests/services-dialog";
import { ServiceGraph, type Mark } from "@/components/pull-requests/service-graph";
import { type ServiceGraph as Graph, servicesApi } from "@/lib/api/services.api";
import { useAiStatus } from "@/lib/ai/use-ai-status";
import { errorMessage, isApiError } from "@/lib/api/client";
import {
  pullRequestsApi,
  type ImpactedTest as PrAnalysisTest,
  type PrAnalysis,
  type PrChange,
  type PrDetail,
  type PrList,
  type PrListItem,
  type RiskLevel,
} from "@/lib/api/pull-requests.api";
import { atLeast, useSession } from "@/lib/session";
import { useTestProject } from "@/lib/test-cases/use-test-project";
import { t, timeAgo } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useProjectRole } from "@/lib/projects/use-project-role";

const RISK: Record<RiskLevel, { label: string; text: string; soft: string; bar: string; Icon: typeof ShieldCheck }> = {
  low: { label: "Low risk", text: "text-pass", soft: "bg-pass/10", bar: "bg-pass", Icon: ShieldCheck },
  medium: { label: "Medium risk", text: "text-flaky", soft: "bg-flaky/10", bar: "bg-flaky", Icon: ShieldAlert },
  high: { label: "High risk", text: "text-fail", soft: "bg-fail/10", bar: "bg-fail", Icon: ShieldX },
};
const STATE: Record<PrDetail["state"], { label: string; cls: string; Icon: typeof GitPullRequest }> = {
  open: { label: "Open", cls: "text-pass", Icon: GitPullRequest },
  merged: { label: "Merged", cls: "text-ai", Icon: GitMerge },
  closed: { label: "Closed", cls: "text-muted-foreground", Icon: GitPullRequestClosed },
};
const duration = (ms: number | null) => (ms === null ? null : ms < 60_000 ? `${Math.max(1, Math.round(ms / 1000))} s` : `${Math.round(ms / 60_000)} min`);
const shortRepo = (repo: string) => repo.split("/")[1] ?? repo;

/** Risk as icon + words + score: never colour alone. */
function RiskBadge({ level, score, size = "sm" }: { level: RiskLevel; score: number; size?: "sm" | "md" }) {
  const r = RISK[level];
  return (
    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full font-medium", r.soft, r.text, size === "md" ? "h-7 px-2.5 text-xs" : "h-5 px-2 text-2xs")}>
      <r.Icon className={size === "md" ? "size-3.5" : "size-3"} /> {t(r.label)} · {score}
    </span>
  );
}

function StateBadge({ state }: { state: PrDetail["state"] }) {
  const s = STATE[state];
  return (
    <span className={cn("inline-flex items-center gap-1 text-xs font-medium", s.cls)}>
      <s.Icon className="size-3.5" /> {t(s.label)}
    </span>
  );
}

export function PrImpactView() {
  const router = useRouter();
  const params = useSearchParams();
  const { projects, project, loading: projectsLoading } = useTestProject(params.get("project"));
  const projectId = project?.id ?? null;
  const role = useProjectRole(projectId);
  const canEdit = atLeast(role, "member");
  const isAdmin = atLeast(role, "admin");
  const ai = useAiStatus();
  const workspaceId = useSession().workspace?.id;

  const [list, setList] = React.useState<PrList | null>(null);
  const [scope, setScope] = React.useState<"open" | "all">("open");
  const [query, setQuery] = React.useState("");
  const [activeId, setActiveId] = React.useState<string | null>(params.get("pr"));
  // a notification link opens its pull request, also when this page is already open
  const linked = params.get("pr");
  React.useEffect(() => {
    if (linked) setActiveId(linked);
  }, [linked]);
  const [pr, setPr] = React.useState<PrDetail | null>(null);
  const [busy, setBusy] = React.useState("");
  const [running, setRunning] = React.useState(false);
  const [reposOpen, setReposOpen] = React.useState(false);
  const [linking, setLinking] = React.useState(false);
  const [graph, setGraph] = React.useState<Graph | null>(null);

  const load = React.useCallback(async () => {
    if (!projectId) return;
    try {
      const [res, g] = await Promise.all([pullRequestsApi.list(projectId, scope), servicesApi.graph(projectId).catch(() => null)]);
      setList(res);
      setGraph(g);
      setActiveId((cur) => (cur && res.items.some((p) => p.id === cur) ? cur : (res.items[0]?.id ?? null)));
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }, [projectId, scope]);
  React.useEffect(() => {
    setList(null);
    setPr(null);
    setGraph(null);
    void load();
  }, [load]);
  useRealtime("pull_requests", () => {
    void load();
    refreshDetailRef.current();
  });

  const refreshDetailRef = React.useRef<() => void>(() => undefined);
  const refreshDetail = React.useCallback(() => {
    if (!projectId || !activeId) return;
    pullRequestsApi
      .get(projectId, activeId)
      .then(setPr)
      .catch(() => undefined);
  }, [projectId, activeId]);
  refreshDetailRef.current = refreshDetail;
  React.useEffect(() => {
    setPr(null);
    refreshDetail();
  }, [refreshDetail]);

  // an analysis runs on the server for a minute or more: follow it until it ends (realtime may not reach us)
  const working = !!pr?.analyzing || (list?.connected ? list.items.some((p) => p.analyzing) : false);
  React.useEffect(() => {
    if (!working) return;
    const timer = window.setInterval(() => {
      void load();
      refreshDetail();
    }, 4000);
    return () => window.clearInterval(timer);
  }, [working, load, refreshDetail]);
  const startAnalyze = () => void act("analyze", () => pullRequestsApi.analyze(projectId!, pr!.id));

  /** Runs one action; the pull request and its row in the list follow what comes back. */
  const act = async (name: string, work: () => Promise<PrDetail>) => {
    setBusy(name);
    try {
      const next = await work();
      setPr(next);
      setList((l) =>
        l && l.connected
          ? {
              ...l,
              items: l.items.map((p) =>
                p.id === next.id
                  ? {
                      ...p,
                      state: next.state,
                      analyzing: next.analyzing,
                      changeSet: next.changeSet ? { id: next.changeSet.id, size: next.changeSet.members.length + 1 } : null,
                      analysis: next.analysis && {
                        riskScore: next.analysis.riskScore,
                        riskLevel: next.analysis.riskLevel,
                        selectedTests: next.analysis.selectedTests,
                        totalTests: next.analysis.totalTests,
                        outdated: next.analysis.outdated,
                        services: next.analysis.services.filter((x) => x.role === "changed").map((x) => x.name),
                      },
                    }
                  : p,
              ),
            }
          : l,
      );
      return next;
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy("");
    }
  };

  const sync = async () => {
    setBusy("sync");
    try {
      await pullRequestsApi.sync(projectId!).then((synced) => {
        const failed = synced.connected ? (synced.failed ?? []) : [];
        if (failed.length) toast.warning(t("Some repositories could not be read"), { description: failed.map((x) => `${x.repo}: ${x.message}`).join(" · ") });
        else toast.success(t("Pull requests are up to date"));
      });
      await load();
      refreshDetail();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy("");
    }
  };

  const markOnGithub = async () => {
    if (!projectId || !pr) return;
    setBusy("status");
    try {
      const r = await pullRequestsApi.status(projectId, pr.id);
      toast.success(t("Marked on GitHub"), { description: r.description });
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy("");
    }
  };

  const runOnCi = async () => {
    setBusy("run");
    try {
      const r = await pullRequestsApi.run(projectId!, pr!.id);
      const notes = [
        r.testsWithoutScript ? t("{n} affected tests have no script and are not included.", { n: r.testsWithoutScript }) : "",
        r.onPullBranch ? "" : t("The tests ran on the default branch of your test repository, not on this pull request's code."),
      ].filter(Boolean);
      toast.success(t("Started on GitHub CI"), {
        description: notes.length ? notes.join(" ") : undefined,
        action: { label: t("Open"), onClick: () => router.push(`/executions/${r.runId}?project=${projectId}`) },
      });
    } catch (e) {
      if (isApiError(e, "PR_NO_SCRIPTS")) toast.error(errorMessage(e), { action: { label: t("Automation Scripts"), onClick: () => router.push(`/automation?project=${projectId}`) } });
      else toast.error(errorMessage(e));
    } finally {
      setBusy("");
    }
  };

  const a = pr?.analysis ?? null;
  const toRun = (a?.tests ?? []).filter((x) => x.kind === "direct");
  const related = (a?.tests ?? []).filter((x) => x.kind === "indirect");
  const connected = list?.connected === true;
  const repos = list?.connected ? list.repos : [];
  const manyRepos = repos.length > 1;
  const items = (list?.items ?? []).filter((p) => {
    const q = query.trim().toLowerCase();
    return !q || `#${p.number} ${p.title} ${p.repo} ${p.author} ${p.branch}`.toLowerCase().includes(q);
  });
  // pull requests of other repositories this one can be grouped with
  const candidates = pr ? (list?.items ?? []).filter((p) => p.id !== pr.id && p.repo !== pr.repo && p.state === "open" && (!pr.changeSet || !pr.changeSet.members.some((m) => m.id === p.id))) : [];

  return (
    <PageContainer wide>
      <PageHeader
        title={t("PR Impact Analysis")}
        description={t("What each pull request may break, which tests to run, and where tests are missing.")}
        actions={
          <>
            {projectId && list && (connected || isAdmin) && (
              <Button variant="secondary" onClick={() => setReposOpen(true)}>
                <Boxes /> {t("Repositories")}
                {!!graph?.services.length && <span className="tabular text-faint">{graph.services.length}</span>}
              </Button>
            )}
            {isAdmin && connected && projectId && <WebhookDialog projectId={projectId} />}
            {canEdit && connected && (
              <Button onClick={() => void sync()} disabled={busy === "sync"}>
                {busy === "sync" ? <Loader2 className="animate-spin" /> : <RefreshCw />} {t("Sync pull requests")}
              </Button>
            )}
          </>
        }
      />

      {!projectsLoading && !projects.length ? (
        <EmptyState icon={<GitPullRequest />} title={t("Create a project first")} description={t("Pull requests belong to a project.")} />
      ) : list && !list.connected ? (
        <EmptyState
          icon={<GitPullRequest />}
          title={t("Connect your repositories")}
          description={t("Veriqa reads the pull requests of your application code. Add each repository (microservices), or each folder of a shared one (monorepo).")}
          action={isAdmin ? <Button onClick={() => setReposOpen(true)}><GitBranch /> {t("Add a repository")}</Button> : undefined}
        />
      ) : (
        <div className="grid gap-5 lg:grid-cols-[340px_1fr]">
          {/* ── pull requests ── */}
          <section className="self-start overflow-hidden rounded-xl border border-border bg-surface lg:sticky lg:top-4">
            <div className="grid gap-2 border-b border-border p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold">{t("Pull requests")}</span>
                <span className="truncate text-2xs text-faint" title={repos.join("\n")}>
                  {!list ? "" : manyRepos ? t("{n} repositories", { n: repos.length }) : repos[0]}
                </span>
              </div>
              <div className="flex gap-2">
                <label className="relative flex-1">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-faint" />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={t("Search pull requests")}
                    aria-label={t("Search pull requests")}
                    className="h-8 w-full rounded-lg border border-input bg-surface pl-8 pr-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                </label>
                <Tabs value={scope} onValueChange={(v) => setScope(v as "open" | "all")}>
                  <TabsList variant="segmented" aria-label={t("Which pull requests")}>
                    <TabsTrigger value="open">{t("Open")}</TabsTrigger>
                    <TabsTrigger value="all">{t("All")}</TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>
            </div>
            <div className="max-h-[72vh] overflow-y-auto p-2">
              {!list ? (
                <ListSkeleton />
              ) : !items.length ? (
                <div className="grid justify-items-center gap-2 px-4 py-10 text-center">
                  <GitPullRequest className="size-6 text-faint" />
                  <p className="text-sm font-medium">{query ? t("Nothing matches") : t("No open pull requests")}</p>
                  {!query && <p className="text-xs text-muted-foreground">{t("New pull requests appear here by themselves when Auto-analyze is on, or press Sync pull requests.")}</p>}
                </div>
              ) : (
                <ul className="grid gap-1">
                  {items.map((p) => (
                    <li key={p.id}>
                      <PrRow p={p} active={p.id === activeId} manyRepos={manyRepos} onOpen={() => setActiveId(p.id)} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          {/* ── the pull request ── */}
          <section className="min-w-0">
            {!pr ? (
              list?.items.length ? <DetailSkeleton /> : null
            ) : (
              <div className="grid gap-4">
                <header className="rounded-xl border border-border bg-surface p-5">
                  <div className="flex flex-wrap items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <StateBadge state={pr.state} />
                        {pr.draft && pr.state === "open" && <DraftBadge />}
                        <span aria-hidden>·</span>
                        <span className="font-medium text-foreground">{pr.repo}</span>
                        <span className="font-mono">#{pr.number}</span>
                      </div>
                      <h2 className="mt-1 text-lg font-semibold leading-snug">{pr.title}</h2>
                      <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                        <span>{pr.author}</span>
                        <span aria-hidden>·</span>
                        <span className="inline-flex items-center gap-1 font-mono">
                          <GitBranch className="size-3" /> {pr.branch} <ChevronRight className="size-3" /> {pr.baseBranch}
                        </span>
                        <span aria-hidden>·</span>
                        <span className="tabular">
                          <span className="text-pass">+{pr.additions}</span> <span className="text-fail">−{pr.deletions}</span>
                        </span>
                        <a href={pr.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 text-primary hover:underline">
                          {t("Open on GitHub")} <ExternalLink className="size-3" />
                        </a>
                      </p>
                    </div>
                    {canEdit && (
                      <div className="flex flex-wrap items-center gap-2">
                        {!a ? (
                          <Button variant={ai.ready ? "ai" : "default"} disabled={!!busy || pr.analyzing} onClick={startAnalyze}>
                            {busy === "analyze" || pr.analyzing ? <Loader2 className="animate-spin" /> : <Sparkles />} {busy === "analyze" || pr.analyzing ? t("Analyzing…") : t("Analyze changes")}
                          </Button>
                        ) : (
                          <>
                            <Button disabled={!!busy || !toRun.length} title={t("Creates a test run with these tests, to execute by hand")} onClick={() => setRunning(true)}>
                              <Play /> {toRun.length ? t("Run {n} tests", { n: toRun.length }) : t("No tests to run")}
                            </Button>
                            {toRun.some((x) => x.hasScript) && (
                              <Button variant="secondary" disabled={!!busy} title={t("Runs their Playwright scripts on GitHub CI")} onClick={() => void runOnCi()}>
                                {busy === "run" ? <Loader2 className="animate-spin" /> : <Play />} {t("{n} on GitHub CI", { n: toRun.filter((x) => x.hasScript).length })}
                              </Button>
                            )}
                          </>
                        )}
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="secondary" size="icon" aria-label={t("More actions")} disabled={!!busy}>
                              {["analyze", "comment", "status", "link"].includes(busy) ? <Loader2 className="animate-spin" /> : <MoreHorizontal />}
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-56">
                            {a && (
                              <DropdownMenuItem disabled={pr.analyzing} onSelect={startAnalyze}>
                                <RefreshCw /> {pr.analyzing ? t("Analyzing…") : t("Analyze again")}
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem disabled={!a} onSelect={() => void act("comment", () => pullRequestsApi.comment(projectId!, pr.id)).then((n) => n && toast.success(t("Comment written on the pull request")))}>
                              <MessageSquare /> {a?.commentPosted ? t("Update comment on GitHub") : t("Comment on GitHub")}
                            </DropdownMenuItem>
                            <DropdownMenuItem disabled={!a} onSelect={() => void markOnGithub()}>
                              <CircleCheck /> {t("Mark the commit on GitHub")}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem disabled={!candidates.length} onSelect={() => setLinking(true)}>
                              <Link2 /> {t("Link a pull request of another repository")}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    )}
                  </div>
                </header>

                {pr.warnings.length > 0 && <Warnings warnings={pr.warnings} />}
                {pr.changeSet && (
                  <ChangeSetCard
                    pr={pr}
                    canEdit={canEdit}
                    busy={busy}
                    onOpen={(id) => setActiveId(id)}
                    onLeave={() => void confirmAction({ title: t("Remove this pull request from the change set?"), description: t("They are no longer analyzed or warned about together."), confirmLabel: t("Remove"), tone: "danger" }).then(async (ok) => {
                      if (ok && (await act("link", () => pullRequestsApi.leaveChangeSet(projectId!, pr.id)))) toast.success(t("Removed from the change set"));
                    })}
                  />
                )}

                {pr.analyzing && (
                  <Notice tone="ai" icon={<Loader2 className="animate-spin" />}>
                    {t("Analyzing this pull request. The AI reads the changes, which usually takes 1 to 3 minutes. You can leave this page; the result appears here and in your notifications.")}
                  </Notice>
                )}
                {!pr.analyzing && pr.analyzeError && (
                  <Notice tone="warn" icon={<AlertTriangle />}>
                    {t("The last analysis failed:")} {pr.analyzeError}{" "}
                    {canEdit && (
                      <button className="font-medium underline-offset-2 hover:underline" onClick={startAnalyze}>
                        {t("Analyze again")}
                      </button>
                    )}
                  </Notice>
                )}
                {!a ? (
                  !pr.analyzing && <NotAnalyzed aiReady={ai.ready} />
                ) : (
                  <>
                    {a.outdated && (
                      <Notice tone="warn" icon={<AlertTriangle />}>
                        {t("The pull request has new commits since this analysis.")}{" "}
                        {canEdit && (
                          <button className="font-medium underline-offset-2 hover:underline" disabled={pr.analyzing} onClick={startAnalyze}>
                            {t("Analyze again")}
                          </button>
                        )}
                      </Notice>
                    )}
                    <Overview a={a} toRun={toRun.length} />
                    {a.summary ? (
                      <div className="flex items-start gap-3 rounded-xl border border-ai-border bg-ai-soft/40 p-4 text-sm leading-relaxed">
                        <Sparkles className="mt-0.5 size-4 shrink-0 text-ai" />
                        <p>{a.summary}</p>
                      </div>
                    ) : (
                      a.aiStatus !== "done" && (
                        <Notice tone="muted" icon={<AlertTriangle />}>
                          {t("The AI did not read this change, so the tests below are only a rough match by words.")}
                          {a.aiNote && <> {a.aiNote}</>}{" "}
                          {canEdit && !pr.analyzing && (
                            <button className="font-medium text-foreground underline-offset-2 hover:underline" onClick={startAnalyze}>
                              {t("Analyze again")}
                            </button>
                          )}
                        </Notice>
                      )
                    )}

                    <Tabs defaultValue={a.aiStatus === "done" ? "changes" : "tests"} className="grid gap-4">
                      <TabsList aria-label={t("Analysis")}>
                        {a.aiStatus === "done" && (
                          <TabsTrigger value="changes">
                            {t("What changed")} <Count n={a.changes.length} />
                          </TabsTrigger>
                        )}
                        <TabsTrigger value="tests">
                          {t("Tests")} <Count n={toRun.length + related.length} />
                        </TabsTrigger>
                        <TabsTrigger value="risk">{t("Why this risk")}</TabsTrigger>
                        {a.services.length > 0 && (
                          <TabsTrigger value="repos">
                            {t("Repositories")} <Count n={a.services.length} />
                          </TabsTrigger>
                        )}
                        <TabsTrigger value="files">
                          {t("Files")} <Count n={a.files.length} />
                        </TabsTrigger>
                      </TabsList>
                      {a.aiStatus === "done" && (
                        <TabsContent value="changes">
                          <FilesSection
                            projectId={projectId!}
                            a={a}
                            canEdit={canEdit}
                            busy={busy}
                            onAccept={(id) => void act("accept", () => pullRequestsApi.acceptProposed(projectId!, pr.id, id)).then((n) => n && toast.success(t("Added to Test Cases and to the tests to run")))}
                            onReject={(id) => void act("reject", () => pullRequestsApi.rejectProposed(projectId!, pr.id, id))}
                            onAcceptAll={() => void act("accept", () => pullRequestsApi.acceptAllProposed(projectId!, pr.id)).then((n) => n && toast.success(t("Added to Test Cases as drafts tagged \"new\"")))}
                          />
                        </TabsContent>
                      )}
                      <TabsContent value="tests">
                        <TestsPanel projectId={projectId!} toRun={toRun} related={related} aiDone={a.aiStatus === "done"} />
                      </TabsContent>
                      <TabsContent value="risk">
                        <RiskPanel a={a} />
                      </TabsContent>
                      {a.services.length > 0 && (
                        <TabsContent value="repos">
                          <RepositoriesPanel a={a} graph={graph} />
                        </TabsContent>
                      )}
                      <TabsContent value="files">
                        <FilesPanel a={a} />
                      </TabsContent>
                    </Tabs>
                  </>
                )}
              </div>
            )}
          </section>
        </div>
      )}
      {pr && a && projectId && (
        <RunSuiteDialog open={running} onOpenChange={setRunning} defaultProject={projectId} caseIds={toRun.map((x) => x.testCaseId)} defaultName={`PR #${pr.number} — ${pr.title}`.slice(0, 200)} />
      )}
      {pr && projectId && (
        <LinkDialog
          open={linking}
          onOpenChange={setLinking}
          candidates={candidates}
          onLink={(otherId) =>
            void act("link", () => pullRequestsApi.joinChangeSet(projectId, pr.id, otherId)).then((n) => {
              if (n) {
                setLinking(false);
                toast.success(t("Linked: they are analyzed and warned about together"));
              }
            })
          }
          busy={busy === "link"}
        />
      )}
      {projectId && workspaceId && <ServicesDialog projectId={projectId} workspaceId={workspaceId} open={reposOpen} onOpenChange={setReposOpen} canEdit={isAdmin} onChanged={() => void load()} />}
    </PageContainer>
  );
}

const Count = ({ n }: { n: number }) => <span className="ml-1 rounded-full bg-elevated px-1.5 text-2xs tabular text-muted-foreground">{n}</span>;

function Notice({ tone, icon, children }: { tone: "warn" | "muted" | "ai"; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className={cn("flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm [&>svg]:mt-0.5 [&>svg]:size-4 [&>svg]:shrink-0", tone === "warn" ? "border-warn/30 bg-warn/10 text-warn" : tone === "ai" ? "border-ai-border bg-ai-soft/40 text-foreground" : "border-border bg-elevated/50 text-muted-foreground")}>
      {icon}
      <div>{children}</div>
    </div>
  );
}

function DraftBadge() {
  return <span className="rounded-full border border-dashed border-border px-1.5 text-2xs font-medium text-muted-foreground">{t("Draft")}</span>;
}

function PrRow({ p, active, manyRepos, onOpen }: { p: PrListItem; active: boolean; manyRepos: boolean; onOpen: () => void }) {
  return (
    <button
      onClick={onOpen}
      aria-current={active}
      className={cn("w-full rounded-lg border px-3 py-2.5 text-left transition-colors", active ? "border-primary/40 bg-primary-soft" : "border-transparent hover:bg-hover/60")}
    >
      <div className="flex items-center gap-1.5 text-2xs text-muted-foreground">
        {manyRepos && <span className="rounded-md bg-elevated px-1.5 py-0.5 font-medium text-foreground">{shortRepo(p.repo)}</span>}
        <span className="font-mono">#{p.number}</span>
        {p.state !== "open" && <StateBadge state={p.state} />}
        {p.draft && p.state === "open" && <DraftBadge />}
        <span className="ml-auto">{timeAgo(p.updatedAt)}</span>
      </div>
      <p className="mt-1 line-clamp-2 text-sm font-medium leading-snug">{p.title}</p>
      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
        {p.analyzing && (
          <span className="inline-flex items-center gap-1 rounded-full bg-ai-soft px-2 text-2xs font-medium text-ai">
            <Loader2 className="size-3 animate-spin" /> {t("Analyzing…")}
          </span>
        )}
        {p.analysis ? (
          <>
            <RiskBadge level={p.analysis.riskLevel} score={p.analysis.riskScore} />
            <span className="inline-flex items-center gap-1 text-2xs text-muted-foreground">
              <ListChecks className="size-3" /> {t("{n} to run", { n: p.analysis.selectedTests })}
            </span>
            {p.analysis.outdated && <span className="text-2xs font-medium text-warn">{t("New commits")}</span>}
          </>
        ) : (
          !p.analyzing && (
            <span className="inline-flex items-center gap-1 rounded-full border border-dashed border-border px-2 text-2xs text-muted-foreground">
              <Sparkles className="size-3" /> {t("Not analyzed yet")}
            </span>
          )
        )}
        {p.changeSet && (
          <span className="inline-flex items-center gap-1 rounded-full bg-elevated px-2 text-2xs text-muted-foreground">
            <Link2 className="size-3" /> {t("{n} linked", { n: p.changeSet.size - 1 })}
          </span>
        )}
      </div>
    </button>
  );
}

function ListSkeleton() {
  return (
    <div className="grid gap-2 p-1" aria-busy>
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-20 animate-pulse rounded-lg bg-elevated/60" />
      ))}
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="grid gap-4" aria-busy>
      <div className="h-28 animate-pulse rounded-xl bg-elevated/60" />
      <div className="grid gap-3 sm:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-xl bg-elevated/60" />
        ))}
      </div>
    </div>
  );
}

function NotAnalyzed({ aiReady }: { aiReady: boolean }) {
  const steps = [
    t("Reads the changed lines of this pull request"),
    t("Finds the test cases that check them, and the ones that are missing"),
    t("Follows your repositories' dependencies to what else may break"),
  ];
  return (
    <div className="rounded-xl border border-dashed border-border bg-surface px-6 py-10 text-center">
      <Sparkles className="mx-auto size-7 text-ai" />
      <h3 className="mt-3 font-semibold">{t("Not analyzed yet")}</h3>
      <ul className="mx-auto mt-3 grid max-w-md gap-1.5 text-left text-sm text-muted-foreground">
        {steps.map((s) => (
          <li key={s} className="flex items-start gap-2">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-pass" /> {s}
          </li>
        ))}
      </ul>
      {!aiReady && <p className="mt-3 text-xs text-faint">{t("AI is not set up: the analysis will match tests by words only.")}</p>}
    </div>
  );
}

function Overview({ a, toRun }: { a: PrAnalysis; toRun: number }) {
  const r = RISK[a.riskLevel];
  const waiting = a.proposed.filter((p) => p.status === "proposed").length;
  const changed = a.services.filter((s) => s.role === "changed").length;
  const dependents = a.services.filter((s) => s.role === "dependent").length;
  const smart = duration(a.smartDurationMs);
  const full = duration(a.fullDurationMs);
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Tile label={t("Risk")}>
        <div className="flex items-baseline gap-2">
          <span className={cn("text-3xl font-semibold tabular", r.text)}>{a.riskScore}</span>
          <span className={cn("inline-flex items-center gap-1 text-sm font-medium", r.text)}>
            <r.Icon className="size-4" /> {t(r.label)}
          </span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-elevated" role="img" aria-label={t("Risk {n} of 100", { n: a.riskScore })}>
          <div className={cn("h-full rounded-full", r.bar)} style={{ width: `${Math.max(3, a.riskScore)}%` }} />
        </div>
      </Tile>
      <Tile label={t("Tests to run")}>
        <p className="text-3xl font-semibold tabular">
          {toRun}
          <span className="text-base font-normal text-muted-foreground"> / {a.totalTests}</span>
        </p>
        <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
          {smart && full ? (
            <>
              <Timer className="size-3.5" /> {t("about {smart} instead of {full}", { smart, full })}
            </>
          ) : toRun ? (
            t("checked against the changed lines")
          ) : (
            t("none checks these changes yet")
          )}
        </p>
      </Tile>
      <Tile label={t("New tests proposed")}>
        {a.aiStatus === "done" ? (
          <>
            <p className={cn("text-3xl font-semibold tabular", waiting ? "text-primary" : "")}>{waiting}</p>
            <p className="mt-1 text-xs text-muted-foreground">{waiting ? t("waiting for your review") : a.proposed.length ? t("all reviewed") : t("nothing missing")}</p>
          </>
        ) : (
          <>
            <p className="text-3xl font-semibold tabular text-faint">—</p>
            <p className="mt-1 text-xs text-muted-foreground">{t("the AI did not analyze this change")}</p>
          </>
        )}
      </Tile>
      <Tile label={t("Repositories")}>
        <p className="text-3xl font-semibold tabular">{changed + dependents || 1}</p>
        <p className="mt-1 text-xs text-muted-foreground">
          {dependents ? t("{changed} changed · {n} depend on it", { changed: changed || 1, n: dependents }) : t("only this repository")}
        </p>
      </Tile>
    </div>
  );
}

function Tile({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <p className="mb-1.5 text-xs font-medium text-muted-foreground">{label}</p>
      {children}
    </div>
  );
}

function Warnings({ warnings }: { warnings: PrDetail["warnings"] }) {
  return (
    <div className="rounded-xl border border-warn/30 bg-warn/10 p-4">
      <p className="flex items-center gap-2 text-sm font-semibold text-warn">
        <AlertTriangle className="size-4" /> {warnings.length === 1 ? t("One thing to watch") : t("{n} things to watch", { n: warnings.length })}
      </p>
      <ul className="mt-2 grid gap-1.5 pl-6 text-sm">
        {warnings.map((w, i) => (
          <li key={i} className="list-disc text-foreground/90 marker:text-warn">
            {w.message}
          </li>
        ))}
      </ul>
    </div>
  );
}

const VERDICT: Record<string, { label: string; cls: string; Icon: typeof Check }> = {
  consistent: { label: "Both sides agree", cls: "text-pass", Icon: CheckCircle2 },
  mismatch: { label: "The sides disagree", cls: "text-fail", Icon: AlertTriangle },
  unrelated: { label: "Look unrelated", cls: "text-muted-foreground", Icon: Unlink },
};

function ChangeSetCard({ pr, canEdit, busy, onOpen, onLeave }: { pr: PrDetail; canEdit: boolean; busy: string; onOpen: (id: string) => void; onLeave: () => void }) {
  const set = pr.changeSet!;
  const v = set.ai ? VERDICT[set.ai.verdict] : null;
  const how = set.by === "hand" ? t("linked by hand") : set.by === "ticket" ? t("same ticket {key}", { key: set.key }) : t("same branch {key}", { key: set.key });
  return (
    <section className="rounded-xl border border-border bg-surface">
      <header className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3">
        <Link2 className="size-4 text-primary" />
        <h3 className="text-sm font-semibold">{t("Made together with")}</h3>
        <span className="text-xs text-muted-foreground">· {how}</span>
        {v && (
          <span className={cn("inline-flex items-center gap-1 text-xs font-medium", v.cls)} title={set.ai?.note}>
            <v.Icon className="size-3.5" /> {t(v.label)}
          </span>
        )}
        {canEdit && (
          <Button size="sm" variant="ghost" className="ml-auto" disabled={!!busy} onClick={onLeave}>
            <Unlink /> {t("Unlink this one")}
          </Button>
        )}
      </header>
      <ul className="divide-y divide-border">
        {set.members.map((m) => (
          <li key={m.id} className="flex flex-wrap items-center gap-3 px-4 py-2.5 text-sm">
            <span className="rounded-md bg-elevated px-1.5 py-0.5 text-2xs font-medium">{shortRepo(m.repo)}</span>
            <button className="min-w-0 flex-1 truncate text-left font-medium hover:text-primary hover:underline" onClick={() => onOpen(m.id)}>
              #{m.number} {m.title}
            </button>
            <StateBadge state={m.state} />
            {m.analysis ? <RiskBadge level={m.analysis.riskLevel} score={m.analysis.riskScore} /> : <span className="text-2xs text-faint">{t("Not analyzed yet")}</span>}
          </li>
        ))}
      </ul>
      {set.ai?.note && set.ai.verdict !== "consistent" && <p className="border-t border-border px-4 py-2.5 text-xs text-muted-foreground">{set.ai.note}</p>}
    </section>
  );
}

function LinkDialog({ open, onOpenChange, candidates, onLink, busy }: { open: boolean; onOpenChange: (v: boolean) => void; candidates: PrListItem[]; onLink: (id: string) => void; busy: boolean }) {
  const [picked, setPicked] = React.useState("");
  React.useEffect(() => {
    if (open) setPicked("");
  }, [open]);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("Link a pull request")}</DialogTitle>
          <DialogDescription>{t("Pull requests made together are analyzed together: Veriqa checks that both sides agree and warns when one is merged without the other.")}</DialogDescription>
        </DialogHeader>
        <div className="px-6 py-4">
          <Select value={picked} onValueChange={setPicked}>
            <SelectTrigger aria-label={t("Pull request")}>
              <SelectValue placeholder={t("Pick a pull request")} />
            </SelectTrigger>
            <SelectContent>
              {candidates.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {shortRepo(p.repo)} #{p.number} — {p.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t("Cancel")}
          </Button>
          <Button disabled={!picked || busy} onClick={() => onLink(picked)}>
            {busy ? <Loader2 className="animate-spin" /> : <Link2 />} {t("Link")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function TestsPanel({ projectId, toRun, related, aiDone }: { projectId: string; toRun: PrAnalysisTest[]; related: PrAnalysisTest[]; aiDone: boolean }) {
  return (
    <div className="grid gap-4">
      <section className="rounded-xl border border-border bg-surface">
        <header className="border-b border-border px-4 py-3">
          <h3 className="text-sm font-semibold">
            {t("Tests to run")} <span className="font-normal text-faint">({toRun.length})</span>
          </h3>
          <p className="text-xs text-muted-foreground">
            {aiDone ? t("The AI read the changed lines and named the tests that check them. A strong hint, not a guarantee.") : t("A rough match by words, check each one before running: picked when the changed lines mention what a test is about, or its script changed.")}
          </p>
        </header>
        {toRun.length ? (
          <TestList projectId={projectId} tests={toRun} />
        ) : (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">{t("No existing test checks these changes yet. Add the proposed tests under What changed.")}</p>
        )}
      </section>
      {related.length > 0 && (
        <section className="rounded-xl border border-border bg-surface">
          <header className="border-b border-border px-4 py-3">
            <h3 className="text-sm font-semibold">
              {t("Related tests, worth a look")} <span className="font-normal text-faint">({related.length})</span>
            </h3>
            <p className="text-xs text-muted-foreground">{t("Tests of the changed repository and of repositories that depend on it. Not run by default.")}</p>
          </header>
          <TestList projectId={projectId} tests={related} />
        </section>
      )}
    </div>
  );
}

function RiskPanel({ a }: { a: PrAnalysis }) {
  const factors = a.factors.filter((f) => f.weight > 0);
  return (
    <section className="rounded-xl border border-border bg-surface p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">{t("Why this risk")}</h3>
        <RiskBadge level={a.riskLevel} score={a.riskScore} size="md" />
      </div>
      {factors.length ? (
        <ul className="mt-3 grid gap-2">
          {factors.map((f) => (
            <li key={f.label} className="grid grid-cols-[1fr_auto] items-center gap-3 text-sm">
              <span>{f.label}</span>
              <span className="inline-flex items-center gap-2 text-xs tabular text-muted-foreground">
                <span className="h-1.5 w-16 overflow-hidden rounded-full bg-elevated" aria-hidden>
                  <span className={cn("block h-full rounded-full", RISK[a.riskLevel].bar)} style={{ width: `${Math.min(100, f.weight * 4)}%` }} />
                </span>
                +{f.weight}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">{t("Small, low-risk change")}</p>
      )}
      <p className="mt-4 text-2xs text-faint">{t("The score adds these reasons up to 100. It is a guide for reviewers, not a test result.")}</p>
    </section>
  );
}

function RepositoriesPanel({ a, graph }: { a: PrAnalysis; graph: Graph | null }) {
  const changed = a.services.filter((x) => x.role === "changed");
  const dependents = a.services.filter((x) => x.role === "dependent");
  const marks = new Map<string, Mark>(a.services.map((x) => [x.id, x.role === "changed" ? "changed" : "dependent"]));
  return (
    <section className="grid gap-3 rounded-xl border border-border bg-surface p-4">
      {graph && graph.services.length > 1 && <ServiceGraph services={graph.services} dependencies={graph.dependencies} marks={marks} />}
      <ul className="grid gap-2 text-sm">
        {changed.map((x) => (
          <li key={x.id} className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-fail/10 px-2 py-0.5 font-mono text-2xs font-medium text-fail">{x.name}</span>
            <span className="text-muted-foreground">{t("changed in {n} files", { n: x.files })}</span>
            {!!x.contract?.length && <span className="text-xs text-warn">· {t("contract: {files}", { files: x.contract.map((p) => p.split("/").pop()).join(", ") })}</span>}
          </li>
        ))}
        {dependents.map((x) => (
          <li key={x.id} className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-flaky/10 px-2 py-0.5 font-mono text-2xs font-medium text-flaky">{x.name}</span>
            <span className="text-muted-foreground">
              {x.depth === 1 ? t("depends on {target}", { target: x.via[1] }) : t("depends on it through {path}", { path: x.via.slice(1).join(" → ") })}
            </span>
            <span className="text-2xs text-faint">{t("{n} tests", { n: x.tests })}</span>
            {x.missing && <span className="inline-flex items-center gap-1 text-2xs font-medium text-warn"><AlertTriangle className="size-3" /> {t("no pull request alongside")}</span>}
          </li>
        ))}
        {!dependents.length && <li className="text-xs text-faint">{t("No other repository is declared to depend on the changed ones.")}</li>}
      </ul>
    </section>
  );
}

function FilesPanel({ a }: { a: PrAnalysis }) {
  return (
    <section className="rounded-xl border border-border bg-surface">
      <ul className="divide-y divide-border">
        {a.files.map((f) => (
          <li key={f.path} className="flex items-center gap-3 px-4 py-2.5 text-sm">
            <FileCode2 className="size-4 shrink-0 text-faint" />
            <span className="min-w-0 flex-1 truncate font-mono text-xs" title={f.path}>
              {f.path}
            </span>
            <span className="text-xs tabular">
              <span className="text-pass">+{f.additions}</span> <span className="text-fail">−{f.deletions}</span>
            </span>
            {f.kind !== "source" ? (
              <span className="w-36 text-right text-2xs text-faint">{t("No test needed")}</span>
            ) : f.covered ? (
              <span className="inline-flex w-36 items-center justify-end gap-1 text-2xs text-pass">
                <CheckCircle2 className="size-3.5" /> {t("Has matching tests")}
              </span>
            ) : (
              <span className="inline-flex w-36 items-center justify-end gap-1 text-2xs text-warn">
                <AlertTriangle className="size-3.5" /> {t("No matching test")}
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The Test Cases page with this case open and the list narrowed to it. */
function caseHref(projectId: string, caseId: string, code: string) {
  return `/test-cases?project=${projectId}&open=${caseId}&q=${encodeURIComponent(code)}`;
}

function TestList({ projectId, tests }: { projectId: string; tests: PrAnalysisTest[] }) {
  return (
    <ul className="divide-y divide-border">
      {tests.map((x) => (
        <li key={x.testCaseId} className="flex items-start gap-3 px-4 py-2.5 text-sm">
          <Link href={caseHref(projectId, x.testCaseId, x.code)} className="mt-0.5 shrink-0 font-mono text-xs text-primary hover:underline">{x.code}</Link>
          <div className="min-w-0 flex-1">
            <div className="font-medium">{x.title}</div>
            <div className="text-xs text-muted-foreground">{x.reason}</div>
          </div>
          <span className="w-24 shrink-0 text-right text-2xs text-faint">{x.automated ? t("Automated") : t("Manual")}</span>
        </li>
      ))}
    </ul>
  );
}

const KIND: Record<string, string> = { new_feature: "New feature", behavior_change: "Behaviour change", bug_fix: "Bug fix", security: "Security", config: "Configuration" };
const PRIORITY_CLS: Record<string, string> = { critical: "border-fail/40 text-fail", high: "border-fail/30 text-fail", medium: "border-flaky/30 text-flaky", low: "border-border text-muted-foreground" };

const baseName = (p: string) => p.split("/").pop() ?? p;

/** One changed file: what changed in it, the tests that check it, the tests still missing. */
function FilesSection({
  projectId,
  a,
  canEdit,
  busy,
  onAccept,
  onReject,
  onAcceptAll,
}: {
  projectId: string;
  a: NonNullable<PrDetail["analysis"]>;
  canEdit: boolean;
  busy: string;
  onAccept: (id: string) => void;
  onReject: (id: string) => void;
  onAcceptAll: () => void;
}) {
  const waiting = a.proposed.filter((p) => p.status === "proposed");

  // a change belongs to the first of its files that is in the pull request (the AI may write just the file name)
  const indexOf = (name: string) => {
    const exact = a.files.findIndex((f) => f.path === name);
    return exact >= 0 ? exact : a.files.findIndex((f) => baseName(f.path) === baseName(name));
  };
  const mine = new Map<string, PrChange[]>();
  const loose: PrChange[] = [];
  for (const c of a.changes) {
    const at = c.files.map(indexOf).find((i) => i >= 0);
    if (at === undefined) loose.push(c);
    else mine.set(a.files[at].path, [...(mine.get(a.files[at].path) ?? []), c]);
  }
  const withChanges = a.files.filter((f) => mine.has(f.path));
  const untouched = a.files.filter((f) => !mine.has(f.path));

  const block = (c: PrChange) => <ChangeBlock key={c.id} projectId={projectId} c={c} a={a} canEdit={canEdit} busy={busy} onAccept={onAccept} onReject={onReject} />;

  return (
    <section className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="flex-1 text-sm font-semibold">{t("Changed files")} <span className="font-normal text-faint">({a.files.length})</span></h3>
        {canEdit && waiting.length > 0 && (
          <Button size="sm" variant="secondary" disabled={!!busy} onClick={onAcceptAll}>
            {busy === "accept" ? <Loader2 className="animate-spin" /> : <ListPlus />} {t("Add all {n} new tests", { n: waiting.length })}
          </Button>
        )}
      </div>

      {!a.changes.length && <p className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">{t("The AI found no change in behaviour that needs a test.")}</p>}

      {withChanges.map((f) => {
        const changes = mine.get(f.path)!;
        const proposals = a.proposed.filter((p) => changes.some((c) => c.id === p.changeId));
        const tested = new Set(changes.flatMap((c) => c.covered.map((x) => x.code))).size;
        return (
          <article key={f.path} className="overflow-hidden rounded-xl border border-border bg-surface">
            <header className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-border bg-elevated/40 px-4 py-2.5">
              <FileCode2 className="size-4 shrink-0 text-muted-foreground" />
              <span className="min-w-0 flex-1 break-all font-mono text-sm font-medium">{f.path}</span>
              <span className="text-xs tabular"><span className="text-pass">+{f.additions}</span> <span className="text-fail">−{f.deletions}</span></span>
              <span className="text-2xs text-muted-foreground">{t("{n} existing tests", { n: tested })}</span>
              {proposals.length > 0 && <span className="rounded-full bg-primary-soft px-2 text-2xs font-medium text-primary">{t("{n} new", { n: proposals.length })}</span>}
              {f.kind !== "source" ? (
                <span className="text-2xs text-faint">{t("No test needed")}</span>
              ) : f.covered ? (
                <span className="inline-flex items-center gap-1 text-2xs text-pass"><CheckCircle2 className="size-3.5" /> {t("Has matching tests")}</span>
              ) : (
                <span className="inline-flex items-center gap-1 text-2xs text-warn"><AlertTriangle className="size-3.5" /> {t("No matching test")}</span>
              )}
            </header>
            <div className="divide-y divide-border">{changes.map(block)}</div>
          </article>
        );
      })}

      {loose.length > 0 && (
        <article className="overflow-hidden rounded-xl border border-border bg-surface">
          <header className="border-b border-border bg-elevated/40 px-4 py-2.5 text-sm font-medium">{t("Other changes")}</header>
          <div className="divide-y divide-border">{loose.map(block)}</div>
        </article>
      )}

      {untouched.length > 0 && (
        <details className="rounded-xl border border-border bg-surface">
          <summary className="cursor-pointer px-4 py-2.5 text-sm text-muted-foreground hover:text-foreground">{t("Files with no change in behaviour")} ({untouched.length})</summary>
          <ul className="divide-y divide-border border-t border-border">
            {untouched.map((f) => (
              <li key={f.path} className="flex items-center gap-3 px-4 py-2 text-sm">
                <FileCode2 className="size-4 shrink-0 text-faint" />
                <span className="min-w-0 flex-1 truncate font-mono text-xs">{f.path}</span>
                <span className="text-xs tabular"><span className="text-pass">+{f.additions}</span> <span className="text-fail">−{f.deletions}</span></span>
                <span className="w-28 text-right text-2xs text-faint">{f.kind === "source" ? t("Nothing to test") : t("No test needed")}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

/** One change inside a file: what it does, the tests that check it, and the new tests proposed for it. */
function ChangeBlock({
  projectId,
  c,
  a,
  canEdit,
  busy,
  onAccept,
  onReject,
}: {
  projectId: string;
  c: PrChange;
  a: NonNullable<PrDetail["analysis"]>;
  canEdit: boolean;
  busy: string;
  onAccept: (id: string) => void;
  onReject: (id: string) => void;
}) {
  const proposals = a.proposed.filter((p) => p.changeId === c.id);
  const others = c.files.map(baseName);
  return (
    <div className="px-4 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-xs text-faint">{c.id}</span>
        <h4 className="font-medium">{c.title}</h4>
        <span className="rounded-full border border-border px-2 text-2xs text-muted-foreground">{t(KIND[c.kind] ?? "Behaviour change")}</span>
      </div>
      {c.description && <p className="mt-1 text-sm text-muted-foreground">{c.description}</p>}
      {c.files.length > 1 && <p className="mt-1 text-2xs text-faint">{t("Also in")}: {others.slice(1).join(", ")}</p>}

      <h5 className="mb-1.5 mt-3 text-xs font-medium text-muted-foreground">{t("Existing tests that check it")} ({c.covered.length})</h5>
      {c.covered.length ? (
        <ul className="grid gap-1.5">
          {c.covered.map((x) => (
            <li key={x.code} className="flex items-start gap-2 text-sm">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-pass" />
              <Link href={caseHref(projectId, x.testCaseId, x.code)} className="shrink-0 font-mono text-xs text-primary hover:underline">{x.code}</Link>
              <span className="min-w-0 flex-1"><span className="font-medium">{x.title}</span><span className="block text-xs text-muted-foreground">{x.reason}</span></span>
            </li>
          ))}
        </ul>
      ) : c.kind === "config" ? (
        <p className="text-sm text-muted-foreground">{t("A configuration change usually needs no test of its own.")}</p>
      ) : (
        <p className="flex items-center gap-1.5 text-sm text-warn"><AlertTriangle className="size-4" /> {t("No existing test checks this change.")}</p>
      )}

      {proposals.length > 0 && (
        <div className="mt-3 rounded-lg bg-elevated/40 p-3">
          <h5 className="mb-2 text-xs font-medium text-muted-foreground">{t("New tests proposed")} ({proposals.length})</h5>
          <ul className="grid gap-2">
            {proposals.map((p) => (
              <li key={p.id} className="rounded-lg border border-border bg-surface p-3 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-primary-soft px-2 text-2xs font-medium text-primary">{t("New")}</span>
                  <span className="min-w-0 flex-1 font-medium">{p.title}</span>
                  <span className={cn("rounded-full border px-2 text-2xs", PRIORITY_CLS[p.priority])}>{p.priority}</span>
                  {p.status === "accepted" ? (
                    <Link href={`/test-cases?project=${projectId}&open=${p.testCaseId ?? ""}`} className="inline-flex items-center gap-1 text-xs text-pass hover:underline"><CheckCircle2 className="size-3.5" /> {t("Added to Test Cases")}</Link>
                  ) : (
                    canEdit && (
                      <>
                        <Button size="xs" disabled={!!busy} onClick={() => onAccept(p.id)}><Check /> {t("Add")}</Button>
                        <Button size="xs" variant="ghost" disabled={!!busy} onClick={() => onReject(p.id)} aria-label={t("Dismiss")}><X /></Button>
                      </>
                    )
                  )}
                </div>
                <details className="mt-1.5">
                  <summary className="cursor-pointer text-xs text-muted-foreground hover:text-foreground">{p.steps.length === 1 ? t("1 step") : t("{n} steps", { n: p.steps.length })}</summary>
                  {p.preconditions && <p className="mt-1.5 text-xs text-muted-foreground"><b className="font-medium">{t("Preconditions")}:</b> {p.preconditions}</p>}
                  <ol className="mt-1.5 grid gap-1 text-xs">
                    {p.steps.map((st, i) => (
                      <li key={i} className="flex gap-2"><span className="text-faint">{i + 1}.</span><span>{st.action}{st.expected && <span className="text-muted-foreground"> → {st.expected}</span>}</span></li>
                    ))}
                  </ol>
                </details>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
