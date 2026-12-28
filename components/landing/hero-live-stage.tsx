"use client";
import * as React from "react";
import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { type Locale, t } from "@/lib/i18n";
import { PRODUCT_COPY, ProductWindow } from "./product-window";

const SCENE_MS = 7000;

/**
 * The product window of the hero, playing the four moments one after another.
 * Pauses by button, on hover or focus, off screen and in a hidden tab. Paused by button or under
 * `prefers-reduced-motion` the finished picture of the chosen moment is shown.
 */
export function HeroLiveStage({ locale, pauseLabel, playLabel }: { locale: Locale; pauseLabel: string; playLabel: string }) {
  const c = PRODUCT_COPY[locale === "vi" ? "vi" : "en"];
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
        if (x + 100 >= SCENE_MS) {
          setScene((s) => (s + 1) % c.tabs.length);
          return 0;
        }
        return x + 100;
      });
    }, 100);
    return () => window.clearInterval(iv);
  }, [running, c.tabs.length]);

  const still = reduced || userPaused;
  const time = still ? 1e9 : elapsed;

  return (
    <div
      ref={rootRef}
      onPointerEnter={() => setHoverOrFocus(true)}
      onPointerLeave={() => setHoverOrFocus(false)}
      onFocusCapture={() => setHoverOrFocus(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHoverOrFocus(false);
      }}
    >
      <div className="mb-4 flex items-center justify-center gap-1.5 sm:gap-2">
        <div role="tablist" aria-label={t("Veriqa workflow preview")} className="flex min-w-0 gap-1 overflow-x-auto rounded-xl border border-border bg-surface p-1 [scrollbar-width:none]">
          {c.tabs.map((label, i) => (
            <button
              key={label}
              type="button"
              role="tab"
              id={`hero-tab-${i}`}
              aria-controls="hero-panel"
              aria-selected={i === scene}
              onClick={() => {
                setScene(i);
                setElapsed(0);
              }}
              className={cn(
                "relative h-9 shrink-0 overflow-hidden whitespace-nowrap rounded-lg px-3 text-[0.8125rem] font-medium transition-colors sm:px-4",
                i === scene ? "bg-primary-soft text-primary dark:text-ring" : "text-muted-foreground hover:bg-hover hover:text-foreground",
              )}
            >
              {label}
              {i === scene && !still && (
                <span
                  aria-hidden
                  className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-primary transition-transform duration-100 ease-linear"
                  style={{ transform: `scaleX(${elapsed / SCENE_MS})` }}
                />
              )}
            </button>
          ))}
        </div>
        {!reduced && (
          <button
            type="button"
            onClick={() => setUserPaused((p) => !p)}
            aria-pressed={userPaused}
            aria-label={userPaused ? playLabel : pauseLabel}
            className="hidden size-[2.875rem] shrink-0 place-items-center rounded-xl border border-border bg-surface text-muted-foreground transition-colors hover:bg-hover hover:text-foreground sm:grid"
          >
            {userPaused ? <Play className="size-4" aria-hidden /> : <Pause className="size-4" aria-hidden />}
          </button>
        )}
      </div>

      <div className="hero-window" id="hero-panel" role="tabpanel" aria-labelledby={`hero-tab-${scene}`}>
        <p className="sr-only">{c.says[scene]}</p>
        <ProductWindow scene={scene} locale={locale} ms={time} className="h-[30.375rem] shadow-[0_32px_64px_-32px_rgb(24_24_27/0.35)] sm:h-[29.375rem]" />
      </div>
    </div>
  );
}
