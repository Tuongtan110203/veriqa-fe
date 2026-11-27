"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/shared/logo";
import { LEGAL, PUBLIC_LINKS } from "@/lib/legal";
import { useSession } from "@/lib/session";
import { cn } from "@/lib/utils";

export type TocItem = { id: string; label: string };

/** html/body don't scroll in this app (the shell's <main> does), so public pages are their own scroll container. */
const ScrollRoot = React.createContext<React.RefObject<HTMLDivElement | null> | null>(null);

/**
 * Layout for public pages (Terms, Privacy, Status) — readable signed out.
 * With `toc`, the body is two columns: a sticky table of contents that follows the reader, and the document.
 */
export function PublicPage({
  eyebrow,
  title,
  description,
  meta,
  toc,
  children,
}: {
  eyebrow: string;
  title: string;
  description?: React.ReactNode;
  meta?: React.ReactNode;
  toc?: TocItem[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { status } = useSession();
  const signedIn = status === "authenticated";
  const scrollRef = React.useRef<HTMLDivElement>(null);

  return (
    <ScrollRoot.Provider value={scrollRef}>
      <div ref={scrollRef} className="h-dvh overflow-y-auto scroll-smooth bg-background">
        {/* Top bar */}
        <header className="sticky top-0 z-20 border-b border-border/70 bg-background/80 backdrop-blur-md">
          <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-4 sm:gap-3 sm:px-6">
            {/* Narrow screens: mark only, so the nav and the sign-in button fit. */}
            <Link href={signedIn ? "/dashboard" : "/login"} aria-label="Veriqa home" className="shrink-0">
              <span className="sm:hidden"><Logo collapsed /></span>
              <span className="hidden sm:block"><Logo /></span>
            </Link>
            <span className="hidden h-5 w-px bg-border sm:block" aria-hidden />
            <nav className="flex min-w-0 items-center gap-0.5 text-[13px] sm:text-sm" aria-label="Legal and status">
              {PUBLIC_LINKS.map((l) => {
                const on = pathname === l.href;
                return (
                  <Link
                    key={l.href}
                    href={l.href}
                    aria-current={on ? "page" : undefined}
                    className={cn("rounded-full px-2.5 py-1 transition sm:px-3", on ? "bg-elevated font-medium text-foreground ring-1 ring-border-strong" : "text-muted-foreground hover:text-foreground")}
                  >
                    {l.label}
                  </Link>
                );
              })}
            </nav>
            <div className="ml-auto shrink-0">
              {status === "loading" ? null : signedIn ? (
                <Button asChild size="sm" variant="secondary"><Link href="/dashboard">Open Veriqa <ArrowUpRight /></Link></Button>
              ) : (
                <Button asChild size="sm"><Link href="/login">Sign in</Link></Button>
              )}
            </div>
          </div>
        </header>

        {/* Hero */}
        <section className="relative overflow-hidden border-b border-border">
          <div className="bg-grid pointer-events-none absolute inset-0 opacity-40 [mask-image:linear-gradient(to_bottom,black,transparent)]" aria-hidden />
          <div className="hero-glow pointer-events-none absolute -left-20 -top-24 h-[420px] w-[900px]" aria-hidden />
          <div className="relative mx-auto max-w-6xl px-4 pb-12 pt-14 sm:px-6 sm:pt-16">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-border-strong bg-surface/70 px-3 py-1 text-xs font-medium text-muted-foreground">
              <span className="size-1.5 rounded-full bg-primary" /> {eyebrow}
            </div>
            <h1 className="max-w-3xl text-[34px] font-semibold leading-[1.15] tracking-[-0.025em] sm:text-[44px]">{title}</h1>
            {description && <p className="mt-4 max-w-2xl text-[16px] leading-7 text-muted-foreground">{description}</p>}
            {meta && <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-faint">{meta}</div>}
          </div>
        </section>

        {/* Body */}
        <main id="main" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          {toc ? (
            <div className="grid gap-10 lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-14">
              <Toc items={toc} />
              <div className="min-w-0 max-w-[740px]">{children}</div>
            </div>
          ) : (
            children
          )}
        </main>

        {/* Footer */}
        <footer className="border-t border-border bg-surface/40">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-[1fr_auto] sm:px-6">
            <div>
              <Logo />
              <p className="mt-3 max-w-sm text-sm text-muted-foreground">AI-assisted quality engineering for Playwright teams: test cases, requirements and results in one place.</p>
            </div>
            <div className="text-sm">
              <div className="mb-3 text-2xs font-semibold uppercase tracking-wider text-faint">Trust & legal</div>
              <ul className="grid gap-2">
                {PUBLIC_LINKS.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="text-muted-foreground transition hover:text-foreground">{l.title}</Link>
                  </li>
                ))}
                <li>
                  <a href={`mailto:${LEGAL.contactEmail}`} className="text-muted-foreground transition hover:text-foreground">Contact us</a>
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t border-border">
            <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-2 px-4 py-4 text-xs text-faint sm:px-6">
              <span>© 2026 {LEGAL.entity}. All rights reserved.</span>
              <span>Made for QA teams in Vietnam and beyond.</span>
            </div>
          </div>
        </footer>
      </div>
    </ScrollRoot.Provider>
  );
}

/** Sticky "On this page" with the section being read highlighted (scroll-spy on the page's scroll container). */
function Toc({ items }: { items: TocItem[] }) {
  const root = React.useContext(ScrollRoot);
  const [active, setActive] = React.useState(items[0]?.id);

  React.useEffect(() => {
    const container = root?.current;
    if (!container) return;
    const onScroll = () => {
      // The last heading that has passed 30% of the viewport is the one being read.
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

  return (
    <aside className="lg:sticky lg:top-24 lg:self-start">
      <nav aria-label="On this page" className="rounded-xl border border-border bg-surface/60 p-4 lg:border-0 lg:bg-transparent lg:p-0">
        <div className="mb-3 text-2xs font-semibold uppercase tracking-wider text-faint">On this page</div>
        <ol className="grid gap-0.5 border-l border-border text-[13px]">
          {items.map((it, n) => {
            const on = active === it.id;
            return (
              <li key={it.id}>
                <a
                  href={`#${it.id}`}
                  aria-current={on ? "true" : undefined}
                  className={cn(
                    "-ml-px flex gap-2 border-l py-1.5 pl-3 transition",
                    on ? "border-primary font-medium text-foreground" : "border-transparent text-muted-foreground hover:border-border-strong hover:text-foreground",
                  )}
                >
                  <span className="tabular w-4 shrink-0 text-faint">{n + 1}</span>
                  {it.label}
                </a>
              </li>
            );
          })}
        </ol>
      </nav>
    </aside>
  );
}

/** A numbered document section. */
export function Section({ id, n, title, children }: { id: string; n: number; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="mt-9 scroll-mt-24 border-t border-border pt-9 first-of-type:mt-0 first-of-type:border-t-0 first-of-type:pt-0">
      <h2 className="flex items-baseline gap-3 text-[20px] font-semibold tracking-[-0.01em] text-foreground">
        <span className="tabular flex size-7 shrink-0 translate-y-[3px] items-center justify-center rounded-md border border-border-strong bg-elevated text-xs font-medium text-muted-foreground">{n}</span>
        {title}
      </h2>
      <div className="mt-1">{children}</div>
    </section>
  );
}

/** "The short version" call-out at the top of a document. */
export function KeyPoints({ title = "The short version", points }: { title?: string; points: React.ReactNode[] }) {
  return (
    <div className="mb-10 rounded-xl border border-primary/25 bg-primary/[0.06] p-5">
      <div className="text-sm font-semibold text-foreground">{title}</div>
      <ul className="mt-3 grid gap-2.5 text-[14.5px] leading-6 text-muted-foreground">
        {points.map((p, i) => (
          <li key={i} className="flex gap-2.5">
            <span className="mt-1 flex size-4 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary"><Check className="size-3" /></span>
            <span>{p}</span>
          </li>
        ))}
      </ul>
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