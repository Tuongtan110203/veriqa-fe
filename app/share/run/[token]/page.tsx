"use client";
import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { CheckCircle2, Clock, FolderKanban, Loader2, XCircle } from "lucide-react";
import { api, errorMessage } from "@/lib/api/client";
import { t, timeAgo } from "@/lib/i18n";
import { passRateOf } from "@/lib/format";
import { cn } from "@/lib/utils";

type PublicRunReport = {
  project: { key: string; name: string };
  run: {
    id: string;
    number: number;
    name: string;
    kind: string;
    status: string;
    environment: string;
    branch: string | null;
    build: string | null;
    total: number;
    passed: number;
    failed: number;
    blocked: number;
    flaky: number;
    skipped: number;
    untested: number;
    durationMs: number;
    startedAt: string | null;
    finishedAt: string | null;
  };
  results: Array<{
    id: string;
    caseCode: string;
    title: string;
    status: string;
    durationMs: number;
    errorMessage: string | null;
  }>;
};

const STATUS_STYLE: Record<string, string> = {
  passed: "bg-pass/15 text-pass",
  failed: "bg-fail/15 text-fail",
  flaky: "bg-flaky/15 text-flaky",
  blocked: "bg-warn/15 text-warn",
  skipped: "bg-elevated text-muted-foreground",
  untested: "bg-elevated text-muted-foreground",
};

export default function PublicRunSharePage() {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = React.useState<PublicRunReport | null>(null);
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    if (!token) return;
    let stale = false;
    api<PublicRunReport>(`/public/runs/${encodeURIComponent(token)}`)
      .then((res) => !stale && setData(res))
      .catch((e) => !stale && setError(errorMessage(e)));
    return () => {
      stale = true;
    };
  }, [token]);

  if (error) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-2xl flex-col items-center justify-center px-6 text-center">
        <XCircle className="mb-3 size-9 text-fail" />
        <h1 className="text-lg font-semibold">{t("Report link unavailable")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{error}</p>
        <Link href="/" className="mt-5 text-sm font-medium text-primary hover:underline">
          {t("Go to Veriqa")}
        </Link>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex min-h-dvh items-center justify-center text-sm text-muted-foreground">
        <Loader2 className="mr-2 size-4 animate-spin" /> {t("Loading report…")}
      </div>
    );
  }

  const { project, run, results } = data;
  const passRate = passRateOf(run, 0) ?? 0;

  return (
    <div className="h-dvh overflow-y-auto bg-background">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <FolderKanban className="size-3.5" />
            <span>{project.name} ({project.key})</span>
            <span>·</span>
            <span>#{run.number}</span>
            {run.environment && <><span>·</span><span>{run.environment}</span></>}
            {run.branch && <><span>·</span><span className="font-mono">{run.branch}</span></>}
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">{run.name}</h1>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {run.finishedAt && (
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3.5" /> {timeAgo(run.finishedAt)}
            </span>
          )}
          <span className={cn("rounded-full px-2.5 py-0.5 font-semibold uppercase", STATUS_STYLE[run.status] ?? "bg-elevated")}>
            {run.status}
          </span>
        </div>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="rounded-xl border border-border bg-surface p-3.5">
          <div className="text-xs text-muted-foreground">{t("Pass rate")}</div>
          <div className="tabular mt-1 text-xl font-semibold">{passRate}%</div>
        </div>
        <div className="rounded-xl border border-border bg-surface p-3.5">
          <div className="text-xs text-muted-foreground">{t("Total")}</div>
          <div className="tabular mt-1 text-xl font-semibold">{run.total}</div>
        </div>
        <div className="rounded-xl border border-border bg-surface p-3.5">
          <div className="text-xs text-pass">{t("Passed")}</div>
          <div className="tabular mt-1 text-xl font-semibold text-pass">{run.passed}</div>
        </div>
        <div className="rounded-xl border border-border bg-surface p-3.5">
          <div className="text-xs text-fail">{t("Failed")}</div>
          <div className="tabular mt-1 text-xl font-semibold text-fail">{run.failed}</div>
        </div>
        <div className="rounded-xl border border-border bg-surface p-3.5">
          <div className="text-xs text-muted-foreground">{t("Flaky / Skipped")}</div>
          <div className="tabular mt-1 text-xl font-semibold">{run.flaky + run.skipped}</div>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-elevated/40 text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">{t("Case")}</th>
              <th className="px-4 py-3 font-medium">{t("Title")}</th>
              <th className="px-4 py-3 font-medium">{t("Status")}</th>
              <th className="px-4 py-3 text-right font-medium">{t("Duration")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {results.map((r) => (
              <tr key={r.id} className="align-top">
                <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-muted-foreground">{r.caseCode}</td>
                <td className="px-4 py-3">
                  <div className="font-medium">{r.title}</div>
                  {r.errorMessage && (
                    <pre className="mt-1.5 max-w-2xl overflow-x-auto rounded-md bg-fail/5 px-2.5 py-1.5 font-mono text-2xs text-fail">
                      {r.errorMessage}
                    </pre>
                  )}
                </td>
                <td className="whitespace-nowrap px-4 py-3">
                  <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-2xs font-semibold capitalize", STATUS_STYLE[r.status] ?? "bg-elevated")}>
                    {r.status === "passed" && <CheckCircle2 className="size-3" />}
                    {r.status}
                  </span>
                </td>
                <td className="tabular whitespace-nowrap px-4 py-3 text-right text-xs text-muted-foreground">
                  {r.durationMs} ms
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      </div>
    </div>
  );
}
