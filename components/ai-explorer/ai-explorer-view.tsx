"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { useRealtime } from "@/lib/realtime";
import { Accessibility, Bug, Check, Compass, ExternalLink, Gauge, Loader2, MousePointer2, Play, Plus, ShieldAlert, Sparkles, Square, Terminal, Trash2, Undo2, X } from "lucide-react";
import { PageContainer } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Switch } from "@/components/ui/controls";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState, PageHeader } from "@/components/shared/primitives";
import { ImageViewer } from "@/components/shared/image-viewer";
import { ResizableSplit } from "@/components/shared/resizable-split";
import { errorMessage } from "@/lib/api/client";
import {
  explorerApi,
  type Exploration,
  type ExplorationDetail,
  type ExplorationStatus,
  type FindingKind,
  type FindingSeverity,
} from "@/lib/api/explorer.api";
import { atLeast, useSession } from "@/lib/session";
import { useTestProject } from "@/lib/test-cases/use-test-project";
import { t, timeAgo } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useProjectRole } from "@/lib/projects/use-project-role";

const POLL_MS = 3000;

const STATUS: Record<ExplorationStatus, { label: string; cls: string }> = {
  queued: { label: "Running", cls: "border-run/40 text-run" },
  running: { label: "Running", cls: "border-run/40 text-run" },
  succeeded: { label: "Done", cls: "border-pass/30 text-pass" },
  failed: { label: "Failed", cls: "border-fail/40 text-fail" },
  cancelled: { label: "Stopped", cls: "border-border-strong text-muted-foreground" },
};
const STOP_REASON = {
  done: "The AI found nothing new to try.",
  max_steps: "It reached the step limit.",
  time: "It reached the time limit.",
  stopped: "Stopped by a person.",
};
const SEVERITY: Record<FindingSeverity, { label: string; cls: string }> = {
  critical: { label: "Critical", cls: "border-fail/40 bg-fail/15 text-fail" },
  high: { label: "High", cls: "border-fail/30 bg-fail/10 text-fail" },
  medium: { label: "Medium", cls: "border-flaky/30 bg-flaky/10 text-flaky" },
  low: { label: "Low", cls: "border-border-strong bg-elevated text-muted-foreground" },
};
const KIND: Record<FindingKind, { label: string; icon: typeof Bug }> = {
  bug: { label: "Bug", icon: Bug },
  console_error: { label: "Console error", icon: Terminal },
  accessibility: { label: "Accessibility", icon: Accessibility },
  ux: { label: "UX", icon: Compass },
  performance: { label: "Performance", icon: Gauge },
};

const StatusLabel = ({ s }: { s: ExplorationStatus }) => (
  <span className={cn("inline-flex h-5 items-center gap-1 whitespace-nowrap rounded-full border px-2 text-2xs", STATUS[s].cls)}>
    {(s === "running" || s === "queued") && <Loader2 className="size-3 animate-spin" />}
    {t(STATUS[s].label)}
  </span>
);
const SeverityLabel = ({ s }: { s: FindingSeverity }) => (
  <span className={cn("inline-flex h-5 items-center whitespace-nowrap rounded-full border px-2 text-2xs", SEVERITY[s].cls)}>{t(SEVERITY[s].label)}</span>
);

const isRunning = (s?: ExplorationStatus) => s === "running" || s === "queued";

export function AiExplorerView() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { workspace, user } = useSession();
  const { projects, project, select, loading: projectsLoading } = useTestProject(params.get("project"));
  const projectId = project?.id ?? null;
  const role = useProjectRole(projectId);
  const canEdit = atLeast(role, "member");
  const isAdmin = atLeast(role, "admin");

  const [list, setList] = React.useState<Exploration[] | null>(null);
  const [activeId, setActiveId] = React.useState<string | null>(null);
  const [detail, setDetail] = React.useState<ExplorationDetail | null>(null);
  const [creating, setCreating] = React.useState(false);
  const [busy, setBusy] = React.useState("");

  const load = React.useCallback(async () => {
    if (!projectId) return;
    try {
      const items = await explorerApi.list(projectId);
      setList(items);
      setActiveId((cur) => (cur && items.some((i) => i.id === cur) ? cur : (items[0]?.id ?? null)));
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }, [projectId]);
  React.useEffect(() => {
    setList(null);
    setDetail(null);
    setActiveId(null);
    setCreating(false);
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
    if (!detail || !projectId || !window.confirm(t("Delete this exploration and its screenshots?"))) return;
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
        eyebrow={
          <span className="inline-flex items-center gap-1.5 rounded-sm bg-ai-soft px-2 py-0.5 text-2xs font-medium text-ai">
            <Sparkles className="size-3" /> {t("AI agent")}
          </span>
        }
        title={t("AI Explorer")}
        description={t("The AI opens your website, tries its forms and flows like a tester, and brings back the problems it saw, with screenshots and proposed test cases.")}
        actions={
          <>
            <Select value={projectId ?? ""} onValueChange={(id) => { select(id); router.replace(pathname); }} disabled={!project}>
              <SelectTrigger className="w-[200px]" aria-label={t("Project")}><SelectValue placeholder={t("Loading…")} /></SelectTrigger>
              <SelectContent>{projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
            </Select>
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
        <ResizableSplit storageKey="ai-explorer" breakpoint="lg" gap={12} panes={[{ defaultWidth: 300, minWidth: 220, maxWidth: 480 }, { minWidth: 360 }]}>
          <aside className="h-fit overflow-hidden rounded-xl border border-border bg-surface lg:sticky lg:top-4">
            <div className="border-b border-border px-4 py-3 text-xs font-medium text-muted-foreground">{t("Explorations")}</div>
            <div className="max-h-[70vh] overflow-y-auto">
              {!list ? (
                <p className="px-4 py-8 text-center text-xs text-muted-foreground">{t("Loading…")}</p>
              ) : !list.length ? (
                <p className="px-4 py-8 text-center text-xs text-muted-foreground">{t("No explorations yet.")}</p>
              ) : (
                list.map((x) => (
                  <button
                    key={x.id}
                    onClick={() => { setActiveId(x.id); setCreating(false); }}
                    className={cn("block w-full border-b border-border px-4 py-3 text-left transition-colors last:border-0", activeId === x.id && !showForm ? "bg-primary/8 shadow-[inset_3px_0_0_var(--primary)]" : "hover:bg-hover")}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-2xs text-faint">{timeAgo(x.createdAt)}</span>
                      <StatusLabel s={x.status} />
                    </div>
                    <div className="mt-1 line-clamp-2 text-sm font-medium leading-5">{x.goal || t("Free exploration")}</div>
                    <div className="mt-1 truncate font-mono text-2xs text-muted-foreground">{x.targetUrl}</div>
                    <div className="mt-1 text-2xs text-faint">{t("{steps} steps · {findings} findings", { steps: x.steps, findings: x.findings })}</div>
                  </button>
                ))
              )}
            </div>
          </aside>

          <div className="min-w-0 space-y-4">
            {showForm && projectId ? (
              <NewExploration
                projectId={projectId}
                canCancel={!!list?.length}
                onCancel={() => setCreating(false)}
                onStarted={(d) => {
                  setCreating(false);
                  setDetail(d);
                  setActiveId(d.id);
                  void load();
                }}
              />
            ) : !detail || !projectId ? (
              <EmptyState
                icon={<Compass />}
                title={list && !list.length ? t("No explorations yet.") : activeId ? t("Loading…") : t("Pick an exploration")}
                description={t("Each one shows the screens it went through and what it found.")}
              />
            ) : (
              <>
                <section className="rounded-xl border border-border bg-surface p-5">
                  <div className="flex flex-col gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <StatusLabel s={detail.status} />
                        <span>{timeAgo(detail.createdAt)}</span>
                        {detail.startedBy && <span>{detail.startedBy}</span>}
                        {detail.signedIn && <span>{t("Signed in")}</span>}
                      </div>
                      <h2 className="mt-2 text-lg font-semibold">{detail.goal || t("Free exploration")}</h2>
                      <a href={detail.targetUrl} target="_blank" rel="noreferrer" className="mt-0.5 inline-flex max-w-full items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
                        <span className="truncate font-mono">{detail.targetUrl}</span> <ExternalLink className="size-3 shrink-0" />
                      </a>
                      {detail.summary && <p className="mt-2 text-sm text-muted-foreground">{detail.summary}</p>}
                      {detail.stopReason && <p className="mt-1 text-xs text-faint">{t(STOP_REASON[detail.stopReason])}</p>}
                      {detail.error && <p role="alert" className="mt-2 rounded-md border border-fail/30 bg-fail/10 px-3 py-2 text-sm text-fail">{detail.error}</p>}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {isRunning(detail.status) && canEdit && (
                        <Button variant="secondary" disabled={busy === "stop"} onClick={() => void act("stop", () => explorerApi.stop(projectId, detail.id), t("Stopping after the current action."))}>
                          <Square /> {t("Stop")}
                        </Button>
                      )}
                      {!isRunning(detail.status) && canEdit && (isAdmin || detail.startedById === user?.id) && (
                        <Button variant="ghost" onClick={() => void remove()}>
                          <Trash2 /> {t("Delete")}
                        </Button>
                      )}
                    </div>
                  </div>
                </section>

                <Tabs defaultValue="findings" key={detail.id}>
                  <TabsList>
                    <TabsTrigger value="findings">{t("Findings")} ({detail.findings.filter((f) => !f.dismissedAt).length})</TabsTrigger>
                    <TabsTrigger value="steps">{t("Steps")} ({detail.steps.length})</TabsTrigger>
                    <TabsTrigger value="cases">{t("Proposed test cases")} ({detail.cases.length})</TabsTrigger>
                  </TabsList>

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
                      <div className="space-y-3">
                        {detail.cases.map((c) => (
                          <div key={c.id} className="rounded-xl border border-border bg-surface p-4">
                            <div className="flex flex-wrap items-center gap-2">
                              <SeverityLabel s={c.priority} />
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
                </Tabs>
              </>
            )}
          </div>
        </ResizableSplit>
      )}
    </PageContainer>
  );
}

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
  if (!detail.findings.length)
    return (
      <EmptyState
        icon={isRunning(detail.status) ? <Loader2 className="animate-spin" /> : <Check />}
        title={isRunning(detail.status) ? t("Exploring…") : t("No problems found")}
        description={t("An exploration only covers the screens it reached: this is not proof the site has no bugs.")}
      />
    );
  return (
    <div className="space-y-3">
      {detail.findings.map((f) => {
        const Icon = KIND[f.kind].icon;
        return (
          <div key={f.id} className={cn("rounded-xl border border-border bg-surface p-4", f.dismissedAt && "opacity-55")}>
            <div className="flex flex-wrap items-center gap-2">
              <SeverityLabel s={f.severity} />
              <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><Icon className="size-3.5" /> {t(KIND[f.kind].label)}</span>
              <span className={cn("text-2xs", f.fromAi ? "text-ai" : "text-faint")}>{f.fromAi ? t("Seen by AI — check it") : t("Measured by the browser")}</span>
            </div>
            <h3 className="mt-2 text-sm font-semibold">{f.title}</h3>
            <p className="mt-0.5 truncate font-mono text-2xs text-muted-foreground">{f.page}</p>
            <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap break-words rounded-md bg-elevated p-3 font-mono text-2xs">{f.evidence}</pre>
            <div className="mt-3 flex flex-wrap gap-2">
              {f.stepId && <Button size="sm" variant="ghost" onClick={() => setZoom(f.stepId)}>{t("Screenshot")}</Button>}
              {f.bugId ? (
                <Link href={`/bugs?project=${projectId}&bug=${f.bugId}`} className="inline-flex items-center gap-1 text-xs text-pass hover:underline">
                  <Check className="size-3.5" /> {t("Bug reported")}
                </Link>
              ) : (
                canEdit && !f.dismissedAt && (
                  <Button size="sm" variant="secondary" disabled={!!busy} onClick={() => void act(f.id, () => explorerApi.reportBug(projectId, detail.id, f.id), t("Bug reported"))}>
                    <Bug /> {t("Report bug")}
                  </Button>
                )
              )}
              {canEdit && !f.bugId && (
                <Button size="sm" variant="ghost" disabled={!!busy} onClick={() => void act(f.id, () => explorerApi.dismiss(projectId, detail.id, f.id, !f.dismissedAt))}>
                  {f.dismissedAt ? <><Undo2 /> {t("Restore")}</> : <><X /> {t("Not a problem")}</>}
                </Button>
              )}
            </div>
          </div>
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
    <div className="grid gap-3 xl:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
      <ol className="max-h-[60vh] overflow-y-auto rounded-xl border border-border bg-surface">
        {detail.steps.map((s) => (
          <li key={s.id}>
            <button onClick={() => setPicked(s.id)} className={cn("flex w-full gap-2 border-b border-border px-3 py-2 text-left text-xs transition-colors last:border-0", step.id === s.id ? "bg-primary/8" : "hover:bg-hover")}>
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
      <div className="min-w-0">
        <p className="mb-2 truncate font-mono text-2xs text-muted-foreground">{step.url}</p>
        <button className="relative block w-full overflow-hidden rounded-xl border border-border bg-elevated" onClick={() => setZoom(true)} aria-label={t("Enlarge the screenshot")}>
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
