import * as React from "react";
import { cn } from "@/lib/utils";

export type Stat = {
  label: string;
  value: React.ReactNode;
  /** one short line that says what the number counts */
  hint?: React.ReactNode;
  icon?: React.ReactNode;
  /** text colour of the number when it asks for attention */
  tone?: string;
  /** a number that also filters the page */
  onClick?: () => void;
  active?: boolean;
};

const COLS: Record<number, string> = { 2: "grid-cols-2", 3: "grid-cols-1 sm:grid-cols-3", 4: "grid-cols-2 lg:grid-cols-4", 5: "grid-cols-2 md:grid-cols-3 xl:grid-cols-5" };

/** The numbers above a list, as one card with a hairline between them. */
export function StatStrip({ items, className }: { items: Stat[]; className?: string }) {
  return (
    <div className={cn("grid gap-px overflow-hidden rounded-xl border border-border bg-border", COLS[items.length] ?? "grid-cols-2", className)}>
      {items.map((s) => {
        const body = (
          <>
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground [&_svg]:size-3.5 [&_svg]:shrink-0">
              {s.icon}
              {s.label}
            </span>
            <span className={cn("tabular mt-1 block text-[1.375rem] font-semibold leading-7 tracking-[-0.02em]", s.tone)}>{s.value}</span>
            {s.hint && <span className="mt-0.5 block text-2xs text-faint">{s.hint}</span>}
          </>
        );
        return s.onClick ? (
          <button
            key={s.label}
            type="button"
            onClick={s.onClick}
            aria-pressed={!!s.active}
            className={cn("px-4 py-3 text-left transition-colors focus-visible:-outline-offset-2", s.active ? "bg-primary-soft shadow-[inset_0_-2px_0_var(--primary)] dark:bg-[color-mix(in_srgb,var(--primary)_16%,var(--surface))]" : "bg-surface hover:bg-hover")}
          >
            {body}
          </button>
        ) : (
          <div key={s.label} className="bg-surface px-4 py-3">
            {body}
          </div>
        );
      })}
    </div>
  );
}
