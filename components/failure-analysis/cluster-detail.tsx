"use client";
import * as React from "react";
import Link from "next/link";
import {
  BadgeCheck,
  ChevronDown,
  Copy,
  ExternalLink,
  FileCode2,
  GitBranch,
  GitCommitHorizontal,
  History,
  Lightbulb,
  ListChecks,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Tag,
  ThumbsDown,
  ThumbsUp,
  UserMinus,
  UserPlus,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { ReportBug } from "@/components/bugs/report-bug";
import { CodeView } from "@/components/shared/code-view";
import { Panel } from "@/components/shared/primitives";
import { ClassificationBadge, EnvBadge, ResultBadge } from "@/components/shared/status";
import { Button } from "@/components/ui/button";
import { Checkbox, Skeleton } from "@/components/ui/controls";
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
import { errorMessage } from "@/lib/api/client";
import { failureAnalysisApi, type FailureClassApi, type FailureClusterDetail, type FailureClusterItem, type FailureStatusApi } from "@/lib/api/failure-analysis.api";
import type { WorkspaceMember } from "@/lib/api/workspaces.api";
import { timeAgo } from "@/lib/format";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { CLASS_KEYS, CLASS_LABELS, ENV_LABELS, RESULT_LABELS, STATUS, STATUS_KEYS } from "./labels";
import { PersonAvatar } from "./person-avatar";

type Patch = { status?: FailureStatusApi; classification?: FailureClassApi; assigneeId?: string | null };

/**
 * Every section takes the whole width and splits inside, where cells stretch to the same height: sections of different
 * length never leave a hole beside each other. The split follows the width of the detail itself, which the divider
 * changes, not of the window.
 */
const SPLIT = "grid @4xl:grid-cols-2";

const copy = (text: string, done: string) => {
  void navigator.clipboard?.writeText(text);
  toast.success(done);
};

export function ClusterDetailSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-48 rounded-xl" />
      <AnalysisSkeleton />
    </div>
  );
}

function AnalysisSkeleton() {
  return (
    <>
      <Skeleton className="h-72 rounded-xl" />
      <Skeleton className="h-80 rounded-xl" />
      <Skeleton className="h-44 rounded-xl" />
    </>
  );
}

/** One failure cluster: what it is, what the AI thinks (tinted), what was observed, and what to do about it. */
export function ClusterDetail({
  cluster,
  runs,
  projectName,
  members,
  canEdit,
  reanalyzing,
  onUpdate,
  onReanalyze,
}: {
  cluster: FailureClusterDetail;
  /** the runs it was seen in, newest first */
  runs: FailureClusterItem["runs"];
  projectName?: string;
  members: WorkspaceMember[];
  canEdit: boolean;
  reanalyzing: boolean;
  onUpdate: (patch: Patch) => void;
  onReanalyze: () => void;
}) {
  return (
    <div className="@container min-w-0">
      <div className="space-y-4">
        <Header
          cluster={cluster}
          runs={runs}
          projectName={projectName}
          members={members}
          canEdit={canEdit}
          reanalyzing={reanalyzing}
          onUpdate={onUpdate}
          onReanalyze={onReanalyze}
        />
        {reanalyzing ? (
          <AnalysisSkeleton />
        ) : (
          <>
            <RootCause cluster={cluster} canEdit={canEdit} onUpdate={onUpdate} />
            <Evidence cluster={cluster} />
            <InvestigationSteps
              // a new analysis brings new steps: start from what the server says
              key={`${cluster.id}:${cluster.investigationSteps.join("|")}`}
              cluster={cluster}
              canEdit={canEdit}
            />
          </>
        )}
        <Fixes fixes={cluster.fixes} />
        <RelatedRuns projectId={cluster.projectId} runs={cluster.relatedRuns} />
      </div>
    </div>
  );
}

function Header({
  cluster: c,
  runs,
  projectName,
  members,
  canEdit,
  reanalyzing,
  onUpdate,
  onReanalyze,
}: Parameters<typeof ClusterDetail>[0]) {
  const status = STATUS[c.status];
  const open = c.status === "new" || c.status === "investigating";
  const facts: [string, React.ReactNode][] = [
    [
      t("Classification"),
      c.classification ? <ClassificationBadge c={CLASS_LABELS[c.classification]} /> : <span className="text-muted-foreground">{t("Unclassified")}</span>,
    ],
    [t("AI confidence"), c.confidence !== null ? <Confidence value={c.confidence} /> : <span className="text-muted-foreground">—</span>],
    [t("Occurrences"), c.occurrences],
    [t("Affected tests"), c.affectedTests],
    [t("First seen"), timeAgo(c.firstSeenAt)],
    [t("Last seen"), timeAgo(c.lastSeenAt)],
  ];
  return (
    <section className="overflow-hidden rounded-xl border border-border bg-surface shadow-card">
      <div className="flex flex-col gap-4 p-5 @6xl:flex-row @6xl:items-start @6xl:justify-between @6xl:gap-6">
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
            <span className="font-mono">{c.code}</span>
            {projectName && (
              <>
                <Dot />
                <span>{projectName}</span>
              </>
            )}
            {runs.length > 0 && (
              <>
                <Dot />
                <span>{t("Seen in")}</span>
                {runs.slice(0, 3).map((r) => (
                  <Link
                    key={r.id}
                    href={`/executions/${r.id}?project=${c.projectId}`}
                    title={r.name}
                    className="font-medium text-primary hover:underline dark:text-ring"
                  >
                    {t("Run #{0}", { 0: String(r.number) })}
                  </Link>
                ))}
              </>
            )}
          </p>
          <h2 className="mt-1.5 text-lg font-semibold leading-snug tracking-tight [overflow-wrap:anywhere]">{c.title}</h2>
          {(c.testTitle || c.caseCode) && (
            <p className="mt-1 text-sm text-muted-foreground">
              {c.caseCode && <span className="mr-2 font-mono text-xs">{c.caseCode}</span>}
              {c.testTitle}
            </p>
          )}
          {c.regressedAt && open && (
            <p className="mt-3 inline-flex items-start gap-2 rounded-lg border border-fail/20 bg-fail/[0.04] px-3 py-1.5 text-xs font-medium text-fail">
              <RotateCcw className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              <span>
                {t("Failing again since {0}, after it was resolved", { 0: timeAgo(c.regressedAt) })}
                {c.regressions > 1 && ` · ${t("{0} times so far", { 0: String(c.regressions) })}`}
              </span>
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 @6xl:max-w-[60%] @6xl:justify-end">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="secondary" size="sm" disabled={!canEdit}>
                <status.icon className={status.cls} /> {t(status.label)} <ChevronDown className="size-3.5 text-muted-foreground" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuRadioGroup value={c.status} onValueChange={(v) => onUpdate({ status: v as FailureStatusApi })}>
                {STATUS_KEYS.map((s) => (
                  <DropdownMenuRadioItem key={s} value={s}>
                    {t(STATUS[s].label)}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="secondary" size="sm" disabled={!canEdit}>
                {c.assignee ? <PersonAvatar id={c.assignee.id} name={c.assignee.name} members={members} /> : <UserPlus />}
                {c.assignee ? c.assignee.name : t("Assign")}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>{t("Assign to")}</DropdownMenuLabel>
              {/* a big team scrolls here, so "Unassign" stays in view below it (5.5rem = the rest of the menu) */}
              <div className="max-h-[min(18rem,calc(var(--radix-dropdown-menu-content-available-height)-5.5rem))] overflow-y-auto">
                {members.map((m) => (
                  <DropdownMenuItem key={m.userId} textValue={m.name} onSelect={() => onUpdate({ assigneeId: m.userId })}>
                    <PersonAvatar id={m.userId} name={m.name} members={members} /> {m.name}
                  </DropdownMenuItem>
                ))}
              </div>
              {c.assignee && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => onUpdate({ assigneeId: null })}>
                    {/* centred under the avatars */}
                    <UserMinus className="mx-0.5" /> {t("Unassign")}
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
          <ReportBug projectId={c.projectId} source={{ clusterId: c.id }} defaultTitle={c.title.slice(0, 300)} size="sm" />
          {canEdit && (
            <Button size="sm" variant="ai" disabled={reanalyzing} onClick={onReanalyze}>
              {c.hypotheses.length ? <RefreshCw className={cn(reanalyzing && "animate-spin")} /> : <Sparkles />}
              {reanalyzing ? t("Analyzing…") : c.hypotheses.length ? t("Re-analyze") : t("Analyze with AI")}
            </Button>
          )}
        </div>
      </div>

      {/* gap-px over a border-coloured background draws the dividers, however many columns fit */}
      <dl className="grid grid-cols-2 gap-px border-t border-border bg-border @lg:grid-cols-3 @3xl:grid-cols-[auto_auto_repeat(4,1fr)]">
        {facts.map(([label, value]) => (
          <div key={label} className="bg-surface px-5 py-3">
            <dt className="text-2xs text-muted-foreground">{label}</dt>
            <dd className="tabular mt-1 flex h-[22px] items-center text-sm font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

const Dot = () => <span aria-hidden className="text-faint">·</span>;

function Confidence({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-2", className)}>
      <span aria-hidden className="h-1.5 w-14 overflow-hidden rounded-full bg-ai/15">
        <span className="block h-full rounded-full bg-ai" style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
      </span>
      <span className="sr-only">{t("AI confidence")}</span>
      <span className="tabular min-w-8 text-right text-xs font-semibold text-ai">{value}%</span>
    </span>
  );
}

/** Hypothesis confidence arrives as 0–1 (older rows: 0–100). */
const percent = (n: number) => Math.round(n <= 1 ? n * 100 : n);

/** Everything the AI inferred is tinted; the observed facts are in the Evidence panel. */
function RootCause({ cluster: c, canEdit, onUpdate }: { cluster: FailureClusterDetail; canEdit: boolean; onUpdate: (patch: Patch) => void }) {
  const [lead, ...others] = c.hypotheses;
  // one or two other causes fill the space beside the likely one; more go below it
  const beside = others.length === 1 || others.length === 2;
  return (
    <Panel
      icon={<Sparkles className="size-4 shrink-0 text-ai" />}
      title={t("AI root cause analysis")}
      description={t("AI hypothesis — inferred, needs verification")}
      className="overflow-hidden border-ai-border shadow-card"
    >
      {!lead ? (
        <p className="px-5 py-6 text-sm leading-6 text-muted-foreground">
          {t("Not analyzed by AI yet. Press “Analyze with AI” to get likely causes and fix suggestions.")}
        </p>
      ) : (
        <div className={SPLIT}>
          <div className={cn("bg-ai-soft/60 px-5 py-4", !beside && "@4xl:col-span-2")}>
            <div className="flex h-5 items-center justify-between gap-3">
              <span className="text-2xs font-semibold text-ai">{t("Most likely cause")}</span>
              <Confidence value={percent(lead.confidence)} />
            </div>
            <h3 className="mt-1.5 text-[15px] font-semibold leading-6">{lead.title}</h3>
            <p className="mt-1 max-w-[75ch] text-sm leading-6 text-muted-foreground">{lead.detail}</p>
          </div>
          {others.length > 0 && (
            <div className={cn("border-t border-ai-border/60 px-5 py-4", beside ? "@4xl:border-l @4xl:border-t-0" : "@4xl:col-span-2")}>
              <p className="text-2xs font-semibold leading-5 text-muted-foreground">{t("Other possibilities")}</p>
              <ul className={cn("mt-1.5 grid gap-x-10 gap-y-3", !beside && "@4xl:grid-cols-2")}>
                {others.map((h, i) => (
                  <li key={`${h.title}-${i}`}>
                    <div className="flex items-start justify-between gap-3">
                      <span className="text-sm font-medium">{h.title}</span>
                      <Confidence value={percent(h.confidence)} className="mt-0.5" />
                    </div>
                    <p className="mt-0.5 max-w-[75ch] text-xs leading-5 text-muted-foreground">{h.detail}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
      {canEdit && (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-border px-5 py-2.5 text-xs text-muted-foreground">
          {c.classification && <ClassificationBadge c={CLASS_LABELS[c.classification]} />}
          <span className="mr-auto">
            {!c.classification ? t("Not classified yet") : c.classifiedBy === "user" ? t("Confirmed by your team") : t("Is this classification right?")}
          </span>
          {c.classification && c.classifiedBy !== "user" && (
            <Button size="xs" variant="ghost" onClick={() => onUpdate({ classification: c.classification! })}>
              <ThumbsUp /> {t("Yes")}
            </Button>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="xs" variant="ghost">
                {c.classification ? <ThumbsDown /> : <Tag />} {c.classification ? t("Reclassify") : t("Classify")}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {CLASS_KEYS.filter((k) => k !== c.classification).map((k) => (
                <DropdownMenuItem key={k} onSelect={() => onUpdate({ classification: k })}>
                  {t(CLASS_LABELS[k])}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}
    </Panel>
  );
}

function Evidence({ cluster: c }: { cluster: FailureClusterDetail }) {
  const facts = c.evidence;
  // a few facts fill the space beside the error; a long list of them also has the trace on its left
  const long = facts.length > 4;
  return (
    <Panel
      icon={<BadgeCheck className="size-4 shrink-0 text-muted-foreground" />}
      title={t("Confirmed evidence")}
      description={t("Observed facts from logs, traces and history")}
      className="overflow-hidden shadow-card"
    >
      {/* gap-px over a border-coloured background draws the lines between the cells */}
      <div className={cn(SPLIT, "gap-px bg-border", long && c.stackTrace && "@4xl:grid-rows-[1fr_auto]")}>
        <CodeBlock
          flush
          title={t("Error message")}
          tone="fail"
          action={
            <Button size="icon-xs" variant="ghost" aria-label={t("Copy error")} title={t("Copy error")} onClick={() => copy(c.errorMessage, t("Error copied"))}>
              <Copy />
            </Button>
          }
          className={cn(!facts.length && "@4xl:col-span-2")}
        >
          {/* min-h-full: a long message uses the height of its cell before it scrolls */}
          <pre className="max-h-80 min-h-full overflow-auto whitespace-pre-wrap px-5 py-3 font-mono text-xs leading-5 [overflow-wrap:anywhere]">{c.errorMessage}</pre>
        </CodeBlock>
        {facts.length > 0 && (
          <ul className={cn("flex min-w-0 flex-col divide-y divide-border bg-surface", long && c.stackTrace && "@4xl:row-span-2")}>
            {facts.map((e, i) => (
              <li key={`${e.label}-${i}`} className="flex grow flex-col justify-center px-5 py-3">
                <div className="flex items-start justify-between gap-3">
                  <span className="min-w-0 text-sm font-medium">{e.label}</span>
                  <span className="mt-0.5 max-w-[45%] shrink-0 truncate rounded-md bg-elevated px-1.5 py-px font-mono text-2xs text-muted-foreground" title={e.source}>
                    {e.source}
                  </span>
                </div>
                <p className="mt-0.5 text-xs leading-5 text-muted-foreground [overflow-wrap:anywhere]">{e.detail}</p>
              </li>
            ))}
          </ul>
        )}
        {c.stackTrace && <StackTrace trace={c.stackTrace} className={cn(!long && "@4xl:col-span-2")} />}
      </div>
    </Panel>
  );
}

function CodeBlock({
  title,
  tone,
  action,
  flush,
  className,
  children,
}: {
  title: string;
  tone?: "fail";
  action?: React.ReactNode;
  /** fills a cell of its section from edge to edge instead of being a box of its own */
  flush?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col overflow-hidden", flush ? "bg-surface" : "rounded-lg border border-border", className)}>
      <div
        className={cn(
          "flex min-h-9 items-center justify-between gap-2 border-b py-1 text-2xs font-medium",
          flush ? "pl-5 pr-3" : "pl-3.5 pr-1.5",
          tone === "fail" ? "border-fail/20 bg-fail/[0.04] text-fail" : "border-border bg-elevated/50 text-muted-foreground",
        )}
      >
        {title}
        {action}
      </div>
      <div className="min-w-0 flex-1 bg-code">{children}</div>
    </div>
  );
}

const TRACE_PREVIEW = 4;
const isFrame = (line: string) => /^\s*at /.test(line);

function StackTrace({ trace, className }: { trace: string; className?: string }) {
  const [open, setOpen] = React.useState(false);
  const lines = trace.split("\n");
  // a trace starts with the whole error message again: the preview goes straight to where it happened
  const frames = lines.filter(isFrame).map((line) => line.trim());
  const preview = (frames.length ? frames : lines).slice(0, TRACE_PREVIEW);
  const shown = open ? lines : preview;
  return (
    <CodeBlock
      flush
      title={t("Stack trace")}
      className={className}
      action={
        lines.length > preview.length && (
          <Button size="xs" variant="ghost" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            {open ? t("Collapse") : t("Show all {0} lines", { 0: String(lines.length) })}
            <ChevronDown className={cn("transition-transform", open && "rotate-180")} />
          </Button>
        )
      }
    >
      <pre className="overflow-x-auto px-5 py-3 font-mono text-xs leading-5">
        {shown.map((line, i) => (
          <div
            key={i}
            className={cn(
              // the frames of the team's own tests stand out from the ones inside Playwright and Node
              !isFrame(line) ? "text-fail" : /node_modules|node:/.test(line) ? "text-faint" : "text-foreground",
            )}
          >
            {line || " "}
          </div>
        ))}
      </pre>
    </CodeBlock>
  );
}

/** The ticks are shared: the next person sees what has already been checked. */
function InvestigationSteps({ cluster, canEdit }: { cluster: FailureClusterDetail; canEdit: boolean }) {
  const steps = cluster.investigationSteps;
  const [done, setDone] = React.useState<number[]>(cluster.investigationDone ?? []);
  // one save after the other, so a slow one cannot overwrite a newer one
  const saving = React.useRef<Promise<unknown>>(Promise.resolve());
  const tick = (i: number, on: boolean) => {
    const next = on ? [...done, i] : done.filter((x) => x !== i);
    setDone(next);
    saving.current = saving.current
      .then(() => failureAnalysisApi.update(cluster.projectId, cluster.id, { investigationDone: next }))
      .catch((e) => toast.error(errorMessage(e)));
  };
  return (
    <Panel
      icon={<ListChecks className="size-4 shrink-0 text-muted-foreground" />}
      title={t("Suggested investigation steps")}
      actions={
        <span className="tabular text-xs text-muted-foreground">
          {done.length}/{steps.length}
        </span>
      }
      className="overflow-hidden shadow-card"
    >
      {steps.length === 0 ? (
        <p className="px-5 py-4 text-xs text-muted-foreground">{t("No investigation steps yet.")}</p>
      ) : (
        <ul className={cn(SPLIT, "gap-x-4 p-2")}>
          {steps.map((s, i) => (
            <li key={i} className="@4xl:last:odd:col-span-2">
              <label className={cn("flex h-full items-start gap-3 rounded-lg px-3 py-2 transition-colors", canEdit && "cursor-pointer hover:bg-hover/60")}>
                <Checkbox
                  className="mt-[3px] rounded-[4px]"
                  checked={done.includes(i)}
                  disabled={!canEdit}
                  onCheckedChange={(v) => tick(i, v === true)}
                />
                <span className={cn("text-sm", done.includes(i) && "text-muted-foreground line-through decoration-faint/60")}>{s}</span>
              </label>
            </li>
          ))}
        </ul>
      )}
      {done.length === steps.length && steps.length > 0 && (
        <p className="flex items-center gap-2 border-t border-border bg-pass/10 px-5 py-2.5 text-xs font-medium text-pass">
          <Lightbulb className="size-3.5 shrink-0" /> {t("Investigation complete — update the status or reclassify.")}
        </p>
      )}
    </Panel>
  );
}

function Fixes({ fixes }: { fixes: FailureClusterDetail["fixes"] }) {
  return (
    <Panel
      icon={<Wrench className="size-4 shrink-0 text-muted-foreground" />}
      title={t("Recommended fixes")}
      actions={
        <span className="inline-flex items-center gap-1 text-2xs font-medium text-ai">
          <Sparkles className="size-3" /> {t("AI suggested")}
        </span>
      }
      className="overflow-hidden shadow-card"
    >
      {fixes.length === 0 ? (
        <p className="px-5 py-4 text-xs text-muted-foreground">{t("No fix suggestions yet.")}</p>
      ) : (
        <ol className="divide-y divide-border">
          {fixes.map((f, i) => (
            <li key={`${f.title}-${i}`} className="flex gap-3 px-5 py-4">
              <span aria-hidden className="tabular grid size-5 shrink-0 place-items-center rounded-full bg-elevated text-2xs font-semibold text-muted-foreground">
                {i + 1}
              </span>
              <div className={cn("min-w-0 flex-1", !f.code && "@4xl:flex @4xl:gap-8")}>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-medium leading-5">{f.title}</h3>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">{f.detail}</p>
                </div>
                {f.code ? (
                  <CodeBlock
                    title={f.target}
                    className="mt-3"
                    action={
                      <Button size="xs" variant="ghost" onClick={() => copy(f.code!, t("Patch copied"))}>
                        <Copy /> {t("Copy")}
                      </Button>
                    }
                  >
                    <CodeView code={f.code} compact className="py-2.5" />
                  </CodeBlock>
                ) : (
                  <p className="mt-1.5 flex items-start gap-1.5 font-mono text-2xs text-muted-foreground [overflow-wrap:anywhere] @4xl:mt-0.5 @4xl:w-80 @4xl:shrink-0">
                    <FileCode2 className="mt-0.5 size-3 shrink-0" /> {f.target}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  );
}

/** A run that passed right before (below, as the newest is first) one that failed. */
const isBoundary = (runs: FailureClusterDetail["relatedRuns"], i: number) =>
  i > 0 && runs[i].status === "passed" && ["failed", "blocked"].includes(runs[i - 1].status);

function RelatedRuns({ projectId, runs }: { projectId: string; runs: FailureClusterDetail["relatedRuns"] }) {
  return (
    <Panel
      icon={<History className="size-4 shrink-0 text-muted-foreground" />}
      title={t("Related test executions")}
      description={
        runs.some((_, i) => isBoundary(runs, i)) ? (
          <span className="whitespace-normal">{t("Regression boundary detected between the last pass and first failure")}</span>
        ) : undefined
      }
      className="overflow-hidden shadow-card"
    >
      {runs.length === 0 ? (
        <p className="px-5 py-4 text-xs text-muted-foreground">{t("No related runs found.")}</p>
      ) : (
        <ul className="divide-y divide-border">
          {runs.map((r, i) => (
            <li key={r.runId}>
              {isBoundary(runs, i) && (
                <p className="flex items-center gap-2 border-b border-border bg-fail/[0.04] px-5 py-1.5 text-2xs font-medium text-fail">
                  <GitCommitHorizontal className="size-3.5 shrink-0" /> {t("Regression introduced between this run and the one above")}
                </p>
              )}
              <Link
                href={`/executions/${r.runId}?project=${projectId}`}
                title={t("Open execution")}
                className={cn(
                  "group flex items-center gap-3 px-5 py-2.5 transition-colors hover:bg-hover/60 focus-visible:-outline-offset-2",
                  // wide enough: one line per run, in columns that line up
                  "@4xl:grid @4xl:grid-cols-[6rem_minmax(0,1fr)_9rem_minmax(0,16rem)_7.5rem_0.875rem] @4xl:gap-4",
                )}
              >
                <span className="min-w-[76px] shrink-0 @md:min-w-24">
                  <ResultBadge result={RESULT_LABELS[r.status] ?? "Failed"} />
                </span>
                <span className="min-w-0 flex-1 @4xl:contents">
                  <span title={r.name} className="block truncate text-sm font-medium">{r.name}</span>
                  {/* on a phone the branch takes a line of its own instead of being cut to nothing */}
                  <span className="flex flex-wrap items-center gap-x-2.5 text-2xs text-muted-foreground @4xl:contents">
                    <span className="whitespace-nowrap">
                      <span className="font-mono">{r.code}</span> · {timeAgo(r.createdAt)}
                    </span>
                    {/* a manual run has no branch, its column stays */}
                    <span title={r.branch ?? undefined} className={cn("inline-flex min-w-0 items-center gap-1", !r.branch && "hidden @4xl:inline-flex")}>
                      {r.branch && (
                        <>
                          <GitBranch aria-hidden className="size-3 shrink-0" />
                          <span className="sr-only">{t("Branch")}</span>
                          <span className="truncate font-mono">{r.branch}</span>
                        </>
                      )}
                    </span>
                  </span>
                </span>
                <EnvBadge env={ENV_LABELS[r.environment] ?? "Staging"} className="justify-self-start" />
                <ExternalLink aria-hidden className="size-3.5 shrink-0 text-faint transition-colors group-hover:text-foreground" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
