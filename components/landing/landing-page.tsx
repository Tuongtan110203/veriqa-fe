"use client";
import * as React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useTheme } from "next-themes";
import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  CheckCircle2,
  Menu,
  Moon,
  Sparkles,
  Sun,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/shared/logo";
import { usePreferences, t } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { cn } from "@/lib/utils";
import { getLandingCopy } from "./landing-copy";
import { HeroLiveStage } from "./hero-live-stage";
import { Integrations, Pricing, Trust } from "./landing-sections";
import { LazySection } from "./lazy-section";
import { SocialProofFaqSkeleton } from "./skeletons";
import { AiAgents, Compare, FeatureCatalog, FeaturePillars } from "./landing-features";
import { HowItWorks } from "./landing-flow";

const LazyCtaAndFooter = dynamic(
  () => import("./cta-footer").then((m) => m.CtaAndFooter),
  { loading: () => <SocialProofFaqSkeleton /> },
);

export function LandingPage() {
  const { locale, setLocale } = usePreferences();
  const { status } = useSession();
  const { resolvedTheme, setTheme } = useTheme();
  const signedIn = status === "authenticated";
  const copy = getLandingCopy(locale);
  // the hero title, word by word (accent words in the brand colour)
  const titleWords = [
    ...copy.hero.titleStart.split(" ").map((w) => ({ w, accent: false })),
    ...copy.hero.titleAccent.split(" ").map((w) => ({ w, accent: true })),
    ...copy.hero.titleEnd.split(" ").map((w) => ({ w, accent: false })),
  ].filter((x) => x.w);


  const scrollRef = React.useRef<HTMLDivElement>(null);
  const [scrollProgress, setScrollProgress] = React.useState(0);
  const [showTop, setShowTop] = React.useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [mounted, setMounted] = React.useState(false);
  const [eagerSections, setEagerSections] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
    if (["#faq", "#features", "#pricing"].includes(window.location.hash)) {
      setEagerSections(true);
      const id = window.location.hash.slice(1);
      requestAnimationFrame(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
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
        setScrollProgress(max > 0 ? Math.min(1, el.scrollTop / max) : 0);
        setShowTop(el.scrollTop > 360);
        // the hero window straightens over the first ~420 px of scrolling
        el.style.setProperty("--tilt", String(Math.max(0, 1 - el.scrollTop / 420)));
      });
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      el.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  // Scroll reveal: mark .reveal / .reveal-stagger / .reveal-trigger the first time they come into view,
  // including the sections that load later.
  React.useEffect(() => {
    const root = scrollRef.current;
    if (!root) return;
    const SEL = ".reveal, .reveal-stagger, .reveal-trigger";
    if (typeof IntersectionObserver === "undefined") {
      root.querySelectorAll(SEL).forEach((el) => el.classList.add("is-in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries)
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );
    const watch = (scope: ParentNode) =>
      scope.querySelectorAll(SEL).forEach((el) => {
        if (!el.classList.contains("is-in")) io.observe(el);
      });
    watch(root);
    const mo = new MutationObserver((muts) => {
      for (const m of muts)
        m.addedNodes.forEach((n) => {
          if (!(n instanceof Element)) return;
          if (n.matches(SEL)) io.observe(n);
          watch(n);
        });
    });
    mo.observe(root, { childList: true, subtree: true });
    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, []);

  // Cards light up under the pointer: the hovered .spotlight gets the pointer position
  const onPointerMove = (e: React.PointerEvent) => {
    const card = (e.target as Element).closest?.(".spotlight") as HTMLElement | null;
    if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty("--mx", `${e.clientX - r.left}px`);
    card.style.setProperty("--my", `${e.clientY - r.top}px`);
  };

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    setEagerSections(true);
    requestAnimationFrame(() => {
      const target = document.getElementById(id);
      if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  return (
    <div
      ref={scrollRef}
      onPointerMove={onPointerMove}
      className="h-dvh overflow-y-auto overflow-x-hidden scroll-smooth bg-background text-foreground"
    >
      {/* Sticky header with scroll progress */}
      <header className="sticky top-0 z-30 border-b border-border/75 bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <Link href="/" aria-label={t("Veriqa home")} className="shrink-0">
              <Logo />
            </Link>

            <nav className="hidden items-center gap-1 md:flex" aria-label={t("Landing navigation")}>
              {[
                { id: "features", label: copy.nav.features },
                { id: "pricing", label: copy.nav.pricing },
                { id: "faq", label: copy.nav.faq },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollToSection(item.id)}
                  className="rounded-full px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-hover hover:text-foreground"
                >
                  {item.label}
                </button>
              ))}
              <Link
                href="/docs"
                className="rounded-full px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-hover hover:text-foreground"
              >
                {copy.nav.docs}
              </Link>
              <Link
                href="/contact"
                className="rounded-full px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-hover hover:text-foreground"
              >
                {copy.footer.contact}
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            {/* Language switcher */}
            <div className="flex rounded-lg bg-elevated p-0.5 text-xs" role="group" aria-label={t("Language")}>
              {(["vi", "en"] as const).map((l) => (
                <button
                  key={l}
                  type="button"
                  aria-pressed={locale === l}
                  onClick={() => setLocale(l)}
                  className={cn(
                    "min-h-8 rounded-md px-2.5 font-medium transition-colors",
                    locale === l
                      ? "bg-surface text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {l.toUpperCase()}
                </button>
              ))}
            </div>

            {/* Theme toggle */}
            <button
              type="button"
              onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
              aria-label={copy.nav.toggleTheme}
              className="inline-flex size-9 items-center justify-center rounded-lg border border-border bg-surface text-muted-foreground transition-colors hover:bg-hover hover:text-foreground"
            >
              {mounted && resolvedTheme === "dark" ? (
                <Sun className="size-4" aria-hidden="true" />
              ) : (
                <Moon className="size-4" aria-hidden="true" />
              )}
            </button>

            <div className="hidden items-center gap-2 sm:flex">
              {status === "loading" ? null : signedIn ? (
                <Button asChild size="sm">
                  <Link href="/dashboard">
                    {copy.nav.openDashboard}
                    <ArrowUpRight className="size-4" aria-hidden="true" />
                  </Link>
                </Button>
              ) : (
                <>
                  <Button asChild size="sm" variant="ghost">
                    <Link href="/login">{copy.nav.signIn}</Link>
                  </Button>
                  <Button asChild size="sm">
                    <Link href="/register">
                      {copy.nav.startFree}
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  </Button>
                </>
              )}
            </div>

            {/* Mobile menu toggle */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-controls="landing-mobile-nav"
              aria-label={mobileMenuOpen ? copy.nav.closeMenu : copy.nav.openMenu}
              className="inline-flex size-9 items-center justify-center rounded-lg border border-border bg-surface text-foreground md:hidden"
            >
              {mobileMenuOpen ? <X className="size-4" aria-hidden="true" /> : <Menu className="size-4" aria-hidden="true" />}
            </button>
          </div>
        </div>

        {/* Mobile navigation drawer */}
        {mobileMenuOpen && (
          <div id="landing-mobile-nav" className="border-t border-border bg-surface px-4 py-4 md:hidden">
            <nav className="flex flex-col gap-1" aria-label={t("Mobile navigation")}>
              {[
                { id: "features", label: copy.nav.features },
                { id: "pricing", label: copy.nav.pricing },
                { id: "faq", label: copy.nav.faq },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollToSection(item.id)}
                  className="flex min-h-11 items-center rounded-lg px-3 text-left text-sm font-medium text-foreground hover:bg-hover"
                >
                  {item.label}
                </button>
              ))}
              <Link
                href="/contact"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-11 items-center rounded-lg px-3 text-left text-sm font-medium text-foreground hover:bg-hover"
              >
                {copy.footer.contact}
              </Link>
            </nav>
            <div className="mt-3 flex flex-col gap-2 border-t border-border pt-3 sm:hidden">
              {signedIn ? (
                <Button asChild>
                  <Link href="/dashboard">{copy.nav.openDashboard}</Link>
                </Button>
              ) : (
                <>
                  <Button asChild variant="secondary">
                    <Link href="/login">{copy.nav.signIn}</Link>
                  </Button>
                  <Button asChild>
                    <Link href="/register">{copy.nav.startFree}</Link>
                  </Button>
                </>
              )}
            </div>
          </div>
        )}

        {/* GPU-composited reading progress indicator */}
        <div className="h-[2px] w-full bg-transparent" aria-hidden="true">
          <div
            className="h-full origin-left bg-primary transition-transform duration-75"
            style={{ transform: `scaleX(${scrollProgress})` }}
          />
        </div>
      </header>

      <main id="main" tabIndex={-1} className="focus:outline-none">
        {/* Hero — centered message, then the product in a window that straightens as you scroll */}
        <section className="relative overflow-hidden pb-20 pt-14 sm:pb-28 sm:pt-20">
          <div
            className="bg-grid pointer-events-none absolute inset-0"
            style={{ maskImage: "radial-gradient(ellipse 70% 55% at 50% 0%, black 20%, transparent 75%)" }}
            aria-hidden="true"
          />

          <div className="relative mx-auto max-w-6xl px-4 text-center sm:px-6">
            <div className="anim-fade-up inline-flex items-center gap-2 rounded-full border border-border-strong bg-surface/90 px-3.5 py-1.5 text-xs font-medium text-muted-foreground shadow-[var(--shadow-card)]">
              <span className="size-2 rounded-full bg-pass" aria-hidden="true" />
              <Sparkles className="size-3.5 text-ai" aria-hidden="true" />
              <span>{copy.hero.eyebrow}</span>
            </div>

            <h1 className="mx-auto mt-6 max-w-4xl text-balance text-[36px] font-bold leading-[1.1] tracking-[-0.035em] text-foreground sm:text-[54px] lg:text-[62px]">
              {titleWords.map(({ w, accent }, i) => (
                <span
                  key={i}
                  className={cn("anim-word mr-[0.24em] last:mr-0", accent && "text-primary")}
                  style={{ animationDelay: `${80 + i * 55}ms` }}
                >
                  {w}
                </span>
              ))}
            </h1>

            <p
              className="anim-fade-up mx-auto mt-6 max-w-2xl text-pretty text-[15px] leading-7 text-muted-foreground sm:text-[17px] sm:leading-8"
              style={{ animationDelay: `${160 + titleWords.length * 55}ms` }}
            >
              {copy.hero.subtitle}
            </p>

            <div
              className="anim-fade-up mt-9 flex flex-wrap items-center justify-center gap-3"
              style={{ animationDelay: `${240 + titleWords.length * 55}ms` }}
            >
              <Button asChild size="lg">
                <Link href={signedIn ? "/dashboard" : "/register"}>
                  {signedIn ? copy.hero.primaryCtaAuthed : copy.hero.primaryCta}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button type="button" size="lg" variant="secondary" onClick={() => scrollToSection("features")}>
                {copy.hero.secondaryCta}
              </Button>
            </div>

            {!signedIn && (
              <p
                className="anim-fade-up mt-3 text-xs text-muted-foreground"
                style={{ animationDelay: `${280 + titleWords.length * 55}ms` }}
              >
                {copy.hero.signInLink}{" "}
                <Link href="/login" className="font-semibold text-primary hover:underline">
                  {copy.nav.signIn}
                </Link>
              </p>
            )}

            <ul
              className="anim-fade-up mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-muted-foreground"
              style={{ animationDelay: `${320 + titleWords.length * 55}ms` }}
            >
              {copy.hero.trustItems.map((item) => (
                <li key={item} className="flex items-center gap-1.5">
                  <CheckCircle2 className="size-3.5 shrink-0 text-pass" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div
              className="anim-scale-in relative mx-auto mt-16 max-w-5xl text-left"
              style={{ animationDelay: `${360 + titleWords.length * 55}ms` }}
            >
              <div className="hero-window">
                <HeroLiveStage locale={locale} />
              </div>
            </div>
          </div>
        </section>

        <Integrations locale={locale} />
        <HowItWorks locale={locale} />

        <FeaturePillars locale={locale} />
        <AiAgents locale={locale} />
        <FeatureCatalog locale={locale} />
        <Compare locale={locale} />
        <Pricing locale={locale} signedIn={signedIn} />
        <Trust locale={locale} />

        {/* Lazy-loaded Chunk 3: FAQ, Final CTA & Footer */}
        <LazySection fallback={<SocialProofFaqSkeleton />} minSkeletonMs={360} eager={eagerSections}>
          <LazyCtaAndFooter locale={locale} signedIn={signedIn} />
        </LazySection>
      </main>

      {showTop && (
        <button
          type="button"
          onClick={() => scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label={locale === "vi" ? "Cuộn lên đầu trang" : "Back to top"}
          className="anim-pop-in fixed bottom-6 right-6 z-30 inline-flex size-11 items-center justify-center rounded-full border border-border-strong bg-surface text-foreground shadow-[var(--shadow-pop)] transition-transform duration-150 hover:-translate-y-0.5 hover:bg-hover active:scale-95"
        >
          <ArrowUp className="size-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
