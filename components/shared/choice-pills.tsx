"use client";
import { cn } from "@/lib/utils";

/** One of a few choices, all in sight. */
export function ChoicePills<T extends string>({ label, value, options, disabled, onChange }: { label: string; value: T; options: { value: T; label: string }[]; disabled?: boolean; onChange: (value: T) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          disabled={disabled}
          onClick={() => onChange(o.value)}
          className={cn(
            "rounded-md border px-2.5 py-1.5 text-sm transition enabled:hover:bg-hover disabled:opacity-60",
            value === o.value ? "border-primary bg-primary/10 text-foreground" : "border-border text-muted-foreground",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
