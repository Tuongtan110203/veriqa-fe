"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  Check,
  CheckCheck,
  CircleCheck,
  CircleX,
  ExternalLink,
  FileText,
  Layers,
  ListChecks,
  Loader2,
  RotateCcw,
  Sparkles,
  Undo2,
  Wand2,
  X,
} from "lucide-react";
import { PageContainer } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Kbd, Label, Textarea } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/controls";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip } from "@/components/ui/tooltip";
import { EmptyState, PageHeader, Th } from "@/components/shared/primitives";
import { ResizableSplit } from "@/components/shared/resizable-split";
import { PriorityIndicator, TypeTag } from "@/components/shared/status";
import { useAiStatus, usePoll } from "@/lib/ai/use-ai-status";
import { errorMessage } from "@/lib/api/client";
import {
  type ApiGeneratedCase,
  type ApiGeneration,
  type ApiRequirement,
  type ApiRequirementDetail,
  generationsApi,
  requirementsApi,
  SCENARIO_KINDS,
  type ScenarioKind,
} from "@/lib/api/requirements.api";
import { type ApiSuite, suitesApi } from "@/lib/api/test-management.api";
import { atLeast, useAuthed } from "@/lib/session";
import { PRIORITY_LABEL, TYPE_LABEL } from "@/lib/test-cases/labels";
import { buildSuiteTree, flattenTree } from "@/lib/test-cases/suite-tree";
import { useTestProject } from "@/lib/test-cases/use-test-project";
import { NoProject } from "@/components/shared/no-project";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";
import { useModKey } from "@/lib/platform";
import { useProjectRole } from "@/lib/projects/use-project-role";
import { Notice } from "@/components/shared/notice";

const KIND_LABEL: Record<ScenarioKind, string> = {
  positive: "Positive",
  negative: "Negative",
  boundary: "Boundary (BVA)",
  equivalence_partitioning: "Equivalence (EP)",
  decision_table: "Decision Table",
  state_transition: "State Transition",
  error_guessing: "Error Guessing",
  security: "Security",
};
const KIND_HINT: Record<ScenarioKind, string> = {
  positive: "Happy path: expected behaviour with valid inputs",
  negative: "Invalid inputs, missing fields, and rejected actions",
  boundary: "Boundary Value Analysis: min-1, min, min+1, max-1, max, max+1",
  equivalence_partitioning: "Partition input domains into valid & invalid classes",
  decision_table: "Condition × Action rule combinations for business logic",
  state_transition: "Valid and invalid transitions across lifecycle states",
  error_guessing: "Double-submit, paste/whitespace, special chars, timeouts",
  security: "Auth/RBAC, enumeration, rate limits, injection, redirects",
};
const KIND_CLASS: Record<ScenarioKind, string> = {
  positive: "bg-pass/10 text-pass",
  negative: "bg-fail/10 text-fail",
  boundary: "bg-flaky/10 text-flaky",
  equivalence_partitioning: "bg-run/10 text-run",
  decision_table: "bg-primary-soft text-primary",
  state_transition: "bg-elevated text-foreground",
  error_guessing: "bg-warn/10 text-warn",
  security: "bg-ai-soft text-ai",
};
const DEPTH = [
  { id: "smoke", label: "Smoke", desc: "Critical paths" },
  { id: "standard", label: "Standard", desc: "All criteria" },
  { id: "deep", label: "Deep", desc: "+ combos & edges" },
] as const;
const NO_SUITE = "none";
const pct = (n: number) => Math.round(n * 100);

export function GeneratorView() {
  const mod = useModKey();
  const params = useSearchParams();
  const router = useRouter();
  const { workspace } = useAuthed();
  const { project, projects, loading: projectsLoading } = useTestProject(params.get("project"));
  const ai = useAiStatus();
  const projectId = project?.id ?? null;
  const role = useProjectRole(projectId);
  const canEdit = atLeast(role, "member");

  const [requirements, setRequirements] = React.useState<ApiRequirement[] | null>(null);
  const [reqId, setReqId] = React.useState<string | null>(params.get("req"));
  const [req, setReq] = React.useState<ApiRequirementDetail | null>(null);
  const [suites, setSuites] = React.useState<ApiSuite[]>([]);
  const [kinds, setKinds] = React.useState<ScenarioKind[]>(["positive", "negative", "boundary", "decision_table", "security"]);
  const [depth, setDepth] = React.useState<(typeof DEPTH)[number]["id"]>("standard");
  const [notes, setNotes] = React.useState("");
  const [suiteId, setSuiteId] = React.useState<string>(NO_SUITE);

  const [gen, setGen] = React.useState<ApiGeneration | null>(null);
  const [starting, setStarting] = React.useState(false);
  const [reviewing, setReviewing] = React.useState(false);
  const [selected, setSelected] = React.useState<string | null>(null);
  const [checked, setChecked] = React.useState<string[]>([]);
  const [tab, setTab] = React.useState("cases");
  const [scenarioFilter, setScenarioFilter] = React.useState<string | null>(null);

  // Analyzed requirements + suites of the project
  React.useEffect(() => {
    if (!projectId) return;
    setRequirements(null);
    Promise.all([requirementsApi.list(projectId), suitesApi.list(projectId)])
      .then(([rs, ss]) => {
        const analyzed = rs.filter((r) => r.status === "analyzed");
        setRequirements(analyzed);
        setSuites(ss);
        setReqId((cur) => (cur && analyzed.some((r) => r.id === cur) ? cur : analyzed[0]?.id ?? null));
      })
      .catch((e) => toast.error(errorMessage(e)));
  }, [projectId]);

  // Only a requirement of the current project's list (avoids a 404 while the project switches).
  const reqInProject = !!requirements?.some((r) => r.id === reqId);
  // Selected requirement (criteria + coverage) and its latest generation
  React.useEffect(() => {
    setReq(null);
    setGen(null);
    setSelected(null);
    setChecked([]);
    setScenarioFilter(null);
    if (!projectId || !reqId || !reqInProject) return;
    let cancelled = false;
    (async () => {
      try {
        const [detail, history] = await Promise.all([
          requirementsApi.get(projectId, reqId),
          generationsApi.listForRequirement(projectId, reqId),
        ]);
        if (cancelled) return;
        setReq(detail);
        if (history[0]) setGen(await generationsApi.get(projectId, history[0].id));
      } catch (e) {
        if (!cancelled) toast.error(errorMessage(e));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [projectId, reqId, reqInProject]);

  const running = gen?.status === "queued" || gen?.status === "running";
  const prevStatus = React.useRef<string | null>(null);
  usePoll(running, async () => {
    if (!projectId || !gen) return;
    try {
      setGen(await generationsApi.get(projectId, gen.id));
    } catch {
      /* next tick */
    }
  }, 2000);
  React.useEffect(() => {
    if (prevStatus.current && prevStatus.current !== gen?.status) {
      if (gen?.status === "succeeded") {
        toast.success(t("{0} test cases generated", { 0: String(gen.cases.length) }), { description: t("{0} scenarios · {1}", { 0: String(gen.scenarios.length), 1: String(req?.code ?? "") }) });
        setSelected(gen.cases[0]?.id ?? null);
      }
      if (gen?.status === "failed") toast.error(t("Generation failed"), { description: gen.error ?? undefined });
    }
    prevStatus.current = gen?.status ?? null;
  }, [gen, req]);

  const generate = React.useCallback(async () => {
    if (!projectId || !req) return toast.error(t("Select an analyzed requirement first"));
    if (!kinds.length) return toast.error(t("Choose at least one scenario kind"));
    setStarting(true);
    try {
      const started = await generationsApi.start(projectId, req.id, {
        kinds,
        depth,
        instructions: notes.trim() || undefined,
      });
      prevStatus.current = started.status;
      setGen(started);
      setSelected(null);
      setChecked([]);
      setScenarioFilter(null);
      setTab("cases");
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setStarting(false);
    }
  }, [projectId, req, kinds, depth, notes, router]);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && !running && !starting && ai.ready && canEdit) void generate();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [generate, running, starting, ai.ready, canEdit]);

  /** Accept → real test cases (linked to the requirement); reject / restore. Saved immediately. */
  const review = async (input: { accept?: string[]; reject?: string[]; restore?: string[] }) => {
    if (!projectId || !gen) return;
    setReviewing(true);
    try {
      const res = await generationsApi.review(projectId, gen.id, { ...input, suiteId: suiteId === NO_SUITE ? null : suiteId });
      setGen(res.generation);
      setChecked([]);
      if (res.accepted.length) {
        setReq(await requirementsApi.get(projectId, gen.requirementId ?? req!.id));
        toast.success(t("{0} test case{1} added to Test Cases", { 0: String(res.accepted.length), 1: String(res.accepted.length > 1 ? "s" : "") }), {
          description: t("Linked to {0}", { 0: String(req?.code ?? "the requirement") }),
          action: { label: t("Open"), onClick: () => router.push(`/test-cases?project=${projectId}`) },
        });
      } else if (res.rejected) toast(t("{0} rejected", { 0: String(res.rejected) }));
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setReviewing(false);
    }
  };

  const cases = gen?.cases ?? [];
  const scenarios = gen?.scenarios ?? [];
  const shown = cases.filter((c) => !scenarioFilter || c.scenarioId === scenarioFilter);
  const current = cases.find((c) => c.id === selected) ?? null;
  const accepted = cases.filter((c) => c.status === "accepted").length;
  const fresh = cases.filter((c) => c.status === "new");
  const criteriaCount = req?.criteria.length ?? 0;
  const coveredAC = new Set(cases.filter((c) => c.status !== "rejected").flatMap((c) => c.criteriaCodes));
  const covered = req?.criteria.filter((c) => coveredAC.has(c.code)).length ?? 0;
  const scenarioCode = (id: string) => scenarios.find((s) => s.id === id)?.code ?? "";
  const suiteOptions = flattenTree(buildSuiteTree(suites));
  const preview = current && (
    <CasePreview
      key={current.id}
      c={current}
      scenario={scenarioCode(current.scenarioId)}
      canEdit={canEdit}
      busy={reviewing}
      projectId={projectId}
      onReview={review}
      onClose={() => setSelected(null)}
    />
  );

  if (!projectsLoading && !projects.length) {
    return (
      <PageContainer wide>
        <PageHeader title={t("AI Test Generator")} description={t("Turn requirements into structured scenarios and review-ready test cases. You stay in control: nothing reaches Test Cases until you accept it.")} />
        <NoProject description={t("Test cases are written from the requirements of a project.")} />
      </PageContainer>
    );
  }

  return (
    <PageContainer wide>
      <PageHeader
        title={t("AI Test Generator")}
        description={t("Turn requirements into structured scenarios and review-ready test cases. You stay in control: nothing reaches Test Cases until you accept it.")}
      />

      {!ai.loading && !ai.ready && (
        <Notice tone="ai" className="mb-4" title={t("AI is coming soon.")}>{t("Test generation will be ready as soon as AI is switched on.")}</Notice>
      )}

      <ResizableSplit
        storageKey="test-generator"
        breakpoint="xl"
        gap={16}
        quietDivider
        className="max-xl:gap-4"
        panes={[
          { defaultWidth: 340, minWidth: 260, maxWidth: 520 },
          { minWidth: 380 },
        ]}
      >
        {/* Config */}
        <aside className="h-fit rounded-xl border border-border bg-surface xl:sticky xl:top-4">
          <div className="border-b border-border px-4 py-3">
            <h2 className="text-sm font-semibold">{t("Configuration")}</h2>
          </div>
          <div className="space-y-4 p-4">
            <div className="grid gap-1.5">
              <Label htmlFor="gen-req">{t("Requirement")}</Label>
              <Select value={reqId ?? ""} onValueChange={setReqId} disabled={!requirements?.length}>
                <SelectTrigger id="gen-req"><SelectValue placeholder={requirements ? t("No analyzed requirements") : t("Loading…")} /></SelectTrigger>
                <SelectContent>{(requirements ?? []).map((r) => <SelectItem key={r.id} value={r.id}>{r.code} · {r.title}</SelectItem>)}</SelectContent>
              </Select>
              {requirements && !requirements.length && (
                <p className="text-xs text-muted-foreground">
                  {t("No analyzed documents in this project.")}{" "}
                  {canEdit && <button className="text-foreground underline underline-offset-2" onClick={() => router.push("/requirements?upload=1")}>{t("Upload one")}</button>}
                </p>
              )}
              {req && (
                <div className="mt-1 rounded-lg bg-elevated/60 p-2.5">
                  <div className="mb-1.5 flex items-center justify-between text-2xs text-faint">
                    <span>{req.criteria.length}{" "}{t("acceptance criteria")}</span>
                    <span>{req.coveredCount}/{req.criteriaCount}{" "}{t("covered today")}</span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {req.criteria.map((c) => (
                      <Tooltip key={c.id} content={c.text}>
                        <span className={cn("cursor-default rounded-tag px-2 py-px font-mono text-2xs", c.covered ? "bg-surface text-muted-foreground" : "bg-flaky/10 text-flaky")}>{c.code}</span>
                      </Tooltip>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="grid gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[0.8125rem] font-medium">{t("Scenario kinds & techniques")}</span>
                <button
                  type="button"
                  onClick={() => setKinds(kinds.length === SCENARIO_KINDS.length ? ["positive", "negative", "boundary", "security"] : [...SCENARIO_KINDS])}
                  className="text-2xs font-medium text-primary hover:underline"
                >
                  {kinds.length === SCENARIO_KINDS.length ? t("Reset") : t("Select all")}
                </button>
              </div>
              <div className="flex flex-wrap gap-1">
                {SCENARIO_KINDS.map((k) => {
                  const on = kinds.includes(k);
                  return (
                    <Tooltip key={k} content={KIND_HINT[k]}>
                      <button
                        type="button"
                        aria-pressed={on}
                        onClick={() => setKinds((xs) => (on ? xs.filter((x) => x !== k) : [...xs, k]))}
                        className={cn("inline-flex h-7 items-center gap-1 rounded-md border px-2.5 text-xs font-medium transition", on ? "border-primary/40 bg-primary-soft text-primary dark:text-ring" : "border-border text-muted-foreground hover:border-border-strong hover:text-foreground")}
                      >
                        {on && <Check className="size-3" />}
                        {KIND_LABEL[k]}
                      </button>
                    </Tooltip>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-1.5">
              <span className="text-[0.8125rem] font-medium">{t("Coverage depth")}</span>
              <div className="grid grid-cols-3 gap-1 rounded-lg bg-elevated p-1" role="group" aria-label={t("Coverage depth")}>
                {DEPTH.map((d) => (
                  <button
                    key={d.id}
                    aria-pressed={depth === d.id}
                    onClick={() => setDepth(d.id)}
                    title={t(d.desc)}
                    className={cn("h-8 rounded-md px-2 text-[0.8125rem] font-medium transition", depth === d.id ? "bg-surface text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}
                  >
                    {t(d.label)}
                  </button>
                ))}
              </div>
              <p className="text-2xs text-muted-foreground">{t(DEPTH.find((d) => d.id === depth)?.desc ?? "")}</p>
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="gen-suite">{t("Save accepted cases to")}</Label>
              <Select value={suiteId} onValueChange={setSuiteId}>
                <SelectTrigger id="gen-suite"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_SUITE}>{t("No suite")}</SelectItem>
                  {suiteOptions.map((s) => <SelectItem key={s.id} value={s.id}>{"— ".repeat(s.depth)}{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="gen-notes">{t("Additional instructions")}</Label>
              <Textarea id="gen-notes" value={notes} maxLength={2000} onChange={(e) => setNotes(e.target.value)} placeholder={t("e.g. Use VND amounts with thousand separators; write in Vietnamese.")} className="min-h-16 text-xs" />
            </div>

            <Button variant="ai" size="lg" className="w-full" onClick={generate} disabled={running || starting || !req || !ai.ready || !canEdit}>
              {running || starting ? <Loader2 className="animate-spin" /> : <Wand2 />}
              {running || starting ? t("Generating…") : gen ? t("Generate again") : t("Generate test cases")}
              {!running && !starting && <Kbd className="ml-1 border-white/20 bg-white/10 text-white/80">{mod} ↵</Kbd>}
            </Button>
            {!canEdit && <p className="text-center text-2xs text-faint">{t("Viewers can see generations but not start them.")}</p>}
          </div>
        </aside>

        {/* Workspace */}
        <section className="h-full min-w-0 rounded-xl border border-border bg-surface">
          {!gen && (
            <div className="flex h-full min-h-[30rem] flex-col items-center justify-center px-6 py-10 text-center">
              {/* what happens after Generate, in the order it happens */}
              <ol className="mb-7 flex items-start justify-center gap-2 sm:gap-4">
                {([[FileText, t("Requirement")], [Layers, t("Scenarios")], [ListChecks, t("Test cases")]] as const).map(([I, label], i) => (
                  <React.Fragment key={label}>
                    {i > 0 && <li aria-hidden className="mt-6 h-px w-6 bg-border-strong sm:w-12" />}
                    <li className="flex w-20 flex-col items-center gap-2 sm:w-24">
                      <span className={cn("flex size-12 items-center justify-center rounded-xl", i === 2 ? "bg-primary text-primary-foreground" : "bg-primary-soft text-primary dark:text-ring")}>
                        <I className="size-5" />
                      </span>
                      <span className="text-xs font-medium">{label}</span>
                    </li>
                  </React.Fragment>
                ))}
              </ol>
              <p className="max-w-md text-sm leading-6 text-muted-foreground">
                {t("Choose a requirement and press")}{" "}<span className="font-medium text-foreground">{t("Generate")}</span>{t(". AI maps every acceptance criterion to scenarios and writes test cases with steps and test data.")}
              </p>
              <ul className="mt-7 grid w-full max-w-xl gap-x-8 gap-y-3 border-t border-border pt-6 text-left sm:grid-cols-2">
                {[
                  t("Boundary values come from thresholds in the requirement"),
                  t("Each case links back to its acceptance criteria"),
                  t("Confidence highlights cases to review closely"),
                  t("Accepted cases go straight into Test Cases"),
                ].map((tip) => (
                  <li key={tip} className="flex items-start gap-2 text-[0.8125rem] leading-5 text-muted-foreground">
                    <Check className="mt-0.5 size-4 shrink-0 text-primary dark:text-ring" /> {tip}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {gen && (
            <>
              {/* Summary bar */}
              <div className="flex flex-col gap-3 border-b border-border px-5 py-4 sm:flex-row sm:flex-wrap sm:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-3 sm:min-w-96">
                  <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg", running ? "bg-ai-soft text-ai" : gen.status === "failed" ? "bg-fail/10 text-fail" : "bg-pass/10 text-pass")}>
                    {running ? <Loader2 className="size-4 animate-spin" /> : gen.status === "failed" ? <CircleX className="size-4" /> : <CircleCheck className="size-4" />}
                  </span>
                  <div className="min-w-0" aria-live="polite">
                    <div className="text-sm font-medium">
                      {running ? t("Writing scenarios and test cases… this can take a minute") : gen.status === "failed" ? t("Generation failed") : t("{0} test cases across {1} scenarios", { 0: String(cases.length), 1: String(scenarios.length) })}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {req?.code} · {req?.title}
                      {gen.status === "succeeded" && (
                        <>
                          {" · "}
                          <span className={cn(covered === criteriaCount ? "text-pass" : "text-flaky")}>{t("covers")}{" "}{covered}/{criteriaCount}{" "}{t("criteria")}</span>
                          {gen.model && <span className="text-faint"> · {gen.model} · ${gen.costUsd.toFixed(3)}</span>}
                        </>
                      )}
                      {gen.status === "failed" && <span className="text-fail"> · {gen.error}</span>}
                    </div>
                  </div>
                </div>
                {gen.status === "succeeded" && (
                  <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
                    <span className="text-xs text-muted-foreground"><span className="font-medium text-foreground">{accepted}</span>{" "}{t("accepted")}</span>
                    {canEdit && (
                      <Button size="sm" variant="secondary" disabled={!fresh.length || reviewing} onClick={() => review({ accept: fresh.map((c) => c.id) })}>
                        {reviewing ? <Loader2 className="animate-spin" /> : <CheckCheck />}{" "}{t("Accept all new")}
                      </Button>
                    )}
                    {accepted > 0 && (
                      <Button size="sm" variant="ghost" asChild>
                        <Link href={`/test-cases?project=${projectId}`}><ExternalLink />{" "}{t("Open Test Cases")}</Link>
                      </Button>
                    )}
                  </div>
                )}
                {gen.status === "failed" && canEdit && (
                  <Button size="sm" variant="secondary" onClick={generate} disabled={!ai.ready}><RotateCcw />{" "}{t("Try again")}</Button>
                )}
              </div>

              {running && (
                <div className="grid gap-2 p-4">
                  {[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-12 rounded-lg" />)}
                </div>
              )}

              {gen.status === "succeeded" && (
                <Tabs value={tab} onValueChange={setTab}>
                  <div className="flex items-center justify-between px-5">
                    <TabsList className="border-0">
                      <TabsTrigger value="cases">{t("Test cases")}{" "}<span className="text-faint">{cases.length}</span></TabsTrigger>
                      <TabsTrigger value="scenarios">{t("Scenarios")}{" "}<span className="text-faint">{scenarios.length}</span></TabsTrigger>
                    </TabsList>
                    {scenarioFilter && (
                      <button onClick={() => setScenarioFilter(null)} className="inline-flex items-center gap-1 rounded-tag bg-elevated px-2.5 py-0.5 text-xs text-muted-foreground hover:text-foreground">
                        {scenarioCode(scenarioFilter)} <X className="size-3" />
                      </button>
                    )}
                  </div>
                  <div className="border-t border-border" />

                  <TabsContent value="scenarios" className="grid gap-3 p-5 md:grid-cols-2">
                    {scenarios.map((s) => {
                      const n = cases.filter((c) => c.scenarioId === s.id).length;
                      return (
                        <button
                          key={s.id}
                          onClick={() => { setScenarioFilter(s.id); setTab("cases"); }}
                          className="group rounded-lg border border-border p-3.5 text-left transition hover:border-border-strong hover:bg-hover/40"
                        >
                          <div className="mb-1.5 flex items-center gap-2">
                            <span className="font-mono text-2xs text-faint">{s.code}</span>
                            <span className={cn("rounded-tag px-2 py-px text-2xs font-medium", KIND_CLASS[s.kind])}>{KIND_LABEL[s.kind]}</span>
                            <span className="ml-auto text-xs text-muted-foreground">{n}{" "}{t("cases")}</span>
                          </div>
                          <div className="text-sm font-medium">{s.title}</div>
                          {s.description && <p className="mt-0.5 text-xs text-muted-foreground">{s.description}</p>}
                          <div className="mt-2 flex gap-1">
                            {s.criteriaCodes.map((c) => <span key={c} className="rounded-tag bg-elevated px-2 font-mono text-2xs text-muted-foreground">{c}</span>)}
                          </div>
                        </button>
                      );
                    })}
                  </TabsContent>

                  <TabsContent value="cases">
                    <div className={cn("grid", current && "2xl:grid-cols-[1fr_26.25rem]")}>
                      <div className="min-w-0 overflow-x-auto">
                        {checked.length > 0 && canEdit && (
                          <div className="flex items-center gap-2 border-b border-border bg-elevated/60 px-4 py-2 text-xs">
                            <span className="font-medium">{checked.length}{" "}{t("selected")}</span>
                            <Button size="xs" variant="secondary" disabled={reviewing} onClick={() => review({ accept: checked.filter((id) => cases.find((c) => c.id === id)?.status !== "accepted") })}><Check />{" "}{t("Accept")}</Button>
                            <Button size="xs" variant="ghost" disabled={reviewing} onClick={() => review({ reject: checked.filter((id) => cases.find((c) => c.id === id)?.status === "new") })}><X />{" "}{t("Reject")}</Button>
                            <button className="ml-auto text-muted-foreground hover:text-foreground" onClick={() => setChecked([])}>{t("Clear")}</button>
                          </div>
                        )}
                        <table className="w-full min-w-[40rem] table-fixed text-sm">
                          <thead className="border-b border-border">
                            <tr>
                              <th className="w-11 pl-5">
                                <Checkbox
                                  checked={shown.length > 0 && checked.length === shown.length ? true : checked.length ? "indeterminate" : false}
                                  onCheckedChange={(v) => setChecked(v ? shown.filter((c) => c.status !== "accepted").map((c) => c.id) : [])}
                                  aria-label={t("Select all")}
                                  disabled={!canEdit}
                                />
                              </th>
                              <Th>{t("Test case")}</Th>
                              <Th className="w-28">{t("Priority")}</Th>
                              <Th className="w-30">{t("Type")}</Th>
                              <Th className="w-32">{t("Status")}</Th>
                              <Th className="w-24 text-right">{t("Actions")}</Th>
                            </tr>
                          </thead>
                          <tbody>
                            {shown.map((c) => (
                              <React.Fragment key={c.id}>
                              <tr
                                onClick={() => setSelected(selected === c.id ? null : c.id)}
                                className={cn("cursor-pointer border-b border-border transition-colors", selected === c.id ? "bg-primary-soft" : "hover:bg-hover", c.status === "rejected" && "opacity-55")}
                              >
                                <td className="pl-5" onClick={(e) => e.stopPropagation()}>
                                  <Checkbox
                                    checked={checked.includes(c.id)}
                                    disabled={!canEdit || c.status === "accepted"}
                                    onCheckedChange={(v) => setChecked((xs) => (v ? [...xs, c.id] : xs.filter((x) => x !== c.id)))}
                                    aria-label={t("Select {0}", { 0: String(c.title) })}
                                  />
                                </td>
                                <td className="px-3 py-2.5">
                                  {/* the click reaches the row, which opens or closes the case */}
                                  <button title={c.title} aria-expanded={selected === c.id} className={cn("line-clamp-2 text-left font-medium leading-5", c.status === "rejected" && "line-through")}>{c.title}</button>
                                  <div className="mt-0.5 flex items-center gap-1.5 text-2xs text-faint">
                                    {scenarioCode(c.scenarioId)} · {c.criteriaCodes.join(", ")}
                                    <span className={cn("ml-1", c.confidence < 0.8 && "text-flaky")}>· {pct(c.confidence)}{t("% confidence")}</span>
                                  </div>
                                </td>
                                <td className="whitespace-nowrap px-3 py-2.5"><PriorityIndicator priority={PRIORITY_LABEL[c.priority]} /></td>
                                <td className="whitespace-nowrap px-3 py-2.5"><TypeTag type={TYPE_LABEL[c.type]} /></td>
                                <td className="whitespace-nowrap px-3 py-2.5"><CaseStatus c={c} projectId={projectId} /></td>
                                <td className="px-3 py-2.5" onClick={(e) => e.stopPropagation()}>
                                  {canEdit && (
                                    <div className="flex justify-end gap-0.5">
                                      {c.status === "new" && (
                                        <>
                                          <Tooltip content={t("Accept into Test Cases")}><Button size="icon-xs" variant="ghost" className="hover:text-pass" disabled={reviewing} onClick={() => review({ accept: [c.id] })}><Check /></Button></Tooltip>
                                          <Tooltip content={t("Reject")}><Button size="icon-xs" variant="ghost" className="hover:text-fail" disabled={reviewing} onClick={() => review({ reject: [c.id] })}><X /></Button></Tooltip>
                                        </>
                                      )}
                                      {c.status === "rejected" && (
                                        <Tooltip content={t("Undo reject")}><Button size="icon-xs" variant="ghost" disabled={reviewing} onClick={() => review({ restore: [c.id] })}><Undo2 /></Button></Tooltip>
                                      )}
                                    </div>
                                  )}
                                </td>
                              </tr>
                              {/* no room for a side panel: the case opens under its own row */}
                              {current?.id === c.id && (
                                <tr className="border-b border-border 2xl:hidden">
                                  <td colSpan={6} className="p-0">{preview}</td>
                                </tr>
                              )}
                              </React.Fragment>
                            ))}
                          </tbody>
                        </table>
                        {shown.length === 0 && <EmptyState icon={<ListChecks />} title={t("No cases in this scenario")} />}
                      </div>

                      {current && <div className="hidden 2xl:block">{preview}</div>}
                    </div>
                  </TabsContent>
                </Tabs>
              )}
            </>
          )}
        </section>
      </ResizableSplit>
    </PageContainer>
  );
}

function CaseStatus({ c, projectId }: { c: ApiGeneratedCase; projectId: string | null }) {
  if (c.status === "accepted")
    return c.acceptedTestCaseId ? (
      <Link href={`/test-cases?project=${projectId}&open=${c.acceptedTestCaseId}`} onClick={(e) => e.stopPropagation()} className="inline-flex items-center gap-1 text-xs text-pass hover:underline">
        <Check className="size-3" />{" "}{t("Accepted")}
      </Link>
    ) : (
      <span className="inline-flex items-center gap-1 text-xs text-pass"><Check className="size-3" />{" "}{t("Accepted")}</span>
    );
  if (c.status === "rejected") return <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><X className="size-3" />{" "}{t("Rejected")}</span>;
  return <span className="inline-flex items-center gap-1 text-xs text-ai"><Sparkles className="size-3" />{" "}{t("New")}</span>;
}

function CasePreview({
  c,
  scenario,
  canEdit,
  busy,
  projectId,
  onReview,
  onClose,
}: {
  c: ApiGeneratedCase;
  scenario: string;
  canEdit: boolean;
  busy: boolean;
  projectId: string | null;
  onReview: (input: { accept?: string[]; reject?: string[]; restore?: string[] }) => void;
  onClose: () => void;
}) {
  return (
    <aside className="h-full bg-elevated/40 2xl:border-l 2xl:border-border 2xl:bg-elevated/20">
      <div className="flex items-center justify-between border-b border-border px-5 py-2.5">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs text-muted-foreground">{scenario}</span>
          <span className="rounded-tag bg-ai-soft px-2 py-px text-2xs font-medium text-ai">{t("AI draft ·")}{" "}{pct(c.confidence)}%</span>
        </div>
        <Button size="icon-xs" variant="ghost" onClick={onClose} aria-label={t("Close preview")}><X /></Button>
      </div>
      <div className="space-y-4 p-5">
        <h3 className="text-[0.9375rem] font-semibold leading-6">{c.title}</h3>
        <div className="flex flex-wrap items-center gap-2">
          <PriorityIndicator priority={PRIORITY_LABEL[c.priority]} />
          <TypeTag type={TYPE_LABEL[c.type]} />
          {c.criteriaCodes.map((a) => <span key={a} className="rounded-tag bg-elevated px-2 font-mono text-2xs text-muted-foreground">{a}</span>)}
        </div>
        {c.preconditions && (
          <div>
            <div className="mb-1 text-xs font-medium text-muted-foreground">{t("Preconditions")}</div>
            <p className="text-sm">{c.preconditions}</p>
          </div>
        )}
        {c.testData && (
          <div>
            <div className="mb-1 text-xs font-medium text-muted-foreground">{t("Test data")}</div>
            <code className="rounded-md bg-elevated px-1.5 py-0.5 font-mono text-xs">{c.testData}</code>
          </div>
        )}
        <div>
          <div className="mb-2 text-xs font-medium text-muted-foreground">{t("Steps")}</div>
          <ol className="space-y-2">
            {c.steps.map((s, i) => (
              <li key={i} className="grid grid-cols-[1.25rem_1fr] gap-2 rounded-lg border border-border bg-surface p-2.5">
                <span className="flex size-5 items-center justify-center rounded-full bg-elevated font-mono text-2xs text-muted-foreground">{i + 1}</span>
                <div className="space-y-1">
                  <div className="text-sm">{s.action}</div>
                  {s.data && <div className="font-mono text-2xs text-muted-foreground">{t("Data:")}{" "}{s.data}</div>}
                  {s.expected && <div className="flex gap-1.5 text-xs text-muted-foreground"><span className="text-pass">→</span> {s.expected}</div>}
                </div>
              </li>
            ))}
          </ol>
        </div>
        {canEdit && c.status === "new" && (
          <div className="flex gap-2 pt-1">
            <Button size="sm" className="max-sm:flex-1 2xl:flex-1" disabled={busy} onClick={() => onReview({ accept: [c.id] })}><Check />{" "}{t("Accept into Test Cases")}</Button>
            <Button size="sm" variant="secondary" disabled={busy} onClick={() => onReview({ reject: [c.id] })}><X />{" "}{t("Reject")}</Button>
          </div>
        )}
        {c.status === "accepted" && c.acceptedTestCaseId && (
          <Button size="sm" variant="secondary" className="w-full" asChild>
            <Link href={`/test-cases?project=${projectId}&open=${c.acceptedTestCaseId}`}><ExternalLink />{" "}{t("Open the saved test case")}</Link>
          </Button>
        )}
        {canEdit && c.status === "rejected" && (
          <Button size="sm" variant="secondary" className="w-full" disabled={busy} onClick={() => onReview({ restore: [c.id] })}><Undo2 />{" "}{t("Undo reject")}</Button>
        )}
        <p className="text-2xs text-faint">{t("Accepted cases can be edited in Test Cases like any other case.")}</p>
      </div>
    </aside>
  );
}
