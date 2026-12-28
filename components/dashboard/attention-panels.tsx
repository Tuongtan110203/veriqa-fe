"use client";
import * as React from "react";
import Link from "next/link";
import { ArrowRight, Bug, CheckCircle2, ChevronRight, ClipboardCheck, Flag, GitPullRequest, ShieldCheck, Target, Wrench, XCircle } from "lucide-react";
import { Panel, ResultMeter } from "@/components/shared/primitives";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/controls";
import { usePlanAllows } from "@/components/shared/plan-lock";
import { SEVERITY_CLASS, SEVERITY_LABEL } from "@/components/bugs/labels";
import { analyticsApi, type ProjectAttention } from "@/lib/api/analytics.api";
import { projectQaApi, type ApiTestPlan } from "@/lib/api/projects.api";
import { pullRequestsApi, type PrListItem } from "@/lib/api/pull-requests.api";
import { formatDate, t, timeAgo } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { readinessBadge } from "@/components/test-plans/readiness";

const SEVERITIES = ["critical", "high", "medium", "low"] as const;
const SEVERITY_BAR: Record<(typeof SEVERITIES)[number], string> = {
  critical: "bg-chart-fail",
  high: "bg-chart-fail/55",
  medium: "bg-chart-warn",
  low: "bg-chart-skip",
};

type Data = {
  attention: ProjectAttention | null;
  plans: ApiTestPlan[] | null;
  prs: PrListItem[] | null;
};

/**
 * The Overview's "what needs attention" panels for one project: open bugs, my work, release
 * readiness, the most failing tests, requirement coverage and (Team plan) risky pull requests.
 */
export function AttentionPanels({ projectId, version, children }: { projectId: string; version: number; /** Shown between "My work" and the lists. */ children?: React.ReactNode }) {
  const prAllowed = usePlanAllows("team");
  const [data, setData] = React.useState<Data | null>(null);

  React.useEffect(() => {
    let active = true;
    void Promise.all([
      analyticsApi.attention(projectId).catch(() => null),
      projectQaApi
        .listPlans(projectId, { status: "active", sort: "due_date", pageSize: 3 })
        .then((r) => r.items)
        .catch(() => null),
      prAllowed
        ? pullRequestsApi
            .list(projectId, "open")
            .then((r) =>
              r.items
                .filter((p) => p.analysis && p.analysis.riskLevel !== "low")
                .sort((a, b) => (b.analysis?.riskScore ?? 0) - (a.analysis?.riskScore ?? 0))
                .slice(0, 3),
            )
            .catch(() => null)
        : Promise.resolve(null),
    ]).then(([attention, plans, prs]) => {
      if (active) setData({ attention, plans, prs });
    });
    return () => {
      active = false;
    };
  }, [projectId, version, prAllowed]);

  const a = data?.attention ?? null;
  const loading = !data;

  return (
    <>
      <MyWork projectId={projectId} a={a} loading={loading} />
      {children}
      {/* a wide list beside a narrow column, twice; the cards of one row are equally tall */}
      <div className="mb-4 grid gap-4 lg:grid-cols-3">
        <TopFailing projectId={projectId} a={a} loading={loading} className="lg:col-span-2" />
        <OpenBugs projectId={projectId} a={a} loading={loading} />
      </div>
      <div className="mb-4 grid gap-4 lg:grid-cols-3">
        <Release plans={data?.plans ?? null} loading={loading} className="lg:col-span-2" />
        <div className="flex min-w-0 flex-col gap-4">
          <Coverage a={a} loading={loading} className={cn(!prAllowed && "flex-1")} />
          {prAllowed && <RiskyPrs projectId={projectId} prs={data?.prs ?? null} loading={loading} className="flex-1" />}
        </div>
      </div>
    </>
  );
}

function ViewAll({ href }: { href: string }) {
  return (
    <Button variant="ghost" size="xs" className="-mr-2" asChild>
      <Link href={href}>
        {t("View all")} <ArrowRight />
      </Link>
    </Button>
  );
}

function Rows({ n = 3 }: { n?: number }) {
  return (
    <div className="space-y-2.5 px-4 py-4">
      {Array.from({ length: n }).map((_, i) => (
        <Skeleton key={i} className="h-4 w-full" />
      ))}
    </div>
  );
}

function Empty({ icon: Icon, children }: { icon: typeof Bug; children: React.ReactNode }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 px-4 py-8 text-center text-sm text-muted-foreground">
      <Icon className="size-5 text-faint" strokeWidth={1.75} />
      {children}
    </div>
  );
}

/* ───────── 1. Open bugs ───────── */

function OpenBugs({ projectId, a, loading }: { projectId: string; a: ProjectAttention | null; loading: boolean }) {
  const b = a?.bugs;
  return (
    <Panel
      title={t("Open bugs")}
      description={b ? t("{0} open or in progress", { 0: b.open }) : undefined}
      actions={<ViewAll href={`/bugs?project=${projectId}`} />}
      bodyClassName="flex flex-col"
    >
      {loading ? (
        <Rows />
      ) : !b?.open ? (
        <Empty icon={CheckCircle2}>{t("No open bugs.")}</Empty>
      ) : (
        <>
          <div className="px-4 pt-3">
            <div className="flex h-2 overflow-hidden rounded-full bg-elevated">
              {SEVERITIES.map((s) =>
                b.bySeverity[s] ? (
                  <span key={s} className={SEVERITY_BAR[s]} style={{ width: `${(b.bySeverity[s] / b.open) * 100}%` }} />
                ) : null,
              )}
            </div>
            <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-2xs text-muted-foreground">
              {SEVERITIES.map((s) => (
                <span key={s} className="inline-flex items-center gap-1">
                  <span className={cn("size-2 rounded-full", SEVERITY_BAR[s])} />
                  {t(SEVERITY_LABEL[s])} <span className="tabular font-medium text-foreground">{b.bySeverity[s]}</span>
                </span>
              ))}
            </div>
          </div>
          <ul className={cn("mt-3 divide-y divide-border border-t border-border", b.latest.length > 4 && "grid flex-1 auto-rows-fr")}>
            {b.latest.map((bug) => (
              <li key={bug.id}>
                <Link
                  href={`/bugs/${bug.id}?project=${projectId}`}
                  className="flex h-full min-h-11 items-center gap-2 px-4 text-sm transition-colors hover:bg-hover/60"
                >
                  <span className="shrink-0 font-mono text-2xs text-faint">{bug.code}</span>
                  <span className="min-w-0 flex-1 truncate text-[0.8125rem]">{bug.title}</span>
                  <span className={cn("inline-flex h-5 items-center whitespace-nowrap rounded-tag border px-2 text-2xs", SEVERITY_CLASS[bug.severity])}>
                    {t(SEVERITY_LABEL[bug.severity])}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </Panel>
  );
}

/* ───────── 2. My work ───────── */

/** One line under the numbers: what is on this person's plate, and the tests themselves when there are some. */
function MyWork({ projectId, a, loading }: { projectId: string; a: ProjectAttention | null; loading: boolean }) {
  const w = a?.myWork;
  const nothing = !w || (!w.tests.total && !w.bugsToFix && !w.bugsToVerify);
  const counts = w
    ? [
        { l: t("Tests to run"), v: w.tests.total, I: ClipboardCheck, href: `/executions?project=${projectId}` },
        { l: t("Bugs to fix"), v: w.bugsToFix, I: Wrench, href: `/bugs?project=${projectId}` },
        { l: t("Bugs to verify"), v: w.bugsToVerify, I: ShieldCheck, href: `/bugs?project=${projectId}` },
      ]
    : [];
  return (
    <section className="mb-4 overflow-hidden rounded-xl border border-border bg-surface">
      <div className="flex flex-col md:flex-row md:items-stretch">
        <div className="flex min-w-40 flex-1 flex-col justify-center px-4 py-3">
          <h2 className="text-sm font-semibold leading-5">{t("My work")}</h2>
          <p className="text-2xs text-muted-foreground">{t("Assigned to you in this project")}</p>
        </div>
        {loading ? (
          <div className="flex items-center px-4 pb-3 md:pb-0">
            <Skeleton className="h-5 w-56" />
          </div>
        ) : nothing ? (
          <p className="flex items-center gap-2 px-4 pb-3 text-sm text-muted-foreground md:pb-0">
            <CheckCircle2 className="size-4 shrink-0 text-pass" /> {t("Nothing assigned to you right now.")}
          </p>
        ) : (
          <div className="grid grid-cols-3 divide-x divide-border border-t border-border md:border-l md:border-t-0">
            {counts.map((k) => (
              <Link key={k.l} href={k.href} className="group flex items-center gap-2.5 px-3 py-3 transition-colors hover:bg-hover/60 sm:px-4 xl:min-w-48">
                <k.I className={cn("hidden size-4 shrink-0 sm:block", k.v ? "text-primary dark:text-ring" : "text-faint")} strokeWidth={1.75} />
                <span className="min-w-0 flex-1 sm:flex sm:items-baseline sm:gap-2">
                  <span className={cn("tabular block text-lg font-semibold leading-6 tracking-[-0.02em]", !k.v && "text-faint")}>{k.v}</span>
                  <span className="block truncate text-xs text-muted-foreground">{k.l}</span>
                </span>
                <ChevronRight className="hidden size-4 shrink-0 text-faint transition group-hover:translate-x-0.5 lg:block" />
              </Link>
            ))}
          </div>
        )}
      </div>
      {!!w?.tests.items.length && (
        <ul className="divide-y divide-border border-t border-border">
          {w.tests.items.map((i) => (
            <li key={i.resultId}>
              <Link href={`/executions/${i.runId}?project=${projectId}`} className="flex items-center gap-3 px-4 py-2.5 text-sm transition-colors hover:bg-hover/60">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[0.8125rem] font-medium leading-5">{i.title}</span>
                  <span className="block truncate text-2xs text-faint">
                    #{i.runNumber} {i.runName}
                    {i.caseCode && <span className="font-mono"> · {i.caseCode}</span>}
                  </span>
                </span>
                <span className={cn("text-2xs", i.status === "retest" ? "text-flaky" : "text-muted-foreground")}>
                  {i.status === "retest" ? t("Retest") : t("Untested")}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/* ───────── 3. Release readiness ───────── */

function Release({ plans, loading, className }: { plans: ApiTestPlan[] | null; loading: boolean; className?: string }) {
  return (
    <Panel className={className} title={t("Release readiness")} description={t("Active test plans")} actions={<ViewAll href="/test-plans" />} bodyClassName="flex flex-col">
      {loading ? (
        <Rows />
      ) : !plans?.length ? (
        <Empty icon={Flag}>
          {t("No active test plans.")}{" "}
          <Link href="/test-plans" className="underline underline-offset-2">
            {t("Create one")}
          </Link>
        </Empty>
      ) : (
        <ul className="grid flex-1 auto-rows-fr divide-y divide-border">
          {plans.map((p) => {
            const badge = readinessBadge(p.stats);
            return (
              <li key={p.id}>
                <Link href="/test-plans" className="flex h-full flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3 transition-colors hover:bg-hover/60 sm:flex-nowrap">
                  <span className="min-w-0 flex-1 basis-40">
                    <span className="flex items-baseline gap-1.5">
                      <span className="truncate text-[0.8125rem] font-medium leading-5">{p.name}</span>
                      {p.targetVersion && <span className="shrink-0 font-mono text-2xs text-faint">{p.targetVersion}</span>}
                    </span>
                    <span className="mt-0.5 block truncate text-2xs text-muted-foreground">
                      {p.dueDate ? t("Due {0}", { 0: formatDate(p.dueDate) }) : t("No due date")}
                      {" · "}
                      {p.stats.runCount === 1 ? t("1 run") : t("{0} runs", { 0: p.stats.runCount })}
                    </span>
                  </span>
                  <span className="order-last w-full sm:order-none sm:w-36 sm:shrink-0">
                    <span className="flex justify-between text-2xs text-muted-foreground">
                      {t("Pass rate")}
                      <span className="tabular font-medium text-foreground">{p.stats.passRate === null ? "—" : `${p.stats.passRate}%`}</span>
                    </span>
                    <ResultMeter
                      className="mt-1.5 h-1.5"
                      passed={p.stats.passed}
                      failed={p.stats.failed}
                      skipped={Math.max(0, p.stats.total - p.stats.passed - p.stats.failed)}
                    />
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-1 sm:w-44">
                    <span className={cn("inline-flex h-[1.375rem] items-center gap-1 whitespace-nowrap rounded-tag px-1.5 text-2xs font-medium", badge.cls)}>
                      <badge.Icon className="size-3" /> {badge.label}
                    </span>
                    {badge.reason && <span className="max-w-full truncate text-2xs text-muted-foreground" title={badge.reason}>{badge.reason}</span>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}

/* ───────── 4. Most failing tests ───────── */

function TopFailing({ projectId, a, loading, className }: { projectId: string; a: ProjectAttention | null; loading: boolean; className?: string }) {
  return (
    <Panel
      className={className}
      title={t("Most failing tests")}
      description={a ? t("Failed results in the last {0} days", { 0: a.days }) : undefined}
      bodyClassName="p-0"
    >
      {loading ? (
        <Rows n={4} />
      ) : !a?.topFailing.length ? (
        <Empty icon={CheckCircle2}>{t("No test failed in this period.")}</Empty>
      ) : (
        <ul className="divide-y divide-border">
          {a.topFailing.map((f) => (
            <li key={f.testCaseId}>
              <Link
                href={`/test-cases?project=${projectId}&open=${f.testCaseId}&q=${encodeURIComponent(f.code)}`}
                className="flex items-center gap-3 px-4 py-2.5 text-sm transition-colors hover:bg-hover/60"
              >
                <XCircle className={cn("size-4 shrink-0", f.lastResult === "failed" ? "text-fail" : "text-faint")} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[0.8125rem] font-medium leading-5">{f.title}</span>
                  <span className="block text-2xs text-faint">
                    <span className="font-mono">{f.code}</span>
                    {f.lastFailedAt && <> · {t("last failed {0}", { 0: timeAgo(f.lastFailedAt) })}</>}
                  </span>
                </span>
                <span className="w-28 shrink-0">
                  <span className="flex h-1.5 overflow-hidden rounded-full bg-elevated">
                    <span className="rounded-full bg-chart-fail" style={{ width: `${f.failRate}%` }} />
                  </span>
                  <span className="tabular mt-1 block text-right text-2xs text-muted-foreground">
                    {f.executed === 1 ? t("failed in its only run") : t("{0} of {1} runs failed", { 0: f.failures, 1: f.executed })}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

/* ───────── 5. Requirement coverage ───────── */

function Coverage({ a, loading, className }: { a: ProjectAttention | null; loading: boolean; className?: string }) {
  const c = a?.coverage;
  return (
    <Panel className={className} title={t("Requirement coverage")} actions={<ViewAll href="/requirements" />} bodyClassName="px-4 py-4">
      {loading ? (
        <Skeleton className="h-10 w-full" />
      ) : !c?.criteria ? (
        <div className="flex items-start gap-2 text-sm text-muted-foreground">
          <Target className="mt-0.5 size-4 shrink-0 text-faint" />
          <span>
            {t("No acceptance criteria yet.")}{" "}
            <Link href="/requirements" className="underline underline-offset-2">
              {t("Upload a requirement")}
            </Link>
          </span>
        </div>
      ) : (
        <div>
          <div className="flex items-baseline gap-2">
            <span className="tabular text-2xl font-semibold leading-7 tracking-[-0.025em]">{c.percent}%</span>
            <span className="text-xs text-muted-foreground">{t("{0} of {1} criteria have tests", { 0: c.covered, 1: c.criteria })}</span>
          </div>
          <div className="mt-2 flex h-1.5 overflow-hidden rounded-full bg-elevated">
            <span className="rounded-full bg-chart-pass" style={{ width: `${c.percent ?? 0}%` }} />
          </div>
          <div className="mt-2 text-2xs text-muted-foreground">
            {c.criteria - c.covered > 0 ? (
              <span className="text-flaky">
                {c.criteria - c.covered === 1 ? t("1 criterion without tests") : t("{0} criteria without tests", { 0: c.criteria - c.covered })}
              </span>
            ) : (
              t("Every criterion has a test")
            )}
            {" · "}
            {c.requirements === 1 ? t("1 requirement") : t("{0} requirements", { 0: c.requirements })}
          </div>
        </div>
      )}
    </Panel>
  );
}

/* ───────── 6. Risky pull requests (Team plan) ───────── */

const RISK_CLS = { high: "bg-fail/10 text-fail", medium: "bg-flaky/10 text-flaky", low: "bg-pass/10 text-pass" } as const;

function RiskyPrs({ projectId, prs, loading, className }: { projectId: string; prs: PrListItem[] | null; loading: boolean; className?: string }) {
  return (
    <Panel className={className} title={t("Risky pull requests")} actions={<ViewAll href={`/pull-requests?project=${projectId}`} />} bodyClassName="p-0">
      {loading ? (
        <Rows n={2} />
      ) : !prs?.length ? (
        <Empty icon={GitPullRequest}>{t("No open pull request with medium or high risk.")}</Empty>
      ) : (
        <ul className="divide-y divide-border">
          {prs.map((p) => (
            <li key={p.id}>
              <Link
                href={`/pull-requests?project=${projectId}&pr=${p.id}`}
                className="flex items-center gap-2.5 px-4 py-2.5 text-sm transition-colors hover:bg-hover/60"
              >
                <GitPullRequest className="size-4 shrink-0 text-faint" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[0.8125rem] font-medium leading-5">{p.title}</span>
                  <span className="block truncate text-2xs text-faint">
                    {p.repo.split("/").pop()} #{p.number} · {t("{0} tests to run", { 0: p.analysis?.selectedTests ?? 0 })}
                  </span>
                </span>
                {p.analysis && (
                  <span className={cn("tabular inline-flex h-[1.375rem] items-center rounded-tag px-1.5 text-2xs font-medium", RISK_CLS[p.analysis.riskLevel])}>
                    {p.analysis.riskScore}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
