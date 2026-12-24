import * as React from "react";
import { cn } from "@/lib/utils";

export type GettingStartedStep = { title: string; text: string; action?: React.ReactNode };

/** The first-time guide of a page with no data yet: numbered steps, each with an optional action. */
export function GettingStarted({
  icon,
  title,
  description,
  steps,
  className,
}: {
  icon: React.ReactNode;
  title: string;
  description?: string;
  steps: GettingStartedStep[];
  className?: string;
}) {
  return (
    <section className={cn("rounded-xl border border-border bg-surface p-6", className)}>
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary dark:text-ring [&_svg]:size-5">{icon}</span>
        <div className="min-w-0">
          <h2 className="text-base font-semibold tracking-tight">{title}</h2>
          {description && <p className="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground">{description}</p>}
        </div>
      </div>
      <ol className="mt-6 grid gap-3 md:grid-cols-3">
        {steps.map((s, i) => (
          <li key={s.title} className="flex flex-col rounded-lg border border-border bg-elevated/30 p-4">
            <span className="tabular grid size-6 place-items-center rounded-full bg-primary text-2xs font-semibold text-primary-foreground">{i + 1}</span>
            <span className="mt-3 text-sm font-medium">{s.title}</span>
            <span className="mt-1 flex-1 text-xs leading-5 text-muted-foreground">{s.text}</span>
            {s.action && <span className="mt-3">{s.action}</span>}
          </li>
        ))}
      </ol>
    </section>
  );
}
