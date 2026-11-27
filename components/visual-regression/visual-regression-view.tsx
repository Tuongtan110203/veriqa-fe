"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  BadgeCheck,
  Bug,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Columns2,
  EyeOff,
  ImageOff,
  Layers,
  Loader2,
  Monitor,
  Play,
  ScanEye,
  Smartphone,
  Sparkles,
  SplitSquareHorizontal,
  X,
  CircleCheck,
  CirclePlus,
} from "lucide-react";
import { PageContainer } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/input";
import { Progress, Switch } from "@/components/ui/controls";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip } from "@/components/ui/tooltip";
import { EmptyState, PageHeader, SearchInput } from "@/components/shared/primitives";
import { cn } from "@/lib/utils";
import { MockPage, ScaledFrame } from "./mock-page";
import { snapshots as seed, type DiffRegion, type RegionKind, type Snapshot, type VStatus } from "./visual-data";

const kindStyle: Record<RegionKind, { box: string; badge: string; label: string }> = {
  Regression: { box: "border-fail bg-fail/10", badge: "border-fail/30 bg-fail/10 text-fail", label: "Likely regression" },
  Intentional: { box: "border-run bg-run/10", badge: "border-run/30 bg-run/10 text-run", label: "Intentional change" },
  Noise: { box: "border-dashed border-skip bg-skip/5", badge: "border-border-strong bg-elevated text-muted-foreground", label: "Noise · auto-ignored" },
};

const statusStyle: Record<VStatus, string> = {
  Changed: "text-flaky",
  New: "text-ai",
  Passed: "text-pass",
  Approved: "text-pass",
  Rejected: "text-fail",
};

function StatusDot({ s }: { s: VStatus }) {
  const Icon = s === "Changed" ? Layers : s === "New" ? CirclePlus : s === "Rejected" ? X : s === "Approved" ? BadgeCheck : CircleCheck;
  return (
    <span className={cn("inline-flex items-center gap-1 text-2xs font-medium", statusStyle[s])}>
      <Icon className="size-3" /> {s}
    </span>
  );
}

function Regions({ regions, active, onPick, show }: { regions: DiffRegion[]; active: string | null; onPick: (id: string) => void; show: boolean }) {
  if (!show) return null;
  return (
    <>
      {regions.map((r) => (
        <button
          key={r.id}
          onClick={(e) => { e.stopPropagation(); onPick(r.id); }}
          className={cn(
            "absolute z-10 rounded-[3px] border-2 transition",
            kindStyle[r.kind].box,
            active === r.id ? "ring-2 ring-foreground/70 ring-offset-1 ring-offset-transparent" : "opacity-80 hover:opacity-100"
          )}
          style={{ left: `${r.x}%`, top: `${r.y}%`, width: `${r.w}%`, height: `${r.h}%` }}
          aria-label={`Region ${r.id}: ${r.title}`}
        >
          <span className={cn("absolute -top-4 left-0 rounded-[3px] px-1 font-mono text-[9px] font-semibold leading-4 text-white", r.kind === "Regression" ? "bg-fail" : r.kind === "Intentional" ? "bg-run" : "bg-skip")}>
            {r.id}
          </span>
        </button>
      ))}
    </>
  );
}

function FrameLabel({ children }: { children: React.ReactNode }) {
  return <div className="mb-1.5 flex items-center justify-between text-2xs uppercase tracking-wide text-faint">{children}</div>;
}

function Viewer({ snap, mode, showRegions, active, onPick }: { snap: Snapshot; mode: string; showRegions: boolean; active: string | null; onPick: (id: string) => void }) {
  const [pos, setPos] = React.useState(50);
  const noBaseline = snap.status === "New";
  const frameCls = cn("rounded-md border border-border-strong shadow-sm", snap.device === "mobile" && "mx-auto");
  const maxW = snap.device === "mobile" ? "max-w-[280px]" : "";

  const baselineFrame = noBaseline ? (
    <div className={cn(frameCls, maxW, "flex flex-col items-center justify-center bg-elevated/40 text-center")} style={{ aspectRatio: snap.device === "mobile" ? "260/520" : "640/400" }}>
      <ImageOff className="mb-2 size-5 text-faint" />
      <div className="text-xs font-medium">No baseline yet</div>
      <div className="mt-0.5 px-6 text-2xs text-muted-foreground">Approve this snapshot to make it the baseline.</div>
    </div>
  ) : (
    <ScaledFrame device={snap.device} className={cn(frameCls, maxW)}>
      <MockPage scenario={snap.scenario} version="baseline" />
    </ScaledFrame>
  );

  if (mode === "side" || noBaseline) {
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <FrameLabel><span>Baseline</span><span className="normal-case tracking-normal">{snap.baseline}</span></FrameLabel>
          {baselineFrame}
        </div>
        <div>
          <FrameLabel><span>Current</span><span className="normal-case tracking-normal">RUN-2481 · release/3.14</span></FrameLabel>
          <div className={cn("relative", maxW, snap.device === "mobile" && "mx-auto")}>
            <ScaledFrame device={snap.device} className={frameCls}>
              <MockPage scenario={snap.scenario} version="current" />
            </ScaledFrame>
            <Regions regions={snap.regions} active={active} onPick={onPick} show={showRegions} />
          </div>
        </div>
      </div>
    );
  }

  if (mode === "slider") {
    return (
      <div className={cn("mx-auto", snap.device === "mobile" ? "max-w-[320px]" : "max-w-[820px]")}>
        <FrameLabel><span>← Baseline</span><span>Current →</span></FrameLabel>
        <div className="relative">
          <ScaledFrame device={snap.device} className={frameCls}>
            <MockPage scenario={snap.scenario} version="current" />
          </ScaledFrame>
          <div className="pointer-events-none absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
            <ScaledFrame device={snap.device} className={frameCls}>
              <MockPage scenario={snap.scenario} version="baseline" />
            </ScaledFrame>
          </div>
          <div className="pointer-events-none absolute inset-y-0 z-20 w-0.5 bg-ai shadow-[0_0_0_1px_rgb(0_0_0/0.2)]" style={{ left: `${pos}%` }}>
            <span className="absolute top-1/2 left-1/2 flex size-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-ai text-white shadow">
              <SplitSquareHorizontal className="size-3.5" />
            </span>
          </div>
          <Regions regions={snap.regions} active={active} onPick={onPick} show={showRegions} />
          <input
            type="range"
            min={0}
            max={100}
            value={pos}
            onChange={(e) => setPos(Number(e.target.value))}
            className="absolute inset-0 z-[5] h-full w-full cursor-ew-resize opacity-0"
            aria-label="Compare slider"
          />
        </div>
      </div>
    );
  }

  // diff overlay
  return (
    <div className={cn("mx-auto", snap.device === "mobile" ? "max-w-[320px]" : "max-w-[820px]")}>
      <FrameLabel><span>Pixel diff overlay</span><span className="normal-case tracking-normal">{snap.diff}% changed</span></FrameLabel>
      <div className="relative">
        <ScaledFrame device={snap.device} className={cn(frameCls, "[&>div]:opacity-30 [&>div]:grayscale")}>
          <MockPage scenario={snap.scenario} version="current" />
        </ScaledFrame>
        {snap.regions.map((r) => (
          <span
            key={r.id}
            className={cn("pointer-events-none absolute", r.kind === "Noise" ? "bg-skip/30" : "bg-[#ff00e6]/45 mix-blend-normal")}
            style={{ left: `${r.x}%`, top: `${r.y}%`, width: `${r.w}%`, height: `${r.h}%` }}
          />
        ))}
        <Regions regions={snap.regions} active={active} onPick={onPick} show={showRegions} />
      </div>
    </div>
  );
}

export function VisualRegressionView() {
  const router = useRouter();
  const [list, setList] = React.useState<Snapshot[]>(seed);
  const [activeId, setActiveId] = React.useState(seed[0].id);
  const [filter, setFilter] = React.useState<"Review" | "All" | VStatus>("Review");
  const [q, setQ] = React.useState("");
  const [mode, setMode] = React.useState("side");
  const [showRegions, setShowRegions] = React.useState(true);
  const [activeRegion, setActiveRegion] = React.useState<string | null>("R1");
  const [threshold, setThreshold] = React.useState("0.1");
  const [running, setRunning] = React.useState<number | null>(null);
  const [ignored, setIgnored] = React.useState<Record<string, string[]>>({});

  const needsReview = (s: Snapshot) => s.status === "Changed" || s.status === "New";
  const filtered = list.filter(
    (s) =>
      (filter === "All" || (filter === "Review" ? needsReview(s) : s.status === filter)) &&
      (s.name + s.id + s.browser + s.route).toLowerCase().includes(q.toLowerCase())
  );
  const snap = list.find((s) => s.id === activeId) ?? list[0];
  const visibleRegions = snap.regions.filter((r) => !(ignored[snap.id] ?? []).includes(r.id));
  const region = visibleRegions.find((r) => r.id === activeRegion) ?? null;
  const idx = filtered.findIndex((s) => s.id === snap.id);

  const counts = {
    total: list.length,
    review: list.filter(needsReview).length,
    regressions: list.filter((s) => s.status === "Changed").reduce((a, s) => a + s.regions.filter((r) => r.kind === "Regression").length, 0),
    noise: list.reduce((a, s) => a + s.regions.filter((r) => r.kind === "Noise").length, 0),
  };

  const select = (id: string) => {
    setActiveId(id);
    const s = list.find((x) => x.id === id);
    setActiveRegion(s?.regions.find((r) => r.kind !== "Noise")?.id ?? s?.regions[0]?.id ?? null);
  };
  const go = (d: 1 | -1) => {
    if (!filtered.length) return;
    const n = filtered[(Math.max(idx, 0) + d + filtered.length) % filtered.length];
    select(n.id);
  };

  const setStatus = React.useCallback((id: string, status: VStatus) => {
    setList((xs) => xs.map((s) => (s.id === id ? { ...s, status } : s)));
  }, []);

  const approve = React.useCallback(() => {
    if (!needsReview(snap)) return;
    setStatus(snap.id, "Approved");
    toast.success(`${snap.id} approved as new baseline`, { description: `${snap.name} · ${snap.browser}`, action: { label: "Undo", onClick: () => setStatus(snap.id, snap.status) } });
  }, [snap, setStatus]);
  const reject = React.useCallback(() => {
    if (!needsReview(snap)) return;
    setStatus(snap.id, "Rejected");
    toast.success("Marked as visual bug · VPW-2304 created", { description: "Baseline, current, diff and AI notes attached (simulated)." });
  }, [snap, setStatus]);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, textarea, [role=dialog]")) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === "a") approve();
      else if (k === "r") reject();
      else if (k === "j") go(1);
      else if (k === "k") go(-1);
      else if (k === "1") setMode("side");
      else if (k === "2") setMode("slider");
      else if (k === "3") setMode("diff");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const runCheck = () => {
    setRunning(0);
    let n = 0;
    const iv = setInterval(() => {
      n = Math.min(100, n + 9);
      setRunning(n);
      if (n >= 100) {
        clearInterval(iv);
        setTimeout(() => {
          setRunning(null);
          toast.success("Visual check complete · 48 snapshots", { description: "3 changed · 1 new · 5 noise regions auto-ignored by AI" });
        }, 200);
      }
    }, 220);
  };

  return (
    <PageContainer wide>
      <PageHeader
        eyebrow={<span className="inline-flex items-center gap-1.5 rounded-sm bg-ai-soft px-1.5 py-0.5 text-2xs font-medium text-ai"><Sparkles className="size-3" /> AI workspace</span>}
        title="Visual Regression AI"
        description="Pixel-compare every screen against its approved baseline. AI separates real regressions from intended design changes and dynamic-content noise."
        actions={
          <>
            <Select value={threshold} onValueChange={setThreshold}>
              <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="0">Threshold: exact</SelectItem>
                <SelectItem value="0.1">Threshold: 0.1%</SelectItem>
                <SelectItem value="0.5">Threshold: 0.5%</SelectItem>
                <SelectItem value="1">Threshold: 1%</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="secondary" onClick={() => {
              const ids = list.filter((s) => s.status === "Changed" && s.regions.every((r) => r.kind !== "Regression")).map((s) => s.id);
              if (!ids.length) { toast("Nothing to auto-approve", { description: "Every changed snapshot contains a likely regression — review them manually." }); return; }
              ids.forEach((id) => setStatus(id, "Approved"));
              toast.success(`Approved ${ids.length} snapshots`);
            }}>
              <CheckCheck /> Approve safe changes
            </Button>
            <Button onClick={runCheck} disabled={running !== null}>
              {running !== null ? <Loader2 className="animate-spin" /> : <Play />}
              {running !== null ? `Capturing… ${running}%` : "Run visual check"}
            </Button>
          </>
        }
      />

      {running !== null && <Progress value={running} className="mb-4 h-1" indicatorClassName="bg-ai" />}

      <div className="mb-4 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border md:grid-cols-4">
        {[
          { l: "Snapshots in RUN-2481", v: "48", s: `${list.length} shown · 3 browsers` },
          { l: "Needs review", v: counts.review, s: "changed or new", tone: counts.review ? "text-flaky" : "text-pass" },
          { l: "Likely regressions", v: counts.regressions, s: "flagged by AI", tone: counts.regressions ? "text-fail" : undefined },
          { l: "Noise auto-ignored", v: counts.noise, s: "timestamps, banners, dates" },
        ].map((k) => (
          <div key={k.l} className="bg-surface px-4 py-3">
            <div className="text-xs text-muted-foreground">{k.l}</div>
            <div className={cn("tabular mt-1 text-xl font-semibold", k.tone)}>{k.v}</div>
            <div className="text-2xs text-faint">{k.s}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
        {/* Snapshot list */}
        <aside className="h-fit overflow-hidden rounded-lg border border-border bg-surface lg:sticky lg:top-4">
          <div className="space-y-2 border-b border-border p-3">
            <SearchInput value={q} onChange={setQ} placeholder="Search screens…" />
            <div className="flex flex-wrap gap-1">
              {(["Review", "All", "Changed", "New", "Passed", "Approved", "Rejected"] as const).map((f) => (
                <button key={f} onClick={() => setFilter(f)} className={cn("rounded-sm px-1.5 py-0.5 text-2xs transition", filter === f ? "bg-foreground text-background" : "text-muted-foreground hover:bg-hover hover:text-foreground")}>
                  {f === "Review" ? `To review ${counts.review}` : f}
                </button>
              ))}
            </div>
          </div>
          <div className="max-h-[62vh] overflow-y-auto">
            {filtered.length === 0 ? (
              <EmptyState icon={<CheckCheck />} title="All caught up" description="No snapshots match this filter." className="py-10" />
            ) : (
              filtered.map((s) => (
                <button key={s.id} onClick={() => select(s.id)} className={cn("flex w-full gap-3 border-b border-border px-3 py-2.5 text-left transition last:border-0", snap.id === s.id ? "bg-hover" : "hover:bg-hover/50")}>
                  <div className={cn("relative shrink-0 self-start overflow-hidden rounded-[3px] border border-border-strong", s.device === "mobile" ? "w-7" : "w-12")}>
                    <ScaledFrame device={s.device}><MockPage scenario={s.scenario} version="current" /></ScaledFrame>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-medium">{s.name}</span>
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-2xs text-muted-foreground">
                      {s.device === "mobile" ? <Smartphone className="size-3" /> : <Monitor className="size-3" />}
                      {s.browser}
                      <span className="text-faint">·</span>
                      <span className="tabular">{s.diff}%</span>
                    </div>
                    <div className="mt-1 flex items-center gap-2">
                      <StatusDot s={s.status} />
                      {s.regions.some((r) => r.kind === "Regression") && needsReview(s) && (
                        <span className="inline-flex items-center gap-0.5 text-2xs text-fail"><Bug className="size-3" /> AI flagged</span>
                      )}
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </aside>

        {/* Workspace */}
        <div className="min-w-0 space-y-4">
          <section className="rounded-lg border border-border bg-surface">
            <header className="flex flex-wrap items-center gap-3 border-b border-border px-4 py-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-muted-foreground">{snap.id}</span>
                  <h2 className="text-sm font-semibold">{snap.name}</h2>
                  <StatusDot s={snap.status} />
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span className="font-mono">{snap.route}</span>
                  <span className="text-faint">·</span>{snap.browser}
                  <span className="text-faint">·</span>{snap.viewport}
                  <span className="text-faint">·</span><span className="tabular">{snap.diff}% pixels changed</span>
                </div>
              </div>
              <Tabs value={mode} onValueChange={setMode}>
                <TabsList variant="segmented">
                  <TabsTrigger value="side"><Columns2 /> Side by side</TabsTrigger>
                  <TabsTrigger value="slider" disabled={snap.status === "New"}><SplitSquareHorizontal /> Slider</TabsTrigger>
                  <TabsTrigger value="diff" disabled={snap.status === "New"}><Layers /> Diff</TabsTrigger>
                </TabsList>
              </Tabs>
              <label className="flex items-center gap-2 text-xs text-muted-foreground">
                Regions <Switch checked={showRegions} onCheckedChange={setShowRegions} />
              </label>
            </header>

            <div className="bg-[radial-gradient(var(--border)_1px,transparent_1px)] p-5 [background-size:16px_16px]">
              <Viewer key={snap.id + mode} snap={{ ...snap, regions: visibleRegions }} mode={mode} showRegions={showRegions} active={activeRegion} onPick={setActiveRegion} />
            </div>

            <footer className="flex flex-wrap items-center gap-2 border-t border-border px-4 py-3">
              <div className="flex items-center gap-1">
                <Tooltip content="Previous" shortcut="K"><Button size="icon-sm" variant="ghost" onClick={() => go(-1)} aria-label="Previous snapshot"><ChevronLeft /></Button></Tooltip>
                <span className="tabular text-xs text-muted-foreground">{idx >= 0 ? idx + 1 : "–"} / {filtered.length}</span>
                <Tooltip content="Next" shortcut="J"><Button size="icon-sm" variant="ghost" onClick={() => go(1)} aria-label="Next snapshot"><ChevronRight /></Button></Tooltip>
              </div>
              <span className="hidden items-center gap-1 text-2xs text-faint md:flex"><Kbd>1</Kbd><Kbd>2</Kbd><Kbd>3</Kbd> views</span>
              <div className="ml-auto flex gap-2">
                <Button variant="secondary" disabled={!needsReview(snap)} onClick={reject} className="hover:text-fail">
                  <Bug /> Reject &amp; report bug <Kbd className="ml-1">R</Kbd>
                </Button>
                <Button disabled={!needsReview(snap)} onClick={approve}>
                  <Check /> {snap.status === "New" ? "Approve as baseline" : "Accept as new baseline"} <Kbd className="ml-1 border-white/20 bg-black/10 text-current">A</Kbd>
                </Button>
              </div>
            </footer>
          </section>

          <div className="grid gap-4 2xl:grid-cols-[1.2fr_1fr]">
            {/* AI analysis */}
            <section className="ai-dashed rounded-lg p-4">
              <div className="mb-2 flex items-center gap-1.5 text-2xs font-semibold uppercase tracking-wider text-ai">
                <Sparkles className="size-3.5" /> AI visual analysis
              </div>
              <p className="mb-3 text-sm">{snap.verdict}</p>
              {visibleRegions.length === 0 ? (
                <p className="text-xs text-muted-foreground">No diff regions to classify.</p>
              ) : (
                <div className="space-y-2">
                  {visibleRegions.map((r) => (
                    <button
                      key={r.id}
                      onClick={() => setActiveRegion(r.id)}
                      className={cn("block w-full rounded-md border bg-surface/70 p-3 text-left transition", activeRegion === r.id ? "border-ai-border ring-1 ring-ai/40" : "border-transparent hover:border-ai-border/60")}
                    >
                      <div className="flex items-start gap-2">
                        <span className="mt-px rounded-[3px] bg-elevated px-1 font-mono text-[10px] text-muted-foreground">{r.id}</span>
                        <span className="flex-1 text-sm font-medium">{r.title}</span>
                        <span className={cn("inline-flex h-5 shrink-0 items-center rounded-sm border px-1.5 text-2xs font-medium", kindStyle[r.kind].badge)}>{kindStyle[r.kind].label}</span>
                      </div>
                      {activeRegion === r.id && <p className="mt-1.5 pl-7 text-xs leading-5 text-muted-foreground">{r.reasoning}</p>}
                      <div className="mt-1.5 flex items-center gap-2 pl-7 text-2xs text-ai">
                        <span className="h-1 w-16 overflow-hidden rounded-full bg-ai/15"><span className="block h-full rounded-full bg-ai" style={{ width: `${r.confidence}%` }} /></span>
                        {r.confidence}% confidence
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </section>

            {/* Evidence + region actions */}
            <section className="rounded-lg border border-border-strong bg-surface p-4">
              <div className="mb-2 flex items-center gap-1.5 text-2xs font-semibold uppercase tracking-wider">
                <BadgeCheck className="size-3.5" /> Measured evidence {region && <span className="font-mono normal-case tracking-normal text-muted-foreground">· {region.id}</span>}
              </div>
              {region ? (
                <>
                  <ul className="space-y-1.5">
                    {region.evidence.map((e) => (
                      <li key={e} className="flex items-start gap-2 rounded-md border border-border px-2.5 py-1.5 font-mono text-[11.5px]">
                        <Check className="mt-0.5 size-3 shrink-0 text-pass" /> {e}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-3 grid grid-cols-3 gap-px overflow-hidden rounded-md border border-border bg-border text-center">
                    <div className="bg-surface p-2"><div className="text-2xs text-faint">Pixels</div><div className="tabular text-sm font-medium">{region.pixels.toLocaleString()}</div></div>
                    <div className="bg-surface p-2"><div className="text-2xs text-faint">Area</div><div className="tabular text-sm font-medium">{((region.w * region.h) / 100).toFixed(1)}%</div></div>
                    <div className="bg-surface p-2"><div className="text-2xs text-faint">Bounds</div><div className="tabular font-mono text-xs">{region.x}%,{region.y}%</div></div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <Button size="xs" variant="secondary" onClick={() => toast.success(`${region.id} marked intentional`, { description: "AI will learn this pattern for future runs." })}>
                      <Check /> Mark intentional
                    </Button>
                    <Button size="xs" variant="secondary" onClick={() => { setIgnored((m) => ({ ...m, [snap.id]: [...(m[snap.id] ?? []), region.id] })); setActiveRegion(null); toast(`Mask added for ${region.id}`, { description: "This area will be ignored in future comparisons." }); }}>
                      <EyeOff /> Ignore area (mask)
                    </Button>
                    <Button size="xs" variant="ghost" onClick={() => router.push("/failure-analysis")}>
                      <ScanEye /> Open in Failure Analysis
                    </Button>
                  </div>
                </>
              ) : (
                <p className="text-xs text-muted-foreground">{visibleRegions.length ? "Select a region on the screenshot to see its measured changes." : "Nothing changed above the threshold."}</p>
              )}
            </section>
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
