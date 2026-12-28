import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex h-[1.375rem] items-center gap-1 whitespace-nowrap rounded-tag border px-1.5 text-2xs font-medium [&_svg]:size-3 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "border-transparent bg-elevated text-foreground",
        outline: "border-border bg-surface text-muted-foreground",
        pass: "border-transparent bg-pass/10 text-pass",
        fail: "border-transparent bg-fail/10 text-fail",
        flaky: "border-transparent bg-flaky/10 text-flaky",
        run: "border-transparent bg-run/10 text-run",
        skip: "border-transparent bg-skip/10 text-muted-foreground",
        ai: "border-transparent bg-ai-soft text-ai",
      },
    },
    defaultVariants: { variant: "default" },
  }
);

function Badge({ className, variant, ...props }: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
