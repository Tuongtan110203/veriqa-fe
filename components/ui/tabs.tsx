"use client";
import * as React from "react";
import { Tabs as TabsPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";

const Tabs = TabsPrimitive.Root;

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
          variant === "underline" ? "w-full gap-5 border-b border-border" : "gap-0.5 rounded-md border border-border bg-elevated p-0.5",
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
          ? "-mb-px h-9 border-b-2 border-transparent text-sm data-[state=active]:border-primary data-[state=active]:text-foreground"
          : "h-6 rounded-[4px] px-2 text-xs data-[state=active]:bg-surface data-[state=active]:text-foreground data-[state=active]:shadow-[0_1px_2px_rgb(0_0_0/0.15),0_0_0_1px_var(--border)]",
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
