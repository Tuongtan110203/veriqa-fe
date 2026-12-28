"use client";
import * as React from "react";
import { cn } from "@/lib/utils";

/** Minimal TypeScript tokenizer for prototype syntax highlighting (no deps). */
const KEYWORDS = new Set([
  "import", "from", "export", "const", "let", "var", "async", "await", "function", "return", "if", "else", "for", "of", "in",
  "new", "class", "readonly", "private", "constructor", "type", "interface", "extends", "implements", "default", "as", "true",
  "false", "null", "undefined", "this", "typeof", "throw", "try", "catch", "VALUES", "INSERT", "INTO",
]);
const TYPES = new Set(["Page", "Locator", "string", "number", "boolean", "any", "Promise", "NextConfig"]);

type Tok = { t: string; c?: string };

function tokenizeLine(line: string): Tok[] {
  const out: Tok[] = [];
  const re = /(\/\/.*$|\/\*.*?\*\/|^\s*\*.*$|^\s*\/\*\*.*$)|('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`)|(\/(?:[^/\\\n]|\\.)+\/[gimsuy]*(?=[,)\s;]))|(\b\d[\d_]*(?:\.\d+)?\b)|([A-Za-z_$][\w$]*)(?=\s*\()|([A-Za-z_$][\w$]*)|(\s+)|(.)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(line))) {
    const [all, com, str, regex, num, fn, ident] = m;
    if (com) out.push({ t: all, c: "var(--tok-com)" });
    else if (str) out.push({ t: all, c: "var(--tok-str)" });
    else if (regex) out.push({ t: all, c: "var(--tok-str)" });
    else if (num) out.push({ t: all, c: "var(--tok-num)" });
    else if (fn) out.push({ t: all, c: KEYWORDS.has(fn) ? "var(--tok-kw)" : "var(--tok-fn)" });
    else if (ident) {
      if (KEYWORDS.has(ident)) out.push({ t: all, c: "var(--tok-kw)" });
      else if (TYPES.has(ident) || /^[A-Z]/.test(ident)) out.push({ t: all, c: "var(--tok-type)" });
      else out.push({ t: all });
    } else out.push({ t: all });
  }
  return out;
}

export function CodeView({
  code,
  className,
  highlightLines = [],
  startLine = 1,
  compact,
}: {
  code: string;
  className?: string;
  highlightLines?: number[];
  startLine?: number;
  compact?: boolean;
}) {
  const lines = React.useMemo(() => code.replace(/\n$/, "").split("\n").map(tokenizeLine), [code]);
  return (
    <div className={cn("overflow-auto bg-code font-mono text-[0.78125rem] leading-[1.25rem]", compact && "text-xs leading-[1.125rem]", className)}>
      <table className="w-full border-collapse">
        <tbody>
          {lines.map((toks, i) => {
            const n = i + startLine;
            const hl = highlightLines.includes(n);
            return (
              <tr key={i} className={cn(hl && "bg-fail/10")}>
                <td
                  className={cn(
                    "sticky left-0 w-10 select-none bg-code pr-3 text-right align-top text-faint/70",
                    hl && "border-l-2 border-fail bg-fail/10 text-fail"
                  )}
                >
                  {n}
                </td>
                <td className="whitespace-pre pr-6 align-top">
                  {toks.length === 0 ? " " : toks.map((tk, j) => (
                    <span key={j} style={tk.c ? { color: tk.c } : undefined}>
                      {tk.t}
                    </span>
                  ))}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
