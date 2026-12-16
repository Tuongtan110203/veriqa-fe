"use client";
import * as React from "react";
import { List, ListOrdered } from "lucide-react";
import { Textarea } from "@/components/ui/input";
import { Tooltip } from "@/components/ui/tooltip";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type Props = Omit<React.ComponentProps<typeof Textarea>, "onChange" | "value"> & {
  value: string;
  onValueChange: (next: string) => void;
};

/**
 * Textarea with Word-style bullet (UL) & numbered (OL) quick buttons
 * and automatic list continuation on Enter.
 */
export function ListTextarea({ value, onValueChange, className, onKeyDown, ...rest }: Props) {
  const ref = React.useRef<HTMLTextAreaElement>(null);

  const setCursor = (pos: number) => {
    requestAnimationFrame(() => {
      const el = ref.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(pos, pos);
    });
  };

  const applyList = (mode: "ol" | "ul") => {
    const el = ref.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;

    if (!value) {
      const prefix = mode === "ol" ? "1. " : "- ";
      onValueChange(prefix);
      setCursor(prefix.length);
      return;
    }

    const lineStart = value.lastIndexOf("\n", start - 1) + 1;
    const nextNewline = value.indexOf("\n", end);
    const lineEnd = nextNewline === -1 ? value.length : nextNewline;
    const block = value.slice(lineStart, lineEnd);
    const lines = block.split("\n");

    const allMatch =
      mode === "ol"
        ? lines.every((l) => /^\d+\.\s/.test(l))
        : lines.every((l) => /^[-*•]\s/.test(l));

    let num = 1;
    if (mode === "ol" && !allMatch && lineStart > 0) {
      const prevLineStart = value.lastIndexOf("\n", lineStart - 2) + 1;
      const prevLine = value.slice(prevLineStart, lineStart - 1);
      const prevMatch = /^(\d+)\.\s/.exec(prevLine);
      if (prevMatch) num = Number(prevMatch[1]) + 1;
    }

    const transformed = lines
      .map((l) => {
        const clean = l.replace(/^(?:\d+\.\s+|[-*•]\s+)/, "");
        if (allMatch) return clean;
        return mode === "ol" ? `${num++}. ${clean}` : `- ${clean}`;
      })
      .join("\n");

    const next = value.slice(0, lineStart) + transformed + value.slice(lineEnd);
    onValueChange(next);
    setCursor(lineStart + transformed.length);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented || e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;

    const el = e.currentTarget;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    if (start !== end) return;

    const lineStart = value.lastIndexOf("\n", start - 1) + 1;
    const lineBeforeCursor = value.slice(lineStart, start);

    const olMatch = /^(\s*)(\d+)\.\s(.*)$/.exec(lineBeforeCursor);
    if (olMatch) {
      e.preventDefault();
      const [, indent, numStr, content] = olMatch;
      if (content.trim() === "") {
        const next = value.slice(0, lineStart) + value.slice(start);
        onValueChange(next);
        setCursor(lineStart);
      } else {
        const insert = `\n${indent}${Number(numStr) + 1}. `;
        const next = value.slice(0, start) + insert + value.slice(end);
        onValueChange(next);
        setCursor(start + insert.length);
      }
      return;
    }

    const ulMatch = /^(\s*)([-*•])\s(.*)$/.exec(lineBeforeCursor);
    if (ulMatch) {
      e.preventDefault();
      const [, indent, bullet, content] = ulMatch;
      if (content.trim() === "") {
        const next = value.slice(0, lineStart) + value.slice(start);
        onValueChange(next);
        setCursor(lineStart);
      } else {
        const insert = `\n${indent}${bullet} `;
        const next = value.slice(0, start) + insert + value.slice(end);
        onValueChange(next);
        setCursor(start + insert.length);
      }
    }
  };

  return (
    <div className="overflow-hidden rounded-md border border-border-strong bg-surface focus-within:border-foreground/50">
      <div className="flex items-center gap-1 border-b border-border bg-elevated/40 px-2 py-1">
        <Tooltip content={t("Numbered list (auto-increment on Enter)")}>
          <button
            type="button"
            onClick={() => applyList("ol")}
            aria-label={t("Numbered list")}
            className="inline-flex h-6 items-center gap-1 rounded px-1.5 text-xs text-muted-foreground transition hover:bg-hover hover:text-foreground"
          >
            <ListOrdered className="size-3.5" />
            <span>1. 2. 3.</span>
          </button>
        </Tooltip>
        <Tooltip content={t("Bullet list")}>
          <button
            type="button"
            onClick={() => applyList("ul")}
            aria-label={t("Bullet list")}
            className="inline-flex h-6 items-center gap-1 rounded px-1.5 text-xs text-muted-foreground transition hover:bg-hover hover:text-foreground"
          >
            <List className="size-3.5" />
            <span>•</span>
          </button>
        </Tooltip>
      </div>
      <Textarea
        ref={ref}
        value={value}
        onChange={(e) => onValueChange(e.target.value)}
        onKeyDown={handleKeyDown}
        className={cn("rounded-none border-0 focus-visible:ring-0", className)}
        {...rest}
      />
    </div>
  );
}
