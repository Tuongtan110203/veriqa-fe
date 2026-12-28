"use client";
import * as React from "react";
import Link from "next/link";
import { BrandPanel } from "./brand-panel";
import { Logo } from "@/components/shared/logo";
import { PUBLIC_LINKS } from "@/lib/legal";
import { cn } from "@/lib/utils";
import { getLocale, t, usePreferences } from "@/lib/i18n";

/** Split-screen layout for all auth pages: form (left) + brand panel (right). */
export function AuthShell({ children, wide }: { children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="grid h-dvh overflow-y-auto bg-background lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      {/* Form side */}
      <main id="main" className="flex min-h-full flex-col">
        <div className="flex items-center justify-between px-6 py-5 sm:px-10">
          <Link href="/login" aria-label={t("Veriqa home")}><Logo /></Link>
          <LanguageSwitch />
        </div>
        <div className="flex flex-1 items-center justify-center px-6 pb-10 sm:px-10">
          <div className={cn("w-full", wide ? "max-w-[28.75rem]" : "max-w-[25rem]")}>{children}</div>
        </div>
        <footer className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 px-6 pb-6 text-xs text-faint">
          <span>© 2026 Veriqa</span>
          {/* New tab: these sit under sign-up / sign-in forms whose input would be lost by navigating away. */}
          {PUBLIC_LINKS.map((l) => (
            <Link key={l.href} href={l.href} target="_blank" rel="noopener" className="hover:text-foreground">{getLocale() === "vi" ? l.labelVi : l.label}</Link>
          ))}
        </footer>
      </main>

      <BrandPanel />
    </div>
  );
}

export function LanguageSwitch() {
  const { locale, setLocale } = usePreferences();
  return (
    <div className="flex rounded-lg bg-elevated p-1 text-xs" role="group" aria-label={t("Language")}>
      {(["en", "vi"] as const).map((l) => (
        <button
          key={l}
          aria-pressed={locale === l}
          onClick={() => setLocale(l)}
          className={cn("rounded-md px-2.5 py-1 font-medium transition-colors", locale === l ? "bg-surface text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}
        >
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

const SIGNUP_STEPS = ["Account", "Verify email", "Workspace", "Invite"];

/** Progress of the sign-up flow: account → verify email → workspace → invite. `current` is 0-based. */
export function SignupSteps({ current }: { current: number }) {
  return (
    <ol className="mb-6 flex items-center gap-2" aria-label={t("Sign-up step {n} of {total}", { n: current + 1, total: SIGNUP_STEPS.length })}>
      {SIGNUP_STEPS.map((s, i) => (
        <React.Fragment key={s}>
          <li
            className={cn("flex shrink-0 items-center gap-1.5 whitespace-nowrap text-xs", i === current ? "font-medium text-foreground" : i < current ? "text-muted-foreground" : "text-faint")}
            aria-current={i === current ? "step" : undefined}
          >
            <span className={cn("flex size-5 shrink-0 items-center justify-center rounded-full border text-2xs", i < current ? "border-pass bg-pass text-white" : i === current ? "border-primary text-primary" : "border-border-strong")}>
              {i < current ? "✓" : i + 1}
            </span>
            <span className={cn(i !== current && "max-sm:sr-only")}>{t(s)}</span>
          </li>
          {i < SIGNUP_STEPS.length - 1 && <li aria-hidden className="h-px min-w-2 flex-1 bg-border" />}
        </React.Fragment>
      ))}
    </ol>
  );
}

export function AuthHeader({ title, description, icon }: { title: string; description?: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <div className="mb-7">
      {icon && <div className="mb-5 flex size-12 items-center justify-center rounded-2xl bg-primary-soft text-primary dark:text-ring [&_svg]:size-6">{icon}</div>}
      <h1 className="text-[1.75rem] font-bold leading-9 tracking-[-0.02em]">{title}</h1>
      {description && <p className="mt-2 text-[0.9375rem] leading-6 text-muted-foreground">{description}</p>}
    </div>
  );
}
