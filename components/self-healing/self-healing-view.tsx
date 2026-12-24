"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { useRealtime } from "@/lib/realtime";
import { BadgeCheck, Bandage, Check, CheckCircle2, ExternalLink, GitPullRequest, Loader2, Play, ScanSearch, Sparkles, X } from "lucide-react";
import { PageContainer } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { GettingStarted } from "@/components/shared/getting-started";
import { Switch } from "@/components/ui/controls";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EmptyState, PageHeader } from "@/components/shared/primitives";
import { ResizableSplit } from "@/components/shared/resizable-split";
import { errorMessage } from "@/lib/api/client";
import { healingApi, type HealDetail, type HealList, type HealMode, type HealPolicy, type HealStatus } from "@/lib/api/healing.api";
import { atLeast, useSession } from "@/lib/session";
import { useTestProject } from "@/lib/test-cases/use-test-project";
import { t, timeAgo } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useProjectRole } from "@/lib/projects/use-project-role";

const STATUS: Record<HealStatus, { label: string; cls: string }> = {
  pending_review: { label: "Pending review", cls: "border-flaky/40 text-flaky" },
  auto_applied: { label: "Auto-applied", cls: "border-ai-border text-ai" },
  approved: { label: "Approved", cls: "border-pass/30 text-pass" },
  rejected: { label: "Rejected", cls: "border-fail/40 text-fail" },
};
const FILTERS: (HealStatus | "all")[] = ["pending_review", "auto_applied", "approved", "rejected", "all"];

const StatusLabel = ({ s }: { s: HealStatus }) => (
  <span className={cn("inline-flex h-5 items-center whitespace-nowrap rounded-full border px-2 text-2xs", STATUS[s].cls)}>{t(STATUS[s].label)}</span>
);

const ALL_BROWSERS = "default";

/** The page as Playwright saw it, with the chosen candidate's element marked. */
function PageSnapshot({ text, lines }: { text: string; lines: number[] }) {
  const box = React.useRef<HTMLPreElement>(null);
  const first = lines[0];
  // long pages: bring the marked line into the box without moving the whole screen
  React.useEffect(() => {
    const pre = box.current;
    const line = pre?.querySelector<HTMLElement>("[data-hit]");
    if (pre && line) pre.scrollTop = line.offsetTop - pre.offsetTop - pre.clientHeight / 3;
  }, [text, first]);
  return (
    <section className="overflow-hidden rounded-xl border border-border bg-surface">
      <header className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3">
        <h3 className="text-sm font-semibold">{t("Page snapshot")}</h3>
        <span className="text-xs text-muted-foreground" role="status">
          {lines.length ? t("{0} matching lines marked", { 0: lines.length }) : t("The chosen locator is not visible in this snapshot")}
        </span>
      </header>
      <pre ref={box} tabIndex={0} className="relative max-h-72 overflow-auto bg-code py-2 font-mono text-xs leading-5">
        {text.split("\n").map((line, i) => {
          const hit = lines.includes(i + 1);
          return (
            <div key={i} data-hit={hit || undefined} className={cn("px-4", hit && "border-l-2 border-ai bg-ai-soft font-semibold text-ai")}>
              {line || " "}
            </div>
          );
        })}
      </pre>
    </section>
  );
}

function Confidence({ v }: { v: number }) {
  const pct = Math.round(v * 100);
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-ai">
      <span className="h-1.5 w-12 overflow-hidden rounded-full bg-ai/15">
        <span className="block h-full rounded-full bg-ai" style={{ width: `${pct}%` }} />
      </span>
      <span className="tabular">{pct}%</span>
    </span>
  );
}

const POLICY_LABEL: Record<HealMode, string> = {
  suggest: "Policy: Suggest only",
  auto_apply: "Policy: Open a pull request automatically when sure",
  off: "Policy: Off",
};

export function SelfHealingView() {
  const router = useRouter();
  const params = useSearchParams();
  const { projects, project, loading: projectsLoading } = useTestProject(params.get("project"));
  const projectId = project?.id ?? null;
  const role = useProjectRole(projectId);
  const canEdit = atLeast(role, "member");
  const isAdmin = atLeast(role, "admin");

  const [list, setList] = React.useState<HealList | null>(null);
  const [policy, setPolicy] = React.useState<HealPolicy | null>(null);
  const [filter, setFilter] = React.useState<HealStatus | "all">("pending_review");
  const [activeId, setActiveId] = React.useState<string | null>(null);
  const [heal, setHeal] = React.useState<HealDetail | null>(null);
  const [chosen, setChosen] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState("");

  const load = React.useCallback(async () => {
    if (!projectId) return;
    try {
      const [l, p] = await Promise.all([healingApi.list(projectId, filter === "all" ? undefined : filter), healingApi.policy(projectId)]);
      setList(l);
      setPolicy(p);
      setActiveId((cur) => (cur && l.items.some((i) => i.id === cur) ? cur : (l.items[0]?.id ?? null)));
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }, [projectId, filter]);
  React.useEffect(() => {
    void load();
  }, [load]);

  useRealtime("healing", () => {
    void load();
  });

  React.useEffect(() => {
    setHeal(null);
    if (!projectId || !activeId) return;
    let stale = false;
    healingApi
      .get(projectId, activeId)
      .then((d) => {
        if (stale) return;
        setHeal(d);
        setChosen(d.chosenCandidateId ?? d.candidates[0]?.id ?? null);
      })
      .catch(() => undefined);
    return () => {
      stale = true;
    };
  }, [projectId, activeId]);

  const act = async (name: string, work: () => Promise<HealDetail>, done?: string) => {
    setBusy(name);
    try {
      const next = await work();
      setHeal(next);
      setChosen(next.chosenCandidateId ?? next.candidates[0]?.id ?? null);
      if (done) toast.success(done);
      await load();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy("");
    }
  };

  const scan = async () => {
    setBusy("scan");
    try {
      const r = await healingApi.scan(projectId!);
      if (!r.created) toast(t("No new broken locators in recent CI failures."));
      else toast.success(t("{n} broken locators found", { n: r.created }), { description: r.autoApplied ? t("{n} fixes were sent as pull requests.", { n: r.autoApplied }) : undefined });
      if (r.note) toast.error(r.note);
      await load();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy("");
    }
  };

  const changePolicy = async (mode: HealMode) => {
    try {
      setPolicy(await healingApi.setPolicy(projectId!, { mode }));
      toast.success(t("Healing policy updated"));
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const changeAutoScan = async (autoScan: boolean) => {
    try {
      setPolicy(await healingApi.setPolicy(projectId!, { autoScan }));
      toast.success(t("Healing policy updated"));
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const [browser, setBrowser] = React.useState("");
  const verify = async () => {
    setBusy("verify");
    try {
      const r = await healingApi.verify(projectId!, heal!.id, browser || undefined);
      toast.success(t("Started on GitHub CI"), { action: { label: t("Open"), onClick: () => router.push(`/executions/${r.runId}?project=${projectId}`) } });
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy("");
    }
  };

  const counts = list?.counts;
  const total = counts ? Object.values(counts).reduce((a, b) => a + b, 0) : 0;
  const chosenCandidate = heal?.candidates.find((c) => c.id === chosen);
  const pending = heal?.status === "pending_review";

  return (
    <PageContainer wide>
      <PageHeader
        eyebrow={
          <span className="inline-flex items-center gap-1.5 rounded-sm bg-ai-soft px-2 py-0.5 text-2xs font-medium text-ai">
            <Sparkles className="size-3" /> {t("AI agent")}
          </span>
        }
        title={t("Self-Healing Tests")}
        description={t("When a locator breaks because the UI changed, AI reads the page snapshot of the failed test, proposes a new locator, and opens a pull request you review. Real bugs are never “healed away”.")}
        actions={
          <>
            {policy && (
              <Select value={policy.mode} onValueChange={(v) => void changePolicy(v as HealMode)} disabled={!isAdmin}>
                <SelectTrigger className="w-full sm:w-[300px]" aria-label={t("Healing policy")}><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(Object.keys(POLICY_LABEL) as HealMode[]).map((m) => <SelectItem key={m} value={m}>{t(POLICY_LABEL[m])}</SelectItem>)}
                </SelectContent>
              </Select>
            )}
            {policy && (
              <label className="flex items-center gap-2 text-sm" title={t("Uses the AI budget each time a CI run fails.")}>
                <Switch checked={policy.autoScan} disabled={!isAdmin || policy.mode === "off"} onCheckedChange={(v) => void changeAutoScan(v)} />
                {t("Scan when CI fails")}
              </label>
            )}
            {canEdit && (
              <Button onClick={() => void scan()} disabled={busy === "scan" || policy?.mode === "off" || !projectId}>
                {busy === "scan" ? <Loader2 className="animate-spin" /> : <ScanSearch />} {t("Scan CI failures")}
              </Button>
            )}
          </>
        }
      />

      {!projectsLoading && !projects.length ? (
        <EmptyState icon={<Bandage />} title={t("Create a project first")} description={t("Healing works on the CI results of a project.")} />
      ) : (
        <>
          <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {(["pending_review", "auto_applied", "approved", "rejected"] as const).map((s) => {
              const active = filter === s;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => setFilter(active ? "all" : s)}
                  aria-pressed={active}
                  className={cn(
                    "rounded-xl border p-4 text-left transition",
                    active ? "border-primary bg-primary-soft/30 shadow-sm" : "border-border bg-surface hover:border-border-strong hover:bg-hover/40",
                  )}
                >
                  <div className="text-xs text-muted-foreground">{t(STATUS[s].label)}</div>
                  <div className={cn("tabular mt-2 text-2xl font-semibold tracking-tight", s === "pending_review" && !!counts?.[s] && "text-flaky")}>{counts?.[s] ?? "–"}</div>
                </button>
              );
            })}
          </div>

          <ResizableSplit storageKey="self-healing" breakpoint="lg" gap={12} panes={[{ defaultWidth: 340, minWidth: 240, maxWidth: 560 }, { minWidth: 360 }]}>
            <aside className="h-fit overflow-hidden rounded-xl border border-border bg-surface lg:sticky lg:top-4">
              <div className="border-b border-border p-3">
                <div className="flex flex-wrap gap-1" role="tablist" aria-label={t("Filter suggestions")}>
                  {FILTERS.map((f) => (
                    <button key={f} role="tab" aria-selected={filter === f} onClick={() => setFilter(f)} className={cn("rounded-md px-2 py-1 text-xs transition-colors", filter === f ? "bg-primary text-white" : "text-muted-foreground hover:bg-hover hover:text-foreground")}>
                      {f === "all" ? t("All") : t(STATUS[f].label)} <span className="opacity-70">{f === "all" ? total : (counts?.[f] ?? 0)}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="max-h-[64vh] overflow-y-auto">
                {!list ? (
                  <p className="px-4 py-8 text-center text-xs text-muted-foreground">{t("Loading…")}</p>
                ) : !list.items.length ? (
                  <EmptyState icon={<CheckCircle2 />} title={t("Nothing here")} description={total ? t("No suggestions match this filter.") : t("Press Scan CI failures to look for locators that no longer find their element.")} className="py-10" />
                ) : (
                  list.items.map((x) => (
                    <button key={x.id} onClick={() => setActiveId(x.id)} className={cn("block w-full border-b border-border px-4 py-3 text-left transition-colors last:border-0", activeId === x.id ? "bg-primary/8 shadow-[inset_3px_0_0_var(--primary)]" : "hover:bg-hover")}>
                      <div className="flex items-center gap-2">
                        {x.caseCode && <span className="font-mono text-2xs text-faint">{x.caseCode}</span>}
                        <span className="ml-auto"><StatusLabel s={x.status} /></span>
                      </div>
                      <div className="mt-1 text-sm font-medium leading-5">{x.testTitle}</div>
                      <div className="mt-1 truncate font-mono text-2xs text-muted-foreground">{x.filePath}{x.line ? `:${x.line}` : ""}</div>
                      <div className="mt-2 flex items-center justify-between">
                        <span className="text-2xs text-faint">{timeAgo(x.createdAt)}</span>
                        {x.topConfidence !== null && <Confidence v={x.topConfidence} />}
                      </div>
                    </button>
                  ))
                )}
              </div>
            </aside>

            <div className="min-w-0 space-y-4">
              {!heal && !total && counts ? (
                <GettingStarted
                  icon={<Bandage />}
                  title={t("How Self-Healing starts")}
                  description={t("When a test fails because the UI changed and its locator no longer finds the element, Veriqa proposes a new locator and opens a pull request you review.")}
                  steps={[
                    {
                      title: t("Connect GitHub CI"),
                      text: t("Veriqa reads your Playwright tests and their failed CI results from the connected repository."),
                      action: (
                        <Button size="xs" variant="secondary" asChild>
                          <Link href="/settings?tab=ci">{t("Open CI settings")}</Link>
                        </Button>
                      ),
                    },
                    {
                      title: t("Let CI run your tests"),
                      text: t("Failed runs with a missing locator are picked up — with the page snapshot Playwright attaches on failure."),
                    },
                    {
                      title: t("Scan and review"),
                      text: t("Press Scan CI failures, or turn on Scan when CI fails. Approving a suggestion opens a pull request; nothing is merged for you."),
                      action: canEdit ? (
                        <Button size="xs" onClick={() => void scan()} disabled={busy === "scan" || policy?.mode === "off" || !projectId}>
                          {busy === "scan" ? <Loader2 className="animate-spin" /> : <ScanSearch />} {t("Scan CI failures")}
                        </Button>
                      ) : undefined,
                    },
                  ]}
                />
              ) : !heal ? (
                <EmptyState icon={<Bandage />} title={t("Pick a suggestion")} description={t("Each one is a test that failed because its locator no longer finds the element.")} />
              ) : (
                <>
                  <section className="rounded-xl border border-border bg-surface p-5">
                    <div className="flex flex-col gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          {heal.caseCode && <span className="font-mono">{heal.caseCode}</span>}
                          <Link href={`/executions/${heal.runId}?project=${projectId}`} className="inline-flex items-center gap-1 hover:text-foreground">{t("Failed run")} <ExternalLink className="size-3" /></Link>
                          {heal.browser && <span>{heal.browser}</span>}
                        </div>
                        <h2 className="mt-1 text-lg font-semibold">{heal.testTitle}</h2>
                        <p className="mt-0.5 text-sm text-muted-foreground">{heal.cause && heal.cause !== "unknown" ? heal.cause : t("The cause is not visible in the data we have.")}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusLabel s={heal.status} />
                        {pending && canEdit && (
                          <>
                            <Button variant="secondary" disabled={!!busy} onClick={() => void act("reject", () => healingApi.reject(projectId!, heal.id), t("Dismissed. The failure stays a failure."))}>
                              <X /> {t("Reject · it's a bug")}
                            </Button>
                            <Button variant="secondary" disabled={!!busy} onClick={() => void act("analyze", () => healingApi.analyze(projectId!, heal.id))}>
                              {busy === "analyze" ? <Loader2 className="animate-spin" /> : <Sparkles />} {t("Ask AI again")}
                            </Button>
                            <Button disabled={!!busy || !chosenCandidate} onClick={() => void act("approve", () => healingApi.approve(projectId!, heal.id, chosen ?? undefined), t("Pull request opened"))}>
                              {busy === "approve" ? <Loader2 className="animate-spin" /> : <Check />} {policy?.openPullRequest === false ? t("Approve fix") : t("Approve & open pull request")}
                            </Button>
                          </>
                        )}
                        {heal.verification && (
                          <Link href={`/executions/${heal.verification.runId}?project=${projectId}`} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-3 text-sm hover:bg-hover">
                            <span className={cn("size-2 rounded-full", heal.verification.status === "passed" ? "bg-pass" : heal.verification.status === "failed" ? "bg-fail" : "bg-run")} />
                            {t(heal.verification.status === "passed" ? "Fix verified: passed" : heal.verification.status === "failed" ? "Fix verified: still failing" : "Verification is running")}
                          </Link>
                        )}
                        {heal.pull && (
                          <>
                            <a href={heal.pull.url} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-3 text-sm hover:bg-hover">
                              <GitPullRequest className="size-4" /> #{heal.pull.number} <ExternalLink className="size-3" />
                            </a>
                            {canEdit && (
                              <Select value={browser || ALL_BROWSERS} onValueChange={(x) => setBrowser(x === ALL_BROWSERS ? "" : x)}>
                                <SelectTrigger className="w-44" aria-label={t("Browser to verify on")} title={t("Choosing one needs a `project` input in your workflow")}><SelectValue /></SelectTrigger>
                                <SelectContent>
                                  <SelectItem value={ALL_BROWSERS}>{t("Workflow default")}</SelectItem>
                                  {["chromium", "firefox", "webkit"].map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}
                                </SelectContent>
                              </Select>
                            )}
                            {canEdit && (
                              <Button variant="secondary" disabled={busy === "verify"} onClick={() => void verify()}>
                                {busy === "verify" ? <Loader2 className="animate-spin" /> : <Play />} {t("Verify on CI")}
                              </Button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </section>

                  <div className="grid gap-4 2xl:grid-cols-2">
                    <section className="rounded-lg border border-border-strong bg-surface p-4">
                      <h3 className="mb-3 flex items-center gap-1.5 text-2xs font-semibold"><BadgeCheck className="size-4" /> {t("What broke · measured")}</h3>
                      <div className="mb-3 rounded-md border border-fail/30 bg-fail/5 p-3">
                        <div className="text-2xs font-medium text-fail">{t("Broken locator")}</div>
                        <code className="mt-1 block break-all font-mono text-[13px]">{heal.brokenLocator}</code>
                        <div className="mt-1 font-mono text-2xs text-muted-foreground">{heal.filePath}{heal.line ? `:${heal.line}` : ""}</div>
                      </div>
                      <ul className="space-y-2">
                        {heal.evidence.map((e, i) => (
                          <li key={i} className="flex items-start gap-2 text-sm"><Check className="mt-0.5 size-4 shrink-0 text-pass" /> <span>{e}</span></li>
                        ))}
                      </ul>
                      {!heal.hasSnapshot && <p className="mt-3 rounded-md border border-flaky/30 bg-flaky/5 p-2.5 text-xs text-muted-foreground">{t("This failure came without a page snapshot, so suggestions are less certain. Playwright 1.51+ attaches one (error-context.md) when the reporter uploads attachments.")}</p>}
                      {heal.error && (
                        <details className="mt-3">
                          <summary className="cursor-pointer text-xs text-muted-foreground">{t("Error message")}</summary>
                          <pre className="mt-2 max-h-48 overflow-auto rounded-md bg-code p-3 font-mono text-2xs">{heal.error.replace(/\u001b\[[0-9;]*m/g, "")}</pre>
                        </details>
                      )}
                    </section>

                    <section className="ai-dashed rounded-lg p-4">
                      <h3 className="mb-3 flex items-center gap-1.5 text-2xs font-semibold text-ai"><Sparkles className="size-4" /> {t("AI healing candidates · hypotheses")}</h3>
                      {!heal.candidates.length ? (
                        <p className="text-sm text-muted-foreground">{t("No safe locator was suggested. Press Ask AI again, or fix the test by hand.")}</p>
                      ) : (
                        <div className="space-y-2" role="radiogroup" aria-label={t("Locator candidates")}>
                          {heal.candidates.map((c) => (
                            <button key={c.id} role="radio" aria-checked={chosen === c.id} disabled={!pending} onClick={() => setChosen(c.id)} className={cn("block w-full rounded-md border bg-surface/80 p-3 text-left transition-colors disabled:cursor-default", chosen === c.id ? "border-ai ring-1 ring-ai/40" : "border-transparent hover:border-ai-border")}>
                              <div className="flex items-start gap-2">
                                <span className={cn("mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border", chosen === c.id ? "border-ai" : "border-border-strong")}>
                                  {chosen === c.id && <span className="size-2 rounded-full bg-ai" />}
                                </span>
                                <code className="min-w-0 flex-1 break-all font-mono text-[12.5px]">{c.locator}</code>
                                <Confidence v={c.confidence} />
                              </div>
                              <div className="mt-1.5 pl-6 text-xs text-muted-foreground"><span className="font-medium text-foreground">{c.strategy}.</span> {c.rationale}</div>
                            </button>
                          ))}
                        </div>
                      )}
                    </section>
                  </div>

                  {heal.snapshot && <PageSnapshot text={heal.snapshot} lines={chosenCandidate?.snapshotLines ?? []} />}

                  {chosenCandidate && (
                    <section className="overflow-hidden rounded-xl border border-border bg-surface">
                      <header className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3">
                        <h3 className="text-sm font-semibold">{t("Proposed change")}</h3>
                        <span className="font-mono text-xs text-muted-foreground">{heal.filePath}</span>
                        <Button size="xs" variant="ghost" className="ml-auto" onClick={() => { void navigator.clipboard?.writeText(`- ${heal.brokenLocator}\n+ ${chosenCandidate.locator}`); toast.success(t("Patch copied")); }}>{t("Copy patch")}</Button>
                      </header>
                      <pre className="overflow-x-auto bg-code py-2 font-mono text-[12.5px] leading-[22px]">
                        <div className="bg-fail/10 px-4"><span className="mr-3 select-none text-fail">−</span><span className="text-fail">{heal.brokenLocator}</span></div>
                        <div className="bg-pass/10 px-4"><span className="mr-3 select-none text-pass">+</span>{chosenCandidate.locator}</div>
                      </pre>
                      <p className="border-t border-border px-4 py-3 text-xs text-muted-foreground">{t("Veriqa only changes this one locator, on a new branch, and never merges. Review the pull request and run the test before merging.")}</p>
                    </section>
                  )}
                </>
              )}
            </div>
          </ResizableSplit>
        </>
      )}
    </PageContainer>
  );
}
