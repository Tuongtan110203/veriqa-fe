"use client";
import * as React from "react";
import { Tooltip as TP } from "radix-ui";
import { cn } from "@/lib/utils";

const TooltipProvider = TP.Provider;

function Tooltip({
  children,
  content,
  side = "top",
  shortcut,
  className,
}: {
  children: React.ReactNode;
  content: React.ReactNode;
  side?: "top" | "right" | "bottom" | "left";
  shortcut?: string;
  className?: string;
}) {
  return (
    <TP.Root>
      <TP.Trigger asChild>{children}</TP.Trigger>
      <TP.Portal>
        <TP.Content
          side={side}
          sideOffset={6}
          className={cn(
            "z-[60] flex max-w-xs items-center gap-2 rounded-md border border-border-strong bg-elevated px-2 py-1 text-xs text-foreground shadow-pop data-[state=delayed-open]:animate-in data-[state=delayed-open]:fade-in-0 data-[state=delayed-open]:zoom-in-95",
            className
          )}
        >
          {content}
          {shortcut && <span className="font-mono text-2xs text-faint">{shortcut}</span>}
        </TP.Content>
      </TP.Portal>
    </TP.Root>
  );
}

export { Tooltip, TooltipProvider };
