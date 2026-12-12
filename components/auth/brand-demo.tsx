"use client";
import * as React from "react";
import { Bandage, Bot, CheckCircle2, Code2, FileText, GitPullRequest, Loader2, PlayCircle, Sparkles, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

/* ───────── Scenes (durations in ms) ───────── */
const SCENES = [
  { id: "gen", label: "Generate tests", icon: Sparkles, dur: 6000 },
  { id: "code", label: "Automate", icon: Code2, dur: 6500 },
  { id: "run", label: "Run & analyze", icon: PlayCircle, dur: 8000 },
] as const;

const CASES = [
  { id: "TC-001", t: "Pay merchant with valid VietQR", p: 4, type: "E2E" },
  { id: "TC-002", t: "OTP required above 10,000,000 ₫", p: 4, type: "Functional" },
  { id: "TC-003", t: "Exactly 10,000,000 ₫ skips OTP", p: 3, type: "Boundary" },
  { id: "TC-004", t: "Insufficient balance shows top-up", p: 3, type: "UI" },
  { id: "TC-005", t: "Tampered QR rejected with QR-403", p: 4, type: "Security" },
];

const K = "#c792ea", S = "#a5d6a7", F = "#82aaff", C = "#6b7a94", D = "#e2e8f0";
const CODE: [string, string][][] = [
  [["import", K], [" { test, expect } ", D], ["from", K], [" '@playwright/test'", S], [";", D]],
  [],
  [["// TC-002 · generated from REQ-241", C]],
  [["test", F], ["(", D], ["'OTP required above 10M'", S], [", ", D], ["async", K], [" ({ page }) => {", D]],
  [["  await ", K], ["page.", D], ["goto", F], ["(", D], ["'/scan'", S], [");", D]],
  [["  await ", K], ["qr.", D], ["pay", F], ["(", D], ["'10,000,001'", S], [");", D]],
  [["  await ", K], ["expect", F], ["(page.", D], ["getByLabel", F], ["(", D], ["'OTP code'", S], [")).", D], ["toBeVisible", F], ["();", D]],
  [["});", D]],
];
const CODE_LEN = CODE.reduce((a, l) => a + l.reduce((b, [t]) => b + t.length, 0), 0);

const INSIGHT = "4 failures share one root cause: risk-service step-up returns 500 after v4.2.0.";

export function BrandDemo() {
  const [scene, setScene] = React.useState(0);
  const [t, setT] = React.useState(0); // ms elapsed in current scene
  const [reduced, setReduced] = React.useState(false);

  React.useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
  }, []);

  React.useEffect(() => {
    if (reduced) return;
    const iv = setInterval(() => setT((x) => x + 100), 100);
    return () => clearInterval(iv);
  }, [reduced]);

  React.useEffect(() => {
    if (!reduced && t >= SCENES[scene].dur) {
      setScene((s) => (s + 1) % SCENES.length);
      setT(0);
    }
  }, [t, scene, reduced]);

  const time = reduced ? 1e9 : t; // reduced motion → every scene shown in its finished state
  const go = (i: number) => { setScene(i); setT(0); };

  return (
    <div className="relative">
      {/* floating chips */}
      <div className="anim-float absolute -right-6 -top-8 z-10 hidden xl:block" style={{ animationDelay: "-2s" }}>
        <Chip><Bandage className="size-3.5 text-[#c4b5fd]" /> Locator healed <b className="text-[#c4b5fd]">97%</b></Chip>
      </div>
      <div className="anim-float absolute -bottom-11 -left-5 z-10 hidden xl:block">
        <Chip><GitPullRequest className="size-3.5 text-[#60a5fa]" /> PR #1185 · 38 tests · <b className="text-[#22c55e]">CI −92%</b></Chip>
      </div>

      <div className="relative overflow-hidden rounded-xl border border-white/10 bg-white/[0.04] shadow-[0_24px_60px_-20px_rgba(15,10,60,0.5)] backdrop-blur">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent" />

        {/* Step tabs */}
        <div className="grid grid-cols-3 border-b border-white/10" role="tablist" aria-label="Veriqa workflow">
          {SCENES.map((s, i) => {
            const active = i === scene;
            const pct = active ? Math.min(100, (time / s.dur) * 100) : i < scene ? 100 : 0;
            return (
              <button
                key={s.id}
                role="tab"
                aria-selected={active}
                onClick={() => go(i)}
                className={cn("relative flex items-center justify-center gap-1.5 px-2 py-2.5 text-xs font-medium transition-colors duration-200", active ? "text-white" : "text-indigo-200/70 hover:text-indigo-50")}
              >
                <span className={cn("flex size-5 items-center justify-center rounded-md text-[10px]", active ? "bg-gradient-to-br from-[#2563eb] to-[#7c3aed] text-white" : "bg-white/10")}>{i + 1}</span>
                <span className="truncate">{s.label}</span>
                <span className="absolute inset-x-2 bottom-0 h-[2px] overflow-hidden rounded-full bg-white/5">
                  <span className="block h-full origin-left rounded-full bg-gradient-to-r from-[#60a5fa] to-[#a78bfa]" style={{ transform: `scaleX(${pct / 100})` }} />
                </span>
              </button>
            );
          })}
        </div>

        <div key={scene} className="anim-fade-up h-[232px] p-4" style={{ animationDuration: "380ms" }} role="tabpanel">
          {scene === 0 && <GenScene t={time} />}
          {scene === 1 && <CodeScene t={time} />}
          {scene === 2 && <RunScene t={time} />}
        </div>
      </div>
    </div>
  );
}

function Chip({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#0b1121]/90 px-3 py-2 text-xs text-indigo-50 shadow-[0_12px_30px_-8px_rgba(0,0,0,0.6)] backdrop-blur [&_b]:font-semibold">
      {children}
    </div>
  );
}

/* ───────── Scene 1: requirement → test cases ───────── */
function GenScene({ t }: { t: number }) {
  const shown = Math.max(0, Math.min(CASES.length, Math.floor((t - 900) / 550) + 1));
  const done = shown === CASES.length && t > 900 + CASES.length * 550;
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 text-xs">
        <span className="flex size-6 items-center justify-center rounded-md bg-white/10"><FileText className="size-3.5 text-indigo-100/85" /></span>
        <span className="font-mono text-indigo-200/70">REQ-241</span>
        <span className="truncate text-indigo-50">QR payment at merchant</span>
        <span className={cn("ml-auto inline-flex items-center gap-1 text-[11.5px]", done ? "text-[#22c55e]" : "text-[#c4b5fd]")}>
          {done ? <><CheckCircle2 className="size-3.5" /> 11 cases · 5/5 criteria</> : <><Sparkles className="size-3.5 animate-pulse" /> Generating…</>}
        </span>
      </div>
      <div className="mt-3 space-y-1.5">
        {CASES.slice(0, shown).map((c) => (
          <div key={c.id} className="anim-fade-up flex items-center gap-2.5 rounded-md border border-white/[0.07] bg-white/[0.03] px-2.5 py-[7px] text-[12.5px]" style={{ animationDuration: "320ms" }}>
            <span className="font-mono text-[11px] text-indigo-200/60">{c.id}</span>
            <span className="min-w-0 flex-1 truncate text-indigo-50">{c.t}</span>
            <span className="flex h-3 items-end gap-[2px]" aria-hidden>
              {[1, 2, 3, 4].map((i) => (
                <span key={i} className={cn("w-[3px] rounded-[1px]", i <= c.p ? (c.p === 4 ? "bg-[#f87171]" : "bg-[#fbbf24]") : "bg-white/15")} style={{ height: 4 + i * 2 }} />
              ))}
            </span>
            <span className="w-[68px] text-right text-[11px] text-indigo-200/70">{c.type}</span>
          </div>
        ))}
        {!done && (
          <div className="flex items-center gap-2 px-1 pt-1 text-[12px] text-indigo-200/60">
            <span className="flex gap-1">{[0, 1, 2].map((i) => <span key={i} className="size-1 animate-pulse-dot rounded-full bg-[#a78bfa]" style={{ animationDelay: `${i * 0.15}s` }} />)}</span>
            {t < 900 ? "Reading 5 acceptance criteria" : "Writing test cases"}
          </div>
        )}
      </div>
    </div>
  );
}

/* ───────── Scene 2: test case → Playwright code ───────── */
function CodeScene({ t }: { t: number }) {
  const chars = Math.max(0, Math.min(CODE_LEN, Math.floor((t - 400) / 18)));
  const done = chars >= CODE_LEN;
  let left = chars;
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-lg border border-white/10 bg-[#070d1c]">
      <div className="flex items-center gap-2 border-b border-white/10 px-3 py-1.5 text-[11.5px]">
        <Code2 className="size-3.5 text-[#60a5fa]" />
        <span className="font-mono text-indigo-100/85">qr-payment.spec.ts</span>
        <span className={cn("ml-auto inline-flex items-center gap-1", done ? "text-[#22c55e]" : "text-[#c4b5fd]")}>
          {done ? <><CheckCircle2 className="size-3.5" /> Ready for review</> : <><Sparkles className="size-3.5 animate-pulse" /> AI writing Playwright…</>}
        </span>
      </div>
      <pre className="flex-1 overflow-hidden px-3 py-2 font-mono text-[11.5px] leading-[19px]">
        {CODE.map((line, li) => {
          const out: React.ReactNode[] = [];
          for (const [txt, color] of line) {
            if (left <= 0) break;
            const part = txt.slice(0, left);
            left -= part.length;
            out.push(<span key={out.length} style={{ color }}>{part}</span>);
          }
          const typingHere = !done && left <= 0 && out.length > 0 && (li === CODE.length - 1 || charsBefore(li + 1) > chars);
          return (
            <div key={li} className="flex">
              <span className="mr-3 w-4 select-none text-right text-indigo-200/40">{li + 1}</span>
              <span className="whitespace-pre">
                {out}
                {typingHere && <span className="anim-caret ml-px inline-block h-3 w-[2px] translate-y-0.5 bg-[#c4b5fd]" />}
              </span>
            </div>
          );
        })}
      </pre>
    </div>
  );
}
function charsBefore(line: number) {
  return CODE.slice(0, line).reduce((a, l) => a + l.reduce((b, [t]) => b + t.length, 0), 0);
}

/* ───────── Scene 3: run → AI root cause ───────── */
const TOTAL = 318;
const FAILS = 4;
function RunScene({ t }: { t: number }) {
  const progress = Math.max(0, Math.min(100, ((t - 300) / 2600) * 100));
  const phase = progress < 100 ? "running" : t < 4300 ? "analyzing" : "insight";
  const typed = phase === "insight" ? Math.min(INSIGHT.length, Math.floor((t - 4300) / 14)) : 0;
  const failedNow = Math.round((Math.max(0, progress - 60) / 40) * FAILS);
  const passedNow = Math.round((progress / 100) * (TOTAL - FAILS));
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 text-xs text-indigo-200/70">
        {phase === "running" ? <Loader2 className="size-3.5 animate-spin text-[#60a5fa]" /> : <span className="size-2 rounded-full bg-[#22c55e]" />}
        <span className="font-mono">RUN-2481</span> · Nightly regression · Payments
        <span className="ml-auto font-mono tabular text-indigo-100/85">{Math.round(progress)}%</span>
      </div>
      <div className="mt-3 flex h-2 gap-[2px] overflow-hidden rounded-full bg-white/10" aria-hidden>
        <span className="h-full rounded-l-full bg-[#22c55e] transition-[width] duration-100 ease-linear" style={{ width: `${(passedNow / TOTAL) * 100}%` }} />
        {failedNow > 0 && <span className="h-full bg-[#f87171]" style={{ width: `${(failedNow / TOTAL) * 600}%` }} />}
      </div>
      <div className="mt-2.5 flex items-center gap-4 text-xs">
        <span className="inline-flex items-center gap-1 text-indigo-100/85"><CheckCircle2 className="size-3.5 text-[#22c55e]" /><span className="tabular">{passedNow}</span> passed</span>
        <span className="inline-flex items-center gap-1 text-indigo-100/85"><XCircle className="size-3.5 text-[#f87171]" /><span className="tabular">{failedNow}</span> failed</span>
        <span className="ml-auto text-indigo-200/60">Chromium · WebKit</span>
      </div>
      <div
        className={cn(
          "mt-auto flex min-h-[86px] items-start gap-2.5 rounded-lg border border-dashed p-3 text-[13px] leading-5 transition-colors duration-300",
          phase === "running" ? "border-white/10 text-indigo-200/60" : "border-[#a78bfa]/50 bg-[#a78bfa]/10 text-indigo-50"
        )}
        aria-live="polite"
      >
        <Bot className={cn("mt-0.5 size-4 shrink-0", phase === "running" ? "text-indigo-200/60" : "text-[#c4b5fd]")} />
        {phase === "running" && <span>AI is watching this run…</span>}
        {phase === "analyzing" && (
          <span className="inline-flex items-center gap-2">
            Analyzing {FAILS} failures
            <span className="flex gap-1">{[0, 1, 2].map((i) => <span key={i} className="size-1 animate-pulse-dot rounded-full bg-[#c4b5fd]" style={{ animationDelay: `${i * 0.15}s` }} />)}</span>
          </span>
        )}
        {phase === "insight" && (
          <span>
            {INSIGHT.slice(0, typed)}
            {typed < INSIGHT.length && <span className="anim-caret ml-0.5 inline-block h-3.5 w-[2px] translate-y-0.5 bg-[#c4b5fd]" />}
          </span>
        )}
      </div>
    </div>
  );
}
