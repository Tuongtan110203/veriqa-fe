import * as React from "react";
import { AlertTriangle, CheckCircle2, Info, Sparkles, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

type Tone = "info" | "ai" | "pass" | "warn" | "fail";

const TONE: Record<Tone, { box: string; icon: string; I: typeof Info }> = {
  info: { box: "border-border bg-elevated/60", icon: "text-muted-foreground", I: Info },
  ai: { box: "border-border bg-elevated/60", icon: "text-primary dark:text-ring", I: Sparkles },
  pass: { box: "border-pass/25 bg-pass/[0.06]", icon: "text-pass", I: CheckCircle2 },
  warn: { box: "border-warn/25 bg-warn/[0.06]", icon: "text-warn", I: AlertTriangle },
  fail: { box: "border-fail/25 bg-fail/[0.06]", icon: "text-fail", I: XCircle },
};

/** A message inside a page: an icon in the tone's colour, an optional bold first line, the text and an action. */
export function Notice({
  tone = "info",
  icon,
  title,
  children,
  action,
  className,
}: {
  tone?: Tone;
  icon?: React.ReactNode;
  title?: React.ReactNode;
  children?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  const s = TONE[tone];
  return (
    <div role={tone === "fail" ? "alert" : undefined} className={cn("flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-[0.8125rem] leading-5", s.box, className)}>
      <span aria-hidden className={cn("mt-0.5 shrink-0 [&_svg]:size-4", s.icon)}>{icon ?? <s.I />}</span>
      <div className="min-w-0 flex-1">
        {title && <span className="font-medium text-foreground">{title}</span>}
        {title && children ? " " : null}
        {children && <span className="text-muted-foreground">{children}</span>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
