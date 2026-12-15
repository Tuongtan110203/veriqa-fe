"use client";
import * as React from "react";
import {
  Bandage,
  Bot,
  CheckCircle2,
  Code2,
  FileText,
  GitPullRequest,
  Loader2,
  Pause,
  Play,
  PlayCircle,
  Sparkles,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { Locale } from "@/lib/i18n";
import { getLandingCopy } from "./landing-copy";
import { t } from "@/lib/i18n";

const SCENES = [
  { id: "gen", icon: Sparkles, dur: 5600 },
  { id: "code", icon: Code2, dur: 6200 },
  { id: "run", icon: PlayCircle, dur: 7400 },
] as const;

const CASES = [
  { id: "TC-001", title: "Pay merchant with valid VietQR", type: "E2E" },
  { id: "TC-002", title: "OTP required above 10,000,000 ₫", type: "Functional" },
  { id: "TC-003", title: "Exactly 10,000,000 ₫ skips OTP", type: "Boundary" },
  { id: "TC-004", title: "Insufficient balance shows top-up", type: "UI" },
  { id: "TC-005", title: "Tampered QR rejected with QR-403", type: "Security" },
];

const K = "#c792ea";
const S = "#a5d6a7";
const F = "#82aaff";
const C = "#8b9ab2";
const D = "#e2e8f0";

const CODE: [string, string][][] = [
  [["import", K], [" { test, expect } ", D], ["from", K], [" '@playwright/test'", S], [";", D]],
  [],
  [["// TC-002 · generated from REQ-241", C]],
  [["test", F], ["(", D], ["'OTP required above 10M'", S], [", ", D], ["async", K], [" ({ page }) => {", D]],
  [["  await ", K], ["page.", D], ["goto", F], ["(", D], ["'/scan'", S], [");", D]],
  [["  await ", K], ["qr.", D], ["pay", F], ["(", D], ["'10,000,001'", S], [");", D]],
  [["  await ", K], ["expect", F], ["(page.", D], ["getByRole", F], ["(", D], ["'textbox'", S], [")).", D], ["toBeVisible", F], ["();", D]],
  [["});", D]],
];
const CODE_LEN = CODE.reduce((a, l) => a + l.reduce((b, [txt]) => b + txt.length, 0), 0);

/**
 * Interactive 3-scene product preview for the hero.
 * Follows `motion.csv` Carousel/Demo accessibility: pause button, pauses on hover/focus/offscreen/hidden tab,
 * and renders the completed final state immediately when `prefers-reduced-motion` is enabled.
 */
export function HeroLiveStage({ locale }: { locale: Locale }) {
  const copy = getLandingCopy(locale).hero;
  const rootRef = React.useRef<HTMLDivElement>(null);
  const [scene, setScene] = React.useState(0);
  const [elapsed, setElapsed] = React.useState(0);
  const [userPaused, setUserPaused] = React.useState(false);
  const [hoverOrFocus, setHoverOrFocus] = React.useState(false);
  const [onscreen, setOnscreen] = React.useState(true);
  const [tabHidden, setTabHidden] = React.useState(false);
  const [reduced, setReduced] = React.useState(false);

  React.useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  React.useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(([entry]) => setOnscreen(entry.isIntersecting), { threshold: 0.1 });
    obs.observe(el);
    const onVis = () => setTabHidden(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      obs.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  const running = !reduced && !userPaused && !hoverOrFocus && onscreen && !tabHidden;

  React.useEffect(() => {
    if (!running) return;
    const iv = window.setInterval(() => {
      setElapsed((x) => {
        if (x + 100 >= SCENES[scene].dur) {
          setScene((s) => (s + 1) % SCENES.length);
          return 0;
        }
        return x + 100;
      });
    }, 100);
    return () => window.clearInterval(iv);
  }, [running, scene]);

  // Under reduced motion or explicit pause, show completed scene frame so information is fully legible
  const time = reduced || userPaused ? 1e9 : elapsed;

  const selectScene = (i: number) => {
    setScene(i);
    setElapsed(0);
  };

  return (
    <div
      ref={rootRef}
      className="relative"
      onPointerEnter={() => setHoverOrFocus(true)}
      onPointerLeave={() => setHoverOrFocus(false)}
      onFocusCapture={() => setHoverOrFocus(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setHoverOrFocus(false);
        }
      }}
    >
      {/* Floating live status badges */}
      <div
        className={cn(
          "anim-float pointer-events-none absolute -right-3 -top-6 z-10 hidden sm:flex items-center gap-2 rounded-xl border border-border-strong bg-surface/95 px-3 py-2 text-xs font-medium text-foreground shadow-[var(--shadow-pop)] backdrop-blur",
          !running && "[animation-play-state:paused]",
        )}
        style={{ animationDelay: "-1.5s" }}
      >
        <Bandage className="size-3.5 text-ai" aria-hidden="true" />
        <span>{copy.chipTop}</span>
        <Badge variant="ai">97%</Badge>
      </div>

      <div
        className={cn(
          "anim-float pointer-events-none absolute -bottom-5 -left-3 z-10 hidden sm:flex items-center gap-2 rounded-xl border border-border-strong bg-surface/95 px-3 py-2 text-xs font-medium text-foreground shadow-[var(--shadow-pop)] backdrop-blur",
          !running && "[animation-play-state:paused]",
        )}
      >
        <GitPullRequest className="size-3.5 text-primary" aria-hidden="true" />
        <span className="tabular">{copy.chipBottom}</span>
      </div>

      {/* Main dark interactive terminal/app stage (contained contrast showcase) */}
      <div className="relative overflow-hidden rounded-2xl border border-border-strong bg-[#151822] text-slate-100 shadow-[0_28px_70px_-24px_rgba(24,24,60,0.45)]">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-indigo-300/40 to-transparent" aria-hidden="true" />

        {/* Window bar + Play/Pause control */}
        <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.03] px-4 py-2.5">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="size-2.5 rounded-full bg-rose-400/75" />
            <span className="size-2.5 rounded-full bg-amber-400/75" />
            <span className="size-2.5 rounded-full bg-emerald-400/75" />
            <span className="ml-2 font-mono text-2xs text-slate-400">veriqa · aurora-labs/vinapay</span>
          </div>
          <button
            type="button"
            onClick={() => setUserPaused((p) => !p)}
            aria-pressed={userPaused}
            aria-label={userPaused ? copy.playDemo : copy.pauseDemo}
            className="inline-flex h-7 items-center gap-1.5 rounded-md border border-white/10 bg-white/[0.06] px-2.5 text-2xs font-medium text-slate-200 transition hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400"
          >
            {userPaused ? <Play className="size-3" aria-hidden="true" /> : <Pause className="size-3" aria-hidden="true" />}
            <span>{userPaused ? "Play" : "Pause"}</span>
          </button>
        </div>

        {/* Scene switcher tabs */}
        <div className="grid grid-cols-3 border-b border-white/10" role="tablist" aria-label={t("Veriqa workflow preview")}>
          {SCENES.map((s, i) => {
            const active = i === scene;
            const pct = active ? Math.min(100, (time / s.dur) * 100) : i < scene ? 100 : 0;
            const Icon = s.icon;
            return (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => selectScene(i)}
                className={cn(
                  "relative flex min-h-11 items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium transition-colors",
                  active ? "text-white" : "text-slate-300/75 hover:text-white",
                )}
              >
                <span
                  className={cn(
                    "flex size-5 shrink-0 items-center justify-center rounded-md",
                    active ? "bg-gradient-to-br from-[#4f46e5] to-[#7c3aed] text-white" : "bg-white/10 text-slate-300",
                  )}
                >
                  <Icon className="size-3" aria-hidden="true" />
                </span>
                <span className="truncate">{copy.tabs[i].label}</span>
                <span className="absolute inset-x-2 bottom-0 h-[2px] overflow-hidden rounded-full bg-white/10" aria-hidden="true">
                  <span
                    className="block h-full origin-left rounded-full bg-gradient-to-r from-indigo-400 to-violet-400 transition-transform duration-100 ease-linear"
                    style={{ transform: `scaleX(${pct / 100})` }}
                  />
                </span>
              </button>
            );
          })}
        </div>

        {/* Scene body — fixed height to prevent layout shift across tab transitions */}
        <div key={scene} className="anim-fade-up h-[278px] p-4 sm:p-5" style={{ animationDuration: "320ms" }} role="tabpanel">
          {scene === 0 && <GenScene t={time} />}
          {scene === 1 && <CodeScene t={time} />}
          {scene === 2 && <RunScene t={time} />}
        </div>
      </div>
    </div>
  );
}

function GenScene({ t }: { t: number }) {
  const shown = Math.max(1, Math.min(CASES.length, Math.floor((t - 400) / 500) + 1));
  const done = shown === CASES.length && t > 400 + CASES.length * 500;
  return (
    <div className="flex h-full flex-col justify-between">
      <div className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2">
        <div className="flex min-w-0 items-center gap-2 text-xs text-slate-200">
          <FileText className="size-3.5 shrink-0 text-indigo-300" aria-hidden="true" />
          <span className="truncate font-medium">REQ_VietQR_Transfer_v2.md</span>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 text-2xs font-medium text-indigo-200">
          {done ? (
            <>
              <CheckCircle2 className="size-3.5 text-emerald-400" aria-hidden="true" /> 5 cases ready
            </>
          ) : (
            <>
              <Loader2 className="size-3.5 animate-spin text-indigo-300" aria-hidden="true" /> Generating…
            </>
          )}
        </span>
      </div>

      <ul className="mt-3 space-y-1.5">
        {CASES.slice(0, shown).map((c, idx) => (
          <li
            key={c.id}
            className="anim-fade-up flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-xs"
            style={{ animationDuration: "280ms", animationDelay: `${idx * 25}ms` }}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="font-mono text-2xs font-semibold text-indigo-300">{c.id}</span>
              <span className="truncate text-slate-100">{c.title}</span>
            </div>
            <span className="shrink-0 rounded-full border border-white/15 bg-white/[0.06] px-2 py-0.5 text-2xs text-slate-200">
              {c.type}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function CodeScene({ t }: { t: number }) {
  const chars = Math.min(CODE_LEN, Math.max(24, Math.floor((t / 3400) * CODE_LEN)));
  let remaining = chars;

  return (
    <div className="flex h-full flex-col justify-between">
      <div className="flex items-center justify-between text-2xs text-slate-300">
        <span className="font-mono">tests/vietqr-otp.spec.ts</span>
        <span className="rounded-full bg-indigo-500/20 px-2.5 py-0.5 text-indigo-200">Playwright · TypeScript</span>
      </div>
      <pre className="mt-2.5 flex-1 overflow-hidden rounded-xl border border-white/10 bg-[#0d1018] p-3.5 font-mono text-2xs leading-[1.65]">
        {CODE.map((line, li) => {
          if (remaining <= 0 && li > 0) return null;
          return (
            <div key={li} className="min-h-[1.2em] whitespace-pre-wrap break-words">
              {line.map(([text, color], ti) => {
                if (remaining <= 0) return null;
                const slice = text.slice(0, remaining);
                remaining -= slice.length;
                return (
                  <span key={ti} style={{ color }}>
                    {slice}
                  </span>
                );
              })}
              {remaining <= 0 && li > 0 && chars < CODE_LEN && (
                <span className="anim-caret inline-block h-3.5 w-1.5 translate-y-0.5 bg-indigo-400" aria-hidden="true" />
              )}
            </div>
          );
        })}
      </pre>
    </div>
  );
}

function RunScene({ t }: { t: number }) {
  const progress = Math.min(1, Math.max(0.25, t / 3600));
  const showRca = t >= 2200;

  return (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-slate-100">PR #1185 · Checkout & VietQR Suite</span>
          <span className="tabular font-mono text-2xs text-slate-300">
            {Math.round(progress * 38)} / 38 specs
          </span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full origin-left rounded-full bg-gradient-to-r from-emerald-400 via-indigo-400 to-violet-400 transition-transform duration-150"
            style={{ transform: `scaleX(${progress})` }}
          />
        </div>
        <div className="mt-3 flex flex-wrap gap-2 text-2xs">
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-emerald-300">
            <CheckCircle2 className="size-3" aria-hidden="true" /> 34 Passed
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2.5 py-1 text-rose-300">
            <XCircle className="size-3" aria-hidden="true" /> 4 Failed
          </span>
        </div>
      </div>

      {showRca ? (
        <div className="anim-pop-in rounded-xl border border-dashed border-violet-400/50 bg-violet-500/10 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-200">
              <Bot className="size-4 text-violet-300" aria-hidden="true" /> AI Root-Cause Hypothesis
            </span>
            <span className="rounded-full bg-violet-400/20 px-2 py-0.5 text-2xs font-medium text-violet-200">
              94% match
            </span>
          </div>
          <p className="mt-1.5 text-xs leading-5 text-slate-200">
            4 failures share one root cause: <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-violet-200">risk-service /step-up</code> returns HTTP 500 after v4.2.0.
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5 text-xs text-slate-300">
          <span className="inline-flex items-center gap-2">
            <Loader2 className="size-3.5 animate-spin text-indigo-300" aria-hidden="true" /> Collecting Playwright traces & clustering failures…
          </span>
        </div>
      )}
    </div>
  );
}
