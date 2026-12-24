"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, CircleCheck, Info, TriangleAlert, X } from "lucide-react";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export type BannerTone = "info" | "warning" | "success";

const TONE: Record<BannerTone, { box: string; icon: React.ComponentType<{ className?: string }>; iconColor: string }> = {
  info: { box: "border-indigo-200/80 bg-indigo-50/90 text-indigo-950 dark:border-indigo-500/25 dark:bg-indigo-500/10 dark:text-indigo-100", icon: Info, iconColor: "text-indigo-600 dark:text-indigo-300" },
  warning: { box: "border-amber-200/80 bg-amber-50/90 text-amber-950 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-100", icon: TriangleAlert, iconColor: "text-amber-600 dark:text-amber-300" },
  success: { box: "border-emerald-200/80 bg-emerald-50/90 text-emerald-950 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-100", icon: CircleCheck, iconColor: "text-emerald-600 dark:text-emerald-300" },
};

/**
 * One message from the Veriqa team: a one-line bar above the page (also its preview in the admin site).
 * A long message is cut to one line; clicking it shows all of it.
 */
export function AnnouncementBanner({ title, body, tone, linkUrl, linkLabel, onDismiss, className }: { title: string; body?: string | null; tone: BannerTone; linkUrl?: string | null; linkLabel?: string | null; onDismiss?: () => void; className?: string }) {
  const s = TONE[tone];
  const [open, setOpen] = React.useState(false);
  const external = !!linkUrl && /^https:\/\//.test(linkUrl);
  const linkClass = "inline-flex shrink-0 items-center gap-1 whitespace-nowrap font-semibold underline-offset-2 hover:underline";
  return (
    <div role="status" className={cn("flex items-center gap-2.5 rounded-lg border px-3 py-1.5 text-[13px] leading-5", s.box, className)}>
      <s.icon className={cn("size-4 shrink-0", s.iconColor)} />
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        title={open ? undefined : [title, body].filter(Boolean).join(" — ")}
        className={cn("min-w-0 flex-1 text-left", open ? "whitespace-normal" : "truncate")}
      >
        <span className="font-semibold">{title}</span>
        {body && <span className="opacity-80"> — {body}</span>}
      </button>
      {linkUrl &&
        (external ? (
          <a href={linkUrl} target="_blank" rel="noopener noreferrer" className={linkClass}>
            {linkLabel || t("Learn more")} <ArrowRight className="size-3.5" />
          </a>
        ) : (
          <Link href={linkUrl} className={linkClass}>
            {linkLabel || t("Learn more")} <ArrowRight className="size-3.5" />
          </Link>
        ))}
      {onDismiss && (
        <button onClick={onDismiss} aria-label={t("Dismiss")} className="-mr-1 shrink-0 rounded-md p-1 opacity-60 transition hover:bg-black/5 hover:opacity-100 dark:hover:bg-white/10">
          <X className="size-3.5" />
        </button>
      )}
    </div>
  );
}
