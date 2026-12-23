import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";

/** Single shimmer bar reusing `.skeleton` defined in app/globals.css. */
export function SkeletonBlock({ className }: { className?: string }) {
  return <div className={cn("skeleton rounded-lg", className)} aria-hidden="true" />;
}

export function TabPanelSkeleton() {
  return (
    <div className="mt-5 space-y-3" role="status" aria-busy="true" aria-label={t("Loading preview tab")}>
      <div className="grid gap-3 sm:grid-cols-3">
        <SkeletonBlock className="h-20 rounded-xl" />
        <SkeletonBlock className="h-20 rounded-xl" />
        <SkeletonBlock className="h-20 rounded-xl" />
      </div>
      <div className="space-y-2 pt-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex items-center gap-3 rounded-xl border border-border/70 p-3">
            <SkeletonBlock className="h-5 w-16 rounded-full" />
            <SkeletonBlock className="h-4 flex-1" />
            <SkeletonBlock className="h-6 w-20 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Layout-matched skeleton for Testimonials, FAQ, and Final CTA. */
export function SocialProofFaqSkeleton() {
  return (
    <div
      className="mx-auto max-w-6xl px-4 py-20 sm:px-6"
      role="status"
      aria-busy="true"
      aria-label={t("Loading FAQ")}
    >
      {/* FAQ skeleton with matching anchor id="faq" so header navigation always finds it */}
      <div id="faq" className="mx-auto mt-20 max-w-3xl scroll-mt-20">
        <SkeletonBlock className="mx-auto h-8 w-64" />
        <div className="mt-6 divide-y divide-border rounded-2xl border border-border bg-surface">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex items-center justify-between gap-4 px-5 py-4">
              <SkeletonBlock className="h-5 w-3/4" />
              <SkeletonBlock className="size-4 rounded" />
            </div>
          ))}
        </div>
      </div>

      <div className="mt-20 rounded-3xl border border-border bg-surface p-10">
        <SkeletonBlock className="mx-auto h-6 w-40 rounded-full" />
        <SkeletonBlock className="mx-auto mt-4 h-10 w-2/3" />
        <SkeletonBlock className="mx-auto mt-3 h-5 w-1/2" />
        <div className="mt-7 flex justify-center gap-3">
          <SkeletonBlock className="h-11 w-44 rounded-lg" />
          <SkeletonBlock className="h-11 w-40 rounded-lg" />
        </div>
      </div>
    </div>
  );
}
