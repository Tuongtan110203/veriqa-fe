"use client";
import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { CheckCircle2, Plug, ScanSearch, Sparkles } from "lucide-react";
import { BrandDemo } from "./brand-demo";
import { LogoMark, Logo } from "@/components/shared/logo";
import { cn } from "@/lib/utils";

/** Split-screen layout for all auth pages: brand panel (left) + form (right). */
export function AuthShell({ children, wide }: { children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="grid h-dvh overflow-y-auto bg-background lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      {/* Brand panel */}
      <aside className="relative hidden overflow-hidden bg-[#020617] text-white lg:flex lg:flex-col">
        {/* drifting aurora blobs */}
        <div className="anim-drift-a pointer-events-none absolute -left-40 -top-40 size-[640px] rounded-full bg-[radial-gradient(circle,rgba(37,99,235,0.45),transparent_65%)] blur-2xl" />
        <div className="anim-drift-b pointer-events-none absolute -bottom-48 -right-40 size-[600px] rounded-full bg-[radial-gradient(circle,rgba(124,58,237,0.38),transparent_65%)] blur-2xl" />
        {/* grid fading out toward the edges */}
        <div className="pointer-events-none absolute inset-0 opacity-[0.08] [background-image:linear-gradient(to_right,#fff_1px,transparent_1px),linear-gradient(to_bottom,#fff_1px,transparent_1px)] [background-size:36px_36px] [mask-image:radial-gradient(ellipse_70%_60%_at_40%_45%,black,transparent)]" />
        <div className="relative flex flex-1 flex-col px-12 py-10 xl:px-16">
          <Link href="/login" className="flex w-fit items-center gap-2.5" aria-label="Veriqa home">
            <LogoMark className="size-9" />
            <span className="text-xl font-semibold tracking-tight">Veriqa</span>
          </Link>

          <div className="my-auto max-w-lg py-12">
            <span className="anim-fade-up inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs text-slate-300" style={{ animationDelay: "0ms" }}>
              <span className="size-1.5 rounded-full bg-[#22c55e]" /> AI QA platform for Playwright teams
            </span>
            <h2 className="anim-fade-up mt-5 text-[38px] font-semibold leading-[1.12] tracking-[-0.03em]" style={{ animationDelay: "60ms" }}>
              Ship with <span className="bg-gradient-to-r from-[#60a5fa] via-[#a78bfa] to-[#c4b5fd] bg-clip-text text-transparent">verified</span> quality.
            </h2>
            <p className="anim-fade-up mt-4 text-base leading-7 text-slate-300" style={{ animationDelay: "120ms" }}>
              AI-powered QA from requirement to release — generate tests, run Playwright, and understand every failure.
            </p>
            <ul className="mt-8 space-y-4">
              {[
                { I: Sparkles, t: "Turn requirements into review-ready test cases" },
                { I: ScanSearch, t: "Root-cause analysis that separates evidence from guesses" },
                { I: Plug, t: "Works with Playwright, Jira, Notion and your AI assistant via MCP" },
              ].map((x, i) => (
                <li key={x.t} className="anim-fade-up flex items-center gap-3 text-[15px] text-slate-200" style={{ animationDelay: `${180 + i * 50}ms` }}>
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-b from-white/15 to-white/5 ring-1 ring-white/15"><x.I className="size-4" /></span>
                  {x.t}
                </li>
              ))}
            </ul>

            <div className="anim-fade-up mt-12" style={{ animationDelay: "360ms" }}>
              <BrandDemo />
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-400">
            <CheckCircle2 className="size-3.5 text-[#22c55e]" /> Data stays in your region · SOC 2-ready controls · Read-only integrations
          </div>
        </div>
      </aside>

      {/* Form side */}
      <main id="main" className="flex min-h-full flex-col">
        <div className="flex items-center justify-between px-6 py-5 sm:px-10">
          <Link href="/login" className="lg:invisible" aria-label="Veriqa home"><Logo /></Link>
          <LanguageSwitch />
        </div>
        <div className="flex flex-1 items-center justify-center px-6 pb-10 sm:px-10">
          <div className={cn("w-full", wide ? "max-w-[460px]" : "max-w-[400px]")}>{children}</div>
        </div>
        <footer className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 px-6 pb-6 text-xs text-faint">
          <span>© 2026 Veriqa</span>
          <button onClick={() => toast("Terms of Service", { description: "Legal pages are out of scope for the prototype." })} className="hover:text-foreground">Terms</button>
          <button onClick={() => toast("Privacy Policy", { description: "Legal pages are out of scope for the prototype." })} className="hover:text-foreground">Privacy</button>
          <button onClick={() => toast("Status: all systems operational")} className="hover:text-foreground">Status</button>
        </footer>
      </main>
    </div>
  );
}

function LanguageSwitch() {
  const [lang, setLang] = React.useState<"EN" | "VI">("EN");
  return (
    <div className="flex rounded-md border border-border bg-surface p-0.5 text-xs" role="group" aria-label="Language">
      {(["EN", "VI"] as const).map((l) => (
        <button
          key={l}
          aria-pressed={lang === l}
          onClick={() => { setLang(l); if (l === "VI") toast("Tiếng Việt", { description: "Bản dịch đầy đủ sẽ có ở Phase 2." }); }}
          className={cn("rounded-[5px] px-2.5 py-1 font-medium transition-colors", lang === l ? "bg-elevated text-foreground" : "text-muted-foreground hover:text-foreground")}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

const SIGNUP_STEPS = ["Account", "Verify email", "Workspace"];

/** Progress of the sign-up flow: account → verify email → workspace. `current` is 0-based. */
export function SignupSteps({ current }: { current: number }) {
  return (
    <ol className="mb-6 flex items-center gap-2" aria-label={`Sign-up step ${current + 1} of ${SIGNUP_STEPS.length}`}>
      {SIGNUP_STEPS.map((s, i) => (
        <React.Fragment key={s}>
          <li
            className={cn("flex items-center gap-1.5 text-xs", i === current ? "font-medium text-foreground" : i < current ? "text-muted-foreground" : "text-faint")}
            aria-current={i === current ? "step" : undefined}
          >
            <span className={cn("flex size-5 items-center justify-center rounded-full border text-[10px]", i < current ? "border-pass bg-pass text-white" : i === current ? "border-primary text-primary" : "border-border-strong")}>
              {i < current ? "✓" : i + 1}
            </span>
            {s}
          </li>
          {i < SIGNUP_STEPS.length - 1 && <li aria-hidden className="h-px flex-1 bg-border" />}
        </React.Fragment>
      ))}
    </ol>
  );
}

export function AuthHeader({ title, description, icon }: { title: string; description?: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <div className="mb-7">
      {icon && <div className="mb-5 flex size-12 items-center justify-center rounded-xl border border-border-strong bg-elevated text-primary [&_svg]:size-6">{icon}</div>}
      <h1 className="text-[26px] font-semibold leading-8 tracking-[-0.02em]">{title}</h1>
      {description && <p className="mt-2 text-[15px] leading-6 text-muted-foreground">{description}</p>}
    </div>
  );
}
