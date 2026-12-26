"use client";

import * as React from "react";
import { Pause, Play } from "lucide-react";
import { useTheme } from "next-themes";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { ToolStage as Stage } from "./tool-stage-gl";

/**
 * A picture instead of movement: for people who asked for less motion, and for browsers driven by a test (a page that
 * never looks the same twice would fail every screenshot comparison).
 */
const isStill = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches || navigator.webdriver;

/** The Veriqa mark on its stage, the tools it works with around it (three.js, tool-stage-gl.ts), below the words. Drag to turn them. */
export function ToolStage({ children }: { children: React.ReactNode }) {
  const host = React.useRef<HTMLDivElement>(null);
  const words = React.useRef<HTMLDivElement>(null);
  const label = React.useRef<HTMLSpanElement>(null);
  const stage = React.useRef<Stage | null>(null);
  const grabbed = React.useRef<number | null>(null);
  const [state, setState] = React.useState<"loading" | "moving" | "still">("loading");
  const [paused, setPaused] = React.useState(false);
  const theme = useTheme().resolvedTheme;

  React.useEffect(() => {
    const el = host.current;
    if (!el || !theme) return;
    let gone = false;
    const start = async () => {
      try {
        if (isStill()) return setState("still");
        const { createToolStage } = await import("./tool-stage-gl");
        if (gone) return;
        const canvas = document.createElement("canvas");
        canvas.className = "block size-full";
        const made = await createToolStage(canvas, words.current!, label.current!, theme === "dark");
        if (gone) return made?.dispose();
        if (!made) return setState("still");
        el.replaceChildren(canvas);
        stage.current = made;
        setPaused(false);
        setState("moving");
      } catch (e) {
        console.warn("Sign-in scene:", e);
        if (!gone) setState("still");
      }
    };
    // phones never see the panel, so they never load the scene
    const seen = new ResizeObserver(([entry]) => {
      if (entry!.contentRect.width > 0) {
        seen.disconnect();
        void start();
      }
    });
    seen.observe(el);
    return () => {
      gone = true;
      seen.disconnect();
      stage.current?.dispose();
      stage.current = null;
    };
  }, [theme]);

  const move = (e: React.PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    stage.current?.point([((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2]);
    if (grabbed.current !== null) stage.current?.spin(e.clientX - grabbed.current);
    if (grabbed.current !== null) grabbed.current = e.clientX;
  };
  const release = () => (grabbed.current = null);

  return (
    <>
      <div
        className={cn("absolute inset-0 touch-pan-y select-none", state === "moving" && "cursor-grab active:cursor-grabbing")}
        onPointerMove={move}
        onPointerDown={(e) => {
          grabbed.current = e.clientX;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerUp={release}
        onPointerCancel={release}
        onPointerLeave={() => stage.current?.point(null)}
      >
        <div ref={host} aria-hidden className={cn("absolute inset-0 transition-opacity duration-500", state === "moving" ? "opacity-100" : "opacity-0")} />
        <span ref={label} aria-hidden className="pointer-events-none absolute left-0 top-0 whitespace-nowrap rounded-md bg-[#101828] px-2 py-1 text-xs font-medium text-white opacity-0 shadow-sm transition-opacity duration-150" />
      </div>
      <div className="pointer-events-none absolute inset-0 flex flex-col">
        <div ref={words}>{children}</div>
        {state === "still" && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/auth/stage-${theme === "dark" ? "dark" : "light"}.webp`} alt="" className="min-h-0 w-full flex-1 object-contain" />
        )}
      </div>
      {state === "moving" && (
        <button
          type="button"
          onClick={() => {
            stage.current?.play(paused);
            setPaused(!paused);
          }}
          aria-label={paused ? t("Play the animation") : t("Pause the animation")}
          className="absolute bottom-4 right-4 grid size-8 place-items-center rounded-lg text-foreground/60 transition-colors hover:bg-foreground/10 hover:text-foreground"
        >
          {paused ? <Play className="size-4" /> : <Pause className="size-4" />}
        </button>
      )}
    </>
  );
}
