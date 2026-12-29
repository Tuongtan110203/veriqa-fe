"use client";
import { confirmAction } from "@/lib/confirm";
import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  BadgeCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CirclePlay,
  CirclePlus,
  CircleX,
  Clock,
  Columns2,
  Copy,
  Diff,
  EyeOff,
  Globe,
  ImageIcon,
  Layers,
  Loader2,
  Monitor,
  Move,
  ScanSearch,
  Smartphone,
  Sparkles,
  X,
  type LucideIcon,
} from "lucide-react";
import { ReportBug } from "@/components/bugs/report-bug";
import { PageContainer } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FilterChips, MasterList, MasterRow } from "@/components/shared/master-list";
import { PaginationBar } from "@/components/shared/pagination";
import { PageHeader } from "@/components/shared/primitives";
import { useAiStatus } from "@/lib/ai/use-ai-status";
import { errorMessage } from "@/lib/api/client";
import { visualApi, type RegionKind, type SnapshotDetail, type SnapshotFilter, type SnapshotItem, type SnapshotOptions, type SnapshotRegion, type SnapshotStatus } from "@/lib/api/visual.api";
import { atLeast } from "@/lib/session";
import { useTestProject } from "@/lib/test-cases/use-test-project";
import { t, timeAgo } from "@/lib/i18n";
import { NoProject } from "@/components/shared/no-project";
import { cn } from "@/lib/utils";
import { OverlayCompare, REGION_TONE, SnapshotCanvas } from "./snapshot-canvas";
import { SitePanel } from "./site-panel";
import { browserName, filtersOn, NO_FILTERS, SnapshotFilterBar, type SnapshotFilters } from "./snapshot-filters";
import { useProjectRole } from "@/lib/projects/use-project-role";

const PAGE_SIZE = 10;
const STATUS: Record<SnapshotStatus, { label: string; cls: string; icon: LucideIcon }> = {
  new: { label: "New", cls: "border-run/30 bg-run/5 text-run", icon: CirclePlus },
  changed: { label: "Changed", cls: "border-flaky/40 bg-flaky/5 text-flaky", icon: Diff },
  passed: { label: "Passed", cls: "border-pass/30 bg-pass/5 text-pass", icon: CircleCheck },
  approved: { label: "Approved", cls: "border-pass/30 bg-pass/10 text-pass", icon: BadgeCheck },
  rejected: { label: "Rejected", cls: "border-fail/30 bg-fail/5 text-fail", icon: CircleX },
};
const FILTERS: [SnapshotFilter, string][] = [["review", "To review"], ["all", "All"], ["approved", "Approved"], ["rejected", "Rejected"], ["passed", "Passed"]];
const KIND: Record<RegionKind, { label: string; cls: string }> = {
  regression: { label: "Bug", cls: "border-fail/30 bg-fail/5 text-fail" },
  intentional: { label: "Intentional", cls: "border-run/30 bg-run/5 text-run" },
  noise: { label: "Noise", cls: "border-border text-muted-foreground" },
};
const VIEWS: [View, string, LucideIcon][] = [["side", "Side by side", Columns2], ["overlay", "Overlay", Layers], ["diff", "Diff", ScanSearch]];
type View = "side" | "overlay" | "diff";

export const VISUAL_SNIPPET = `// in a Playwright test: the file name must end with .visual.png
await testInfo.attach('home.visual.png', {
  body: await page.screenshot({ fullPage: true }),
  contentType: 'image/png',
});`;

const Pill = ({ className, children }: { className: string; children: React.ReactNode }) => (
  <span className={cn("inline-flex h-5 items-center gap-1 whitespace-nowrap rounded-tag border px-2 text-2xs font-medium", className)}>{children}</span>
);

function StatusPill({ status }: { status: SnapshotStatus }) {
  const s = STATUS[status];
  return (
    <Pill className={s.cls}>
      <s.icon className="size-3" aria-hidden /> {t(s.label)}
    </Pill>
  );
}

/** "Moved down 16px" */
function moveLabel({ x, y }: NonNullable<SnapshotRegion["move"]>) {
  const parts = [
    y && t(y > 0 ? "down {n}px" : "up {n}px", { n: Math.abs(y) }),
    x && t(x > 0 ? "right {n}px" : "left {n}px", { n: Math.abs(x) }),
  ].filter(Boolean);
  return t("Moved {how}", { how: parts.join(", ") });
}

const percent = (ratio: number) => `${(ratio * 100).toFixed(ratio < 0.001 ? 3 : 2)}%`;

/** Consecutive screenshots of the same CI run or website check, shown under one heading. */
function groupByRun(rows: SnapshotItem[]) {
  const out: { key: string; runId: string | null; runNumber: number | null; at: string; items: SnapshotItem[] }[] = [];
  for (const r of rows) {
    const key = r.runId ?? r.checkId ?? r.id;
    const last = out[out.length - 1];
    if (last?.key === key) last.items.push(r);
    else out.push({ key, runId: r.runId, runNumber: r.runNumber, at: r.createdAt, items: [r] });
  }
  return out;
}

export function VisualRegressionView() {
  const params = useSearchParams();
  const { projects, project, loading: projectsLoading } = useTestProject(params.get("project"));
  const projectId = project?.id ?? null;
  const role = useProjectRole(projectId);
  const canEdit = atLeast(role, "member");
  const isAdmin = atLeast(role, "admin");
  const ai = useAiStatus();

  const [tab, setTab] = React.useState<"review" | "site">(params.get("tab") === "site" ? "site" : "review");
  const [filter, setFilter] = React.useState<SnapshotFilter>("review");
  const [page, setPage] = React.useState(1);
  const [rows, setRows] = React.useState<SnapshotItem[] | null>(null);
  const [meta, setMeta] = React.useState<{ total: number; pending: number; counts?: Record<SnapshotFilter, number> }>({ total: 0, pending: 0 });
  const [search, setSearch] = React.useState("");
  /** what was typed, once the typing stopped */
  const [q, setQ] = React.useState("");
  const [more, setMore] = React.useState<SnapshotFilters>(NO_FILTERS);
  const [options, setOptions] = React.useState<SnapshotOptions | null>(null);
  const [activeId, setActiveId] = React.useState<string | null>(params.get("snapshot"));
  // opened from a link: shown even when it is not on the first page
  const wanted = React.useRef(params.get("snapshot"));
  /** the row to open when the open screenshot is not in the loaded page any more (-1 = the last one) */
  const landOn = React.useRef(0);
  const [shot, setShot] = React.useState<SnapshotDetail | null>(null);
  const [view, setView] = React.useState<View>("side");
  const [drawing, setDrawing] = React.useState(false);
  const [busy, setBusy] = React.useState("");
  const [version, setVersion] = React.useState(0);
  /** the region pointed at in the list, highlighted on the screenshot */
  const [hot, setHot] = React.useState<string | null>(null);

  React.useEffect(() => {
    const timer = setTimeout(() => setQ(search.trim().slice(0, 200)), 250);
    return () => clearTimeout(timer);
  }, [search]);
  React.useEffect(() => setPage(1), [projectId, filter, q, more]);
  React.useEffect(() => {
    setRows(null);
    setShot(null);
    // a run belongs to one project
    setMore(NO_FILTERS);
    setOptions(null);
  }, [projectId]);
  React.useEffect(() => {
    if (!projectId) return;
    let stale = false;
    visualApi
      .options(projectId)
      .then((o) => !stale && setOptions(o))
      .catch(() => undefined); // the list and the search work without them
    return () => {
      stale = true;
    };
  }, [projectId, version]);

  React.useEffect(() => {
    if (!projectId) return;
    let stale = false;
    visualApi
      .list(projectId, {
        filter,
        q: q || undefined,
        source: more.from === "ci" || more.from === "website" ? more.from : undefined,
        runId: ["all", "ci", "website"].includes(more.from) ? undefined : more.from,
        browser: more.browser === "all" ? undefined : more.browser,
        viewport: more.viewport === "all" ? undefined : more.viewport,
        sort: more.sort === "newest" ? undefined : more.sort,
        page,
        pageSize: PAGE_SIZE,
      })
      .then((res) => {
        if (stale) return;
        // the last one of this page was approved or rejected
        if (!res.data.length && page > 1) return setPage(Math.max(1, Math.ceil(res.meta.total / PAGE_SIZE)));
        setRows(res.data);
        setMeta({ total: res.meta.total, pending: res.meta.pending, counts: res.meta.counts });
        const linked = wanted.current;
        const start = res.data.at(Math.min(landOn.current, res.data.length - 1));
        wanted.current = null;
        landOn.current = 0;
        setActiveId((cur) => (cur && (cur === linked || res.data.some((r) => r.id === cur)) ? cur : (start?.id ?? null)));
      })
      .catch((e) => !stale && toast.error(errorMessage(e)));
    return () => {
      stale = true;
    };
  }, [projectId, filter, q, more, page, version]);

  React.useEffect(() => {
    setDrawing(false);
    setHot(null);
    setShot(null);
    if (!projectId || !activeId) return;
    let stale = false;
    visualApi
      .get(projectId, activeId)
      .then((s) => !stale && setShot(s))
      .catch(() => undefined); // the list no longer holds it
    return () => {
      stale = true;
    };
  }, [projectId, activeId]);

  const run = async (name: string, work: () => Promise<SnapshotDetail>) => {
    setBusy(name);
    try {
      const next = await work();
      // an ignored area can turn "changed" into "passed" and back
      const waiting = (s?: SnapshotStatus) => (s === "new" || s === "changed" ? 1 : 0);
      setMeta((m) => ({ ...m, pending: m.pending + waiting(next.status) - waiting(shot?.status) }));
      setShot(next);
      setRows((r) => r?.map((x) => (x.id === next.id ? next : x)) ?? null);
      return next;
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy("");
    }
  };

  /** After a decision the queue moves on to the next screenshot. */
  const decide = async (what: "approve" | "reject") => {
    if (!(await run(what, () => visualApi[what](projectId!, shot!.id)))) return;
    landOn.current = Math.max(0, index);
    toast.success(what === "approve" ? t("Approved — this is the new baseline") : t("Rejected — the baseline is unchanged"));
    if (filter === "review") setVersion((v) => v + 1);
  };

  /** Reporting a bug rejects the screenshot on the server: show that, and let the queue move on. */
  const reported = async () => {
    await run("report", () => visualApi.get(projectId!, shot!.id));
    landOn.current = Math.max(0, index);
    if (filter === "review") setVersion((v) => v + 1);
  };

  // the browser caches images: another comparison needs another address
  const diffVersion = shot ? `${shot.diffRatio}-${shot.masks.length}-${shot.regions.some((r) => r.change) ? 2 : 1}` : "";
  const image = (which: "current" | "baseline" | "diff") => visualApi.imageUrl(projectId!, shot!.id, which, which === "diff" ? diffVersion : "");
  const reviewable = !!shot && (shot.status === "new" || shot.status === "changed" || shot.status === "rejected");
  const compare = !!shot && shot.hasBaseline;
  const shownView: View = !compare ? "side" : view === "diff" && !shot!.hasDiff ? "side" : view;
  const groups = React.useMemo(() => groupByRun(rows ?? []), [rows]);
  // sorted by name or difference, neighbours come from different runs: each row says its own
  const byRun = more.sort === "newest";
  const narrowed = !!q || filtersOn(more) > 0;
  const elsewhere = narrowed && filter !== "all" ? (meta.counts?.all ?? 0) : 0;
  const clearAll = () => {
    setSearch("");
    setQ("");
    setMore((m) => ({ ...NO_FILTERS, sort: m.sort }));
  };
  const index = rows?.findIndex((r) => r.id === activeId) ?? -1;
  /** where the open screenshot stands in the whole queue, not only on this page */
  const position = (page - 1) * PAGE_SIZE + index + 1;
  const step = (by: number) => {
    const next = rows?.[index + by];
    if (next) return setActiveId(next.id);
    landOn.current = by < 0 ? -1 : 0;
    setPage((n) => n + by);
  };

  return (
    <PageContainer wide>
      <PageHeader
        title={t("Visual Regression")}
        description={t("Screenshots from your CI runs or taken by Veriqa on your website, compared with the approved ones.")}
      />

      <Tabs value={tab} onValueChange={(v) => { setTab(v as "review" | "site"); if (v === "review") setVersion((n) => n + 1); }} className="mb-4">
        <TabsList>
          <TabsTrigger value="review">
            <ScanSearch /> {t("Review")}
            {meta.pending > 0 && <span className="rounded-tag bg-flaky/15 px-1.5 text-2xs tabular text-flaky">{meta.pending}</span>}
          </TabsTrigger>
          <TabsTrigger value="site"><Globe /> {t("Monitored website")}</TabsTrigger>
        </TabsList>
      </Tabs>

      {tab === "site" && projectId ? (
        <SitePanel projectId={projectId} canEdit={canEdit} isAdmin={isAdmin} onReview={() => { setTab("review"); setFilter("review"); setVersion((n) => n + 1); }} />
      ) : !projectsLoading && !projects.length ? (
        <NoProject description={t("Screenshots belong to a project.")} />
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-[20rem_minmax(0,1fr)]">
          {/* screenshot queue */}
          <MasterList
            page={page}
            footer={<PaginationBar compact page={page} pageSize={PAGE_SIZE} total={meta.total} onPageChange={setPage} />}
            label={t("Screenshots")}
            header={
              <div className="grid gap-2">
                <SnapshotFilterBar search={search} onSearch={setSearch} value={more} onChange={setMore} options={options} />
                <FilterChips
                  label={t("Status")}
                  value={filter}
                  onChange={(v) => { setFilter(v); setActiveId(null); }}
                  items={FILTERS.map(([value, l]) => {
                    const count = narrowed ? meta.counts?.[value] : value === "review" ? meta.pending : 0;
                    return { value, label: t(l), count: count || undefined };
                  })}
                />
              </div>
            }
          >
              {rows === null ? (
                <div className="grid gap-2 p-3" aria-busy>
                  {[0, 1, 2].map((i) => <div key={i} className="h-16 animate-pulse rounded-lg bg-muted/60" />)}
                </div>
              ) : !rows.length && narrowed ? (
                <div className="grid justify-items-center gap-3 px-4 py-10 text-center text-sm text-muted-foreground">
                  <p>{t("No screenshots match.")}</p>
                  <div className="flex flex-wrap justify-center gap-2">
                    {elsewhere > 0 && <Button size="xs" onClick={() => setFilter("all")}>{t("Show {0} with another status", { 0: elsewhere })}</Button>}
                    <Button size="xs" variant="secondary" onClick={clearAll}>{t("Clear search and filters")}</Button>
                  </div>
                </div>
              ) : !rows.length ? (
                <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
                  {filter === "review" ? <CircleCheck className="size-6 text-pass" aria-hidden /> : <ImageIcon className="size-6 text-faint" aria-hidden />}
                  <p className="text-sm font-medium">{filter === "review" ? t("Nothing to review.") : t("No screenshots here.")}</p>
                  {filter === "review" && <p className="text-xs text-muted-foreground">{t("New or changed screenshots from CI runs and website checks appear here.")}</p>}
                </div>
              ) : (
                groups.map((g) => (
                  <div key={g.key} className="border-b border-border last:border-0">
                    {byRun && <div className="sticky top-0 z-[1] flex items-center gap-1.5 border-b border-border bg-[color-mix(in_srgb,var(--elevated)_60%,var(--surface))] px-4 py-1.5 text-2xs text-faint">
                      {g.runId ? <CirclePlay className="size-3" aria-hidden /> : <Globe className="size-3" aria-hidden />}
                      <span className="font-medium text-muted-foreground">{g.runId ? t("Run #{n}", { n: g.runNumber ?? "" }) : t("Website check")}</span>
                      <span>·</span>
                      <span>{timeAgo(g.at)}</span>
                    </div>}
                    {g.items.map((r) => (
                      <MasterRow key={r.id} active={r.id === activeId} onClick={() => setActiveId(r.id)} className="flex items-center gap-3">
                        <span className="relative h-14 w-20 shrink-0 overflow-hidden rounded-md border border-border bg-elevated">
                          {/* eslint-disable-next-line @next/next/no-img-element -- served by the API with the session cookie */}
                          <img src={visualApi.imageUrl(projectId!, r.id, "current")} alt="" loading="lazy" decoding="async" className="size-full object-cover object-top" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium">{r.name}</span>
                          <span className="block truncate text-2xs text-faint">{browserName(r.browser)} · {r.viewport}px{!byRun && ` · ${r.runId ? t("Run #{n}", { n: r.runNumber ?? "" }) : t("Website check")}`}</span>
                          <span className="mt-1 flex items-center gap-1.5">
                            <StatusPill status={r.status} />
                            {r.status !== "new" && r.diffRatio > 0 && <span className="text-2xs tabular-nums text-faint">{percent(r.diffRatio)}</span>}
                          </span>
                        </span>
                      </MasterRow>
                    ))}
                  </div>
                ))
              )}
          </MasterList>

          {/* the screenshot under review */}
          <section className="min-w-0">
            {!shot ? (
              rows?.length ? (
                <div className="grid gap-3" aria-busy>
                  <div className="h-28 animate-pulse rounded-xl bg-muted/60" />
                  <div className="h-80 animate-pulse rounded-xl bg-muted/60" />
                </div>
              ) : narrowed || meta.counts?.all ? (
                rows && (
                  <p className="rounded-xl border border-dashed border-border px-5 py-16 text-center text-sm text-muted-foreground">
                    {t("Pick another status, or search, to see other screenshots.")}
                  </p>
                )
              ) : (
                <div className="rounded-xl border border-border bg-surface p-5 text-sm">
                  <h3 className="font-semibold">{t("Send screenshots from your tests")}</h3>
                  <p className="mt-1 text-muted-foreground">{t("With the Veriqa reporter configured, attach a screenshot like this. The first one becomes the baseline once you approve it.")}</p>
                  <pre className="mt-3 overflow-x-auto rounded-lg border border-border bg-code p-3 font-mono text-xs">{VISUAL_SNIPPET}</pre>
                  <Button size="xs" variant="secondary" className="mt-2" onClick={() => void navigator.clipboard?.writeText(VISUAL_SNIPPET).then(() => toast.success(t("Code copied")))}>
                    <Copy /> {t("Copy")}
                  </Button>
                </div>
              )
            ) : (
              <div className="grid gap-4">
                <header className="rounded-xl border border-border bg-surface">
                  <div className="flex flex-wrap items-start gap-x-4 gap-y-3 px-5 py-4">
                    <div className="min-w-60 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="truncate text-lg font-semibold leading-6">{shot.name}</h2>
                        <StatusPill status={shot.status} />
                        {compare && shot.diffRatio > 0 && (
                          <span className="text-xs tabular-nums text-muted-foreground">{t("{p} of pixels changed", { p: percent(shot.diffRatio) })}</span>
                        )}
                      </div>
                      <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1"><Globe className="size-3.5" aria-hidden /> {browserName(shot.browser)}</span>
                        <span className="inline-flex items-center gap-1">
                          {shot.device === "mobile" ? <Smartphone className="size-3.5" aria-hidden /> : <Monitor className="size-3.5" aria-hidden />} {shot.viewport}px
                        </span>
                        {shot.runId ? (
                          <Link className="inline-flex items-center gap-1 text-primary hover:underline" href={`/executions/${shot.runId}?project=${shot.projectId}`}>
                            <CirclePlay className="size-3.5" aria-hidden /> {t("Run #{n}", { n: shot.runNumber ?? "" })}
                          </Link>
                        ) : (
                          <span className="inline-flex items-center gap-1"><Globe className="size-3.5" aria-hidden /> {t("Website check")}</span>
                        )}
                        <span className="inline-flex items-center gap-1"><Clock className="size-3.5" aria-hidden /> {timeAgo(shot.createdAt)}</span>
                      </p>
                      {shot.testTitle && <p className="mt-1 truncate text-xs text-faint">{shot.testTitle}</p>}
                    </div>
                    {canEdit && reviewable && (
                      <div className="flex flex-wrap items-center gap-2">
                        <ReportBug
                          key={shot.id}
                          projectId={shot.projectId}
                          source={{ snapshotId: shot.id }}
                          defaultTitle={`${t("Visual regression")}: ${shot.name}`}
                          size="sm"
                          onCreated={() => void reported()}
                        />
                        {shot.status !== "rejected" && shot.status !== "new" && (
                          <Button size="sm" variant="secondary" disabled={!!busy} onClick={() => void decide("reject")}>
                            {busy === "reject" ? <Loader2 className="animate-spin" /> : <X />} {t("Reject")}
                          </Button>
                        )}
                        <Button size="sm" disabled={!!busy} onClick={() => void decide("approve")}>
                          {busy === "approve" ? <Loader2 className="animate-spin" /> : <Check />} {shot.status === "new" ? t("Approve as baseline") : t("Approve")}
                        </Button>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 border-t border-border px-5 py-2.5">
                    {compare ? (
                      <div className="flex rounded-lg bg-elevated p-1 text-xs" role="group" aria-label={t("Compare")}>
                        {VIEWS.map(([v, l, Icon]) => (
                          <button key={v} aria-pressed={shownView === v} disabled={v === "diff" && !shot.hasDiff} onClick={() => { setView(v); setDrawing(false); }} className={cn("inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium disabled:opacity-40", shownView === v ? "bg-surface text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>
                            <Icon className="size-3.5" aria-hidden /> {t(l)}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground">{shot.status === "approved" ? t("First screenshot with this name, approved as the baseline.") : t("First screenshot with this name. Approve it to make it the baseline.")}</p>
                    )}
                    {canEdit && compare && (
                      <Button size="xs" variant={drawing ? "default" : "ghost"} aria-pressed={drawing} onClick={() => { setDrawing((d) => !d); setView("side"); }}>
                        <EyeOff /> {drawing ? t("Drag over the area") : t("Ignore an area")}
                      </Button>
                    )}
                    {index >= 0 && meta.total > 1 && (
                      <div className="ml-auto flex items-center gap-1 text-xs tabular-nums text-muted-foreground">
                        <Tooltip content={t("Previous screenshot")}>
                          <Button size="icon-xs" variant="ghost" aria-label={t("Previous screenshot")} disabled={position <= 1} onClick={() => step(-1)}><ChevronLeft /></Button>
                        </Tooltip>
                        <span>{position} / {meta.total}</span>
                        <Tooltip content={t("Next screenshot")}>
                          <Button size="icon-xs" variant="ghost" aria-label={t("Next screenshot")} disabled={position >= meta.total} onClick={() => step(1)}><ChevronRight /></Button>
                        </Tooltip>
                      </div>
                    )}
                  </div>
                </header>

                {shot.verdict && (
                  <div className="ai-dashed flex items-start gap-2 rounded-lg p-3 text-sm">
                    <Sparkles className="mt-0.5 size-4 shrink-0 text-ai" aria-hidden /> {shot.verdict}
                  </div>
                )}

                {shownView === "overlay" ? (
                  <Frame title={t("Overlay")} hint={t("Drag the slider: left of the line is the baseline, right is the current screenshot.")}>
                    <OverlayCompare before={image("baseline")} after={image("current")} />
                  </Frame>
                ) : shownView === "diff" ? (
                  <Frame title={t("Differences")} hint={shot.regions.some((r) => r.move) ? <DiffLegend /> : t("Changed pixels in red over the current screenshot.")}>
                    <SnapshotCanvas className="rounded-md" src={image("diff")} under={image("current")} alt={t("Differences")} regions={shot.regions} active={hot} />
                  </Frame>
                ) : (
                  <div className={cn("grid items-start gap-4", compare && shot.device === "desktop" ? "xl:grid-cols-2" : compare && "sm:grid-cols-2")}>
                    {compare && (
                      <Frame title={t("Baseline")} dot="bg-pass" hint={t("Approved")}>
                        <SnapshotCanvas className="rounded-md" src={image("baseline")} alt={t("Baseline")} />
                      </Frame>
                    )}
                    <Frame title={t("Current")} dot={compare ? "bg-flaky" : "bg-run"} hint={shot.runId ? t("Run #{n}", { n: shot.runNumber ?? "" }) : t("Website check")}>
                      <SnapshotCanvas
                        className="rounded-md"
                        src={image("current")}
                        alt={t("Current")}
                        regions={shot.regions}
                        active={hot}
                        masks={shot.masks}
                        drawing={drawing}
                        onDraw={(rect) => { setDrawing(false); void run("mask", () => visualApi.addMask(projectId!, shot.id, rect)); }}
                        onRemoveMask={canEdit ? (id) => void confirmAction({ title: t("Remove this ignored area?"), confirmLabel: t("Remove"), tone: "danger" }).then(async (ok) => {
                          if (ok) await run("mask", () => visualApi.removeMask(projectId!, shot.id, id));
                        }) : undefined}
                      />
                    </Frame>
                  </div>
                )}

                {shot.regions.length > 0 && (
                  <Changes
                    shot={shot}
                    hot={hot}
                    onHot={setHot}
                    action={canEdit ? (
                      <Button size="xs" variant="ai" disabled={!ai.ready || !!busy} onClick={() => void run("ai", () => visualApi.analyze(projectId!, shot.id))}>
                        {busy === "ai" ? <Loader2 className="animate-spin" /> : <Sparkles />} {shot.regions.some((r) => r.kind) ? t("Explain again") : t("Explain with AI")}
                      </Button>
                    ) : null}
                  />
                )}
              </div>
            )}
          </section>
        </div>
      )}
    </PageContainer>
  );
}

/** What the two colours of the diff image mean; the swatches are the colours the API paints with. */
function DiffLegend() {
  return (
    <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1">
      <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-red-500" aria-hidden /> {t("Red: content changed")}</span>
      <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-amber-500" aria-hidden /> {t("Amber: same content, only moved")}</span>
    </span>
  );
}

/** A captioned panel around one screenshot. */
function Frame({ title, hint, dot, children }: { title: string; hint?: React.ReactNode; dot?: string; children: React.ReactNode }) {
  return (
    <figure className="overflow-hidden rounded-xl border border-border bg-surface">
      <figcaption className="flex items-center gap-2 border-b border-border px-3 py-2 text-xs">
        {dot && <span className={cn("size-2 rounded-full", dot)} aria-hidden />}
        <span className="font-medium">{title}</span>
        {hint && <span className="truncate text-faint">{hint}</span>}
      </figcaption>
      <div className="bg-elevated/60 p-3">{children}</div>
    </figure>
  );
}

/** The areas that differ, with what the AI made of them; pointing at one highlights it on the screenshot. */
function Changes({ shot, hot, onHot, action }: { shot: SnapshotDetail; hot: string | null; onHot: (code: string | null) => void; action: React.ReactNode }) {
  const tally = (Object.keys(KIND) as RegionKind[]).map((k) => [k, shot.regions.filter((r) => r.kind === k).length] as const).filter(([, n]) => n > 0);
  const classified = tally.length > 0;
  const moved = shot.regions.filter((r) => r.move).length;
  const content = shot.regions.filter((r) => r.change === "content").length;
  return (
    <section className="rounded-xl border border-border bg-surface">
      <header className="flex flex-wrap items-center gap-2 border-b border-border px-5 py-3">
        <h3 className="text-sm font-semibold">{t("Changes")}</h3>
        <span className="rounded-tag bg-muted px-1.5 text-2xs tabular-nums text-muted-foreground">{shot.regions.length}</span>
        {tally.map(([k, n]) => (
          <Pill key={k} className={KIND[k].cls}>{t(KIND[k].label)} · {n}</Pill>
        ))}
        <div className="ml-auto">{action}</div>
      </header>
      {moved > 0 && (
        <p className="flex items-start gap-2 border-b border-border bg-flaky/5 px-5 py-2.5 text-xs">
          <Move className="mt-0.5 size-3.5 shrink-0 text-flaky" aria-hidden />
          <span>
            {content > 0
              ? moved === 1
                ? t("Measured: the layout moved in 1 area and content changed in {content}.", { content })
                : t("Measured: the layout moved in {moved} areas and content changed in {content}.", { moved, content })
              : moved === 1
                ? t("Measured: the layout moved in 1 area, its content is the same.")
                : t("Measured: the layout moved in {moved} areas, their content is the same.", { moved })}{" "}
            <span className="text-muted-foreground">{t("Check whether the move was meant.")}</span>
          </span>
        </p>
      )}
      {!classified && (
        <p className="border-b border-border bg-muted/30 px-5 py-2.5 text-xs text-muted-foreground">
          {t("Not classified yet. Explain with AI labels each area as Bug, Intentional or Noise and says why.")}
        </p>
      )}
      <ul className="divide-y divide-border">
        {shot.regions.map((r) => (
          <li
            key={r.code}
            tabIndex={0}
            onMouseEnter={() => onHot(r.code)}
            onMouseLeave={() => onHot(null)}
            onFocus={() => onHot(r.code)}
            onBlur={() => onHot(null)}
            className={cn("flex items-start gap-3 px-5 py-3 text-sm outline-none transition focus-visible:shadow-[inset_0_0_0_2px_var(--ring)]", hot === r.code ? "bg-primary-soft/60" : "hover:bg-hover/40")}
          >
            <span className={cn("mt-0.5 inline-flex h-5 min-w-8 items-center justify-center rounded font-mono text-2xs font-semibold", REGION_TONE[r.kind ?? "none"].tag)}>{r.code}</span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                {r.move ? (
                  <Pill className="border-dashed border-flaky/50 text-flaky"><Move className="size-3" aria-hidden /> {moveLabel(r.move)}</Pill>
                ) : r.change === "content" ? (
                  <Pill className="border-border text-foreground">{t("Content changed")}</Pill>
                ) : null}
                {r.kind ? <Pill className={KIND[r.kind].cls}>{t(KIND[r.kind].label)}</Pill> : <Pill className="border-border text-muted-foreground">{t("Not classified")}</Pill>}
                {r.title && <span className="font-medium">{r.title}</span>}
              </div>
              {r.reasoning && <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{r.reasoning}</p>}
            </div>
            <div className="shrink-0 text-right text-2xs tabular-nums text-faint">
              <div>{t("{n} pixels", { n: r.pixels.toLocaleString() })}</div>
              {r.confidence !== null && <div>{t("{n}% sure", { n: Math.round(r.confidence * 100) })}</div>}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
