"use client";
/** /share/run/<token>: one run, read-only, for people without an account. */
import * as React from "react";
import Link from "next/link";
import { useTheme } from "next-themes";
import { Calendar, FolderKanban, GitBranch, Link2Off, Moon, Package, Sun, X } from "lucide-react";
import { RunFact, RunSummary, type RunNumbers } from "@/components/executions/run-summary";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/controls";
import { Logo } from "@/components/shared/logo";
import { EmptyState, SearchInput } from "@/components/shared/primitives";
import { EnvBadge, ResultBadge, ResultIcon, RunStatusBadge } from "@/components/shared/status";
import { api } from "@/lib/api/client";
import type { ApiRunStatus } from "@/lib/api/executions.api";
import type { ApiTestResult } from "@/lib/api/test-management.api";
import type { ApiEnvironment } from "@/lib/api/projects.api";
import { formatMs, formatRunTitle, resultLabel, RUN_STATUS_LABEL } from "@/lib/executions/labels";
import { formatDateTime, t, usePreferences } from "@/lib/i18n";
import { ENV_LABEL } from "@/lib/projects/use-workspace-projects";
import { cn } from "@/lib/utils";

type SharedRun = {
  project: { key: string; name: string };
  run: Omit<RunNumbers, "retest"> & {
    number: number;
    name: string;
    kind: "manual" | "automated";
    status: ApiRunStatus;
    environment: ApiEnvironment | null;
    branch: string | null;
    build: string | null;
    total: number;
    durationMs: number | null;
    startedAt: string | null;
    finishedAt: string | null;
  };
  results: { id: string; caseCode: string | null; title: string; status: ApiTestResult; durationMs: number | null }[];
};

/** What went wrong comes first: that is what a report is opened for. */
const ORDER: ApiTestResult[] = ["failed", "blocked", "flaky", "retest", "not_run", "passed", "skipped"];

export function SharedRunReport({ token }: { token: string }) {
  const [data, setData] = React.useState<SharedRun | null>(null);
  const [failed, setFailed] = React.useState(false);
  const [only, setOnly] = React.useState("");
  const [query, setQuery] = React.useState("");

  React.useEffect(() => {
    let stale = false;
    api<SharedRun>(`/public/runs/${encodeURIComponent(token)}`)
      .then((res) => !stale && setData(res))
      .catch(() => !stale && setFailed(true));
    return () => {
      stale = true;
    };
  }, [token]);

  const rows = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data?.results ?? [])
      .filter((r) => (!only || r.status === only) && (!q || `${r.caseCode ?? ""} ${r.title}`.toLowerCase().includes(q)))
      .sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status));
  }, [data, only, query]);

  if (failed) {
    return (
      <Frame>
        <EmptyState
          className="min-h-[60vh] justify-center"
          icon={<Link2Off />}
          title={t("This report is not available")}
          description={t("The link is not complete, or the run was deleted. Ask the person who sent it for a new one.")}
          action={<Button asChild variant="secondary"><Link href="/">{t("Go to Veriqa")}</Link></Button>}
        />
      </Frame>
    );
  }
  if (!data) {
    return (
      <Frame>
        <div className="space-y-4" aria-label={t("Loading report…")}>
          <Skeleton className="h-16 w-2/3 rounded-xl" />
          <Skeleton className="h-36 rounded-xl" />
          <Skeleton className="h-72 rounded-xl" />
        </div>
      </Frame>
    );
  }

  const { project, run } = data;
  const known = run.passed + run.failed + run.blocked + run.flaky + run.skipped + run.untested;
  const numbers: RunNumbers = { ...run, retest: Math.max(0, run.total - known) };
  const when = run.finishedAt ?? run.startedAt;

  return (
    <Frame>
      <header className="pb-5">
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <FolderKanban className="size-3.5" /> {project.name}
        </p>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
          <h1 className="min-w-0 text-[1.625rem] font-semibold leading-8 tracking-[-0.025em] wrap-anywhere">
            {formatRunTitle(run)} <span className="font-normal text-faint">#{run.number}</span>
          </h1>
          <RunStatusBadge status={RUN_STATUS_LABEL[run.status]} />
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-[0.8125rem] text-muted-foreground [&_svg]:size-3.5 [&_svg]:shrink-0">
          {run.environment && <EnvBadge env={ENV_LABEL[run.environment]} />}
          {run.branch && <RunFact icon={<GitBranch />} mono>{run.branch}</RunFact>}
          {run.build && <RunFact icon={<Package />} mono>{run.build}</RunFact>}
          {when && <RunFact icon={<Calendar />}>{formatDateTime(when)}</RunFact>}
        </div>
      </header>

      <RunSummary
        run={numbers}
        keys={run.kind === "manual" ? ["passed", "failed", "blocked", "skipped", "not_run"] : ["passed", "failed", "flaky", "skipped"]}
        active={only}
        onPick={(k) => setOnly((now) => (now === k ? "" : k))}
        facts={[{ label: t("Tests"), value: run.total }, ...(run.durationMs ? [{ label: t("Duration"), value: formatMs(run.durationMs) }] : [])]}
      />

      <section className="overflow-hidden rounded-xl border border-border bg-surface">
        <div className="flex flex-wrap items-center gap-3 border-b border-border p-3">
          <h2 className="px-2 text-sm font-semibold">{t("Test results")}</h2>
          {only && (
            <button type="button" onClick={() => setOnly("")} className="inline-flex h-7 items-center gap-1.5 rounded-md bg-primary-soft px-2.5 text-xs font-medium text-primary dark:text-ring">
              {only === "not_run" ? t("Untested") : t(resultLabel(only as ApiTestResult))} <X className="size-3" />
              <span className="sr-only">{t("Clear filters")}</span>
            </button>
          )}
          <SearchInput className="ml-auto w-full sm:w-64" value={query} onChange={setQuery} placeholder={t("Search tests…")} />
        </div>
        {rows.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-muted-foreground">{t("No tests match your filters")}</p>
        ) : (
          <ul className="divide-y divide-border">
            {rows.map((r) => (
              <li key={r.id} className="flex items-center gap-3 px-5 py-3">
                <ResultIcon result={resultLabel(r.status)} className="size-4 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium wrap-anywhere">{r.title}</p>
                  {r.caseCode && <p className="mt-0.5 font-mono text-2xs text-faint">{r.caseCode}</p>}
                </div>
                {r.status !== "passed" && <ResultBadge result={resultLabel(r.status)} className="shrink-0 max-sm:hidden" />}
                <span className="tabular w-14 shrink-0 text-right text-xs text-muted-foreground">{r.durationMs ? formatMs(r.durationMs) : "—"}</span>
              </li>
            ))}
          </ul>
        )}
        {run.total > data.results.length && (
          <p className="border-t border-border px-5 py-3 text-xs text-muted-foreground">
            {t("Showing the first {0} of {1} tests.", { 0: data.results.length, 1: run.total })}
          </p>
        )}
      </section>
    </Frame>
  );
}

function Frame({ children }: { children: React.ReactNode }) {
  const { locale, setLocale } = usePreferences();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);
  return (
    <div className="flex h-dvh flex-col overflow-y-auto bg-background">
      <header className="shrink-0 border-b border-border bg-surface">
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-3 px-4 sm:px-6">
          <Link href="/" aria-label={t("Veriqa home")}><Logo /></Link>
          <span className="hidden text-sm text-muted-foreground sm:block">{t("Shared test report")}</span>
          <div className="ml-auto flex items-center gap-2">
            <div className="flex rounded-lg bg-elevated p-0.5 text-xs" role="group" aria-label={t("Language")}>
              {(["en", "vi"] as const).map((l) => (
                <button
                  key={l}
                  type="button"
                  aria-pressed={locale === l}
                  onClick={() => setLocale(l)}
                  className={cn("h-7 rounded-md px-2 font-medium", locale === l ? "bg-surface text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground")}
                >
                  {l.toUpperCase()}
                </button>
              ))}
            </div>
            <Button size="icon-sm" variant="ghost" aria-label={t("Toggle theme")} onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}>
              {mounted && resolvedTheme === "dark" ? <Sun /> : <Moon />}
            </Button>
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">{children}</main>
      <footer className="shrink-0 py-6 text-center text-xs text-muted-foreground">
        {t("Made with")} <Link href="/" className="font-medium text-foreground hover:underline">Veriqa</Link>
      </footer>
    </div>
  );
}
