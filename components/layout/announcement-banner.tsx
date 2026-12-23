"use client";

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

/** One message from the Veriqa team: a slim bar above the page (also its preview in the admin site). */
export function AnnouncementBanner({ title, body, tone, linkUrl, linkLabel, onDismiss, className }: { title: string; body?: string | null; tone: BannerTone; linkUrl?: string | null; linkLabel?: string | null; onDismiss?: () => void; className?: string }) {
  const s = TONE[tone];
  const external = !!linkUrl && /^https:\/\//.test(linkUrl);
  return (
    <div role="status" className={cn("flex items-start gap-3 rounded-xl border px-4 py-2.5 text-[13.5px] leading-5", s.box, className)}>
      <s.icon className={cn("mt-0.5 size-4 shrink-0", s.iconColor)} />
      <p className="min-w-0 flex-1">
        <span className="font-semibold">{title}</span>
        {body && <span className="opacity-80"> — {body}</span>}
        {linkUrl &&
          (external ? (
            <a href={linkUrl} target="_blank" rel="noopener noreferrer" className="ml-2 inline-flex items-center gap-1 font-semibold underline-offset-2 hover:underline">
              {linkLabel || t("Learn more")} <ArrowRight className="size-3.5" />
            </a>
          ) : (
            <Link href={linkUrl} className="ml-2 inline-flex items-center gap-1 font-semibold underline-offset-2 hover:underline">
              {linkLabel || t("Learn more")} <ArrowRight className="size-3.5" />
            </Link>
          ))}
      </p>
      {onDismiss && (
        <button onClick={onDismiss} aria-label={t("Dismiss")} className="-mr-1 rounded-md p-1 opacity-60 transition hover:bg-black/5 hover:opacity-100 dark:hover:bg-white/10">
          <X className="size-3.5" />
        </button>
      )}
    </div>
  );
}
