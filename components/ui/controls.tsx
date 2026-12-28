"use client";
import * as React from "react";
import { Checkbox as CB, Switch as SW, Progress as PR } from "radix-ui";
import { Check, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

function Checkbox({ className, ...props }: React.ComponentProps<typeof CB.Root>) {
  return (
    <CB.Root
      className={cn(
        "peer flex size-4 shrink-0 items-center justify-center rounded-[4px] border border-border-strong bg-surface transition-colors duration-150 hover:border-faint data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-white data-[state=indeterminate]:border-primary data-[state=indeterminate]:bg-primary data-[state=indeterminate]:text-white",
        className
      )}
      {...props}
    >
      <CB.Indicator>
        {props.checked === "indeterminate" ? (
          <Minus className="size-2.5" strokeWidth={3} />
        ) : (
          <Check className="size-2.5" strokeWidth={3} />
        )}
      </CB.Indicator>
    </CB.Root>
  );
}

function Switch({ className, ...props }: React.ComponentProps<typeof SW.Root>) {
  return (
    <SW.Root
      className={cn(
        "peer inline-flex h-5 w-9 shrink-0 items-center rounded-full border border-transparent bg-border-strong transition-colors duration-200 data-[state=checked]:bg-primary",
        className
      )}
      {...props}
    >
      <SW.Thumb className="pointer-events-none block size-4 translate-x-[2px] rounded-full bg-white shadow-sm transition-transform duration-200 ease-out data-[state=checked]:translate-x-[1.0625rem]" />
    </SW.Root>
  );
}

function Progress({
  className,
  value = 0,
  indicatorClassName,
  ...props
}: React.ComponentProps<typeof PR.Root> & { indicatorClassName?: string }) {
  return (
    <PR.Root className={cn("relative h-1.5 w-full overflow-hidden rounded-full bg-elevated", className)} value={value} {...props}>
      <PR.Indicator
        className={cn("h-full rounded-full bg-primary transition-[width] duration-500 ease-out", indicatorClassName)}
        style={{ width: `${value ?? 0}%` }}
      />
    </PR.Root>
  );
}

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("skeleton rounded-md", className)} {...props} />;
}

function Separator({ className, vertical, ...props }: React.ComponentProps<"div"> & { vertical?: boolean }) {
  return <div role="separator" className={cn("shrink-0 bg-border", vertical ? "h-4 w-px" : "h-px w-full", className)} {...props} />;
}

export { Checkbox, Switch, Progress, Skeleton, Separator };
