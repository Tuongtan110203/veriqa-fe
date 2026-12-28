"use client";
import * as React from "react";
import { Maximize2, X } from "lucide-react";
import { SHOTS } from "@/lib/docs/shots";
import { cn } from "@/lib/utils";

export type DocMark = { box: string; label: string };

/** Inline **bold**, *italic* and `code` inside doc text. */
export function rich(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={i} className="font-semibold text-foreground">{part.slice(2, -2)}</strong>;
    if (part.startsWith("`") && part.endsWith("`"))
      return <code key={i} className="rounded-md border border-border bg-elevated px-1.5 py-px font-mono text-[0.85em] text-foreground">{part.slice(1, -1)}</code>;
    if (part.length > 2 && part.startsWith("*") && part.endsWith("*")) return <em key={i}>{part.slice(1, -1)}</em>;
    return part;
  });
}

/** A real screenshot with numbered highlight boxes over the controls the text talks about. Click to enlarge. */
export function DocFigure({ shot, caption, marks = [] }: { shot: string; caption?: string; marks?: DocMark[] }) {
  const [zoom, setZoom] = React.useState(false);
  const boxes = SHOTS[shot] ?? {};
  const shown = marks.filter((m) => boxes[m.box]);

  React.useEffect(() => {
    if (!zoom) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setZoom(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoom]);

  const frame = (big: boolean) => (
    <div className={cn("relative overflow-hidden bg-elevated", big ? "rounded-lg" : "rounded-t-xl")}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/docs/${shot}.jpg`} alt={caption ?? shot} width={1440} height={900} loading="lazy" className="block h-auto w-full" />
      {shown.map((m, i) => {
        const [x, y, w, h] = boxes[m.box];
        return (
          <div
            key={m.box}
            className="pointer-events-none absolute rounded-md border-2 border-primary shadow-[0_0_0_4px_rgb(79_70_229/0.18)]"
            style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` }}
          >
            <span
              className={cn(
                "absolute -left-2.5 -top-2.5 grid place-items-center rounded-full bg-primary font-semibold text-primary-foreground shadow-md ring-2 ring-white",
                big ? "size-7 text-sm" : "size-5 text-[0.6875rem]",
              )}
            >
              {i + 1}
            </span>
          </div>
        );
      })}
    </div>
  );

  return (
    <figure className="mt-4 overflow-hidden rounded-xl border border-border bg-surface shadow-sm">
      <button type="button" onClick={() => setZoom(true)} className="group relative block w-full cursor-zoom-in text-left" aria-label="Enlarge screenshot">
        {frame(false)}
        <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-md bg-foreground/75 px-2 py-1 text-2xs font-medium text-background opacity-0 transition group-hover:opacity-100">
          <Maximize2 className="size-3" /> Zoom
        </span>
      </button>
      {(caption || shown.length > 0) && (
        <figcaption className="border-t border-border px-4 py-3">
          {caption && <div className="text-xs text-muted-foreground">{caption}</div>}
          {shown.length > 0 && (
            <ol className={cn("grid gap-x-6 gap-y-1.5 sm:grid-cols-2", caption && "mt-2.5")}>
              {shown.map((m, i) => (
                <li key={m.box} className="flex items-start gap-2 text-[0.8125rem] leading-5">
                  <span className="mt-px grid size-[1.125rem] shrink-0 place-items-center rounded-full bg-primary text-[0.625rem] font-semibold text-primary-foreground">{i + 1}</span>
                  <span>{rich(m.label)}</span>
                </li>
              ))}
            </ol>
          )}
        </figcaption>
      )}
      {zoom && (
        <div role="dialog" aria-modal className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-6" onClick={() => setZoom(false)}>
          <div className="relative w-full max-w-[90rem]" onClick={(e) => e.stopPropagation()}>
            {frame(true)}
            <button type="button" onClick={() => setZoom(false)} className="absolute -right-3 -top-3 grid size-8 place-items-center rounded-full bg-surface text-foreground shadow-lg" aria-label="Close">
              <X className="size-4" />
            </button>
          </div>
        </div>
      )}
    </figure>
  );
}

/** Numbered steps on a vertical line. */
export function DocSteps({ items }: { items: { title: string; text: string }[] }) {
  return (
    <ol className="relative mt-4 space-y-3 before:absolute before:bottom-3 before:left-[0.8125rem] before:top-3 before:w-px before:bg-border">
      {items.map((s, i) => (
        <li key={i} className="relative flex gap-4">
          <span className="relative z-10 grid size-7 shrink-0 place-items-center rounded-full border border-primary/30 bg-primary-soft text-xs font-semibold text-primary">{i + 1}</span>
          <div className="min-w-0 pt-0.5">
            <div className="text-[0.9375rem] font-semibold leading-6">{rich(s.title)}</div>
            <p className="text-[0.9375rem] leading-[1.6] text-foreground/85">{rich(s.text)}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
