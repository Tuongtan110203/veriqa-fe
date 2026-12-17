"use client";

import * as React from "react";
import { timeAgo } from "@/lib/format";

let tick = 0;
let timer: ReturnType<typeof setInterval> | null = null;
const listeners = new Set<() => void>();

function notify() {
  tick += 1;
  for (const l of listeners) l();
}

function startClock() {
  if (timer || typeof window === "undefined") return;
  timer = setInterval(notify, 30_000);
  const onVisible = () => {
    if (document.visibilityState === "visible") notify();
  };
  document.addEventListener("visibilitychange", onVisible);
  window.addEventListener("focus", notify);
  cleanupWindowListeners = () => {
    document.removeEventListener("visibilitychange", onVisible);
    window.removeEventListener("focus", notify);
  };
}

let cleanupWindowListeners: (() => void) | null = null;

function stopClock() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
  cleanupWindowListeners?.();
  cleanupWindowListeners = null;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) startClock();
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) stopClock();
  };
}

const getSnapshot = () => tick;
const getServerSnapshot = () => 0;

/** Subscribes to a single shared 30s clock (plus tab focus/visibility) so relative timestamps stay fresh. */
export function useRelativeTick(): number {
  return React.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** Auto-updating relative timestamp ("5m ago") without page reloads. */
export function RelativeTime({
  value,
  className,
}: {
  value: string | null | undefined;
  className?: string;
}) {
  useRelativeTick();
  return (
    <span className={className} suppressHydrationWarning>
      {timeAgo(value)}
    </span>
  );
}
