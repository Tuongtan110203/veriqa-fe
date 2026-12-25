"use client";
import { confirmDelete } from "@/lib/confirm";
import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { useRealtime } from "@/lib/realtime";
import { Accessibility, Bug, Check, CheckCircle2, Compass, ExternalLink, Gauge, ImageIcon, Loader2, MousePointer2, Play, Plus, ShieldAlert, Square, Terminal, Trash2, Undo2, X, XCircle } from "lucide-react";
import { PageContainer } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Switch } from "@/components/ui/controls";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { SeverityBadge } from "@/components/bugs/badges";
import { EmptyState, ListSkeleton, PageHeader } from "@/components/shared/primitives";
import { MasterList, MasterRow } from "@/components/shared/master-list";
import { PaginationBar } from "@/components/shared/pagination";
import { ImageViewer } from "@/components/shared/image-viewer";
import { ResizableSplit } from "@/components/shared/resizable-split";
import { LiveScreen } from "./live-screen";
import { errorMessage } from "@/lib/api/client";
import {
  explorerApi,
  type Exploration,
  type ExplorationDetail,
  type ExplorationStatus,
  type FindingKind,
} from "@/lib/api/explorer.api";
import { atLeast, useSession } from "@/lib/session";
import { useTestProject } from "@/lib/test-cases/use-test-project";
import { t, timeAgo } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useProjectRole } from "@/lib/projects/use-project-role";

const POLL_MS = 3000;
const PAGE_SIZE = 10;
const PANES = [{ defaultWidth: 340, minWidth: 240, maxWidth: 520 }, { minWidth: 360 }];

const STATUS: Record<ExplorationStatus, { label: string; v: "run" | "pass" | "fail" | "skip"; icon: typeof Bug }> = {
  queued: { label: "Running", v: "run", icon: Loader2 },
  running: { label: "Running", v: "run", icon: Loader2 },
  succeeded: { label: "Done", v: "pass", icon: CheckCircle2 },
  failed: { label: "Failed", v: "fail", icon: XCircle },
  cancelled: { label: "Stopped", v: "skip", icon: Square },
};
const STOP_REASON = {
  done: "The AI found nothing new to try.",
  max_steps: "It reached the step limit.",
  time: "It reached the time limit.",
  stopped: "Stopped by a person.",
};
const KIND: Record<FindingKind, { label: string; icon: typeof Bug }> = {
  bug: { label: "Bug", icon: Bug },
  console_error: { label: "Console error", icon: Terminal },
  accessibility: { label: "Accessibility", icon: Accessibility },
  ux: { label: "UX", icon: Compass },
  performance: { label: "Performance", icon: Gauge },
};

const StatusLabel = ({ s }: { s: ExplorationStatus }) => {
  const { label, v, icon: Icon } = STATUS[s];
  return (
    <Badge variant={v}>
      <Icon className={isRunning(s) ? "animate-spin" : undefined} />
      {t(label)}
    </Badge>
  );
};

const isRunning = (s?: ExplorationStatus) => s === "running" || s === "queued";

export function AiExplorerView() {
  const params = useSearchParams();
  const { workspace, user } = useSession();
  const { projects, project, loading: projectsLoading } = useTestProject(params.get("project"));
  const projectId = project?.id ?? null;
  const role = useProjectRole(projectId);
  const canEdit = atLeast(role, "member");
  const isAdmin = atLeast(role, "admin");

  const [list, setList] = React.useState<Exploration[] | null>(null);
  const [total, setTotal] = React.useState(0);
  const [page, setPage] = React.useState(1);
  const [activeId, setActiveId] = React.useState<string | null>(null);
  const [detail, setDetail] = React.useState<ExplorationDetail | null>(null);
  const [creating, setCreating] = React.useState(false);
  const [busy, setBusy] = React.useState("");

  /** Only the newest request may fill the list: a slow answer for the previous page must not replace it. */
  const latestLoad = React.useRef(0);
  const load = React.useCallback(async () => {
    if (!projectId) return;
    const id = ++latestLoad.current;
    try {
      const { data: items, meta } = await explorerApi.list(projectId, { page, pageSize: PAGE_SIZE });
      if (id !== latestLoad.current) return;
      // the last one of this page was deleted
      if (!items.length && page > 1) return setPage(Math.max(1, Math.ceil(meta.total / PAGE_SIZE)));
      setList(items);
      setTotal(meta.total);
      setActiveId((cur) => (cur && items.some((i) => i.id === cur) ? cur : (items[0]?.id ?? null)));
    } catch (e) {
      if (id === latestLoad.current) toast.error(errorMessage(e));
    }
  }, [projectId, page]);
  React.useEffect(() => {
    setList(null);
    setDetail(null);
    setActiveId(null);
    setCreating(false);
    setPage(1);
  }, [projectId]);
  React.useEffect(() => {
    void load();
  }, [load]);

  useRealtime("explorer", () => {
    void load();
  });

  React.useEffect(() => {
    setDetail((d) => (d?.id === activeId ? d : null));
    if (!projectId || !activeId) return;
    let stale = false;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const next = await explorerApi.get(projectId, activeId);
        if (stale) return;
        setDetail(next);
        if (isRunning(next.status)) timer = setTimeout(poll, POLL_MS);
        else void load();
      } catch (e) {
        if (stale) return;
        toast.error(errorMessage(e));
      }
    };
    void poll();
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [projectId, activeId, load]);

  /** The live view saw something happen: read the steps and findings now instead of at the next poll. */
  const refresh = React.useCallback(async () => {
    if (!projectId || !activeId) return;
    const next = await explorerApi.get(projectId, activeId).catch(() => null);
    if (!next) return;
    setDetail((d) => (d?.id === next.id && isRunning(d.status) ? next : d));
    if (!isRunning(next.status)) void load();
  }, [projectId, activeId, load]);

  const act = async (name: string, work: () => Promise<ExplorationDetail>, done?: string) => {
    setBusy(name);
    try {
      setDetail(await work());
      if (done) toast.success(done);
      await load();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy("");
    }
  };

  const remove = async () => {
    if (!detail || !projectId || !(await confirmDelete(t("this exploration"), t("Its screenshots are deleted too. This cannot be undone.")))) return;
    try {
      await explorerApi.remove(projectId, detail.id);
      setDetail(null);
      setActiveId(null);
      await load();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const showForm = canEdit && (creating || (list !== null && !list.length));

  return (
    <PageContainer wide>
      <PageHeader
        title={t("AI Explorer")}
        description={t("The AI opens your website, tries its forms and flows like a tester, and brings back the problems it saw, with screenshots and proposed test cases.")}
        actions={
          <>
            {canEdit && (
              <Button onClick={() => setCreating(true)} disabled={!projectId || showForm}>
                <Plus /> {t("New exploration")}
              </Button>
            )}
          </>
        }
      />

      {!projectsLoading && !projects.length ? (
        <EmptyState icon={<Compass />} title={t("Create a project first")} description={t("Explorations belong to a project.")} />
      ) : (
        <ResizableSplit storageKey="ai-explorer" breakpoint="lg" gap={16} quietDivider className="max-lg:gap-4" panes={PANES}>
          <MasterList
            page={page}
            footer={<PaginationBar compact page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} />}
            label={t("Explorations")}
            header={
              <div className="flex items-center gap-2 px-1 py-0.5 text-sm font-semibold">
                {t("Explorations")} {total > 0 && <span className="tabular font-normal text-faint">{total}</span>}
              </div>
            }
          >
            {!list ? (
              <ListSkeleton rows={4} />
            ) : !list.length ? (
              <p className="px-4 py-10 text-center text-xs text-muted-foreground">{t("No explorations yet.")}</p>
            ) : (
              list.map((x) => (
                <MasterRow key={x.id} active={activeId === x.id && !showForm} onClick={() => { setActiveId(x.id); setCreating(false); }}>
                  <span className="flex items-start gap-2">
                    <span className="line-clamp-2 min-w-0 flex-1 text-sm font-medium leading-5">{x.goal || t("Free exploration")}</span>
                    <StatusLabel s={x.status} />
                  </span>
                  <span className="mt-1 block truncate font-mono text-2xs text-muted-foreground">{x.targetUrl.replace(/^https?:\/\//, "")}</span>
                  <span className="mt-1 flex items-center justify-between gap-2 text-2xs text-faint">
                    <span>{t("{steps} steps · {findings} findings", { steps: x.steps, findings: x.findings })}</span>
                    <span className="shrink-0">{timeAgo(x.createdAt)}</span>
                  </span>
                </MasterRow>
              ))
            )}
          </MasterList>

          <div className="min-w-0">
            {showForm && projectId ? (
              <NewExploration
                projectId={projectId}
                canCancel={!!list?.length}
                onCancel={() => setCreating(false)}
                onStarted={(d) => {
                  setCreating(false);
                  setDetail(d);
                  setActiveId(d.id);
                  // the newest is on the first page
                  if (page === 1) void load();
                  else setPage(1);
                }}
              />
            ) : !detail || !projectId ? (
              <div className="flex min-h-[28rem] flex-col justify-center rounded-xl border border-border bg-surface">
                <EmptyState
                  icon={<Compass />}
                  title={list && !list.length ? t("No explorations yet.") : activeId ? t("Loading…") : t("Pick an exploration")}
                  description={t("Each one shows the screens it went through and what it found.")}
                />
              </div>
            ) : (
              <>
                <section className="overflow-hidden rounded-xl border border-border bg-surface">
                <header className="flex flex-col gap-3 p-5 pb-4 sm:flex-row sm:items-start">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                      <StatusLabel s={detail.status} />
                      <span>{timeAgo(detail.createdAt)}</span>
                      {detail.startedBy && <><span className="text-faint">·</span><span>{detail.startedBy}</span></>}
                      {detail.signedIn && <><span className="text-faint">·</span><span>{t("Signed in")}</span></>}
                    </div>
                    <h2 className="mt-2 text-lg font-semibold tracking-tight">{detail.goal || t("Free exploration")}</h2>
                    <a href={detail.targetUrl} target="_blank" rel="noreferrer" className="mt-0.5 inline-flex max-w-full items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
                      <span className="truncate font-mono">{detail.targetUrl}</span> <ExternalLink className="size-3 shrink-0" />
                    </a>
                    {detail.summary && <p className="mt-2 max-w-[75ch] text-sm text-muted-foreground">{detail.summary}</p>}
                    {detail.stopReason && <p className="mt-1 text-xs text-faint">{t(STOP_REASON[detail.stopReason])}</p>}
                    {detail.error && <p role="alert" className="mt-2 rounded-lg bg-fail/10 px-3 py-2 text-sm text-fail">{detail.error}</p>}
                  </div>
                  {isRunning(detail.status) && canEdit && (
                    <Button variant="secondary" disabled={busy === "stop"} onClick={() => void act("stop", () => explorerApi.stop(projectId, detail.id), t("Stopping after the current action."))}>
                      <Square /> {t("Stop")}
                    </Button>
                  )}
                  {!isRunning(detail.status) && canEdit && (isAdmin || detail.startedById === user?.id) && (
                    <Button variant="ghost" size="sm" className="self-start hover:text-fail" onClick={() => void remove()}>
                      <Trash2 /> {t("Delete")}
                    </Button>
                  )}
                </header>

                {isRunning(detail.status) && <LiveScreen key={detail.id} projectId={projectId} detail={detail} onChange={() => void refresh()} />}

                <Tabs defaultValue="findings" key={`${detail.id}-tabs`} className={cn(isRunning(detail.status) && "border-t border-border pt-3")}>
                  <TabsList className="overflow-x-auto overflow-y-hidden px-5 [scrollbar-width:none] max-sm:gap-4 [&>button]:mb-0">
                    <TabsTrigger value="findings">{t("Findings")} <Count n={detail.findings.filter((f) => !f.dismissedAt).length} /></TabsTrigger>
                    <TabsTrigger value="steps">{t("Steps")} <Count n={detail.steps.length} /></TabsTrigger>
                    <TabsTrigger value="cases">{t("Proposed test cases")} <Count n={detail.cases.length} /></TabsTrigger>
                  </TabsList>
                  <div>
                  <TabsContent value="findings">
                    <Findings detail={detail} projectId={projectId} canEdit={canEdit} busy={busy} act={act} />
                  </TabsContent>
                  <TabsContent value="steps">
                    <Steps key={detail.id} detail={detail} projectId={projectId} />
                  </TabsContent>
                  <TabsContent value="cases">
                    {!detail.cases.length ? (
                      <EmptyState icon={<Check />} title={t("No test cases proposed")} description={t("The AI proposes one when it has walked through a whole flow.")} />
                    ) : (
                      <div className="divide-y divide-border">
                        {detail.cases.map((c) => (
                          <div key={c.id} className="px-5 py-4">
                            <div className="flex flex-wrap items-center gap-2">
                              <SeverityBadge severity={c.priority} />
                              <h3 className="min-w-0 flex-1 text-sm font-semibold">{c.title}</h3>
                              {c.testCaseId ? (
                                <Link href={`/test-cases?project=${projectId}&open=${c.testCaseId}`} className="inline-flex items-center gap-1 text-xs text-pass hover:underline">
                                  <Check className="size-3.5" /> {t("Added as draft")}
                                </Link>
                              ) : (
                                canEdit && (
                                  <Button size="sm" variant="secondary" disabled={!!busy} onClick={() => void act(c.id, () => explorerApi.addCase(projectId, detail.id, c.id), t("Added as a draft test case."))}>
                                    <Plus /> {t("Add to test cases")}
                                  </Button>
                                )
                              )}
                            </div>
                            {c.preconditions && <p className="mt-2 text-xs text-muted-foreground">{c.preconditions}</p>}
                            <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">
                              {c.steps.map((s, i) => (
                                <li key={i}>
                                  {s.action}
                                  {s.expected && <span className="text-muted-foreground"> → {s.expected}</span>}
                                </li>
                              ))}
                            </ol>
                          </div>
                        ))}
                      </div>
                    )}
                  </TabsContent>
                  </div>
                </Tabs>
                </section>
              </>
            )}
          </div>
        </ResizableSplit>
      )}
    </PageContainer>
  );
}

const Count = ({ n }: { n: number }) => <span className="tabular rounded-full bg-elevated px-1.5 text-2xs text-muted-foreground">{n}</span>;

function Findings({
  detail,
  projectId,
  canEdit,
  busy,
  act,
}: {
  detail: ExplorationDetail;
  projectId: string;
  canEdit: boolean;
  busy: string;
  act: (name: string, work: () => Promise<ExplorationDetail>, done?: string) => Promise<void>;
}) {
  const [zoom, setZoom] = React.useState<string | null>(null);
  // the live view above already shows that it is working
  if (!detail.findings.length && isRunning(detail.status))
    return <p className="px-5 py-6 text-sm text-muted-foreground">{t("Nothing found so far. Problems appear here as soon as the AI sees them.")}</p>;
  if (!detail.findings.length)
    return (
      <EmptyState
        icon={<Check />}
        title={t("No problems found")}
        description={t("An exploration only covers the screens it reached: this is not proof the site has no bugs.")}
      />
    );
  return (
    <div className="divide-y divide-border">
      {detail.findings.map((f) => {
        const Icon = KIND[f.kind].icon;
        return (
          <article key={f.id} className={cn("px-5 py-4", f.dismissedAt && "opacity-55")}>
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-sm font-semibold leading-[22px]">{f.title}</h3>
                  <SeverityBadge severity={f.severity} className="shrink-0" />
                </div>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-2xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1"><Icon className="size-3.5" /> {t(KIND[f.kind].label)}</span>
                  <span className="text-faint">·</span>
                  <span className="min-w-0 truncate font-mono">{f.page}</span>
                  <span className="text-faint">·</span>
                  <span className={cn(f.fromAi && "text-ai")}>{f.fromAi ? t("Seen by AI — check it") : t("Measured by the browser")}</span>
                </p>
            <pre className="mt-3 max-h-40 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-code p-3 font-mono text-2xs">{f.evidence}</pre>
              <div className="mt-2 flex flex-wrap items-center gap-1 sm:justify-end">
                {f.stepId && <Button size="sm" variant="ghost" onClick={() => setZoom(f.stepId)}><ImageIcon /> {t("Screenshot")}</Button>}
                {canEdit && !f.bugId && (
                  <Button size="sm" variant="ghost" disabled={!!busy} onClick={() => void act(f.id, () => explorerApi.dismiss(projectId, detail.id, f.id, !f.dismissedAt))}>
                    {f.dismissedAt ? <><Undo2 /> {t("Restore")}</> : <><X /> {t("Not a problem")}</>}
                  </Button>
                )}
                {f.bugId ? (
                  <Link href={`/bugs?project=${projectId}&bug=${f.bugId}`} className="inline-flex h-8 items-center gap-1 px-2 text-xs font-medium text-pass hover:underline">
                    <Check className="size-3.5" /> {t("Bug reported")}
                  </Link>
                ) : (
                  canEdit && !f.dismissedAt && (
                    <Button size="sm" variant="secondary" disabled={!!busy} onClick={() => void act(f.id, () => explorerApi.reportBug(projectId, detail.id, f.id), t("Bug reported"))}>
                      <Bug /> {t("Report bug")}
                    </Button>
                  )
                )}
              </div>
          </article>
        );
      })}
      {zoom && <ImageViewer open onOpenChange={(o) => !o && setZoom(null)} src={explorerApi.imageUrl(projectId, detail.id, zoom)} alt={t("Screenshot")} />}
    </div>
  );
}

function Steps({ detail, projectId }: { detail: ExplorationDetail; projectId: string }) {
  const [picked, setPicked] = React.useState<string | null>(null);
  const [zoom, setZoom] = React.useState(false);
  // follows the newest step until one is picked
  const step = detail.steps.find((s) => s.id === picked) ?? detail.steps[detail.steps.length - 1];
  if (!step) return <EmptyState icon={<MousePointer2 />} title={t("No steps yet")} description={t("The screens appear here as the AI goes through them.")} />;
  const src = explorerApi.imageUrl(projectId, detail.id, step.id);
  return (
    <div className="grid xl:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
      <ol className="max-h-[60vh] overflow-y-auto border-b border-border xl:max-h-none xl:border-b-0 xl:border-r">
        {detail.steps.map((s) => (
          <li key={s.id}>
            <button onClick={() => setPicked(s.id)} className={cn("flex w-full gap-2 border-b border-border px-5 py-2.5 text-left text-xs transition-colors", step.id === s.id ? "bg-primary-soft font-medium shadow-[inset_3px_0_0_var(--primary)]" : "hover:bg-hover/60")}>
              <span className="tabular w-5 shrink-0 text-faint">{s.seq}</span>
              <span className="min-w-0 break-words">
                {s.action}
                {s.outcome && (
                  <span className="mt-0.5 flex items-start gap-1 text-flaky"><ShieldAlert className="mt-px size-3 shrink-0" /> {s.outcome}</span>
                )}
              </span>
            </button>
          </li>
        ))}
      </ol>
      <div className="min-w-0 p-5">
        <p className="mb-2 truncate font-mono text-2xs text-muted-foreground">{step.url}</p>
        <button className="relative block w-full overflow-hidden rounded-lg border border-border bg-elevated" onClick={() => setZoom(true)} aria-label={t("Enlarge the screenshot")}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt={step.action} className="block w-full" />
          {step.x !== null && step.y !== null && (
            <span className="absolute size-7 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ai bg-ai/25" style={{ left: `${step.x * 100}%`, top: `${step.y * 100}%` }} />
          )}
        </button>
        {zoom && <ImageViewer open onOpenChange={setZoom} src={src} alt={step.action} />}
      </div>
    </div>
  );
}

function NewExploration({
  projectId,
  canCancel,
  onCancel,
  onStarted,
}: {
  projectId: string;
  canCancel: boolean;
  onCancel: () => void;
  onStarted: (d: ExplorationDetail) => void;
}) {
  const [url, setUrl] = React.useState("");
  const [goal, setGoal] = React.useState("");
  const [signIn, setSignIn] = React.useState(false);
  const [username, setUsername] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [loginUrl, setLoginUrl] = React.useState("");
  const [maxSteps, setMaxSteps] = React.useState("15");
  const [minutes, setMinutes] = React.useState("5");
  const [blocked, setBlocked] = React.useState("");
  const [starting, setStarting] = React.useState(false);

  const start = async (e: React.FormEvent) => {
    e.preventDefault();
    setStarting(true);
    try {
      const words = blocked.split(",").map((w) => w.trim()).filter((w) => w.length >= 2);
      onStarted(
        await explorerApi.start(projectId, {
          url: url.trim(),
          goal: goal.trim() || undefined,
          login: signIn ? { username: username.trim(), password, url: loginUrl.trim() || undefined } : undefined,
          maxSteps: Number(maxSteps),
          minutes: Number(minutes),
          blockedWords: words.length ? words : undefined,
        }),
      );
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setStarting(false);
    }
  };

  return (
    <form onSubmit={(e) => void start(e)} className="space-y-4 rounded-xl border border-border bg-surface p-5">
      <div className="flex items-start gap-2 rounded-md border border-flaky/30 bg-flaky/10 px-3 py-2 text-xs">
        <ShieldAlert className="mt-px size-4 shrink-0 text-flaky" />
        <span>{t("Use a test site with test data: the AI presses real buttons and submits real forms. It never presses delete, pay or log out, and stays on this website. Screen content and screenshots are sent to the AI provider.")}</span>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="ex-url">{t("Start address")}</Label>
        <Input id="ex-url" type="url" required maxLength={500} placeholder="https://staging.example.com" value={url} onChange={(e) => setUrl(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="ex-goal">{t("What should it look at? (optional)")}</Label>
        <Textarea id="ex-goal" rows={3} maxLength={1000} placeholder={t("e.g. Create an order with wrong or missing data")} value={goal} onChange={(e) => setGoal(e.target.value)} />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <Switch checked={signIn} onCheckedChange={setSignIn} /> {t("Sign in first with a test account")}
      </label>
      {signIn && (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="ex-user">{t("Test account")}</Label>
            <Input id="ex-user" required maxLength={200} autoComplete="off" value={username} onChange={(e) => setUsername(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ex-pass">{t("Password")}</Label>
            <Input id="ex-pass" type="password" required maxLength={200} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="ex-login">{t("Sign-in page (if not the start address)")}</Label>
            <Input id="ex-login" type="url" maxLength={500} value={loginUrl} onChange={(e) => setLoginUrl(e.target.value)} />
          </div>
          <p className="text-2xs text-faint sm:col-span-2">{t("The password is used once, is not stored and is not sent to the AI.")}</p>
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>{t("Most actions")}</Label>
          <Select value={maxSteps} onValueChange={setMaxSteps}>
            <SelectTrigger aria-label={t("Most actions")}><SelectValue /></SelectTrigger>
            <SelectContent>{["8", "15", "25", "40"].map((v) => <SelectItem key={v} value={v}>{v}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>{t("Time limit")}</Label>
          <Select value={minutes} onValueChange={setMinutes}>
            <SelectTrigger aria-label={t("Time limit")}><SelectValue /></SelectTrigger>
            <SelectContent>{["3", "5", "10", "15"].map((v) => <SelectItem key={v} value={v}>{t("{n} minutes", { n: v })}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="ex-block">{t("Other buttons it must never press (comma separated)")}</Label>
        <Input id="ex-block" maxLength={600} placeholder={t("e.g. send invite, publish")} value={blocked} onChange={(e) => setBlocked(e.target.value)} />
      </div>
      <div className="flex gap-2">
        <Button type="submit" disabled={starting}>
          {starting ? <Loader2 className="animate-spin" /> : <Play />} {t("Start exploring")}
        </Button>
        {canCancel && <Button type="button" variant="ghost" onClick={onCancel}>{t("Cancel")}</Button>}
      </div>
    </form>
  );
}
