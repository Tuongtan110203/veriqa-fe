"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { useRealtime } from "@/lib/realtime";
import { BadgeCheck, Bandage, Check, CheckCircle2, ChevronRight, Clock, Copy, ExternalLink, GitPullRequest, Loader2, Play, ScanSearch, Sparkles, X } from "lucide-react";
import { PageContainer } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { GettingStarted } from "@/components/shared/getting-started";
import { Switch } from "@/components/ui/controls";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { EmptyState, ListSkeleton, PageHeader } from "@/components/shared/primitives";
import { FilterChips, MasterList, MasterRow } from "@/components/shared/master-list";
import { PaginationBar } from "@/components/shared/pagination";
import { StatStrip } from "@/components/shared/stat-strip";
import { ResizableSplit } from "@/components/shared/resizable-split";
import { errorMessage } from "@/lib/api/client";
import { healingApi, type HealDetail, type HealList, type HealMode, type HealPolicy, type HealStatus } from "@/lib/api/healing.api";
import { atLeast, useSession } from "@/lib/session";
import { useTestProject } from "@/lib/test-cases/use-test-project";
import { t, timeAgo } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useProjectRole } from "@/lib/projects/use-project-role";

const STATUS: Record<HealStatus, { label: string; v: "flaky" | "ai" | "pass" | "skip"; icon: typeof Check }> = {
  pending_review: { label: "Pending review", v: "flaky", icon: Clock },
  auto_applied: { label: "Auto-applied", v: "ai", icon: Sparkles },
  approved: { label: "Approved", v: "pass", icon: CheckCircle2 },
  rejected: { label: "Rejected", v: "skip", icon: X },
};
const FILTERS: (HealStatus | "all")[] = ["pending_review", "auto_applied", "approved", "rejected", "all"];
const PAGE_SIZE = 10;
const PANES = [{ defaultWidth: 360, minWidth: 260, maxWidth: 560 }, { minWidth: 360 }];

const StatusLabel = ({ s }: { s: HealStatus }) => {
  const { label, v, icon: Icon } = STATUS[s];
  return (
    <Badge variant={v}>
      <Icon />
      {t(label)}
    </Badge>
  );
};

/** How many suggestions the filter has on all its pages. */
const matching = (l: HealList, filter: HealStatus | "all") =>
  filter === "all" ? Object.values(l.counts).reduce((a, b) => a + b, 0) : l.counts[filter];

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
      <header className="flex flex-wrap items-center gap-2 border-b border-border px-5 py-3">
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
  const [filter, setFilterValue] = React.useState<HealStatus | "all">("pending_review");
  const [page, setPage] = React.useState(1);
  const setFilter = (f: HealStatus | "all") => {
    setFilterValue(f);
    setPage(1);
  };
  const [activeId, setActiveId] = React.useState<string | null>(null);
  const [heal, setHeal] = React.useState<HealDetail | null>(null);
  const [chosen, setChosen] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState("");

  /** Only the newest request may fill the list: a slow answer for the previous page must not replace it. */
  const latestLoad = React.useRef(0);
  const load = React.useCallback(async () => {
    if (!projectId) return;
    const id = ++latestLoad.current;
    try {
      const [l, p] = await Promise.all([
        healingApi.list(projectId, { status: filter === "all" ? undefined : filter, page, pageSize: PAGE_SIZE }),
        healingApi.policy(projectId),
      ]);
      if (id !== latestLoad.current) return;
      // the last one of this page was approved or rejected
      if (!l.items.length && page > 1) return setPage(Math.max(1, Math.ceil(matching(l, filter) / PAGE_SIZE)));
      setList(l);
      setPolicy(p);
      setActiveId((cur) => (cur && l.items.some((i) => i.id === cur) ? cur : (l.items[0]?.id ?? null)));
    } catch (e) {
      if (id === latestLoad.current) toast.error(errorMessage(e));
    }
  }, [projectId, filter, page]);
  React.useEffect(() => setPage(1), [projectId]);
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
        title={t("Self-Healing Tests")}
        description={t("When a locator breaks because the UI changed, AI reads the page snapshot of the failed test, proposes a new locator, and opens a pull request you review. Real bugs are never “healed away”.")}
        actions={
          <>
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
          {policy && (
            <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-3 rounded-xl border border-border bg-surface px-4 py-3">
              <Select value={policy.mode} onValueChange={(v) => void changePolicy(v as HealMode)} disabled={!isAdmin}>
                <SelectTrigger className="w-full sm:w-[330px]" aria-label={t("Healing policy")}><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(Object.keys(POLICY_LABEL) as HealMode[]).map((m) => <SelectItem key={m} value={m}>{t(POLICY_LABEL[m])}</SelectItem>)}
                </SelectContent>
              </Select>
              <label className="flex items-center gap-3">
                <Switch checked={policy.autoScan} disabled={!isAdmin || policy.mode === "off"} onCheckedChange={(v) => void changeAutoScan(v)} />
                <span>
                  <span className="block text-sm font-medium leading-5">{t("Scan when CI fails")}</span>
                  <span className="block text-2xs text-muted-foreground">{t("Uses the AI budget each time a CI run fails.")}</span>
                </span>
              </label>
            </div>
          )}

          <StatStrip
            className="mb-4"
            items={(["pending_review", "auto_applied", "approved", "rejected"] as const).map((k) => {
              const Icon = STATUS[k].icon;
              return {
                label: t(STATUS[k].label),
                icon: <Icon />,
                value: counts?.[k] ?? "–",
                tone: k === "pending_review" && counts?.[k] ? "text-flaky" : undefined,
                active: filter === k,
                onClick: () => setFilter(filter === k ? "all" : k),
              };
            })}
          />

          <ResizableSplit storageKey="self-healing" breakpoint="lg" gap={16} quietDivider className="max-lg:gap-4" panes={PANES}>
            <MasterList
              page={page}
              footer={list && <PaginationBar compact page={page} pageSize={PAGE_SIZE} total={matching(list, filter)} onPageChange={setPage} />}
              label={t("Healing suggestions")}
              header={
                <FilterChips
                  label={t("Filter suggestions")}
                  value={filter}
                  onChange={setFilter}
                  items={FILTERS.map((x) => ({ value: x, label: x === "all" ? t("All") : t(STATUS[x].label), count: x === "all" ? total : (counts?.[x] ?? 0) }))}
                />
              }
            >
              {!list ? (
                <ListSkeleton rows={4} />
              ) : !list.items.length ? (
                <EmptyState icon={<CheckCircle2 />} title={t("Nothing here")} description={total ? t("No suggestions match this filter.") : t("Press Scan CI failures to look for locators that no longer find their element.")} className="py-10" />
              ) : (
                list.items.map((x) => (
                  <MasterRow key={x.id} active={activeId === x.id} onClick={() => setActiveId(x.id)}>
                    <span className="flex items-start gap-2">
                      <span className="line-clamp-2 min-w-0 flex-1 text-sm font-medium leading-5">{x.testTitle}</span>
                      <StatusLabel s={x.status} />
                    </span>
                    <span className="mt-1 block truncate font-mono text-2xs text-muted-foreground" title={x.filePath}>{x.filePath}{x.line ? `:${x.line}` : ""}</span>
                    <span className="mt-1.5 flex items-center gap-1.5 text-2xs text-faint">
                      {x.caseCode && <><span className="font-mono">{x.caseCode}</span><span>·</span></>}
                      {timeAgo(x.createdAt)}
                      {x.topConfidence !== null && <span className="ml-auto"><Confidence v={x.topConfidence} /></span>}
                    </span>
                  </MasterRow>
                ))
              )}
            </MasterList>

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
                <div className="flex min-h-[28rem] flex-col justify-center rounded-xl border border-border bg-surface">
                  <EmptyState icon={<Bandage />} title={t("Pick a suggestion")} description={t("Each one is a test that failed because its locator no longer finds the element.")} />
                </div>
              ) : (
                <>
                  <section className="overflow-hidden rounded-xl border border-border bg-surface">
                      <div className="p-5">
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
                          <StatusLabel s={heal.status} />
                          {heal.caseCode && <span className="font-mono">{heal.caseCode}</span>}
                          <Link href={`/executions/${heal.runId}?project=${projectId}`} className="inline-flex items-center gap-1 hover:text-foreground">{t("Failed run")} <ExternalLink className="size-3" /></Link>
                          {heal.browser && <span>{heal.browser}</span>}
                        </div>
                        <h2 className="mt-1 text-lg font-semibold tracking-tight">{heal.testTitle}</h2>
                        <p className="mt-1 max-w-[75ch] text-sm text-muted-foreground">{heal.cause && heal.cause !== "unknown" ? heal.cause : t("The cause is not visible in the data we have.")}</p>
                      </div>
                      {((pending && canEdit) || heal.verification || heal.pull) && (
                      <div className="flex flex-wrap items-center gap-2 border-t border-border bg-elevated/40 px-5 py-3 sm:justify-end">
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
                      )}
                  </section>

                  <div className="grid gap-4 2xl:grid-cols-2">
                    <section className="rounded-xl border border-border bg-surface">
                      <h3 className="flex items-center gap-2 border-b border-border px-5 py-3 text-sm font-semibold"><BadgeCheck className="size-4 text-muted-foreground" /> {t("What broke · measured")}</h3>
                      <div className="p-5">
                      <div className="mb-4 rounded-lg bg-fail/[0.07] p-3">
                        <div className="text-2xs font-medium text-fail">{t("Broken locator")}</div>
                        <code className="mt-1 block break-all font-mono text-[13px]">{heal.brokenLocator}</code>
                        <div className="mt-1 font-mono text-2xs text-muted-foreground">{heal.filePath}{heal.line ? `:${heal.line}` : ""}</div>
                      </div>
                      <ul className="space-y-2">
                        {heal.evidence.map((e, i) => (
                          <li key={i} className="flex items-start gap-2 text-sm"><Check className="mt-0.5 size-4 shrink-0 text-pass" /> <span>{e}</span></li>
                        ))}
                      </ul>
                      {!heal.hasSnapshot && <p className="mt-4 rounded-lg bg-flaky/8 px-3 py-2.5 text-xs leading-5 text-muted-foreground">{t("This failure came without a page snapshot, so suggestions are less certain. Playwright 1.51+ attaches one (error-context.md) when the reporter uploads attachments.")}</p>}
                      {heal.error && (
                        <details className="group/d mt-3">
                          <summary className="flex cursor-pointer list-none items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground [&::-webkit-details-marker]:hidden"><ChevronRight className="size-3.5 shrink-0 text-faint transition-transform group-open/d:rotate-90" />{t("Error message")}</summary>
                          <pre className="mt-2 max-h-48 overflow-auto rounded-lg bg-code p-3 font-mono text-2xs">{heal.error.replace(/\u001b\[[0-9;]*m/g, "")}</pre>
                        </details>
                      )}
                      </div>
                    </section>

                    <section className="rounded-xl border border-border bg-surface">
                      <h3 className="flex items-center gap-2 border-b border-border px-5 py-3 text-sm font-semibold"><Sparkles className="size-4 text-ai" /> {t("AI healing candidates · hypotheses")}</h3>
                      <div className="p-5">
                      {!heal.candidates.length ? (
                        <p className="text-sm text-muted-foreground">{t("No safe locator was suggested. Press Ask AI again, or fix the test by hand.")}</p>
                      ) : (
                        <div className="space-y-2" role="radiogroup" aria-label={t("Locator candidates")}>
                          {heal.candidates.map((c) => (
                            <button key={c.id} role="radio" aria-checked={chosen === c.id} disabled={!pending} onClick={() => setChosen(c.id)} className={cn("block w-full rounded-lg border p-3 text-left transition-colors disabled:cursor-default", chosen === c.id ? "border-primary/50 bg-primary-soft" : "border-border hover:border-border-strong hover:bg-hover/40")}>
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
                      </div>
                    </section>
                  </div>

                  {heal.snapshot && <PageSnapshot text={heal.snapshot} lines={chosenCandidate?.snapshotLines ?? []} />}

                  {chosenCandidate && (
                    <section className="overflow-hidden rounded-xl border border-border bg-surface">
                      <header className="flex flex-wrap items-center gap-2 border-b border-border px-5 py-3">
                        <GitPullRequest className="size-4 text-muted-foreground" />
                        <h3 className="text-sm font-semibold">{t("Proposed change")}</h3>
                        <span className="font-mono text-xs text-muted-foreground">{heal.filePath}</span>
                        <Button size="xs" variant="ghost" className="ml-auto" onClick={() => { void navigator.clipboard?.writeText(`- ${heal.brokenLocator}\n+ ${chosenCandidate.locator}`); toast.success(t("Patch copied")); }}><Copy /> {t("Copy patch")}</Button>
                      </header>
                      <pre className="overflow-x-auto bg-code py-2 font-mono text-[12.5px] leading-[22px]">
                        <div className="bg-fail/10 px-5"><span className="mr-3 select-none text-fail">−</span><span className="text-fail">{heal.brokenLocator}</span></div>
                        <div className="bg-pass/10 px-5"><span className="mr-3 select-none text-pass">+</span>{chosenCandidate.locator}</div>
                      </pre>
                      <p className="border-t border-border px-5 py-3 text-xs text-muted-foreground">{t("Veriqa only changes this one locator, on a new branch, and never merges. Review the pull request and run the test before merging.")}</p>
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
