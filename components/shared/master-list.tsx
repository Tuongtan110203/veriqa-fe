import * as React from "react";
import { cn } from "@/lib/utils";

/** The list beside a detail pane: a card that stays in view and scrolls on its own. */
export function MasterList({ label, header, children, className }: { label: string; header?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <aside
      aria-label={label}
      className={cn("flex flex-col overflow-hidden rounded-xl border border-border bg-surface lg:sticky lg:top-4 lg:max-h-[calc(100dvh-6.5rem)]", className)}
    >
      {header && <div className="border-b border-border p-3">{header}</div>}
      <div className="max-h-[60vh] min-h-0 flex-1 overflow-y-auto lg:max-h-none">{children}</div>
    </aside>
  );
}

/** One row of the list; the open one is tinted with a bar on its left. */
export function MasterRow({ active, className, ...props }: React.ComponentProps<"button"> & { active: boolean }) {
  return (
    <button
      type="button"
      aria-current={active || undefined}
      className={cn(
        "block w-full border-b border-border px-4 py-3 text-left transition-colors last:border-0 focus-visible:-outline-offset-2",
        active ? "bg-primary-soft shadow-[inset_3px_0_0_var(--primary)]" : "hover:bg-hover/60",
        className,
      )}
      {...props}
    />
  );
}

/** Filter chips over the list. */
export function FilterChips<T extends string>({ value, onChange, items, label }: { value: T; onChange: (v: T) => void; items: { value: T; label: string; count?: number }[]; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1">
      {items.map((f) => (
        <button
          key={f.value}
          type="button"
          aria-pressed={value === f.value}
          onClick={() => onChange(f.value)}
          className={cn(
            "inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-full px-2 text-2xs font-medium transition-colors",
            value === f.value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-hover hover:text-foreground",
          )}
        >
          {f.label}
          {f.count !== undefined && <span className="tabular opacity-70">{f.count}</span>}
        </button>
      ))}
    </div>
  );
}
