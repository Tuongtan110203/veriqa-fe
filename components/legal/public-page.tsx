"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/shared/logo";
import { LEGAL, PUBLIC_LINKS } from "@/lib/legal";
import { useSession } from "@/lib/session";
import { cn } from "@/lib/utils";

/** Layout for public pages (Terms, Privacy, Status): readable without signing in. */
export function PublicPage({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { status } = useSession();
  const signedIn = status === "authenticated";

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="sticky top-0 z-10 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-4 px-4 sm:px-6">
          <Link href={signedIn ? "/dashboard" : "/login"} aria-label="Veriqa home"><Logo /></Link>
          <nav className="ml-2 flex items-center gap-1 text-sm" aria-label="Legal and status">
            {PUBLIC_LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                aria-current={pathname === l.href ? "page" : undefined}
                className={cn("rounded-md px-2 py-1 transition", pathname === l.href ? "bg-hover text-foreground" : "text-muted-foreground hover:text-foreground")}
              >
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto">
            {status === "loading" ? null : signedIn ? (
              <Button asChild size="sm" variant="secondary"><Link href="/dashboard">Open Veriqa</Link></Button>
            ) : (
              <Button asChild size="sm"><Link href="/login">Sign in</Link></Button>
            )}
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">{children}</main>
      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-5 text-xs text-faint sm:px-6">
          <span>© 2026 {LEGAL.entity}</span>
          {PUBLIC_LINKS.map((l) => <Link key={l.href} href={l.href} className="hover:text-foreground">{l.label}</Link>)}
          <a href={`mailto:${LEGAL.contactEmail}`} className="hover:text-foreground">Contact</a>
        </div>
      </footer>
    </div>
  );
}

/** Long-form text styles for the legal documents. */
export function Prose({ children }: { children: React.ReactNode }) {
  return (
    <article
      className={cn(
        "text-[15px] leading-7 text-muted-foreground",
        "[&_h1]:text-[30px] [&_h1]:font-semibold [&_h1]:leading-9 [&_h1]:tracking-[-0.02em] [&_h1]:text-foreground",
        "[&_h2]:mt-10 [&_h2]:scroll-mt-20 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-foreground",
        "[&_h3]:mt-5 [&_h3]:font-medium [&_h3]:text-foreground",
        "[&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5",
        "[&_a]:font-medium [&_a]:text-primary hover:[&_a]:underline [&_strong]:font-medium [&_strong]:text-foreground",
      )}
    >
      {children}
    </article>
  );
}

/** "On this page" list of the h2 anchors. */
export function Toc({ items }: { items: { id: string; label: string }[] }) {
  return (
    <nav aria-label="On this page" className="mt-6 rounded-lg border border-border bg-surface p-4 text-sm">
      <div className="mb-2 text-2xs font-medium uppercase tracking-wide text-faint">On this page</div>
      <ol className="grid gap-1 sm:grid-cols-2">
        {items.map((i, n) => (
          <li key={i.id}>
            <a href={`#${i.id}`} className="text-muted-foreground transition hover:text-foreground">{n + 1}. {i.label}</a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
