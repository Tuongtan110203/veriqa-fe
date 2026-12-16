"use client";
import * as React from "react";
import { Bold, CheckSquare, Code, Italic, List, ListOrdered, Quote } from "lucide-react";
import { Textarea } from "@/components/ui/input";
import { Tooltip } from "@/components/ui/tooltip";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type Props = Omit<React.ComponentProps<typeof Textarea>, "onChange" | "value"> & {
  value: string;
  onValueChange: (next: string) => void;
  compact?: boolean;
};

/**
 * Textarea with Word/Markdown formatting toolbar (icon-only)
 * and automatic list continuation on Enter.
 */
export function ListTextarea({ value, onValueChange, className, onKeyDown, compact = false, ...rest }: Props) {
  const ref = React.useRef<HTMLTextAreaElement>(null);

  const setSelection = (start: number, end = start) => {
    requestAnimationFrame(() => {
      const el = ref.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(start, end);
    });
  };

  const wrapInline = (token: string, placeholder: string) => {
    const el = ref.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    const selected = value.slice(start, end);
    const inner = selected || placeholder;
    const inserted = `${token}${inner}${token}`;
    const next = value.slice(0, start) + inserted + value.slice(end);
    onValueChange(next);
    if (selected) {
      setSelection(start + inserted.length);
    } else {
      setSelection(start + token.length, start + token.length + inner.length);
    }
  };

  const applyLinePrefix = (mode: "ol" | "ul" | "todo" | "quote") => {
    const el = ref.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;

    const initialPrefix =
      mode === "ol" ? "1. " : mode === "todo" ? "- [ ] " : mode === "quote" ? "> " : "- ";

    if (!value) {
      onValueChange(initialPrefix);
      setSelection(initialPrefix.length);
      return;
    }

    const lineStart = value.lastIndexOf("\n", start - 1) + 1;
    const nextNewline = value.indexOf("\n", end);
    const lineEnd = nextNewline === -1 ? value.length : nextNewline;
    const block = value.slice(lineStart, lineEnd);
    const lines = block.split("\n");

    const matcher =
      mode === "ol"
        ? /^\d+\.\s/
        : mode === "todo"
          ? /^-\s\[[ xX]\]\s/
          : mode === "quote"
            ? /^>\s/
            : /^[-*•]\s(?!\[[ xX]\])/;

    const allMatch = lines.every((l) => matcher.test(l));

    let num = 1;
    if (mode === "ol" && !allMatch && lineStart > 0) {
      const prevLineStart = value.lastIndexOf("\n", lineStart - 2) + 1;
      const prevLine = value.slice(prevLineStart, lineStart - 1);
      const prevMatch = /^(\d+)\.\s/.exec(prevLine);
      if (prevMatch) num = Number(prevMatch[1]) + 1;
    }

    const transformed = lines
      .map((l) => {
        const clean = l.replace(/^(?:\d+\.\s+|-\s\[[ xX]\]\s+|[-*•]\s+|>\s+)/, "");
        if (allMatch) return clean;
        if (mode === "ol") return `${num++}. ${clean}`;
        if (mode === "todo") return `- [ ] ${clean}`;
        if (mode === "quote") return `> ${clean}`;
        return `- ${clean}`;
      })
      .join("\n");

    const next = value.slice(0, lineStart) + transformed + value.slice(lineEnd);
    onValueChange(next);
    setSelection(lineStart + transformed.length);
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
        onValueChange(value.slice(0, lineStart) + value.slice(start));
        setSelection(lineStart);
      } else {
        const insert = `\n${indent}${Number(numStr) + 1}. `;
        onValueChange(value.slice(0, start) + insert + value.slice(end));
        setSelection(start + insert.length);
      }
      return;
    }

    const todoMatch = /^(\s*)-\s\[[ xX]\]\s(.*)$/.exec(lineBeforeCursor);
    if (todoMatch) {
      e.preventDefault();
      const [, indent, content] = todoMatch;
      if (content.trim() === "") {
        onValueChange(value.slice(0, lineStart) + value.slice(start));
        setSelection(lineStart);
      } else {
        const insert = `\n${indent}- [ ] `;
        onValueChange(value.slice(0, start) + insert + value.slice(end));
        setSelection(start + insert.length);
      }
      return;
    }

    const ulMatch = /^(\s*)([-*•>])\s(.*)$/.exec(lineBeforeCursor);
    if (ulMatch) {
      e.preventDefault();
      const [, indent, bullet, content] = ulMatch;
      if (content.trim() === "") {
        onValueChange(value.slice(0, lineStart) + value.slice(start));
        setSelection(lineStart);
      } else {
        const insert = `\n${indent}${bullet} `;
        onValueChange(value.slice(0, start) + insert + value.slice(end));
        setSelection(start + insert.length);
      }
    }
  };

  const tools = [
    { key: "bold", label: t("Bold"), icon: Bold, onClick: () => wrapInline("**", "bold") },
    { key: "italic", label: t("Italic"), icon: Italic, onClick: () => wrapInline("*", "italic") },
    { key: "code", label: t("Code"), icon: Code, onClick: () => wrapInline("`", "code") },
    { key: "ol", label: t("Numbered list"), icon: ListOrdered, onClick: () => applyLinePrefix("ol") },
    { key: "ul", label: t("Bullet list"), icon: List, onClick: () => applyLinePrefix("ul") },
    { key: "todo", label: t("Checklist"), icon: CheckSquare, onClick: () => applyLinePrefix("todo") },
    { key: "quote", label: t("Quote"), icon: Quote, onClick: () => applyLinePrefix("quote") },
  ];

  return (
    <div className="overflow-hidden rounded-md border border-border-strong bg-surface focus-within:border-foreground/50">
      <div className={cn("flex flex-wrap items-center gap-0.5 border-b border-border bg-elevated/40 px-1.5", compact ? "py-0.5" : "py-1")}>
        {tools.map((tool) => (
          <Tooltip key={tool.key} content={tool.label}>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={tool.onClick}
              aria-label={tool.label}
              className="inline-flex size-6 items-center justify-center rounded text-muted-foreground transition hover:bg-hover hover:text-foreground"
            >
              <tool.icon className="size-3.5" />
            </button>
          </Tooltip>
        ))}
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
