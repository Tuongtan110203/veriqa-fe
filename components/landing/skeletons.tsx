import { cn } from "@/lib/utils";

/** Single shimmer bar reusing `.skeleton` defined in app/globals.css. */
export function SkeletonBlock({ className }: { className?: string }) {
  return <div className={cn("skeleton rounded-lg", className)} aria-hidden="true" />;
}

/** Layout-matched skeleton for the 6-card Bento Showcase (prevents CLS). */
export function BentoShowcaseSkeleton() {
  return (
    <div
      className="mx-auto max-w-6xl px-4 py-20 sm:px-6"
      role="status"
      aria-busy="true"
      aria-label="Loading platform capabilities"
    >
      <div className="mx-auto max-w-2xl text-center">
        <SkeletonBlock className="mx-auto h-6 w-36 rounded-full" />
        <SkeletonBlock className="mx-auto mt-4 h-9 w-4/5" />
        <SkeletonBlock className="mx-auto mt-3 h-5 w-2/3" />
      </div>
      <div className="mt-12 grid gap-4 md:grid-cols-6">
        <div className="rounded-2xl border border-border bg-surface p-6 md:col-span-3">
          <SkeletonBlock className="h-5 w-28 rounded-full" />
          <SkeletonBlock className="mt-4 h-6 w-3/4" />
          <SkeletonBlock className="mt-2 h-4 w-full" />
          <div className="mt-5 space-y-2.5">
            <SkeletonBlock className="h-11 w-full rounded-xl" />
            <SkeletonBlock className="h-11 w-full rounded-xl" />
            <SkeletonBlock className="h-11 w-full rounded-xl" />
          </div>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-6 md:col-span-3">
          <SkeletonBlock className="h-5 w-28 rounded-full" />
          <SkeletonBlock className="mt-4 h-6 w-2/3" />
          <SkeletonBlock className="mt-2 h-4 w-5/6" />
          <div className="mt-5 space-y-3 rounded-xl border border-border bg-elevated/50 p-4">
            <SkeletonBlock className="h-4 w-full" />
            <SkeletonBlock className="h-3 w-4/5" />
            <SkeletonBlock className="h-3 w-3/5" />
            <SkeletonBlock className="h-16 w-full rounded-lg" />
          </div>
        </div>
        {[2, 2, 2].map((cols, i) => (
          <div key={i} className={cn("rounded-2xl border border-border bg-surface p-6", cols === 2 ? "md:col-span-2" : "md:col-span-3")}>
            <SkeletonBlock className="h-5 w-24 rounded-full" />
            <SkeletonBlock className="mt-4 h-6 w-4/5" />
            <SkeletonBlock className="mt-2 h-4 w-full" />
            <SkeletonBlock className="mt-5 h-24 w-full rounded-xl" />
          </div>
        ))}
        <div className="rounded-2xl border border-border bg-surface p-6 md:col-span-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex-1 space-y-2">
              <SkeletonBlock className="h-5 w-24 rounded-full" />
              <SkeletonBlock className="h-6 w-1/2" />
              <SkeletonBlock className="h-4 w-2/3" />
            </div>
            <div className="flex gap-2">
              <SkeletonBlock className="size-10 rounded-full" />
              <SkeletonBlock className="size-10 rounded-full" />
              <SkeletonBlock className="size-10 rounded-full" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Layout-matched skeleton for the 3-step Workflow + Interactive Sandbox. */
export function WorkflowSandboxSkeleton() {
  return (
    <div
      className="mx-auto max-w-6xl px-4 py-20 sm:px-6"
      role="status"
      aria-busy="true"
      aria-label="Loading workflow and live preview"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-3">
          <SkeletonBlock className="h-6 w-32 rounded-full" />
          <SkeletonBlock className="h-9 w-80 sm:w-[460px]" />
          <SkeletonBlock className="h-5 w-72 sm:w-[420px]" />
        </div>
        <SkeletonBlock className="h-10 w-44 rounded-lg" />
      </div>
      <div className="mt-10 grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="rounded-2xl border border-border bg-surface p-5">
            <SkeletonBlock className="h-8 w-8 rounded-lg" />
            <SkeletonBlock className="mt-4 h-5 w-3/4" />
            <SkeletonBlock className="mt-2 h-4 w-full" />
            <SkeletonBlock className="mt-1.5 h-4 w-4/5" />
          </div>
        ))}
      </div>
      <div className="mt-8 rounded-2xl border border-border bg-surface p-5">
        <div className="flex flex-wrap gap-2 border-b border-border pb-4">
          {[0, 1, 2, 3].map((i) => (
            <SkeletonBlock key={i} className="h-9 w-28 rounded-lg" />
          ))}
        </div>
        <TabPanelSkeleton />
      </div>
    </div>
  );
}

/** Skeleton shown inside the sandbox tab panel during tab switching or replay. */
export function TabPanelSkeleton() {
  return (
    <div className="mt-5 space-y-3" role="status" aria-busy="true" aria-label="Loading preview tab">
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
      aria-label="Loading testimonials and FAQ"
    >
      <div className="mx-auto max-w-2xl text-center">
        <SkeletonBlock className="mx-auto h-6 w-32 rounded-full" />
        <SkeletonBlock className="mx-auto mt-4 h-9 w-80 sm:w-[440px]" />
      </div>
      <div className="mt-10 grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="rounded-2xl border border-border bg-surface p-6">
            <SkeletonBlock className="h-4 w-full" />
            <SkeletonBlock className="mt-2 h-4 w-11/12" />
            <SkeletonBlock className="mt-2 h-4 w-3/4" />
            <div className="mt-6 flex items-center gap-3">
              <SkeletonBlock className="size-10 rounded-full" />
              <div className="space-y-1.5">
                <SkeletonBlock className="h-4 w-28" />
                <SkeletonBlock className="h-3 w-36" />
              </div>
            </div>
          </div>
        ))}
      </div>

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
