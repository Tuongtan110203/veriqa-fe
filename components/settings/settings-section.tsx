"use client";
import * as React from "react";
import { FolderKanban } from "lucide-react";
import { EmptyState } from "@/components/shared/primitives";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { sectionOf } from "./sections";

/** One Settings page: the section's name as the title, its main action beside it, then cards. */
export function SettingsPage({
  id,
  scope,
  actions,
  children,
}: {
  /** Section id from `sections.ts`: title and description come from there. */
  id: string;
  /** What the settings apply to, e.g. the project's name. */
  scope?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const section = sectionOf(id);
  return (
    <>
      <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 pb-1">
        <div className="min-w-0 flex-1 basis-72">
          <h1 className="text-lg font-semibold leading-7 tracking-[-0.015em]">{t(section.label)}</h1>
          <p className="max-w-2xl text-xs leading-5 text-muted-foreground">
            {scope && <span className="font-medium text-foreground">{scope} · </span>}
            {t(section.description)}
          </p>
        </div>
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      </header>
      {children}
    </>
  );
}

/** A project setting without a project chosen in the sidebar. */
export function SettingsNoProject({ id, text }: { id: string; text: string }) {
  return (
    <SettingsPage id={id}>
      <SettingsCard flush>
        <EmptyState icon={<FolderKanban />} title={t("No project selected")} description={text} />
      </SettingsCard>
    </SettingsPage>
  );
}

/** The card of a Settings page: header (title, description, actions), body, and a footer for the save button. */
export function SettingsCard({
  title,
  description,
  actions,
  children,
  footer,
  flush,
  className,
}: {
  title?: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  /** The rows inside bring their own padding. */
  flush?: boolean;
  className?: string;
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-border bg-surface">
      {(title || actions) && (
        <header className="flex min-h-12 flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-border px-5 py-3 sm:flex-nowrap">
          <div className="min-w-0">
            <h2 className="flex flex-wrap items-center gap-2 text-sm font-semibold leading-5">{title}</h2>
            {description && <p className="mt-0.5 max-w-2xl text-xs leading-5 text-muted-foreground">{description}</p>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={cn(!flush && "p-5", className)}>{children}</div>
      {footer && <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-border bg-elevated/50 px-5 py-3">{footer}</footer>}
    </section>
  );
}

/** Label and hint on the left, the control on the right. Put the rows in a `divide-y` list. */
export function SettingsRow({ label, hint, htmlFor, children }: { label: string; hint?: string; /** id of the field, so the label belongs to it */ htmlFor?: string; children: React.ReactNode }) {
  const Label = htmlFor ? "label" : "div";
  return (
    <div className="grid gap-2 px-5 py-3.5 sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] sm:items-center sm:gap-8">
      <div>
        <Label htmlFor={htmlFor} className="block text-[0.8125rem] font-medium leading-5">{label}</Label>
        {hint && <div className="text-xs leading-5 text-muted-foreground">{hint}</div>}
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
