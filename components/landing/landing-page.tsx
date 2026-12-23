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
import {
  BentoShowcaseSkeleton,
  SocialProofFaqSkeleton,
  WorkflowSandboxSkeleton,
} from "./skeletons";

const LazyBentoShowcase = dynamic(
  () => import("./bento-showcase").then((m) => m.BentoShowcase),
  { loading: () => <BentoShowcaseSkeleton /> },
);

const LazyWorkflowSandbox = dynamic(
  () => import("./workflow-sandbox").then((m) => m.WorkflowSandbox),
  { loading: () => <WorkflowSandboxSkeleton /> },
);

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

  const scrollRef = React.useRef<HTMLDivElement>(null);
  const [scrollProgress, setScrollProgress] = React.useState(0);
  const [showTop, setShowTop] = React.useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [mounted, setMounted] = React.useState(false);
  const [eagerSections, setEagerSections] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
    if (["#faq", "#features", "#workflow", "#pricing"].includes(window.location.hash)) {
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
      });
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      el.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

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
                { id: "workflow", label: copy.nav.workflow },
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
                { id: "workflow", label: copy.nav.workflow },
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
        {/* Hero — above-the-fold, instant SSR render (never gated behind lazy loading) */}
        <section className="relative overflow-hidden pb-16 pt-12 sm:pb-24 sm:pt-20">
          <div className="bg-grid pointer-events-none absolute inset-0" aria-hidden="true" />
          <div className="hero-glow pointer-events-none absolute -left-24 -top-24 h-[460px] w-[960px]" aria-hidden="true" />
          <div
            className="anim-drift-a pointer-events-none absolute right-[-120px] top-12 size-[420px] rounded-full bg-[radial-gradient(circle,rgba(99,102,241,0.12),transparent_68%)] blur-2xl"
            aria-hidden="true"
          />

          <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-[minmax(0,1.02fr)_minmax(0,0.98fr)] lg:gap-10">
            <div>
              <div className="anim-fade-up inline-flex items-center gap-2 rounded-full border border-border-strong bg-surface/90 px-3.5 py-1.5 text-xs font-medium text-muted-foreground shadow-[var(--shadow-card)]">
                <span className="size-2 rounded-full bg-pass" aria-hidden="true" />
                <Sparkles className="size-3.5 text-ai" aria-hidden="true" />
                <span>{copy.hero.eyebrow}</span>
              </div>

              <h1
                className="anim-fade-up mt-6 text-balance text-[34px] font-bold leading-[1.13] tracking-[-0.03em] text-foreground sm:text-[46px] lg:text-[50px]"
                style={{ animationDelay: "60ms" }}
              >
                {copy.hero.titleStart}{" "}
                <span className="text-primary">
                  {copy.hero.titleAccent}
                </span>{" "}
                {copy.hero.titleEnd}
              </h1>

              <p
                className="anim-fade-up mt-5 max-w-xl text-[15px] leading-7 text-muted-foreground sm:text-base"
                style={{ animationDelay: "120ms" }}
              >
                {copy.hero.subtitle}
              </p>

              <div
                className="anim-fade-up mt-8 flex flex-wrap items-center gap-3"
                style={{ animationDelay: "180ms" }}
              >
                <Button asChild size="lg">
                  <Link href={signedIn ? "/dashboard" : "/register"}>
                    {signedIn ? copy.hero.primaryCtaAuthed : copy.hero.primaryCta}
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button
                  type="button"
                  size="lg"
                  variant="secondary"
                  onClick={() => scrollToSection("workflow")}
                >
                  {copy.hero.secondaryCta}
                </Button>
              </div>

              {!signedIn && (
                <p className="anim-fade-up mt-3 text-xs text-muted-foreground" style={{ animationDelay: "210ms" }}>
                  {copy.hero.signInLink}{" "}
                  <Link href="/login" className="font-semibold text-primary hover:underline">
                    {copy.nav.signIn}
                  </Link>
                </p>
              )}

              <ul
                className="anim-fade-up mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted-foreground"
                style={{ animationDelay: "240ms" }}
              >
                {copy.hero.trustItems.map((item) => (
                  <li key={item} className="flex items-center gap-1.5">
                    <CheckCircle2 className="size-3.5 shrink-0 text-pass" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="anim-scale-in" style={{ animationDelay: "140ms" }}>
              <HeroLiveStage locale={locale} />
            </div>
          </div>
        </section>

        <Integrations locale={locale} />

        {/* Lazy-loaded Chunk 1: Bento Showcase with Skeleton fallback */}
        <LazySection id="features" fallback={<BentoShowcaseSkeleton />} minSkeletonMs={360} eager={eagerSections}>
          <LazyBentoShowcase locale={locale} />
        </LazySection>

        {/* Lazy-loaded Chunk 2: Interactive 3-Step Workflow + Live Sandbox */}
        <LazySection
          id="workflow"
          fallback={<WorkflowSandboxSkeleton />}
          className="border-y border-border bg-surface/40"
          minSkeletonMs={380}
          eager={eagerSections}
        >
          <LazyWorkflowSandbox locale={locale} />
        </LazySection>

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
