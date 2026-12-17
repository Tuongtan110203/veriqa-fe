"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { ArrowUp, ArrowUpRight, Check, Copy, Moon, Printer, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/shared/logo";
import { LEGAL, PUBLIC_LINKS } from "@/lib/legal";
import { usePreferences, t } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { cn } from "@/lib/utils";

export type TocItem = { id: string; label: string };

/** html/body don't scroll in this app (the shell's <main> does), so public pages are their own scroll container. */
const ScrollRoot = React.createContext<React.RefObject<HTMLDivElement | null> | null>(null);

/**
 * Shared layout for public trust & observability pages (/terms, /privacy, /status).
 * Supports EN/VI switching, light/dark theme toggle, reading progress, sticky TOC scroll-spy, and back-to-top.
 */
export function PublicPage({
  eyebrow,
  title,
  description,
  meta,
  actions,
  toc,
  children,
}: {
  eyebrow: string;
  title: string;
  description?: React.ReactNode;
  meta?: React.ReactNode;
  actions?: React.ReactNode;
  toc?: TocItem[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { status } = useSession();
  const { locale, setLocale } = usePreferences();
  const { resolvedTheme, setTheme } = useTheme();
  const signedIn = status === "authenticated";
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const [progress, setProgress] = React.useState(0);
  const [showTop, setShowTop] = React.useState(false);
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  React.useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const max = el.scrollHeight - el.clientHeight;
        setProgress(max > 0 ? Math.min(1, el.scrollTop / max) : 0);
        setShowTop(el.scrollTop > 360);
      });
    };
    onScroll();
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      el.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const isVi = locale === "vi";

  return (
    <ScrollRoot.Provider value={scrollRef}>
      <div ref={scrollRef} className="h-full overflow-y-auto overflow-x-hidden scroll-smooth bg-background text-foreground">
        {/* Top bar */}
        <header className="sticky top-0 z-30 border-b border-border/75 bg-background/85 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4 sm:gap-3 sm:px-6">
            <Link href="/" aria-label={t("Veriqa home")} className="shrink-0">
              <span className="sm:hidden"><Logo collapsed /></span>
              <span className="hidden sm:block"><Logo /></span>
            </Link>
            <span className="hidden h-5 w-px bg-border sm:block" aria-hidden="true" />
            <nav className="flex min-w-0 items-center gap-1 text-xs sm:text-sm" aria-label={t("Trust and status")}>
              {PUBLIC_LINKS.map((l) => {
                const on = pathname === l.href;
                return (
                  <Link
                    key={l.href}
                    href={l.href}
                    aria-current={on ? "page" : undefined}
                    className={cn(
                      "rounded-full px-2.5 py-1.5 font-medium transition sm:px-3.5",
                      on
                        ? "bg-primary-soft text-primary ring-1 ring-primary/25"
                        : "text-muted-foreground hover:bg-hover hover:text-foreground",
                    )}
                  >
                    {isVi ? l.labelVi : l.label}
                  </Link>
                );
              })}
            </nav>

            <div className="ml-auto flex shrink-0 items-center gap-2">
              <div className="hidden rounded-lg bg-elevated p-0.5 text-xs sm:flex" role="group" aria-label={t("Language")}>
                {(["vi", "en"] as const).map((l) => (
                  <button
                    key={l}
                    type="button"
                    aria-pressed={locale === l}
                    onClick={() => setLocale(l)}
                    className={cn(
                      "min-h-8 rounded-md px-2 font-medium transition-colors",
                      locale === l ? "bg-surface text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {l.toUpperCase()}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
                aria-label={isVi ? "Đổi giao diện Sáng/Tối" : "Toggle color theme"}
                className="inline-flex size-9 items-center justify-center rounded-lg border border-border bg-surface text-muted-foreground transition-colors hover:bg-hover hover:text-foreground"
              >
                {mounted && resolvedTheme === "dark" ? (
                  <Sun className="size-4" aria-hidden="true" />
                ) : (
                  <Moon className="size-4" aria-hidden="true" />
                )}
              </button>

              {status === "loading" ? null : signedIn ? (
                <Button asChild size="sm" variant="secondary">
                  <Link href="/dashboard">
                    <span className="hidden sm:inline">{isVi ? "Mở Veriqa" : "Open Veriqa"}</span>
                    <span className="sm:hidden">App</span>
                    <ArrowUpRight className="size-4" aria-hidden="true" />
                  </Link>
                </Button>
              ) : (
                <Button asChild size="sm">
                  <Link href="/login">{isVi ? "Đăng nhập" : "Sign in"}</Link>
                </Button>
              )}
            </div>
          </div>

          {/* Reading / scroll progress bar */}
          <div className="h-[2px] w-full bg-transparent" aria-hidden="true">
            <div
              className="h-full origin-left bg-gradient-to-r from-primary via-ai to-primary transition-transform duration-75"
              style={{ transform: `scaleX(${progress})` }}
            />
          </div>
        </header>

        {/* Hero */}
        <section className="relative overflow-hidden border-b border-border">
          <div className="bg-grid pointer-events-none absolute inset-0 opacity-45 [mask-image:linear-gradient(to_bottom,black,transparent)]" aria-hidden="true" />
          <div className="hero-glow pointer-events-none absolute -left-20 -top-24 h-[420px] w-[900px]" aria-hidden="true" />
          <div className="relative mx-auto max-w-6xl px-4 pb-12 pt-12 sm:px-6 sm:pt-16">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-3xl">
                <div className="anim-fade-up mb-3 inline-flex items-center gap-2 rounded-full border border-border-strong bg-surface/85 px-3 py-1 text-xs font-medium text-muted-foreground shadow-[var(--shadow-card)]">
                  <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
                  {eyebrow}
                </div>
                <h1 className="anim-fade-up text-balance text-[32px] font-bold leading-[1.15] tracking-[-0.025em] sm:text-[42px]" style={{ animationDelay: "40ms" }}>
                  {title}
                </h1>
                {description && (
                  <p className="anim-fade-up mt-3.5 max-w-2xl text-[15.5px] leading-7 text-muted-foreground" style={{ animationDelay: "80ms" }}>
                    {description}
                  </p>
                )}
                {meta && (
                  <div className="anim-fade-up mt-5 flex flex-wrap items-center gap-2.5 text-xs text-muted-foreground" style={{ animationDelay: "120ms" }}>
                    {meta}
                  </div>
                )}
              </div>

              {actions && (
                <div className="anim-fade-up flex shrink-0 flex-wrap items-center gap-2" style={{ animationDelay: "140ms" }}>
                  {actions}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Body */}
        <main id="main" tabIndex={-1} className="mx-auto max-w-6xl px-4 py-10 focus:outline-none sm:px-6 sm:py-12">
          {toc ? (
            <div className="grid gap-10 lg:grid-cols-[248px_minmax(0,1fr)] lg:gap-12">
              <Toc items={toc} isVi={isVi} />
              <div className="min-w-0 max-w-[760px]">{children}</div>
            </div>
          ) : (
            children
          )}
        </main>

        {/* Back to top */}
        {showTop && (
          <button
            type="button"
            onClick={() => scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" })}
            aria-label={isVi ? "Lên đầu trang" : "Back to top"}
            className="anim-pop-in fixed bottom-6 right-6 z-20 inline-flex size-11 items-center justify-center rounded-full border border-border-strong bg-surface text-foreground shadow-[var(--shadow-pop)] transition-transform hover:-translate-y-0.5 hover:bg-hover"
          >
            <ArrowUp className="size-4" aria-hidden="true" />
          </button>
        )}

        {/* Footer */}
        <footer className="border-t border-border bg-surface/50">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-[1fr_auto] sm:px-6">
            <div>
              <Link href="/" aria-label={t("Veriqa home")} className="inline-block">
                <Logo />
              </Link>
              <p className="mt-3 max-w-sm text-sm text-muted-foreground">
                {isVi
                  ? "Nền tảng QA Engineering tích hợp AI cho đội ngũ Playwright: quản lý test case, yêu cầu và kết quả CI tại một nơi."
                  : "AI-assisted quality engineering for Playwright teams: test cases, requirements and CI results in one calm workspace."}
              </p>
            </div>
            <div className="text-sm">
              <div className="mb-3 text-xs font-semibold text-faint">
                {isVi ? "Tin cậy & Pháp lý" : "Trust & legal"}
              </div>
              <ul className="grid gap-2">
                {PUBLIC_LINKS.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="text-muted-foreground transition hover:text-foreground">
                      {isVi ? l.titleVi : l.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="border-t border-border">
            <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-2 px-4 py-4 text-xs text-faint sm:px-6">
              <span>© 2026 {LEGAL.entity}. {isVi ? "Mọi quyền được bảo lưu." : "All rights reserved."}</span>
              <span>{isVi ? "Xây dựng cho đội ngũ QA tại Việt Nam và quốc tế." : "Made for QA teams in Vietnam and beyond."}</span>
            </div>
          </div>
        </footer>
      </div>
    </ScrollRoot.Provider>
  );
}

/** Print + Copy link utilities for legal documents. */
export function DocumentActions({ locale }: { locale: "en" | "vi" }) {
  const [copied, setCopied] = React.useState(false);
  const isVi = locale === "vi";

  const copyUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <>
      <Button type="button" variant="secondary" size="sm" onClick={() => void copyUrl()}>
        {copied ? <Check className="size-3.5 text-pass" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
        {copied ? (isVi ? "Đã chép link" : "Link copied") : isVi ? "Sao chép link" : "Copy link"}
      </Button>
      <Button type="button" variant="secondary" size="sm" onClick={() => window.print()}>
        <Printer className="size-3.5" aria-hidden="true" />
        {isVi ? "In / PDF" : "Print / PDF"}
      </Button>
    </>
  );
}

/** Sticky "On this page" with scroll-spy & reading progress counter. */
function Toc({ items, isVi }: { items: TocItem[]; isVi: boolean }) {
  const root = React.useContext(ScrollRoot);
  const [active, setActive] = React.useState(items[0]?.id);

  React.useEffect(() => {
    const container = root?.current;
    if (!container) return;
    const onScroll = () => {
      const line = container.getBoundingClientRect().top + container.clientHeight * 0.3;
      let current = items[0]?.id;
      for (const it of items) {
        const el = document.getElementById(it.id);
        if (el && el.getBoundingClientRect().top <= line) current = it.id;
      }
      if (container.scrollTop + container.clientHeight >= container.scrollHeight - 4) current = items.at(-1)?.id ?? current;
      setActive(current);
    };
    onScroll();
    container.addEventListener("scroll", onScroll, { passive: true });
    return () => container.removeEventListener("scroll", onScroll);
  }, [root, items]);

  const activeIdx = Math.max(0, items.findIndex((i) => i.id === active));

  return (
    <aside className="lg:sticky lg:top-24 lg:self-start">
      <nav aria-label={t("On this page")} className="rounded-2xl border border-border bg-surface p-4 shadow-[var(--shadow-card)] lg:bg-surface/80">
        <div className="mb-3 flex items-center justify-between text-xs font-semibold text-faint">
          <span>{isVi ? "Mục lục trang" : "On this page"}</span>
          <span className="tabular font-mono text-2xs text-primary">
            {activeIdx + 1}/{items.length}
          </span>
        </div>
        <ol className="grid gap-0.5 border-l border-border text-[13px]">
          {items.map((it, n) => {
            const on = active === it.id;
            return (
              <li key={it.id}>
                <a
                  href={`#${it.id}`}
                  aria-current={on ? "true" : undefined}
                  className={cn(
                    "-ml-px flex items-baseline gap-2 border-l-2 py-1.5 pl-3 transition",
                    on
                      ? "border-primary font-semibold text-foreground"
                      : "border-transparent text-muted-foreground hover:border-border-strong hover:text-foreground",
                  )}
                >
                  <span className="tabular w-4 shrink-0 font-mono text-2xs text-faint">{n + 1}</span>
                  <span className="truncate">{it.label}</span>
                </a>
              </li>
            );
          })}
        </ol>
      </nav>
    </aside>
  );
}

/** A numbered document section with subtle anchor copy button. */
export function Section({ id, n, title, children }: { id: string; n: number; title: string; children: React.ReactNode }) {
  const [copied, setCopied] = React.useState(false);

  const copyAnchor = async () => {
    try {
      const url = new URL(window.location.href);
      url.hash = id;
      await navigator.clipboard.writeText(url.toString());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      /* ignore */
    }
  };

  return (
    <section id={id} className="mt-10 scroll-mt-24 border-t border-border pt-9 first-of-type:mt-0 first-of-type:border-t-0 first-of-type:pt-0">
      <div className="group flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-3 text-[20px] font-semibold tracking-[-0.015em] text-foreground">
          <span className="tabular flex size-7 shrink-0 items-center justify-center rounded-lg border border-border-strong bg-elevated font-mono text-xs font-semibold text-primary">
            {n}
          </span>
          <span>{title}</span>
        </h2>
        <button
          type="button"
          onClick={() => void copyAnchor()}
          aria-label={t("Copy link to section {0}", { 0: title })}
          className="reveal-on-hover inline-flex h-7 items-center gap-1 rounded-md border border-border bg-surface px-2 text-2xs text-muted-foreground hover:bg-hover hover:text-foreground"
        >
          {copied ? <Check className="size-3 text-pass" aria-hidden="true" /> : <Copy className="size-3" aria-hidden="true" />}
          <span>{copied ? "Copied" : `#${id}`}</span>
        </button>
      </div>
      <div className="mt-2">{children}</div>
    </section>
  );
}

/** "The short version" call-out at the top of a document. */
export function KeyPoints({ title = "The short version", points }: { title?: string; points: React.ReactNode[] }) {
  return (
    <div className="mb-10 rounded-2xl border border-primary/25 bg-primary/[0.05] p-5 sm:p-6">
      <div className="text-sm font-semibold text-foreground">{title}</div>
      <ul className="mt-3.5 grid gap-3 text-[14.5px] leading-6 text-muted-foreground sm:grid-cols-2">
        {points.map((p, i) => (
          <li key={i} className="flex gap-2.5 rounded-xl border border-border/70 bg-surface/80 p-3">
            <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
              <Check className="size-3" aria-hidden="true" />
            </span>
            <span>{p}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Highlighted tech-lead callout block for important engineering/security context. */
export function InfoCallout({
  title,
  children,
  tone = "primary",
}: {
  title: string;
  children: React.ReactNode;
  tone?: "primary" | "ai" | "pass";
}) {
  const styles =
    tone === "ai"
      ? "border-ai-border bg-ai-soft"
      : tone === "pass"
        ? "border-pass/30 bg-pass/[0.06]"
        : "border-primary/25 bg-primary/[0.05]";
  return (
    <div className={cn("mt-4 rounded-xl border p-4 text-sm leading-6 text-foreground", styles)}>
      <div className="font-semibold">{title}</div>
      <div className="mt-1 text-muted-foreground">{children}</div>
    </div>
  );
}

/** Responsive structured table for RBAC, data inventory, retention, and sub-processors. */
export function LegalTable({ headers, rows }: { headers: string[]; rows: React.ReactNode[][] }) {
  return (
    <div className="mt-4 overflow-x-auto rounded-xl border border-border bg-surface">
      <table className="w-full min-w-[520px] border-collapse text-left text-[13.5px] leading-5">
        <thead>
          <tr className="border-b border-border bg-elevated/70">
            {headers.map((h) => (
              <th key={h} className="px-4 py-2.5 font-semibold text-foreground">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((row, rIdx) => (
            <tr key={rIdx} className="transition-colors hover:bg-hover/40">
              {row.map((cell, cIdx) => (
                <td key={cIdx} className={cn("px-4 py-3 align-top", cIdx === 0 ? "font-medium text-foreground" : "text-muted-foreground")}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Long-form text styles for the legal documents. */
export function Prose({ children }: { children: React.ReactNode }) {
  return (
    <article
      className={cn(
        "text-[15.5px] leading-[1.75] text-muted-foreground",
        "[&_h3]:mt-6 [&_h3]:text-[15px] [&_h3]:font-semibold [&_h3]:text-foreground",
        "[&_p]:mt-3.5 [&_ul]:mt-3.5 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5 [&_li]:marker:text-faint",
        "[&_a]:font-medium [&_a]:text-primary [&_a]:underline-offset-4 hover:[&_a]:underline [&_strong]:font-medium [&_strong]:text-foreground",
        "[&_code]:rounded [&_code]:bg-elevated [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[13px] [&_code]:text-foreground",
      )}
    >
      {children}
    </article>
  );
}
