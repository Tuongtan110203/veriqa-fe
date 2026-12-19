"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { useRealtime } from "@/lib/realtime";
import { AlertTriangle, Boxes, Check, CheckCircle2, CircleCheck, ExternalLink, FileCode2, GitBranch, GitPullRequest, ListPlus, Loader2, MessageSquare, Play, RefreshCw, Sparkles, Timer, X } from "lucide-react";
import { PageContainer } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { EmptyState, PageHeader } from "@/components/shared/primitives";
import { RunSuiteDialog } from "@/components/shared/run-dialog";
import { WebhookDialog } from "@/components/pull-requests/webhook-dialog";
import { ServicesDialog } from "@/components/pull-requests/services-dialog";
import { ServiceGraph, type Mark } from "@/components/pull-requests/service-graph";
import { type ServiceGraph as Graph, servicesApi } from "@/lib/api/services.api";
import { useAiStatus } from "@/lib/ai/use-ai-status";
import { errorMessage, isApiError } from "@/lib/api/client";
import { pullRequestsApi, type ImpactedTest as PrAnalysisTest, type PrAnalysis, type PrChange, type PrDetail, type PrList, type PrListItem, type RiskLevel } from "@/lib/api/pull-requests.api";
import { atLeast, useSession } from "@/lib/session";
import { useTestProject } from "@/lib/test-cases/use-test-project";
import { t, timeAgo } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useProjectRole } from "@/lib/projects/use-project-role";

const RISK: Record<RiskLevel, { label: string; cls: string; bar: string }> = {
  low: { label: "Low risk", cls: "border-pass/30 text-pass", bar: "bg-pass" },
  medium: { label: "Medium risk", cls: "border-flaky/40 text-flaky", bar: "bg-flaky" },
  high: { label: "High risk", cls: "border-fail/40 text-fail", bar: "bg-fail" },
};
const duration = (ms: number | null) => (ms === null ? null : ms < 60_000 ? `${Math.max(1, Math.round(ms / 1000))} s` : `${Math.round(ms / 60_000)} min`);

const RiskPill = ({ level, score }: { level: RiskLevel; score: number }) => (
  <span className={cn("inline-flex h-5 items-center gap-1 whitespace-nowrap rounded-full border px-2 text-2xs", RISK[level].cls)}>
    {t(RISK[level].label)} · {score}
  </span>
);

export function PrImpactView() {
  const router = useRouter();
  const params = useSearchParams();
  const { projects, project, loading: projectsLoading } = useTestProject(params.get("project"));
  const projectId = project?.id ?? null;
  const role = useProjectRole(projectId);
  const canEdit = atLeast(role, "member");
  const isAdmin = atLeast(role, "admin");
  const ai = useAiStatus();

  const [list, setList] = React.useState<PrList | null>(null);
  const [activeId, setActiveId] = React.useState<string | null>(params.get("pr"));
  // a notification link opens its pull request, also when this page is already open
  const linked = params.get("pr");
  React.useEffect(() => {
    if (linked) setActiveId(linked);
  }, [linked]);
  const [pr, setPr] = React.useState<PrDetail | null>(null);
  const [busy, setBusy] = React.useState("");
  const [running, setRunning] = React.useState(false);
  const [connectOpen, setConnectOpen] = React.useState(false);
  const [graph, setGraph] = React.useState<Graph | null>(null);
  const workspaceId = useSession().workspace?.id;

  const load = React.useCallback(async () => {
    if (!projectId) return;
    try {
      const [res, g] = await Promise.all([pullRequestsApi.list(projectId), servicesApi.graph(projectId).catch(() => null)]);
      setList(res);
      setGraph(g);
      setActiveId((cur) => (cur && res.items.some((p) => p.id === cur) ? cur : (res.items[0]?.id ?? null)));
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }, [projectId]);
  React.useEffect(() => {
    setList(null);
    setPr(null);
    setGraph(null);
    void load();
  }, [load]);

  useRealtime("pull_requests", () => {
    void load();
  });

  React.useEffect(() => {
    setPr(null);
    if (!projectId || !activeId) return;
    let stale = false;
    pullRequestsApi.get(projectId, activeId).then((d) => !stale && setPr(d)).catch(() => undefined);
    return () => {
      stale = true;
    };
  }, [projectId, activeId]);

  /** Runs one action; the pull request and its row in the list are replaced by what comes back. */
  const act = async (name: string, work: () => Promise<PrDetail>) => {
    setBusy(name);
    try {
      const next = await work();
      setPr(next);
      setList((l) =>
        l && l.connected
          ? { ...l, items: l.items.map((p) => (p.id === next.id ? { ...p, state: next.state, analysis: next.analysis && { riskScore: next.analysis.riskScore, riskLevel: next.analysis.riskLevel, selectedTests: next.analysis.selectedTests, totalTests: next.analysis.totalTests, outdated: next.analysis.outdated, services: next.analysis.services.filter((x) => x.role === "changed").map((x) => x.name) } } : p)) }
          : l,
      );
      return next;
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy("");
    }
  };

  const marking = busy === "status";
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

  const sync = async () => {
    setBusy("sync");
    try {
      const synced = await pullRequestsApi.sync(projectId!);
      setList(synced);
      const failed = synced.connected ? (synced.failed ?? []) : [];
      if (failed.length)
        toast.warning(t("Some repositories could not be read"), { description: failed.map((x) => `${x.repo}: ${x.message}`).join(" · ") });
      else toast.success(t("Pull requests are up to date"));
      await load();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy("");
    }
  };

  const run = async () => {
    setBusy("run");
    try {
      const r = await pullRequestsApi.run(projectId!, pr!.id);
      const notes = [
        r.testsWithoutScript ? t("{n} affected tests have no script and are not included.", { n: r.testsWithoutScript }) : "",
        // the pull request's code is in another repository: the tests run on the test repository's default branch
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
  // likely affected: run them; related: same service, or a service that depends on the changed one
  const likely = (a?.tests ?? []).filter((x) => x.kind === "direct");
  const related = (a?.tests ?? []).filter((x) => x.kind === "indirect");
  const connected = list?.connected === true;
  const repos = list?.connected ? list.repos : [];
  const manyRepos = repos.length > 1;

  return (
    <PageContainer wide>
      <PageHeader
        title={t("PR Impact Analysis")}
        description={t("What each pull request may break, which tests to run, and where tests are missing.")}
        actions={
          <>
            {projectId && list && (connected || isAdmin) && (
              <Button variant="secondary" onClick={() => setConnectOpen(true)}>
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
          title={t("Connect your GitHub repository")}
          description={t("Veriqa reads the pull requests of your application code. Add each repository (microservices), or each folder of a shared one (monorepo).")}
          action={isAdmin ? <Button onClick={() => setConnectOpen(true)}><GitBranch /> {t("Add a repository")}</Button> : undefined}
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
          <section className="self-start rounded-xl border border-border bg-surface">
            <div className="truncate border-b border-border px-3 py-2.5 text-xs text-muted-foreground" title={repos.join("\n")}>
              {!list ? t("Loading…") : manyRepos ? t("{n} repositories", { n: repos.length }) : repos[0]}
            </div>
            <div className="max-h-[70vh] overflow-y-auto p-1.5">
              {!list ? (
                <p className="px-2 py-6 text-center text-xs text-muted-foreground">{t("Loading…")}</p>
              ) : !list.items.length ? (
                <p className="px-2 py-6 text-center text-xs text-muted-foreground">{t("No open pull requests. Press Sync pull requests to fetch them from GitHub.")}</p>
              ) : (
                list.items.map((p: PrListItem) => (
                  <button key={p.id} onClick={() => setActiveId(p.id)} aria-current={p.id === activeId} className={cn("mb-0.5 w-full rounded-md px-2.5 py-2 text-left", p.id === activeId ? "bg-primary-soft" : "hover:bg-hover/60")}>
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-mono text-xs text-muted-foreground">#{p.number}</span>
                      <span className="truncate text-sm font-medium">{p.title}</span>
                    </div>
                    <div className="truncate text-2xs text-faint">
                      {manyRepos && <span className="font-medium text-muted-foreground">{p.repo.split("/")[1]} · </span>}
                      {p.author} · {p.branch} · {timeAgo(p.updatedAt)}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      {p.analysis ? (
                        <>
                          <RiskPill level={p.analysis.riskLevel} score={p.analysis.riskScore} />
                          <span className="text-2xs text-faint">{t("{n} of {total} tests", { n: p.analysis.selectedTests, total: p.analysis.totalTests })}</span>
                          {p.analysis.outdated && <span className="text-2xs text-warn">{t("New commits")}</span>}
                          {p.analysis.services.map((n) => (
                            <span key={n} className="rounded-full border border-border px-1.5 font-mono text-2xs text-muted-foreground">{n}</span>
                          ))}
                        </>
                      ) : (
                        <span className="text-2xs text-faint">{t("Not analyzed")}</span>
                      )}
                    </div>
                  </button>
                ))
              )}
            </div>
          </section>

          <section className="min-w-0">
            {!pr ? (
              <p className="py-16 text-center text-sm text-muted-foreground">{list?.items.length ? t("Loading…") : ""}</p>
            ) : (
              <div className="grid gap-4">
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-surface p-4">
                  <div className="min-w-60 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm text-muted-foreground">#{pr.number}</span>
                      <h2 className="font-semibold">{pr.title}</h2>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      <span className="font-medium">{pr.repo}</span> · {pr.author} · {pr.branch} → {pr.baseBranch} · <span className="text-pass">+{pr.additions}</span> <span className="text-fail">−{pr.deletions}</span> ·{" "}
                      <a href={pr.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 text-primary hover:underline">{t("Open on GitHub")} <ExternalLink className="size-3" /></a>
                    </p>
                  </div>
                  {canEdit && (
                    <>
                      <Button size="sm" variant={a ? "secondary" : ai.ready ? "ai" : "default"} disabled={!!busy} onClick={() => void act("analyze", () => pullRequestsApi.analyze(projectId!, pr.id))}>
                        {busy === "analyze" ? <Loader2 className="animate-spin" /> : ai.ready ? <Sparkles /> : <RefreshCw />} {busy === "analyze" ? t("Reading the changes…") : a ? t("Analyze again") : t("Analyze changes")}
                      </Button>
                      {a && (
                        <>
                          <Button size="sm" variant="secondary" disabled={!!busy || !likely.length} title={t("Creates a test run with these tests, to execute by hand")} onClick={() => setRunning(true)}>
                            <Play /> {t("Run {n} tests", { n: likely.length })}
                          </Button>
                          {likely.some((x) => x.hasScript) && (
                            <Button size="sm" variant="secondary" disabled={!!busy} title={t("Runs their Playwright scripts on the pull request branch")} onClick={() => void run()}>
                              {busy === "run" ? <Loader2 className="animate-spin" /> : <Play />} {t("{n} on GitHub CI", { n: likely.filter((x) => x.hasScript).length })}
                            </Button>
                          )}
                          <Button size="sm" variant="secondary" disabled={!!busy} onClick={() => void act("comment", () => pullRequestsApi.comment(projectId!, pr.id)).then((n) => n && toast.success(t("Comment written on the pull request")))}>
                            {busy === "comment" ? <Loader2 className="animate-spin" /> : <MessageSquare />} {a.commentPosted ? t("Update comment") : t("Comment on PR")}
                          </Button>
                          <Button size="sm" variant="secondary" disabled={!!busy} title={t("Puts a veriqa/impact check mark on the analyzed commit")} onClick={() => void markOnGithub()}>
                            {marking ? <Loader2 className="animate-spin" /> : <CircleCheck />} {t("Mark on GitHub")}
                          </Button>
                        </>
                      )}
                    </>
                  )}
                </div>

                {!a ? (
                  <div className="rounded-xl border border-dashed border-border px-5 py-10 text-center text-sm text-muted-foreground">
                    {t("Not analyzed yet. Veriqa reads the changed files and matches them with your test cases.")}
                  </div>
                ) : (
                  <>
                    {a.outdated && (
                      <p className="flex items-center gap-2 rounded-lg border border-warn/30 bg-warn/10 px-3 py-2 text-xs text-warn"><AlertTriangle className="size-4" /> {t("The pull request has new commits since this analysis. Analyze again.")}</p>
                    )}
                    {a.aiStatus !== "done" && (
                      <p className="flex items-start gap-2 rounded-lg border border-border bg-elevated/50 px-3 py-2 text-xs text-muted-foreground">
                        <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                        <span>
                          {t("The AI did not read this change, so the tests below are only a rough match by words.")}
                          {a.aiNote && <> {a.aiNote}</>}
                        </span>
                      </p>
                    )}
                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="rounded-xl border border-border bg-surface p-4">
                        <div className="flex items-baseline justify-between">
                          <h3 className="text-sm font-semibold">{t("Risk")}</h3>
                          <RiskPill level={a.riskLevel} score={a.riskScore} />
                        </div>
                        <div className="mt-3 h-2 overflow-hidden rounded-full bg-elevated" role="img" aria-label={t("Risk {n} of 100", { n: a.riskScore })}>
                          <div className={cn("h-full rounded-full", RISK[a.riskLevel].bar)} style={{ width: `${Math.max(3, a.riskScore)}%` }} />
                        </div>
                        <ul className="mt-3 grid gap-1.5 text-sm">
                          {a.factors.map((f) => (
                            <li key={f.label} className="flex items-start gap-2">
                              <span className="flex-1 text-muted-foreground">{f.label}</span>
                              {f.weight > 0 && <span className="text-xs tabular text-faint">+{f.weight}</span>}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className="rounded-xl border border-border bg-surface p-4">
                        <h3 className="text-sm font-semibold">{t("Tests to run")}</h3>
                        <p className="mt-2 text-3xl font-semibold tabular">{a.selectedTests}<span className="text-base font-normal text-muted-foreground"> / {a.totalTests}</span></p>
                        {duration(a.smartDurationMs) && duration(a.fullDurationMs) && (
                          <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground"><Timer className="size-4" /> {t("about {smart} instead of {full}", { smart: duration(a.smartDurationMs)!, full: duration(a.fullDurationMs)! })}</p>
                        )}
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {a.areas.map((x) => <span key={x.id} className="rounded-full border border-border px-2 py-0.5 text-2xs text-muted-foreground">{x.label} · {x.tests}</span>)}
                        </div>
                        <p className="mt-3 text-2xs text-faint">
                          {a.aiStatus === "done"
                            ? t("The AI read the changed lines and named the tests that check them. Treat it as a strong hint, not a guarantee.")
                            : t("Picked when the lines this PR changes mention what a test is about, or its script changed — not by code coverage. Treat it as a strong hint.")}
                        </p>
                      </div>
                    </div>

                    {a.summary && (
                      <div className="ai-dashed flex items-start gap-2 rounded-lg p-3 text-sm"><Sparkles className="mt-0.5 size-4 shrink-0 text-ai" /> {a.summary}</div>
                    )}

                    {!!a.services.length && <ServicesSection projectId={projectId!} a={a} graph={graph} related={related} />}

                    {a.aiStatus === "done" ? (
                      <FilesSection
                        projectId={projectId!}
                        a={a}
                        canEdit={canEdit}
                        busy={busy}
                        onAccept={(id) => void act("accept", () => pullRequestsApi.acceptProposed(projectId!, pr.id, id))}
                        onReject={(id) => void act("reject", () => pullRequestsApi.rejectProposed(projectId!, pr.id, id))}
                        onAcceptAll={() => void act("accept", () => pullRequestsApi.acceptAllProposed(projectId!, pr.id)).then((n) => n && toast.success(t("Added to Test Cases as drafts tagged \"new\"")))}
                      />
                    ) : (
                      <section className="rounded-xl border border-border bg-surface">
                        <h3 className="border-b border-border px-4 py-2.5 text-sm font-semibold">{t("Affected tests")} <span className="font-normal text-faint">({likely.length})</span></h3>
                        {!likely.length ? (
                          <p className="px-4 py-6 text-center text-sm text-muted-foreground">{t("No test is clearly affected by these changes.")}</p>
                        ) : (
                          <TestList projectId={projectId!} tests={likely} />
                        )}
                      </section>
                    )}

                    {a.aiStatus !== "done" && (
                    <section className="rounded-xl border border-border bg-surface">
                      <h3 className="border-b border-border px-4 py-2.5 text-sm font-semibold">{t("Changed files")} <span className="font-normal text-faint">({a.files.length})</span></h3>
                      <ul className="divide-y divide-border">
                        {a.files.map((f) => (
                          <li key={f.path} className="flex items-center gap-3 px-4 py-2 text-sm">
                            <FileCode2 className="size-4 shrink-0 text-faint" />
                            <span className="min-w-0 flex-1 truncate font-mono text-xs">{f.path}</span>
                            <span className="text-xs tabular"><span className="text-pass">+{f.additions}</span> <span className="text-fail">−{f.deletions}</span></span>
                            {f.kind !== "source" ? (
                              <span className="inline-flex w-36 items-center justify-end text-2xs text-faint">{t("No test needed")}</span>
                            ) : f.covered ? (
                              <span className="inline-flex w-36 items-center justify-end gap-1 text-2xs text-pass"><CheckCircle2 className="size-3.5" /> {t("Has matching tests")}</span>
                            ) : (
                              <span className="inline-flex w-36 items-center justify-end gap-1 text-2xs text-warn"><AlertTriangle className="size-3.5" /> {t("No matching test")}</span>
                            )}
                          </li>
                        ))}
                      </ul>
                    </section>
                    )}
                  </>
                )}
              </div>
            )}
          </section>
        </div>
      )}
      {pr && a && projectId && (
        <RunSuiteDialog open={running} onOpenChange={setRunning} defaultProject={projectId} caseIds={likely.map((x) => x.testCaseId)} defaultName={`PR #${pr.number} — ${pr.title}`.slice(0, 200)} />
      )}
      {projectId && workspaceId && (
        <ServicesDialog
          projectId={projectId}
          workspaceId={workspaceId}
          open={connectOpen}
          onOpenChange={setConnectOpen}
          canEdit={isAdmin}
          onChanged={() => void load()}
        />
      )}
    </PageContainer>
  );
}


/** The services the pull request changes, the ones that depend on them, and the tests of those services. */
function ServicesSection({ projectId, a, graph, related }: { projectId: string; a: PrAnalysis; graph: Graph | null; related: PrAnalysisTest[] }) {
  const changed = a.services.filter((x) => x.role === "changed");
  const dependents = a.services.filter((x) => x.role === "dependent");
  const marks = new Map<string, Mark>(a.services.map((x) => [x.id, x.role === "changed" ? "changed" : "dependent"]));
  return (
    <section className="rounded-xl border border-border bg-surface">
      <h3 className="border-b border-border px-4 py-2.5 text-sm font-semibold">{t("Repositories")}</h3>
      <div className="grid gap-3 p-4">
        {graph && graph.services.length > 1 && <ServiceGraph services={graph.services} dependencies={graph.dependencies} marks={marks} />}
        <ul className="grid gap-1.5 text-sm">
          {changed.map((x) => (
            <li key={x.id} className="flex flex-wrap items-baseline gap-2">
              <span className="rounded-full border border-fail/40 px-2 font-mono text-2xs text-fail">{x.name}</span>
              <span className="text-muted-foreground">{t("changed in {n} files", { n: x.files })}</span>
            </li>
          ))}
          {dependents.map((x) => (
            <li key={x.id} className="flex flex-wrap items-baseline gap-2">
              <span className="rounded-full border border-flaky/40 px-2 font-mono text-2xs text-flaky">{x.name}</span>
              <span className="text-muted-foreground">
                {x.depth === 1
                  ? t("depends on {target}", { target: x.via[1] })
                  : t("depends on it through {path}", { path: x.via.slice(1).join(" → ") })}
              </span>
              <span className="text-2xs text-faint">{t("{n} tests", { n: x.tests })}</span>
            </li>
          ))}
          {!dependents.length && <li className="text-xs text-faint">{t("No other repository is declared to depend on the changed ones.")}</li>}
        </ul>
        {!!related.length && (
          <div className="rounded-lg border border-border">
            <h4 className="border-b border-border px-4 py-2 text-xs font-medium text-muted-foreground">
              {t("Related tests, worth a look")} <span className="text-faint">({related.length})</span>
            </h4>
            <TestList projectId={projectId} tests={related} />
          </div>
        )}
      </div>
    </section>
  );
}

function TestList({ projectId, tests }: { projectId: string; tests: PrAnalysisTest[] }) {
  return (
    <ul className="divide-y divide-border">
      {tests.map((x) => (
        <li key={x.testCaseId} className="flex items-start gap-3 px-4 py-2.5 text-sm">
          <Link href={`/test-cases?project=${projectId}&open=${x.testCaseId}`} className="mt-0.5 shrink-0 font-mono text-xs text-primary hover:underline">{x.code}</Link>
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
  const byCode = new Map(a.tests.map((x) => [x.code, x]));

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

  const block = (c: PrChange) => <ChangeBlock key={c.id} projectId={projectId} c={c} a={a} byCode={byCode} canEdit={canEdit} busy={busy} onAccept={onAccept} onReject={onReject} />;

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
  byCode,
  canEdit,
  busy,
  onAccept,
  onReject,
}: {
  projectId: string;
  c: PrChange;
  a: NonNullable<PrDetail["analysis"]>;
  byCode: Map<string, PrAnalysisTest>;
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
              <Link href={`/test-cases?project=${projectId}&open=${byCode.get(x.code)?.testCaseId ?? ""}`} className="shrink-0 font-mono text-xs text-primary hover:underline">{x.code}</Link>
              <span className="min-w-0 flex-1"><span className="font-medium">{byCode.get(x.code)?.title}</span><span className="block text-xs text-muted-foreground">{x.reason}</span></span>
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
