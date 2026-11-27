import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 whitespace-nowrap rounded-sm border px-1.5 h-5 text-2xs font-medium [&_svg]:size-3 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "border-border-strong bg-elevated text-foreground",
        outline: "border-border text-muted-foreground",
        pass: "border-pass/25 bg-pass/10 text-pass",
        fail: "border-fail/25 bg-fail/10 text-fail",
        flaky: "border-flaky/25 bg-flaky/10 text-flaky",
        run: "border-run/25 bg-run/10 text-run",
        skip: "border-skip/25 bg-skip/10 text-muted-foreground",
        ai: "border-ai-border bg-ai-soft text-ai",
      },
    },
    defaultVariants: { variant: "default" },
  }
);

function Badge({ className, variant, ...props }: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
