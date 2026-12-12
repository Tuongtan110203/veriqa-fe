"use client";
import * as React from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, CheckCircle2, Quote, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Logo } from "@/components/shared/logo";
import { cn } from "@/lib/utils";
import type { Locale } from "@/lib/i18n";
import { getLandingCopy } from "./landing-copy";

export function CtaAndFooter({ locale, signedIn }: { locale: Locale; signedIn: boolean }) {
  const copy = getLandingCopy(locale);
  const social = copy.social;
  const [openFaq, setOpenFaq] = React.useState<number | null>(0);

  return (
    <>
      {/* Testimonials + FAQ */}
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <Badge variant="pass" className="px-3 py-1">
            <CheckCircle2 className="size-3.5" aria-hidden="true" />
            {social.eyebrow}
          </Badge>
          <h2 className="mt-4 text-balance text-2xl font-bold tracking-[-0.025em] text-foreground sm:text-[34px] sm:leading-[1.18]">
            {social.title}
          </h2>
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {social.testimonials.map((item, idx) => (
            <figure
              key={item.name}
              className="anim-fade-up flex flex-col justify-between rounded-2xl border border-border bg-surface p-6 transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-[var(--shadow-pop)]"
              style={{ animationDelay: `${idx * 60}ms` }}
            >
              <div>
                <Quote className="size-5 text-primary/60" aria-hidden="true" />
                <blockquote className="mt-3 text-sm leading-6 text-foreground">
                  {item.quote}
                </blockquote>
              </div>
              <figcaption className="mt-6 flex items-center gap-3 border-t border-border pt-4">
                <span
                  className="inline-flex size-10 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white"
                  style={{ backgroundColor: item.color }}
                  aria-hidden="true"
                >
                  {item.initials}
                </span>
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-foreground">{item.name}</div>
                  <div className="truncate text-xs text-muted-foreground">{item.role}</div>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>

        {/* FAQ Accordion */}
        <div id="faq" className="mx-auto mt-20 max-w-3xl scroll-mt-20">
          <h3 className="text-center text-xl font-bold tracking-[-0.02em] text-foreground sm:text-2xl">
            {social.faqTitle}
          </h3>
          <div className="mt-6 divide-y divide-border rounded-2xl border border-border bg-surface">
            {social.faqs.map((faq, idx) => {
              const open = openFaq === idx;
              const panelId = `faq-panel-${idx}`;
              const btnId = `faq-btn-${idx}`;
              return (
                <div key={faq.q}>
                  <button
                    id={btnId}
                    type="button"
                    aria-expanded={open}
                    aria-controls={panelId}
                    onClick={() => setOpenFaq(open ? null : idx)}
                    className="flex min-h-14 w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-foreground transition-colors hover:bg-hover/60 sm:text-base"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={cn(
                        "size-4 shrink-0 text-muted-foreground transition-transform duration-200",
                        open && "rotate-180 text-primary",
                      )}
                      aria-hidden="true"
                    />
                  </button>
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={btnId}
                    hidden={!open}
                    className={cn("px-5 pb-5 text-sm leading-6 text-muted-foreground", open && "anim-fade-up")}
                    style={{ animationDuration: "240ms" }}
                  >
                    {faq.a}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Final Conversion CTA */}
        <div className="relative mt-20 overflow-hidden rounded-3xl bg-gradient-to-br from-[#2b2870] via-[#312b7e] to-[#43308d] px-6 py-12 text-center text-white shadow-[0_24px_60px_-24px_rgba(43,40,112,0.5)] sm:px-12 sm:py-16">
          <div className="anim-drift-a pointer-events-none absolute -left-24 -top-24 size-80 rounded-full bg-[radial-gradient(circle,rgba(129,140,248,0.35),transparent_65%)] blur-2xl" aria-hidden="true" />
          <div className="anim-drift-b pointer-events-none absolute -bottom-28 -right-24 size-80 rounded-full bg-[radial-gradient(circle,rgba(167,139,250,0.3),transparent_65%)] blur-2xl" aria-hidden="true" />

          <div className="relative mx-auto max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-indigo-100">
              <Sparkles className="size-3.5" aria-hidden="true" />
              {social.cta.badge}
            </span>
            <h2 className="mt-4 text-balance text-2xl font-bold tracking-[-0.025em] sm:text-4xl">
              {social.cta.title}
            </h2>
            <p className="mt-3 text-sm leading-6 text-indigo-100/85 sm:text-base">{social.cta.desc}</p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Button asChild size="lg" className="bg-white text-[#2b2870] hover:bg-indigo-50">
                <Link href={signedIn ? "/dashboard" : "/register"}>
                  {signedIn ? social.cta.primaryAuthed : social.cta.primary}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-white/25 bg-white/10 text-white hover:bg-white/20"
              >
                <Link href="/status">{social.cta.secondary}</Link>
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-border bg-surface/60">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-8 text-xs text-muted-foreground sm:flex-row sm:items-center sm:px-6">
          <div className="flex flex-wrap items-center gap-4">
            <Logo />
            <span>{copy.footer.rights}</span>
          </div>
          <nav className="flex flex-wrap items-center gap-5" aria-label="Footer links">
            <Link href="/terms" className="hover:text-foreground">
              {copy.footer.terms}
            </Link>
            <Link href="/privacy" className="hover:text-foreground">
              {copy.footer.privacy}
            </Link>
            <Link href="/status" className="hover:text-foreground">
              {copy.footer.status}
            </Link>
            <Link href="/contact" className="hover:text-foreground">
              {copy.footer.contact}
            </Link>
            <Link href={signedIn ? "/dashboard" : "/login"} className="font-medium text-primary hover:underline">
              {signedIn ? copy.nav.openDashboard : copy.footer.login}
            </Link>
          </nav>
        </div>
      </footer>
    </>
  );
}
