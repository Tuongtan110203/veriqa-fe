"use client";
/** The browser of a running exploration, live: the screen, where the AI is pressing, and the last things it did. */
import * as React from "react";
import { Globe, Loader2, MousePointer2, ShieldAlert } from "lucide-react";
import { isApiError } from "@/lib/api/client";
import { explorerApi, type ExplorationDetail, type LiveActivity } from "@/lib/api/explorer.api";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const RETRY_MS = 3000;
/** Rest between two answers: the server already waits for the screen to change. */
const GAP_MS = 120;

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

const said = (a: LiveActivity | null) => {
  if (!a || a.phase === "opening") return t("Opening the website…");
  return a.phase === "thinking" ? t("The AI is looking at the screen and choosing what to do…") : a.label;
};

export function LiveScreen({ projectId, detail, onChange }: { projectId: string; detail: ExplorationDetail; onChange: () => void }) {
  const [frame, setFrame] = React.useState<string | null>(null);
  const [at, setAt] = React.useState<string | null>(null);
  const [activity, setActivity] = React.useState<LiveActivity | null>(null);
  const changed = React.useRef(onChange);
  React.useEffect(() => {
    changed.current = onChange;
  });

  React.useEffect(() => {
    let gone = false;
    let after = 0;
    let last = "";
    const watch = async () => {
      while (!gone) {
        // a hidden tab lets the server rest
        if (document.hidden) {
          await wait(1000);
          continue;
        }
        try {
          const view = await explorerApi.live(projectId, detail.id, after);
          if (gone) return;
          after = view.seq;
          if (view.frame) setFrame(view.frame);
          setAt(view.url);
          setActivity(view.activity);
          // something was done since: the steps and findings have news
          const now = view.activity.phase + view.activity.label;
          if (last && now !== last) changed.current();
          last = now;
          await wait(GAP_MS);
        } catch (e) {
          if (gone) return;
          if (isApiError(e, "EXPLORER_NOT_RUNNING")) return changed.current();
          await wait(RETRY_MS);
        }
      }
    };
    void watch();
    return () => {
      gone = true;
    };
  }, [projectId, detail.id]);

  const steps = [...detail.steps].reverse();
  const url = at ?? detail.targetUrl;
  const point = activity?.phase === "acting" ? activity.point : null;

  return (
    <div className="@container border-t border-border">
    <div className="@5xl:grid @5xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0 bg-elevated/40 p-4">
        {/* as wide as the pane, but never so tall that the page has to scroll to see it */}
        <div className="mx-auto w-full max-w-[calc(56vh*1.6)] overflow-hidden rounded-lg border border-border bg-surface shadow-sm">
          <div className="flex items-center gap-2 border-b border-border px-3 py-2 text-2xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5 font-semibold text-fail">
              <span className="size-2 animate-pulse rounded-full bg-fail motion-reduce:animate-none" /> {t("Live")}
            </span>
            <Globe className="ml-1 size-3 shrink-0 text-faint" />
            <span className="min-w-0 truncate font-mono">{url}</span>
          </div>
          <div className="relative aspect-[16/10] bg-elevated">
            {frame ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`data:image/jpeg;base64,${frame}`} alt={t("The website as the AI sees it now")} className="absolute inset-0 size-full object-contain" />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center text-muted-foreground"><Loader2 className="size-6 animate-spin" /></div>
            )}
            {point && (
              <span aria-hidden className="pointer-events-none absolute transition-[left,top] duration-300 motion-reduce:transition-none" style={{ left: `${point.x * 100}%`, top: `${point.y * 100}%` }}>
                <span className="absolute size-9 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ai bg-ai/25" />
                <MousePointer2 className="absolute size-5 fill-ai text-white drop-shadow" />
              </span>
            )}
          </div>
          <p role="status" className="flex min-h-10 items-center gap-2 border-t border-border px-3 py-2 text-sm">
            {activity?.phase === "acting" ? <MousePointer2 className="size-4 shrink-0 text-ai" /> : <Loader2 className="size-4 shrink-0 animate-spin text-ai" />}
            <span className="min-w-0 truncate">{said(activity)}</span>
          </p>
        </div>
      </div>
      {/* a narrow pane gives the room to the screen; the same steps are in the Steps tab */}
      <div className="relative hidden border-l border-border @5xl:block">
        <div className="absolute inset-0 overflow-y-auto">
          <h3 className="sticky top-0 border-b border-border bg-surface px-4 py-2.5 text-xs font-semibold">
            {t("What it has done")} <span className="tabular font-normal text-faint">{steps.length}</span>
          </h3>
          <ol>
            {steps.map((s, i) => (
              <li key={s.id} className={cn("flex gap-2 border-b border-border px-4 py-2.5 text-xs", i > 0 && "text-muted-foreground")}>
                <span className="tabular w-5 shrink-0 text-faint">{s.seq}</span>
                <span className="min-w-0 break-words">
                  {s.action}
                  {s.outcome && <span className="mt-0.5 flex items-start gap-1 text-flaky"><ShieldAlert className="mt-px size-3 shrink-0" /> {s.outcome}</span>}
                </span>
              </li>
            ))}
          </ol>
          {!steps.length && <p className="px-4 py-6 text-center text-xs text-muted-foreground">{t("The steps appear here as the AI goes.")}</p>}
        </div>
      </div>
    </div>
    </div>
  );
}
