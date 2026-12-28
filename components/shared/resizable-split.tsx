"use client";
import * as React from "react";
import { cn } from "@/lib/utils";
import { rootScale } from "@/lib/root-scale";
import { t } from "@/lib/i18n";

export interface SplitPaneConfig {
  /** Initial width in px at the normal root size (for fixed-width side panes). Omit on the flexible `1fr` pane. */
  defaultWidth?: number;
  minWidth?: number;
  maxWidth?: number;
  /** Optional classes applied to this pane's wrapper. */
  className?: string;
}

/**
 * Resizable horizontal split container for 2 or 3 panes on desktop, stacking vertically on narrow screens.
 * Drag any divider handle to resize; double-click a handle to reset to default widths.
 * Widths persist in `localStorage` under `storageKey`.
 */
export function ResizableSplit({
  storageKey,
  panes,
  children,
  breakpoint = "lg",
  gap = 0,
  quietDivider = false,
  className,
}: {
  storageKey: string;
  panes: SplitPaneConfig[];
  children: React.ReactNode[];
  breakpoint?: "md" | "lg" | "xl";
  gap?: number;
  /** Show the divider line only while it is hovered or dragged (panes that are cards already have borders). */
  quietDivider?: boolean;
  className?: string;
}) {
  const flexIndex = panes.findIndex((p) => p.defaultWidth === undefined);
  const initialWidths = React.useMemo(
    () => panes.map((p) => p.defaultWidth ?? 0),
    [panes],
  );

  const [widths, setWidths] = React.useState<number[]>(initialWidths);

  React.useEffect(() => {
    try {
      const raw = localStorage.getItem(`veriqa:split:${storageKey}`);
      if (!raw) return;
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed) && parsed.length === panes.length && parsed.every((n) => typeof n === "number")) {
        setWidths(
          parsed.map((w, i) => {
            if (i === flexIndex) return 0;
            const min = panes[i].minWidth ?? 160;
            const max = panes[i].maxWidth ?? 900;
            return Math.min(max, Math.max(min, w));
          }),
        );
      }
    } catch {
      // ignore invalid storage
    }
  }, [storageKey, panes.length, flexIndex]);

  const persist = React.useCallback(
    (next: number[]) => {
      try {
        localStorage.setItem(`veriqa:split:${storageKey}`, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
    },
    [storageKey],
  );

  const startDrag = (dividerIndex: number, e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const startX = e.clientX;
    const scale = rootScale();
    // Determine which pane this divider resizes:
    // If left pane is fixed (dividerIndex !== flexIndex), drag adjusts left pane (+dx).
    // Otherwise left pane is the flex pane, so drag adjusts right pane (-dx).
    const targetIdx = dividerIndex === flexIndex ? dividerIndex + 1 : dividerIndex;
    const sign = targetIdx === dividerIndex ? 1 : -1;
    const startWidth = widths[targetIdx] || panes[targetIdx]?.defaultWidth || 300;
    const minW = panes[targetIdx]?.minWidth ?? 160;
    const maxW = panes[targetIdx]?.maxWidth ?? 900;

    document.body.style.userSelect = "none";
    document.body.style.cursor = "col-resize";

    const onMove = (ev: PointerEvent) => {
      const delta = ((ev.clientX - startX) / scale) * sign;
      const clamped = Math.min(maxW, Math.max(minW, Math.round(startWidth + delta)));
      setWidths((prev) => prev.map((w, i) => (i === targetIdx ? clamped : w)));
    };

    const onUp = () => {
      document.body.style.userSelect = "";
      document.body.style.cursor = "";
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      setWidths((latest) => {
        persist(latest);
        return latest;
      });
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const resetAll = () => {
    setWidths(initialWidths);
    persist(initialWidths);
  };

  const flexDir =
    breakpoint === "md"
      ? "md:flex-row"
      : breakpoint === "xl"
        ? "xl:flex-row"
        : "lg:flex-row";

  const handleVis =
    breakpoint === "md"
      ? "hidden md:flex"
      : breakpoint === "xl"
        ? "hidden xl:flex"
        : "hidden lg:flex";

  return (
    <div className={cn("flex w-full flex-col", flexDir, className)}>
      {children.map((child, i) => {
        const isFlex = i === flexIndex;
        const pane = panes[i];
        const w = widths[i] || pane?.defaultWidth;
        return (
          <React.Fragment key={i}>
            <div
              className={cn(
                "min-w-0",
                isFlex ? "flex-1" : "shrink-0",
                pane?.className,
              )}
              style={
                !isFlex && w
                  ? ({ "--pane-w": `${w / 16}rem` } as React.CSSProperties)
                  : undefined
              }
              data-resizable-pane={!isFlex ? breakpoint : undefined}
            >
              {child}
            </div>
            {i < children.length - 1 && (
              <div
                role="separator"
                aria-orientation="vertical"
                title={t("Drag to resize · Double-click to reset")}
                onPointerDown={(e) => startDrag(i, e)}
                onDoubleClick={resetAll}
                style={{ width: gap ? Math.max(8, gap) : 1 }}
                className={cn(
                  handleVis,
                  "group relative shrink-0 cursor-col-resize items-center justify-center select-none",
                  // panes that touch: a one-pixel line with a wider area to grab
                  !gap && "z-10 before:absolute before:inset-y-0 before:-inset-x-1 before:content-['']",
                )}
              >
                <span
                  className={cn(
                    "relative h-full w-px shrink-0 transition-colors group-hover:w-[3px] group-hover:bg-primary/60 group-active:w-[3px] group-active:bg-primary",
                    !quietDivider && "bg-border",
                  )}
                />
              </div>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}
