"use client";
import * as React from "react";
import { Tabs as TabsPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";

/** Root never grows wider than its container, so long tab rows scroll instead of pushing the page sideways. */
function Tabs({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Root>) {
  return <TabsPrimitive.Root className={cn("min-w-0 max-w-full", className)} {...props} />;
}

type Variant = "underline" | "segmented";
const VariantContext = React.createContext<Variant>("underline");

/** Underline tabs (default) or segmented control tabs */
function TabsList({
  className,
  variant = "underline",
  ...props
}: React.ComponentProps<typeof TabsPrimitive.List> & { variant?: Variant }) {
  return (
    <VariantContext.Provider value={variant}>
      <TabsPrimitive.List
        className={cn(
          "inline-flex items-center",
          variant === "underline" ? "w-full gap-6 border-b border-border" : "max-w-full gap-0.5 overflow-x-auto rounded-lg border border-border bg-elevated p-0.5",
          className
        )}
        {...props}
      />
    </VariantContext.Provider>
  );
}
function TabsTrigger({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  const variant = React.useContext(VariantContext);
  return (
    <TabsPrimitive.Trigger
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap font-medium text-muted-foreground outline-none transition-colors hover:text-foreground disabled:opacity-50 [&_svg]:size-3.5",
        variant === "underline"
          ? "-mb-px h-10 border-b-2 border-transparent text-sm data-[state=active]:border-primary data-[state=active]:text-foreground"
          : "h-7 rounded-md px-2.5 text-xs data-[state=active]:bg-surface data-[state=active]:text-foreground data-[state=active]:shadow-[0_1px_2px_rgb(24_24_27/0.08),0_0_0_1px_var(--border)]",
        className
      )}
      {...props}
    />
  );
}
function TabsContent({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content
      className={cn("outline-none duration-200 data-[state=active]:animate-in data-[state=active]:fade-in-0", className)}
      {...props}
    />
  );
}

export { Tabs, TabsList, TabsTrigger, TabsContent };
