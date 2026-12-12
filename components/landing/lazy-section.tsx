"use client";
import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Viewport-driven lazy loader that:
 * 1. Keeps the section unmounted (rendering `fallback` skeleton) until scrolled near view.
 * 2. Holds the shimmer skeleton for a short progressive reveal window (unless `prefers-reduced-motion` matches)
 *    so the chunk load + skeleton-to-content crossfade reads smoothly with zero layout jump.
 */
export function LazySection({
  id,
  fallback,
  children,
  className,
  minSkeletonMs = 340,
  rootMargin = "140px 0px",
  eager = false,
}: {
  id?: string;
  fallback: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  minSkeletonMs?: number;
  rootMargin?: string;
  /** When true (e.g. user clicked an anchor link targeting inside this section), mount immediately. */
  eager?: boolean;
}) {
  const hostRef = React.useRef<HTMLDivElement>(null);
  const [inView, setInView] = React.useState(eager);
  const [ready, setReady] = React.useState(false);

  React.useEffect(() => {
    if (eager) setInView(true);
  }, [eager]);

  React.useEffect(() => {
    const el = hostRef.current;
    if (!el || inView) return;

    if (typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin, threshold: 0.01 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [inView, rootMargin]);

  React.useEffect(() => {
    if (!inView || ready) return;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || minSkeletonMs <= 0) {
      setReady(true);
      return;
    }
    const timer = window.setTimeout(() => setReady(true), minSkeletonMs);
    return () => window.clearTimeout(timer);
  }, [inView, ready, minSkeletonMs]);

  return (
    <section id={id} ref={hostRef} className={cn("scroll-mt-16", className)}>
      {ready ? (
        <div className="anim-fade-up" style={{ animationDuration: "420ms" }}>
          {children}
        </div>
      ) : (
        fallback
      )}
    </section>
  );
}
