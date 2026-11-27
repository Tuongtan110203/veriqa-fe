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
      <TP.Trigger asChild>{withAccessibleName(children, content)}</TP.Trigger>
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

/** True when a node renders visible text of its own (a string/number child anywhere below it). */
function hasText(node: React.ReactNode): boolean {
  return React.Children.toArray(node).some((c) =>
    typeof c === "string" || typeof c === "number"
      ? String(c).trim().length > 0
      : React.isValidElement<{ children?: React.ReactNode }>(c) && hasText(c.props.children)
  );
}

/**
 * Radix only links tooltip text to its trigger (aria-describedby) while the tooltip is open, so an
 * icon-only button wrapped in a Tooltip has no accessible name for screen readers. When the trigger has
 * no visible text and no name of its own, use the tooltip text as its aria-label.
 */
function withAccessibleName(children: React.ReactNode, content: React.ReactNode) {
  if (typeof content !== "string" || !React.isValidElement<Record<string, unknown>>(children)) return children;
  const p = children.props;
  if (p["aria-label"] || p["aria-labelledby"] || hasText(p.children as React.ReactNode)) return children;
  return React.cloneElement(children, { "aria-label": content });
}

export { Tooltip, TooltipProvider };
