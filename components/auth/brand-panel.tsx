"use client";
import * as React from "react";
import {
  BarChart3, Bug, CheckCircle2, ClipboardList, Drama, FileSpreadsheet, FileText, FolderKanban,
  MinusCircle, PlayCircle, Plug, Sparkles, XCircle,
} from "lucide-react";
import { LogoMark } from "@/components/shared/logo";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";

/**
 * Light showcase panel of the auth pages: headline, an illustrative picture of a test run and the tools
 * Veriqa works with. The mock is decoration (hidden from screen readers), so its type may go below 12px.
 * Only list integrations that really exist.
 */
export function BrandPanel() {
  return (
    <aside className="relative sticky top-3 m-3 ml-0 hidden h-[calc(125dvh-1.5rem)] flex-col items-center self-start overflow-hidden rounded-3xl bg-gradient-to-br from-[#e2e1fb] via-[#efeefd] to-[#f5eafb] px-8 pb-6 pt-8 dark:from-[#1e1d38] dark:via-[#191a27] dark:to-[#241c33] lg:flex xl:px-12 [@media(min-height:860px)]:pt-14">
      <h2 className="anim-fade-up text-balance text-center text-[28px] font-bold leading-[1.2] tracking-[-0.025em] xl:text-[36px]">
        <span className="bg-gradient-to-r from-[#4f46e5] to-[#9333ea] bg-clip-text text-transparent dark:from-[#a5b4fc] dark:to-[#d8b4fe]">
          <Sparkles className="mr-1.5 inline size-5 -translate-y-3 text-[#6366f1] dark:text-[#a5b4fc]" aria-hidden />
          {t("AI test management")}
        </span>
        <br />
        {t("from requirement to release")}
      </h2>
      <p className="anim-fade-up mt-3 max-w-xl text-balance text-center text-base leading-7 text-muted-foreground [@media(max-height:700px)]:hidden" style={{ animationDelay: "60ms" }}>
        {t("Manual runs and CI results land in one place — generate test cases, track every failure and let AI explain why.")}
      </p>

      <div className="anim-scale-in flex min-h-0 w-full max-w-[760px] flex-1 items-center py-6 [animation-delay:140ms]">
        <RunMock />
      </div>

      <div className="anim-fade-up flex flex-col items-center gap-3" style={{ animationDelay: "240ms" }}>
        <p className="text-sm font-medium text-muted-foreground [@media(max-height:700px)]:hidden">{t("Works with")}</p>
        <ul className="flex flex-wrap justify-center gap-2.5">
          {TOOLS.map((x) => (
            <li key={x.name} className="flex h-10 items-center gap-2 rounded-xl border border-border bg-surface px-3 text-xs font-medium shadow-card">
              <x.Icon className={cn("size-4", x.tone)} aria-hidden />
              {x.name}
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}

/* ───────── Integrations ───────── */

function GitHubIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" className={className}>
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}

function SlackIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" strokeWidth="3.4" strokeLinecap="round" className={className}>
      <path d="M9 3.5v6.2" stroke="#36c5f0" />
      <path d="M20.5 9h-6.2" stroke="#2eb67d" />
      <path d="M15 20.5v-6.2" stroke="#ecb22e" />
      <path d="M3.5 15h6.2" stroke="#e01e5a" />
    </svg>
  );
}

const TOOLS: { name: string; Icon: React.ComponentType<{ className?: string }>; tone?: string }[] = [
  { name: "Playwright", Icon: Drama, tone: "text-pass" },
  { name: "GitHub", Icon: GitHubIcon },
  { name: "Slack", Icon: SlackIcon },
  { name: "Notion", Icon: FileText },
  { name: "MCP", Icon: Plug, tone: "text-primary dark:text-ring" },
  { name: "Excel / CSV", Icon: FileSpreadsheet, tone: "text-pass" },
];

/* ───────── Mock of a test run ───────── */

const RUNS = [
  { name: "Release 1.4 · Regression", kind: "CI", ok: false },
  { name: "Release 1.4 · Smoke", kind: "CI", ok: true },
  { name: "Payments · Exploratory", kind: "Manual", ok: false },
  { name: "Nightly · main", kind: "CI", ok: true },
  { name: "Login & sign-up", kind: "Manual", ok: true },
  { name: "Release 1.3 · Regression", kind: "CI", ok: true },
];

const SLICES = [
  { label: "Passed", n: 54, color: "var(--chart-pass)", Icon: CheckCircle2, tone: "text-pass" },
  { label: "Failed", n: 13, color: "var(--chart-fail)", Icon: XCircle, tone: "text-fail" },
  { label: "Skipped", n: 6, color: "var(--chart-7)", Icon: MinusCircle, tone: "text-flaky" },
];
const TOTAL = SLICES.reduce((a, s) => a + s.n, 0);

const TESTS = [
  { name: "Login with valid email and password", time: "4.2s", ok: true },
  { name: "Wrong password shows a generic error", time: "3.8s", ok: true },
  { name: "Account locks after 5 failed attempts", time: "11.6s", ok: false },
  { name: "Sign-up sends a verification code", time: "17.5s", ok: true },
];

function RunMock() {
  let before = 0;
  return (
    <div aria-hidden className="@container max-h-full w-full self-center overflow-hidden rounded-2xl border border-white/70 bg-white/50 p-2.5 shadow-pop dark:border-white/10 dark:bg-white/5">
      <div className="flex overflow-hidden rounded-xl border border-border bg-surface text-[11px] leading-4">
        {/* icon rail */}
        <div className="flex w-11 shrink-0 flex-col items-center gap-3.5 border-r border-border py-3 text-faint">
          <LogoMark className="size-6" />
          <FolderKanban className="size-4" />
          <ClipboardList className="size-4" />
          <span className="rounded-md bg-primary-soft p-1 text-primary dark:text-ring"><PlayCircle className="size-4" /></span>
          <Bug className="size-4" />
          <BarChart3 className="size-4" />
        </div>

        {/* run list, only when there is room */}
        <div className="hidden w-[42%] shrink-0 border-r border-border @[540px]:block">
          <div className="border-b border-border px-3 py-2.5 text-xs font-semibold">{t("Test Executions")}</div>
          {RUNS.map((r, i) => (
            <div key={r.name} className={cn("flex items-center gap-2 border-b border-border px-3 py-2.5 last:border-b-0", i === 0 && "bg-primary-soft")}>
              {r.ok ? <CheckCircle2 className="size-3.5 shrink-0 text-pass" /> : <XCircle className="size-3.5 shrink-0 text-fail" />}
              <span className="min-w-0 flex-1 truncate">{r.name}</span>
              <span className="rounded-full bg-elevated px-2 text-[10px] text-muted-foreground">{t(r.kind)}</span>
            </div>
          ))}
        </div>

        {/* run detail */}
        <div className="min-w-0 flex-1 p-3.5">
          <div className="truncate text-[13px] font-semibold">Release 1.4 · Regression</div>

          <div className="mt-3 flex items-center gap-4">
            <div className="relative size-24 shrink-0">
              <svg viewBox="0 0 42 42" className="size-full -rotate-90">
                {SLICES.map((s) => {
                  const pct = (s.n / TOTAL) * 100;
                  const offset = -before;
                  before += pct;
                  return <circle key={s.label} cx="21" cy="21" r="15.915" fill="none" stroke={s.color} strokeWidth="6" strokeDasharray={`${pct} ${100 - pct}`} strokeDashoffset={offset} />;
                })}
              </svg>
              <div className="absolute inset-0 flex items-center justify-center text-base font-bold tabular">{Math.round((SLICES[0]!.n / TOTAL) * 100)}%</div>
            </div>
            <div className="grid min-w-0 flex-1 gap-1.5">
              {SLICES.map((s) => (
                <div key={s.label} className="flex items-center gap-1.5">
                  <s.Icon className={cn("size-3.5 shrink-0", s.tone)} />
                  <span className="truncate text-muted-foreground">{t(s.label)}</span>
                  <span className="ml-auto font-semibold tabular">{s.n}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="ai-dashed mt-3 flex items-start gap-2 rounded-lg p-2.5">
            <Sparkles className="mt-px size-3.5 shrink-0 text-ai" />
            <span>
              <b className="font-semibold">{t("AI analysis")}:</b> {t("9 of 13 failures share one root cause — the login API returns 500.")}
            </span>
          </div>

          <div className="mt-2.5 [@media(max-height:760px)]:hidden">
            {TESTS.map((x) => (
              <div key={x.name} className="flex items-center gap-2 border-b border-border py-2 last:border-b-0">
                {x.ok ? <CheckCircle2 className="size-3.5 shrink-0 text-pass" /> : <XCircle className="size-3.5 shrink-0 text-fail" />}
                <span className="min-w-0 flex-1 truncate">{x.name}</span>
                <span className="text-faint tabular">{x.time}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
