"use client";
import * as React from "react";
import Link from "next/link";
import { BadgeCheck, Bug, Copy, GitBranch, History, Lightbulb, RefreshCw, ShieldAlert, ShieldCheck, Sparkles, Wrench } from "lucide-react";
import { CreateBugDialog } from "@/components/bugs/create-bug-dialog";
import { STATUS_LABEL as BUG_STATUS } from "@/components/bugs/labels";
import { CodeView } from "@/components/shared/code-view";
import { Panel } from "@/components/shared/primitives";
import { ResultBadge } from "@/components/shared/status";
import { Button } from "@/components/ui/button";
import type { FlakyCause, FlakyHistoryItem, FlakyTestDetail } from "@/lib/api/failure-analysis.api";
import type { WorkspaceMember } from "@/lib/api/workspaces.api";
import { formatMs } from "@/lib/executions/labels";
import { timeAgo } from "@/lib/format";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { AssignMenu, CodeBlock, Confidence, copy, percent, SPLIT } from "./detail-parts";
import { RESULT_LABELS } from "./labels";
import { FlakyFlag, RunStrip } from "./run-strip";

/** English source texts: wrap them in t() where they are shown. */
const CAUSE: Record<FlakyCause, string> = {
  missing_wait: "The test does not wait for the page",
  shared_data: "Tests share the same data",
  test_order: "It depends on what ran before",
  unstable_locator: "The locator is not stable",
  slow_network: "A slow response passes the timeout",
  environment: "Only one browser or environment fails",
  product_bug: "The application itself behaves differently",
  unknown: "Not enough data to tell",
};

/** How many runs the history shows before "Show all". */
const HISTORY_PREVIEW = 8;

/** One flaky test: where it stands, why it is unstable, how to fix it and the runs that show it. */
export function FlakyDetail({
  projectId,
  test,
  members,
  canEdit,
  analyzing,
  onAssign,
  onQuarantine,
  onAnalyze,
  onBug,
}: {
  projectId: string;
  test: FlakyTestDetail;
  members: WorkspaceMember[];
  canEdit: boolean;
  analyzing: boolean;
  onAssign: (userId: string | null) => void;
  onQuarantine: (on: boolean) => void;
  onAnalyze: () => void;
  onBug: () => void;
}) {
  return (
    <div className="@container min-w-0">
      <div className="space-y-4">
        <Header {...{ projectId, test, members, canEdit, analyzing, onAssign, onQuarantine, onAnalyze, onBug }} />
        <Why test={test} analyzing={analyzing} canEdit={canEdit} />
        <Runs projectId={projectId} test={test} />
      </div>
    </div>
  );
}

function Header({ projectId, test: x, members, canEdit, analyzing, onAssign, onQuarantine, onAnalyze, onBug }: Parameters<typeof FlakyDetail>[0]) {
  const [reporting, setReporting] = React.useState(false);
  const quarantined = !!x.quarantinedAt;
  // the newest run that shows the problem fills in the bug
  const unstable = x.history.find((h) => h.status === "failed") ?? x.history.find((h) => h.status !== "passed");
  const failures = x.recent.filter((r) => r !== "passed").length;
  const facts: [string, React.ReactNode][] = [
    [t("Flaky score"), <span key="s" className={cn(!!x.flakyScore && "text-flaky")}>{Math.round((x.flakyScore ?? 0) * 100)}%</span>],
    [t("Unstable runs"), `${failures} / ${x.recent.length}`],
    [t("Clean passes in a row"), <Streak key="p" n={x.passStreak} of={x.stableAfter} />],
    [t("Last run"), x.lastRunAt ? timeAgo(x.lastRunAt) : "—"],
  ];
  return (
    <section className="overflow-hidden rounded-xl border border-border bg-surface shadow-card">
      <div className="flex flex-col gap-4 p-4 @6xl:flex-row @6xl:items-start @6xl:justify-between @6xl:gap-6">
        <div className="min-w-0 flex-1">
          <p className="flex min-h-5 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
            <Link href={`/test-cases?project=${projectId}&open=${x.id}`} className="font-mono font-medium text-primary hover:underline dark:text-ring">
              {x.code}
            </Link>
            <FlakyFlag test={x} />
            {x.bugs.map((b) => (
              <Link
                key={b.id}
                href={`/bugs?project=${projectId}&bug=${b.id}`}
                title={b.title}
                className="inline-flex h-5 items-center gap-1 rounded-tag border border-border px-2 text-2xs hover:bg-hover"
              >
                <Bug className="size-3" /> {b.code} · {t(BUG_STATUS[b.status])}
              </Link>
            ))}
          </p>
          <h2 className="mt-1.5 text-lg font-semibold leading-snug tracking-tight [overflow-wrap:anywhere]">{x.title}</h2>
        </div>
        <div className="flex flex-wrap items-center gap-2 @6xl:max-w-[60%] @6xl:justify-end">
          <AssignMenu assignee={x.assignee} members={members} disabled={!canEdit} onAssign={onAssign} />
          {canEdit && (
            <>
              <Button size="sm" variant="secondary" onClick={() => setReporting(true)}>
                <Bug /> {t("Report bug")}
              </Button>
              <Button size="sm" variant={x.readyToRelease ? "default" : "secondary"} onClick={() => onQuarantine(!quarantined)}>
                {quarantined ? <ShieldCheck /> : <ShieldAlert />} {quarantined ? t("Unquarantine") : t("Quarantine")}
              </Button>
              <Button size="sm" variant={x.readyToRelease || x.analysis ? "secondary" : "ai"} disabled={analyzing || !x.history.length} onClick={onAnalyze}>
                {x.analysis ? <RefreshCw className={cn(analyzing && "animate-spin")} /> : <Sparkles />}
                {analyzing ? t("Analyzing…") : x.analysis ? t("Re-analyze") : t("Find the cause with AI")}
              </Button>
              <CreateBugDialog
                open={reporting}
                onOpenChange={setReporting}
                projectId={projectId}
                source={{ resultId: unstable?.resultId, testCaseId: x.id }}
                defaultTitle={t("Flaky test: {title}", { title: `${x.code} ${x.title}` }).slice(0, 300)}
                onCreated={onBug}
              />
            </>
          )}
        </div>
      </div>

      {quarantined && (
        <p className={cn("flex items-start gap-2 border-t border-border px-4 py-3 text-sm", x.readyToRelease ? "bg-pass/[0.06]" : "bg-flaky/[0.06]")}>
          {x.readyToRelease ? <BadgeCheck className="mt-0.5 size-4 shrink-0 text-pass" /> : <ShieldAlert className="mt-0.5 size-4 shrink-0 text-flaky" />}
          <span className="min-w-0">
            {x.readyToRelease
              ? t("It passed {n} times in a row without a retry. Unquarantine it so its result counts again.", { n: x.passStreak })
              : t("It still runs and every result is saved, but a failure does not fail the run, lower the pass rate or alert anyone.")}{" "}
            <span className="text-muted-foreground">
              {x.quarantinedByName
                ? t("Quarantined by {name} · {when}", { name: x.quarantinedByName, when: timeAgo(x.quarantinedAt!) })
                : t("Quarantined {when}", { when: timeAgo(x.quarantinedAt!) })}
            </span>
          </span>
        </p>
      )}

      {/* gap-px over a border-coloured background draws the dividers, however many columns fit */}
      <dl className="grid grid-cols-2 gap-px border-t border-border bg-border @3xl:grid-cols-4">
        {facts.map(([label, value]) => (
          <div key={label} className="bg-surface px-4 py-3">
            <dt className="text-2xs text-muted-foreground">{label}</dt>
            <dd className="tabular mt-1 flex h-[1.375rem] items-center text-sm font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** How close it is to being stable again. */
function Streak({ n, of }: { n: number; of: number }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span aria-hidden className="h-1.5 w-14 overflow-hidden rounded-full bg-pass/15">
        <span className="block h-full rounded-full bg-chart-pass" style={{ width: `${Math.min(100, (n / of) * 100)}%` }} />
      </span>
      {Math.min(n, of)} / {of}
    </span>
  );
}

/** What the AI inferred, tinted; the runs it read are in the panel below. */
function Why({ test, analyzing, canEdit }: { test: FlakyTestDetail; analyzing: boolean; canEdit: boolean }) {
  const a = test.analysis;
  return (
    <Panel
      icon={<Sparkles className="size-4 shrink-0 text-ai" />}
      title={t("Why it is flaky")}
      description={a ? t("AI hypothesis · {when}", { when: timeAgo(a.at) }) : t("The AI compares the runs that passed with the ones that failed")}
      className="overflow-hidden border-ai-border shadow-card"
    >
      {analyzing ? (
        <p role="status" className="flex items-center gap-2 px-4 py-6 text-sm text-muted-foreground">
          <Sparkles className="size-4 animate-pulse text-ai" /> {t("Comparing its runs, errors and steps…")}
        </p>
      ) : !a ? (
        <p className="px-4 py-6 text-sm leading-6 text-muted-foreground">
          {!test.history.length
            ? t("It has no results yet, so there is nothing to compare.")
            : canEdit
              ? t("Press “Find the cause with AI” to learn what makes it unstable and how to fix it. It uses one AI turn.")
              : t("Not analyzed by AI yet.")}
        </p>
      ) : (
        <>
          <div className={cn(SPLIT)}>
            <div className={cn("bg-ai-soft/60 px-4 py-4", !a.evidence.length && "@4xl:col-span-2")}>
              <div className="flex h-5 items-center justify-between gap-3">
                <span className="text-2xs font-semibold text-ai">{t("Most likely cause")}</span>
                <Confidence value={percent(a.confidence)} />
              </div>
              <h3 className="mt-1.5 text-[0.9375rem] font-semibold leading-6">{t(CAUSE[a.cause])}</h3>
              <p className="mt-1 max-w-[75ch] text-sm leading-6 text-muted-foreground">{a.summary}</p>
            </div>
            {a.evidence.length > 0 && (
              <div className="border-t border-ai-border/60 px-4 py-4 @4xl:border-l @4xl:border-t-0">
                <p className="text-2xs font-semibold leading-5 text-muted-foreground">{t("What it is based on")}</p>
                <ul className="mt-1.5 list-disc space-y-1.5 pl-4 text-sm leading-6 marker:text-faint">
                  {a.evidence.map((e, i) => (
                    <li key={i} className="[overflow-wrap:anywhere]">{e}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          {a.fixes.length > 0 && (
            <div className="border-t border-border">
              <h3 className="flex items-center gap-2 px-4 pt-4 text-sm font-semibold">
                <Wrench className="size-4 text-muted-foreground" /> {t("How to fix it")}
              </h3>
              <ol className="divide-y divide-border">
                {a.fixes.map((f, i) => (
                  <li key={i} className="flex gap-3 px-4 py-4">
                    <span aria-hidden className="tabular grid size-5 shrink-0 place-items-center rounded-full bg-elevated text-2xs font-semibold text-muted-foreground">
                      {i + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h4 className="text-sm font-medium leading-5">{f.title}</h4>
                      <p className="mt-1 max-w-[85ch] text-sm leading-6 text-muted-foreground">{f.detail}</p>
                      {f.code && (
                        <CodeBlock
                          title={t("Suggested code")}
                          className="mt-3"
                          action={
                            <Button size="xs" variant="ghost" onClick={() => copy(f.code!, t("Code copied"))}>
                              <Copy /> {t("Copy")}
                            </Button>
                          }
                        >
                          <CodeView code={f.code} compact className="py-2.5" />
                        </CodeBlock>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </>
      )}
    </Panel>
  );
}

function Runs({ projectId, test }: { projectId: string; test: FlakyTestDetail }) {
  const [all, setAll] = React.useState(false);
  const rows = all ? test.history : test.history.slice(0, HISTORY_PREVIEW);
  return (
    <Panel
      icon={<History className="size-4 shrink-0 text-muted-foreground" />}
      title={t("Recent runs")}
      actions={<RunStrip recent={test.recent} />}
      className="overflow-hidden shadow-card"
    >
      {!rows.length ? (
        <p className="px-4 py-4 text-sm text-muted-foreground">{t("No runs yet")}</p>
      ) : (
        <ul className="divide-y divide-border">
          {rows.map((h) => (
            <RunRow key={h.resultId} projectId={projectId} h={h} sameCommitAs={differsOnSameCommit(test.history, h)} />
          ))}
        </ul>
      )}
      {test.history.length > HISTORY_PREVIEW && (
        <div className="border-t border-border px-4 py-2 text-center">
          <Button size="xs" variant="ghost" aria-expanded={all} onClick={() => setAll((v) => !v)}>
            {all ? t("Show fewer") : t("Show all {n} runs", { n: test.history.length })}
          </Button>
        </div>
      )}
    </Panel>
  );
}

/** Another run of the same commit ended differently: the code did not change, so the test is what is unstable. */
function differsOnSameCommit(history: FlakyHistoryItem[], h: FlakyHistoryItem) {
  if (!h.commitSha || h.status === "passed") return null;
  return history.find((o) => o.commitSha === h.commitSha && o.status === "passed" && o.runId !== h.runId)?.runNumber ?? null;
}

function RunRow({ projectId, h, sameCommitAs }: { projectId: string; h: FlakyHistoryItem; sameCommitAs: number | null }) {
  return (
    <li className="px-4 py-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted-foreground">
        <ResultBadge result={RESULT_LABELS[h.status] ?? "Not run"} />
        <Link href={`/executions/${h.runId}?project=${projectId}`} title={h.runName} className="font-medium text-primary hover:underline dark:text-ring">
          {t("Run #{0}", { 0: String(h.runNumber) })}
        </Link>
        {h.branch && (
          <span className="inline-flex min-w-0 max-w-56 items-center gap-1 font-mono text-2xs">
            <GitBranch className="size-3 shrink-0" /> <span className="truncate">{h.branch}</span>
            {h.commitSha && <span className="shrink-0 text-faint">{h.commitSha.slice(0, 7)}</span>}
          </span>
        )}
        {h.browser && <span>{h.browser}</span>}
        {h.durationMs > 0 && <span className="tabular">{formatMs(h.durationMs)}</span>}
        {h.retries > 0 && <span>{h.retries === 1 ? t("1 retry") : t("{n} retries", { n: h.retries })}</span>}
        {h.quarantined && (
          <span className="inline-flex items-center gap-1 text-flaky">
            <ShieldAlert className="size-3" /> {t("Not counted")}
          </span>
        )}
        <span className="ml-auto whitespace-nowrap">{timeAgo(h.at)}</span>
      </div>
      {h.error && h.status !== "passed" && (
        <p title={h.error} className="mt-1.5 line-clamp-2 font-mono text-2xs leading-5 text-fail [overflow-wrap:anywhere]">
          {h.error}
        </p>
      )}
      {sameCommitAs !== null && (
        <p className="mt-1 flex items-center gap-1.5 text-2xs text-muted-foreground">
          <Lightbulb className="size-3 shrink-0" /> {t("Run #{n} passed on the same commit", { n: sameCommitAs })}
        </p>
      )}
    </li>
  );
}
