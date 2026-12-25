import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * The card every Settings tab sits in: a header (title, description, actions) over a divider, then the body.
 * Same look as the General, Workspace and Profile tabs, so no tab floats on the bare page.
 */
export function SettingsSection({
  title,
  description,
  actions,
  children,
  className,
}: {
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className="rounded-xl border border-border bg-surface">
      <header className="flex flex-wrap items-start justify-between gap-3 sm:flex-nowrap sm:gap-6 border-b border-border px-5 py-4">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold">{title}</h2>
          {description && <p className="mt-0.5 text-xs leading-5 text-muted-foreground">{description}</p>}
        </div>
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      </header>
      <div className={cn("space-y-5 p-5", className)}>{children}</div>
    </section>
  );
}
