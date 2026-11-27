"use client";
import * as React from "react";
import { Popover as PP } from "radix-ui";
import { cn } from "@/lib/utils";

const Popover = PP.Root;
const PopoverTrigger = PP.Trigger;
const PopoverClose = PP.Close;

function PopoverContent({ className, align = "end", sideOffset = 6, ...props }: React.ComponentProps<typeof PP.Content>) {
  return (
    <PP.Portal>
      <PP.Content
        align={align}
        sideOffset={sideOffset}
        className={cn(
          "z-50 rounded-md border border-border-strong bg-surface shadow-pop outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-[0.98]",
          className
        )}
        {...props}
      />
    </PP.Portal>
  );
}

export { Popover, PopoverTrigger, PopoverContent, PopoverClose };
