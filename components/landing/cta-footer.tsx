"use client";
import * as React from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Logo } from "@/components/shared/logo";
import { cn } from "@/lib/utils";
import type { Locale } from "@/lib/i18n";
import { getLandingCopy } from "./landing-copy";
import { t } from "@/lib/i18n";

export function CtaAndFooter({ locale, signedIn }: { locale: Locale; signedIn: boolean }) {
  const copy = getLandingCopy(locale);
  const social = copy.social;
  const [openFaq, setOpenFaq] = React.useState<number | null>(0);

  return (
    <>
      {/* FAQ */}
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        {/* FAQ Accordion */}
        <div id="faq" className="reveal mx-auto max-w-3xl scroll-mt-20">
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
        <div className="reveal relative mt-20 overflow-hidden rounded-3xl bg-[#1b1a3a] px-6 py-12 text-center text-white shadow-[0_24px_60px_-24px_rgba(27,26,58,0.55)] sm:px-12 sm:py-16">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.07)_1px,transparent_1px)] [background-size:18px_18px]" aria-hidden="true" />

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
                <Link href="/contact">{social.cta.secondary}</Link>
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-border bg-surface/60">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Logo />
            <p className="mt-3 max-w-xs text-[13px] leading-6 text-muted-foreground">{copy.footer.tagline}</p>
            <Button asChild size="sm" className="mt-4">
              <Link href={signedIn ? "/dashboard" : "/register"}>
                {signedIn ? copy.nav.openDashboard : copy.nav.startFree} <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
          {(
            [
              [copy.footer.product, [[copy.footer.features, "/#features"], [copy.footer.pricing, "/#pricing"], [signedIn ? copy.nav.openDashboard : copy.footer.login, signedIn ? "/dashboard" : "/login"]]],
              [copy.footer.resources, [[copy.footer.docs, "/docs"], [copy.footer.status, "/status"], [copy.nav.faq, "/#faq"]]],
              [copy.footer.company, [[copy.footer.contact, "/contact"], [copy.footer.terms, "/terms"], [copy.footer.privacy, "/privacy"]]],
            ] as const
          ).map(([title, links]) => (
            <nav key={title} aria-label={title}>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-faint">{title}</p>
              <ul className="mt-3 grid gap-2.5 text-[13.5px]">
                {links.map(([label, href]) => (
                  <li key={href}>
                    <Link href={href} className="text-muted-foreground transition-colors hover:text-foreground">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="border-t border-border">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-5 text-xs text-muted-foreground sm:px-6">
            <span>{copy.footer.rights}</span>
            <span>{t("Made for QA teams · English & Tiếng Việt")}</span>
          </div>
        </div>
      </footer>
    </>
  );
}
