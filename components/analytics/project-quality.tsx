"use client";
import * as React from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { Panel, SortHeader, type SortDir } from "@/components/shared/primitives";
import { Button } from "@/components/ui/button";
import type { AnalyticsOverview, LooseKind, ProjectQuality } from "@/lib/api/analytics.api";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { ChartSkeleton, KIND_COLORS, RESULT_COLORS } from "./chart-bits";
import { LooseTestsDialog } from "./loose-tests-dialog";

type Suite = ProjectQuality["suites"][number];

const SHOWN = 10;

/** The name of a row, with the suites above it: "Shop / Checkout". */
export function suiteLabel(s: Suite) {
  if (s.kind === "no_suite") return t("No suite");
  if (s.kind === "no_test_case") return t("CI tests not in Test Cases");
  return [...s.parents, s.name].join(" / ");
}

/* ───────── Most failing / most flaky tests ───────── */

function Ranking({ title, description, empty, loading, children }: { title: string; description: string; empty: string; loading: boolean; children: React.ReactNode[] }) {
  return (
    <Panel title={title} description={description} className="h-full" bodyClassName="flex flex-col">
      {loading ? (
        <div className="p-4"><ChartSkeleton height={120} /></div>
      ) : children.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 px-4 py-10 text-center text-sm text-muted-foreground">
          <CheckCircle2 className="size-5 text-faint" strokeWidth={1.75} />
          {empty}
        </div>
      ) : (
        <ul className="divide-y divide-border">{children}</ul>
      )}
    </Panel>
  );
}

function RankRow({ code, title, count, of, rate, color, href }: { code: string | null; title: string; count: number; of: number; rate: number; color: string; href?: string }) {
  const body = (
    <>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium" title={title}>{title}</span>
        {code && <span className="block truncate font-mono text-2xs text-faint">{code}</span>}
      </span>
      <span className="w-28 shrink-0">
        <span className="flex h-1.5 overflow-hidden rounded-full bg-elevated">
          <span style={{ width: `${rate}%`, background: color }} />
        </span>
        <span className="tabular mt-1 block text-right text-2xs text-muted-foreground">
          {count}/{of} · {rate}%
        </span>
      </span>
    </>
  );
  const row = "flex min-h-14 items-center gap-4 px-4 py-2.5 text-sm";
  return <li>{href ? <Link href={href} className={cn(row, "transition-colors hover:bg-hover/60")}>{body}</Link> : <div className={row}>{body}</div>}</li>;
}

/** The two rankings side by side, equally tall. */
export function TestRankings({ projectId, failing, flaky, loading }: { projectId: string | null; failing: ProjectQuality["topFailing"]; flaky: AnalyticsOverview["topFlaky"]; loading: boolean }) {
  return (
    <div className="mb-4 grid gap-4 lg:grid-cols-2">
      <Ranking loading={loading} title={t("Most failing tests")} description={t("Failed results of all results in this period")} empty={t("No test failed in this period.")}>
        {failing.map((f) => (
          <RankRow
            key={f.testCaseId ?? `${f.filePath}-${f.title}`}
            code={f.code ?? f.filePath}
            title={f.title}
            count={f.failures}
            of={f.executed}
            rate={f.failRate}
            color={RESULT_COLORS.failed}
            href={f.testCaseId ? `/test-cases?project=${projectId}&open=${f.testCaseId}&q=${encodeURIComponent(f.code ?? "")}` : undefined}
          />
        ))}
      </Ranking>
      <Ranking loading={loading} title={t("Most flaky tests")} description={t("Flaky results of all results in this period")} empty={t("No flaky tests. Nice.")}>
        {flaky.slice(0, 5).map((f) => (
          <RankRow key={`${f.caseCode ?? ""}-${f.title}`} code={f.caseCode} title={f.title} count={f.flaky} of={f.executed} rate={f.flakyRate} color={RESULT_COLORS.flaky} />
        ))}
      </Ranking>
    </div>
  );
}

/* ───────── Quality by suite ───────── */

type SortKey = "name" | "testCases" | "automationRate" | "executed" | "failed" | "passRate";

/** Rows without a value stay at the end, whichever way the column is sorted. */
function compare(a: Suite, b: Suite, key: SortKey, dir: SortDir) {
  if (key === "name") return suiteLabel(a).localeCompare(suiteLabel(b), undefined, { numeric: true }) * (dir === "asc" ? 1 : -1);
  const value = (s: Suite) => (key === "testCases" && s.kind === "no_test_case" ? null : s[key]);
  const av = value(a);
  const bv = value(b);
  if (av === null || bv === null) return av === bv ? b.testCases - a.testCases : av === null ? 1 : -1;
  return (av - bv) * (dir === "asc" ? 1 : -1) || b.executed - a.executed;
}

function Meter({ value, color }: { value: number; color: string }) {
  return (
    <span className="hidden h-1.5 w-20 overflow-hidden rounded-full bg-elevated sm:block">
      <span className="block h-full rounded-full" style={{ width: `${value}%`, background: color }} />
    </span>
  );
}

/** Test cases, automation and pass rate of every suite; the weakest pass rate comes first. */
export function SuiteQuality({ projectId, days, suites, setup, loading }: { projectId: string | null; days: number; suites: Suite[]; setup: ProjectQuality["setup"]; loading: boolean }) {
  const [listed, setListed] = React.useState<LooseKind | null>(null);
  const [sort, setSort] = React.useState<{ key: SortKey; dir: SortDir }>({ key: "passRate", dir: "asc" });
  const [all, setAll] = React.useState(false);
  const toggle = (key: keyof Suite) =>
    setSort((s) => ({ key: key as SortKey, dir: s.key === key && s.dir === "asc" ? "desc" : "asc" }));
  const sorted = React.useMemo(() => [...suites].sort((a, b) => compare(a, b, sort.key, sort.dir)), [suites, sort]);
  const rows = all ? sorted : sorted.slice(0, SHOWN);
  const th = { sort, onSort: toggle };

  return (
    <Panel title={t("Quality by suite")} description={t("Select a column to sort")}>
      <div className="overflow-x-auto">
        <table className="w-full table-fixed sm:min-w-[45rem] text-sm">
          <thead className="border-b border-border bg-elevated/40">
            <tr>
              <SortHeader<Suite> label={t("Suite")} k="name" className="pl-4 sm:w-[34%]" {...th} />
              <SortHeader<Suite> label={t("Test cases")} k="testCases" className="max-sm:hidden" {...th} />
              <SortHeader<Suite> label={t("Automation")} k="automationRate" className="w-[18%] max-sm:hidden" {...th} />
              <SortHeader<Suite> label={t("Results")} k="executed" className="max-sm:hidden" {...th} />
              <SortHeader<Suite> label={t("Failed")} k="failed" className="max-sm:w-20" {...th} />
              <SortHeader<Suite> label={t("Pass rate")} k="passRate" className="pr-4 max-sm:w-28 sm:w-[18%]" {...th} />
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="p-4"><ChartSkeleton height={120} /></td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-sm text-muted-foreground">{t("No test cases yet")}</td>
              </tr>
            ) : (
              rows.map((s) => (
                <tr key={s.suiteId ?? s.kind} className="border-b border-border transition last:border-0 hover:bg-hover/40">
                  <td className="py-3 pl-4 pr-3">
                    {s.kind === "no_test_case" ? (
                      <button type="button" onClick={() => setListed("no_test_case")} className="block max-w-full truncate text-left text-primary hover:underline">
                        {suiteLabel(s)}
                      </button>
                    ) : (
                      <span className={cn("block truncate", s.kind === "suite" ? "font-medium" : "text-muted-foreground")} title={suiteLabel(s)}>
                        {s.kind === "suite" ? s.name : suiteLabel(s)}
                      </span>
                    )}
                    {s.parents.length > 0 && <span className="block truncate text-2xs text-faint">{s.parents.join(" / ")}</span>}
                  </td>
                  <td className="tabular px-3 py-3 max-sm:hidden">{s.kind === "no_test_case" ? <Dash /> : s.testCases.toLocaleString()}</td>
                  <td className="px-3 py-3 max-sm:hidden">
                    {s.automationRate === null ? (
                      <Dash />
                    ) : (
                      <span className="flex items-center gap-2.5">
                        <Meter value={s.automationRate} color={KIND_COLORS.ci} />
                        <span className="tabular text-xs">{s.automationRate}%</span>
                      </span>
                    )}
                  </td>
                  <td className="tabular px-3 py-3 max-sm:hidden">{s.executed.toLocaleString()}</td>
                  <td className={cn("tabular px-3 py-3", s.failed ? "text-fail" : "text-faint")}>{s.failed.toLocaleString()}</td>
                  <td className="py-3 pl-3 pr-4">
                    {s.passRate === null ? (
                      <span className="text-xs text-faint">{t("No results")}</span>
                    ) : (
                      <span className="flex items-center gap-2.5">
                        <Meter value={s.passRate} color={s.passRate < 85 ? RESULT_COLORS.failed : RESULT_COLORS.passed} />
                        <span className={cn("tabular text-xs", s.passRate < 85 && "text-fail")}>{s.passRate}%</span>
                      </span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {!loading && sorted.length > SHOWN && (
        <div className="border-t border-border px-4 py-2.5">
          <Button variant="ghost" size="xs" onClick={() => setAll((v) => !v)}>
            {all ? t("Show fewer") : t("Show all {0} suites", { 0: sorted.length })}
          </Button>
        </div>
      )}
      {!loading && !!setup?.executed && (
        <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 border-t border-border px-4 py-3 text-xs text-muted-foreground">
          {t("Not counted: {0} results of setup steps, such as signing in before the tests", { 0: setup.executed.toLocaleString() })}
          {setup.failed > 0 && <span className="text-fail">· {t("{0} failed", { 0: setup.failed })}</span>}
          <button type="button" onClick={() => setListed("setup")} className="text-primary hover:underline">{t("Show them")}</button>
        </p>
      )}
      {listed && projectId && <LooseTestsDialog projectId={projectId} days={days} kind={listed} onClose={() => setListed(null)} />}
    </Panel>
  );
}

function Dash() {
  return <span className="text-xs text-faint">—</span>;
}
