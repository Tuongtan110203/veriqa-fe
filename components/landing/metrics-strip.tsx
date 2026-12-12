"use client";
import * as React from "react";
import type { Locale } from "@/lib/i18n";
import { getLandingCopy } from "./landing-copy";

function CountUpNumber({ target, suffix }: { target: number; suffix: string }) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const [value, setValue] = React.useState(target);
  const startedRef = React.useRef(false);

  React.useEffect(() => {
    const el = ref.current;
    if (!el || startedRef.current) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || typeof IntersectionObserver === "undefined") {
      setValue(target);
      return;
    }

    const obs = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting) || startedRef.current) return;
        startedRef.current = true;
        obs.disconnect();

        const duration = 700;
        const start = performance.now();
        let raf = 0;
        const tick = (now: number) => {
          const p = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - p, 3);
          setValue(Math.round(target * eased));
          if (p < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
      },
      { threshold: 0.3 },
    );

    obs.observe(el);
    return () => obs.disconnect();
  }, [target]);

  return (
    <span ref={ref} className="tabular text-3xl font-bold tracking-[-0.03em] text-foreground sm:text-4xl">
      {value}
      <span className="text-primary">{suffix}</span>
    </span>
  );
}

export function MetricsStrip({ locale }: { locale: Locale }) {
  const metrics = getLandingCopy(locale).metrics;
  return (
    <section className="border-y border-border bg-surface/70" aria-label="Platform highlights">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-4 py-10 sm:px-6 lg:grid-cols-4">
        {metrics.map((m) => (
          <div key={m.label} className="flex flex-col gap-1">
            <CountUpNumber target={m.value} suffix={m.suffix} />
            <p className="text-xs font-medium text-muted-foreground sm:text-sm">{m.label}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
