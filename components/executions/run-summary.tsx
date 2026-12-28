"use client";
/** The top of a run's page, the same for manual and automated runs: a header with its actions and one card with the numbers. */
import * as React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ResultIcon } from "@/components/shared/status";
import type { ApiRun } from "@/lib/api/executions.api";
import type { ApiTestResult } from "@/lib/api/test-management.api";
import { resultLabel } from "@/lib/executions/labels";
import { passRateOf } from "@/lib/format";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { rem } from "@/lib/root-scale";

export function RunHeader({
  back,
  number,
  title,
  badge,
  meta,
  description,
  actions,
}: {
  back: { href: string; label: string };
  number: number;
  title: string;
  badge: React.ReactNode;
  meta: React.ReactNode;
  description?: string | null;
  actions?: React.ReactNode;
}) {
  return (
    <header className="pb-5">
      <Link href={back.href} className="mb-2 inline-flex items-center gap-1 rounded text-xs text-muted-foreground transition-colors hover:text-foreground">
        <ArrowLeft className="size-3.5" /> {back.label}
      </Link>
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="min-w-0 max-sm:w-full sm:flex-1 sm:basis-80">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
            <h1 className="min-w-0 text-[1.625rem] font-semibold leading-8 tracking-[-0.025em] wrap-anywhere">
              {title} <span className="font-normal text-faint">#{number}</span>
            </h1>
            {badge}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-[0.8125rem] text-muted-foreground [&_svg]:size-3.5 [&_svg]:shrink-0">{meta}</div>
          {description && <p className="mt-2.5 max-w-3xl whitespace-pre-wrap wrap-anywhere text-sm leading-6 text-muted-foreground">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2 max-sm:w-full max-sm:[&_[data-slot=button]:not([data-size^=icon])]:grow">{actions}</div>}
      </div>
    </header>
  );
}

/** One fact of a run: an icon and its value. */
export function RunFact({ icon, children, mono, title }: { icon?: React.ReactNode; children: React.ReactNode; mono?: boolean; title?: string }) {
  return (
    <span title={title} className={cn("inline-flex min-w-0 items-center gap-1.5", mono && "font-mono text-xs")}>
      {icon}
      <span className="min-w-0 truncate">{children}</span>
    </span>
  );
}

/** How many tests ended how. */
export type RunNumbers = Pick<ApiRun, "passed" | "failed" | "flaky" | "blocked" | "retest" | "skipped" | "untested">;

const name = (k: ApiTestResult) => (k === "not_run" ? t("Untested") : t(resultLabel(k)));

const PART: { key: ApiTestResult; of: (r: RunNumbers) => number; bar: string; tone: string }[] = [
  { key: "passed", of: (r) => r.passed, bar: "bg-[var(--chart-pass)]", tone: "text-pass" },
  { key: "failed", of: (r) => r.failed, bar: "bg-[var(--chart-fail)]", tone: "text-fail" },
  { key: "flaky", of: (r) => r.flaky, bar: "bg-chart-warn", tone: "text-flaky" },
  { key: "blocked", of: (r) => r.blocked, bar: "bg-flaky/60", tone: "text-flaky" },
  { key: "retest", of: (r) => r.retest, bar: "bg-run", tone: "text-run" },
  { key: "skipped", of: (r) => r.skipped, bar: "bg-chart-skip", tone: "" },
  { key: "not_run", of: (r) => r.untested, bar: "bg-border-strong", tone: "" },
];

/** Pass rate as a ring; the number in the middle is passed over executed tests, as everywhere. */
function PassRing({ rate, size = 92 }: { rate: number | null; size?: number }) {
  const w = 9;
  const r = (size - w) / 2;
  const len = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: rem(size), height: rem(size) }} role="img" aria-label={`${t("Pass rate")}: ${rate === null ? "—" : `${rate}%`}`}>
      <svg viewBox={`0 0 ${size} ${size}`} className="size-full -rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--elevated)" strokeWidth={w} />
        {rate !== null && rate > 0 && (
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--chart-pass)" strokeWidth={w} strokeLinecap={rate < 100 ? "round" : "butt"} strokeDasharray={`${(len * rate) / 100} ${len}`} />
        )}
      </svg>
      <span className="tabular absolute inset-0 grid place-items-center text-xl font-semibold tracking-[-0.02em]">{rate === null ? "—" : `${rate}%`}</span>
    </div>
  );
}

/**
 * Pass rate, how the tests ended (each number also filters the list below) and the facts of the run.
 * `keys` are the results this kind of run can have; others show only when there are any.
 */
export function RunSummary({
  run,
  keys,
  active,
  onPick,
  facts,
  note,
}: {
  run: RunNumbers;
  keys: ApiTestResult[];
  active: string;
  onPick: (key: ApiTestResult) => void;
  facts: { label: string; value: React.ReactNode }[];
  note?: React.ReactNode;
}) {
  const parts = PART.filter((p) => keys.includes(p.key) || p.of(run) > 0);
  const total = PART.reduce((sum, p) => sum + p.of(run), 0);
  return (
    <section className="mb-4 rounded-xl border border-border bg-surface">
      <div className="flex flex-col gap-5 p-5 md:flex-row md:items-center md:gap-7">
        <div className="flex items-center gap-4">
          <PassRing rate={passRateOf(run, 0)} />
          <div className="md:hidden xl:block">
            <p className="text-sm font-semibold">{t("Pass rate")}</p>
            <p className="tabular mt-0.5 whitespace-nowrap text-xs text-muted-foreground">{t("{0} of {1} passed", { 0: run.passed, 1: run.passed + run.failed + run.flaky + run.blocked })}</p>
          </div>
        </div>
        <div className="min-w-0 flex-1 md:border-l md:border-border md:pl-7">
          <div className="flex h-2.5 gap-[2px] overflow-hidden rounded-full bg-elevated">
            {PART.map((p) => {
              const n = p.of(run);
              return n > 0 ? <span key={p.key} className={cn("h-full", p.bar)} style={{ width: `${(n / total) * 100}%` }} title={`${name(p.key)}: ${n}`} /> : null;
            })}
          </div>
          <div className="mt-3 flex flex-wrap gap-x-1 gap-y-1 sm:-ml-2">
            {parts.map((p) => {
              const n = p.of(run);
              const on = active === p.key;
              return (
                <button
                  key={p.key}
                  type="button"
                  aria-pressed={on}
                  onClick={() => onPick(p.key)}
                  className={cn("flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[0.8125rem] transition-colors max-sm:w-[calc(50%-2px)]", on ? "bg-primary-soft" : "hover:bg-hover")}
                >
                  <ResultIcon result={resultLabel(p.key)} />
                  <span className={cn("tabular font-semibold", n > 0 ? p.tone : "text-faint")}>{n}</span>
                  <span className="text-muted-foreground">{name(p.key)}</span>
                </button>
              );
            })}
          </div>
        </div>
        <dl className="flex shrink-0 gap-8 max-md:border-t max-md:border-border max-md:pt-4 md:border-l md:border-border md:pl-7">
          {facts.map((f) => (
            <div key={f.label}>
              <dt className="whitespace-nowrap text-xs text-muted-foreground">{f.label}</dt>
              <dd className="tabular mt-1 whitespace-nowrap text-lg font-semibold tracking-[-0.01em]">{f.value}</dd>
            </div>
          ))}
        </dl>
      </div>
      {note && <p className="border-t border-border px-5 py-2.5 text-xs text-muted-foreground">{note}</p>}
    </section>
  );
}
