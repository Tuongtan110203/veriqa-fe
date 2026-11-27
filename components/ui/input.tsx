import * as React from "react";
import { cn } from "@/lib/utils";

function Input({ className, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      className={cn(
        "flex h-9 w-full min-w-0 rounded-md border border-input bg-surface px-3 text-sm text-foreground placeholder:text-faint outline-none transition-[border,box-shadow] focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20 aria-invalid:border-fail aria-invalid:ring-fail/20 disabled:opacity-50",
        className
      )}
      {...props}
    />
  );
}

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn(
        "flex min-h-20 w-full rounded-md border border-input bg-surface px-2.5 py-2 text-sm text-foreground placeholder:text-faint outline-none transition-[border,box-shadow] focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20 aria-invalid:border-fail resize-none",
        className
      )}
      {...props}
    />
  );
}

function Label({ className, ...props }: React.ComponentProps<"label">) {
  return <label className={cn("text-xs font-medium text-foreground", className)} {...props} />;
}

function Kbd({ className, ...props }: React.ComponentProps<"kbd">) {
  return (
    <kbd
      className={cn(
        "inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-[4px] border border-border-strong bg-elevated px-1 font-mono text-[10px] text-muted-foreground",
        className
      )}
      {...props}
    />
  );
}

export { Input, Textarea, Label, Kbd };
