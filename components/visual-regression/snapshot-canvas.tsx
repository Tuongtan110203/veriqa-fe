"use client";
/** A screenshot with boxes over it; in "ignore" mode a drag draws a new area. */
import * as React from "react";
import { X } from "lucide-react";
import type { Rect, RegionKind, SnapshotDetail } from "@/lib/api/visual.api";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const style = (r: Rect) => ({ left: `${r.x}%`, top: `${r.y}%`, width: `${r.w}%`, height: `${r.h}%` });
const clamp = (n: number) => Math.min(100, Math.max(0, n));

/** Box + label colours per kind; an area nobody classified yet is just "changed" (amber). */
export const REGION_TONE: Record<RegionKind | "none", { box: string; tag: string }> = {
  regression: { box: "border-fail", tag: "bg-fail-solid text-white" },
  intentional: { box: "border-run", tag: "bg-run text-white" },
  noise: { box: "border-faint", tag: "bg-faint text-white" },
  none: { box: "border-flaky", tag: "bg-flaky text-surface" },
};

/** "↓ 16px" — the short form for a label on the screenshot. */
const arrow = ({ x, y }: { x: number; y: number }) =>
  [y && `${y > 0 ? "↓" : "↑"}${Math.abs(y)}px`, x && `${x > 0 ? "→" : "←"}${Math.abs(x)}px`].filter(Boolean).join(" ");

export function SnapshotCanvas({
  src,
  alt,
  under,
  regions = [],
  active,
  masks = [],
  drawing,
  onDraw,
  onRemoveMask,
  className,
}: {
  className?: string;
  src: string;
  alt: string;
  /** a faded screenshot under `src` (the diff mask: changed pixels on a transparent background) */
  under?: string;
  regions?: SnapshotDetail["regions"];
  /** the region the reviewer points at in the list: drawn stronger */
  active?: string | null;
  masks?: SnapshotDetail["masks"];
  drawing?: boolean;
  onDraw?: (rect: Rect) => void;
  onRemoveMask?: (id: string) => void;
}) {
  const box = React.useRef<HTMLDivElement>(null);
  const [from, setFrom] = React.useState<{ x: number; y: number } | null>(null);
  const [rect, setRect] = React.useState<Rect | null>(null);

  const point = (e: React.PointerEvent) => {
    const b = box.current!.getBoundingClientRect();
    return { x: clamp(((e.clientX - b.left) / b.width) * 100), y: clamp(((e.clientY - b.top) / b.height) * 100) };
  };
  const between = (a: { x: number; y: number }, b: { x: number; y: number }) => ({
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    w: Math.abs(a.x - b.x),
    h: Math.abs(a.y - b.y),
  });

  return (
    <div
      ref={box}
      className={cn("relative w-full select-none overflow-hidden rounded-lg border border-border bg-surface", className, drawing && "cursor-crosshair touch-none ring-2 ring-primary")}
      onPointerDown={(e) => {
        if (!drawing) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        setFrom(point(e));
      }}
      onPointerMove={(e) => from && setRect(between(from, point(e)))}
      onPointerUp={(e) => {
        if (!from) return;
        const r = between(from, point(e));
        setFrom(null);
        setRect(null);
        // a click is not an area
        if (r.w >= 0.5 && r.h >= 0.5) onDraw?.(r);
      }}
    >
      {under ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element -- served by the API with the session cookie */}
          <img src={under} alt="" draggable={false} className="block w-full opacity-30 grayscale" />
          {/* eslint-disable-next-line @next/next/no-img-element -- served by the API with the session cookie */}
          <img src={src} alt={alt} draggable={false} className="absolute left-0 top-0 block w-full" />
        </>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element -- served by the API with the session cookie
        <img src={src} alt={alt} draggable={false} className="block w-full" />
      )}
      {regions.map((r) => {
        const tone = REGION_TONE[r.kind ?? "none"];
        const on = active === r.code;
        return (
          <div
            key={r.code}
            className={cn(
              "pointer-events-none absolute rounded-sm border-2 transition-[background-color,box-shadow]",
              tone.box,
              // dashed = the same content, only further along
              r.move && "border-dashed",
              on ? "bg-primary/10 shadow-[0_0_0_4px_color-mix(in_srgb,var(--primary)_25%,transparent)]" : active && "opacity-40",
            )}
            style={style(r)}
          >
            <span className={cn("absolute left-0 top-0 -translate-y-full whitespace-nowrap rounded-t px-1 text-2xs font-semibold leading-4", tone.tag)}>{r.code}{r.move && ` ${arrow(r.move)}`}</span>
          </div>
        );
      })}
      {masks.map((m) => (
        <div
          key={m.id}
          className="absolute border border-dashed border-muted-foreground bg-[repeating-linear-gradient(45deg,rgba(100,116,139,0.45)_0_6px,transparent_6px_12px)]"
          style={style(m)}
          title={m.reason ?? t("Ignored area")}
        >
          {onRemoveMask && (
            <button type="button" aria-label={t("Stop ignoring this area")} onClick={() => onRemoveMask(m.id)} className="absolute right-0 top-0 flex size-6 items-center justify-center rounded-bl bg-surface text-muted-foreground hover:text-fail">
              <X className="size-3.5" />
            </button>
          )}
        </div>
      ))}
      {rect && <div className="pointer-events-none absolute border-2 border-primary bg-primary/20" style={style(rect)} />}
    </div>
  );
}

/** Baseline and current on top of each other with a slider between them. */
export function OverlayCompare({ before, after }: { before: string; after: string }) {
  const [at, setAt] = React.useState(50);
  return (
    <div className="grid gap-2">
      <input type="range" min={0} max={100} value={at} onChange={(e) => setAt(Number(e.target.value))} aria-label={t("Compare baseline and current")} className="w-full accent-[var(--primary)]" />
      <div className="relative w-full overflow-hidden rounded-lg border border-border bg-surface">
        {/* eslint-disable-next-line @next/next/no-img-element -- served by the API with the session cookie */}
        <img src={after} alt={t("Current")} className="block w-full" />
        {/* eslint-disable-next-line @next/next/no-img-element -- served by the API with the session cookie */}
        <img src={before} alt={t("Baseline")} className="absolute left-0 top-0 block w-full" style={{ clipPath: `inset(0 ${100 - at}% 0 0)` }} />
        <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-primary" style={{ left: `${at}%` }} />
      </div>
    </div>
  );
}
