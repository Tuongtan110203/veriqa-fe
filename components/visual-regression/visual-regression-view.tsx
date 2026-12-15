"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Check, Copy, EyeOff, ImageIcon, Loader2, Sparkles, X } from "lucide-react";
import { ReportBug } from "@/components/bugs/report-bug";
import { PageContainer } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PaginationBar } from "@/components/shared/pagination";
import { EmptyState, PageHeader } from "@/components/shared/primitives";
import { useAiStatus } from "@/lib/ai/use-ai-status";
import { errorMessage } from "@/lib/api/client";
import { visualApi, type RegionKind, type SnapshotDetail, type SnapshotFilter, type SnapshotItem, type SnapshotStatus } from "@/lib/api/visual.api";
import { atLeast, useSession } from "@/lib/session";
import { useTestProject } from "@/lib/test-cases/use-test-project";
import { t, timeAgo } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { OverlayCompare, SnapshotCanvas } from "./snapshot-canvas";
import { SitePanel } from "./site-panel";
import { useProjectRole } from "@/lib/projects/use-project-role";

const PAGE_SIZE = 30;
const STATUS: Record<SnapshotStatus, { label: string; cls: string }> = {
  new: { label: "New", cls: "border-run/30 text-run" },
  changed: { label: "Changed", cls: "border-flaky/40 text-flaky" },
  passed: { label: "Passed", cls: "border-pass/30 text-pass" },
  approved: { label: "Approved", cls: "border-pass/30 bg-pass/10 text-pass" },
  rejected: { label: "Rejected", cls: "border-fail/30 text-fail" },
};
const FILTERS: [SnapshotFilter, string][] = [["review", "Needs review"], ["all", "All"], ["approved", "Approved"], ["rejected", "Rejected"], ["passed", "Passed"]];
const KIND: Record<RegionKind, { label: string; cls: string }> = {
  regression: { label: "Regression", cls: "border-fail/30 text-fail" },
  intentional: { label: "Intentional", cls: "border-run/30 text-run" },
  noise: { label: "Noise", cls: "border-border text-muted-foreground" },
};
type View = "side" | "overlay" | "diff";

export const VISUAL_SNIPPET = `// in a Playwright test: the file name must end with .visual.png
await testInfo.attach('home.visual.png', {
  body: await page.screenshot({ fullPage: true }),
  contentType: 'image/png',
});`;

const Pill = ({ className, children }: { className: string; children: React.ReactNode }) => (
  <span className={cn("inline-flex h-5 items-center whitespace-nowrap rounded-full border px-2 text-2xs", className)}>{children}</span>
);

export function VisualRegressionView() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { projects, project, select, loading: projectsLoading } = useTestProject(params.get("project"));
  const projectId = project?.id ?? null;
  const role = useProjectRole(projectId);
  const canEdit = atLeast(role, "member");
  const isAdmin = atLeast(role, "admin");
  const ai = useAiStatus();

  const [tab, setTab] = React.useState<"review" | "site">(params.get("tab") === "site" ? "site" : "review");
  const [filter, setFilter] = React.useState<SnapshotFilter>("review");
  const [page, setPage] = React.useState(1);
  const [rows, setRows] = React.useState<SnapshotItem[] | null>(null);
  const [meta, setMeta] = React.useState({ total: 0, pending: 0 });
  const [activeId, setActiveId] = React.useState<string | null>(params.get("snapshot"));
  const [shot, setShot] = React.useState<SnapshotDetail | null>(null);
  const [view, setView] = React.useState<View>("side");
  const [drawing, setDrawing] = React.useState(false);
  const [busy, setBusy] = React.useState("");
  const [version, setVersion] = React.useState(0);

  React.useEffect(() => setPage(1), [projectId, filter]);
  React.useEffect(() => {
    setRows(null);
    setShot(null);
  }, [projectId]);

  React.useEffect(() => {
    if (!projectId) return;
    let stale = false;
    visualApi
      .list(projectId, { filter, page, pageSize: PAGE_SIZE })
      .then((res) => {
        if (stale) return;
        setRows(res.data);
        setMeta({ total: res.meta.total, pending: res.meta.pending });
        setActiveId((cur) => (cur && res.data.some((r) => r.id === cur) ? cur : (res.data[0]?.id ?? null)));
      })
      .catch((e) => !stale && toast.error(errorMessage(e)));
    return () => {
      stale = true;
    };
  }, [projectId, filter, page, version]);

  React.useEffect(() => {
    setDrawing(false);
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
    toast.success(what === "approve" ? t("Approved — this is the new baseline") : t("Rejected — the baseline is unchanged"));
    if (filter === "review") setVersion((v) => v + 1);
  };

  const image = (which: "current" | "baseline" | "diff") => visualApi.imageUrl(projectId!, shot!.id, which, which === "diff" ? `${shot!.diffRatio}-${shot!.masks.length}` : "");
  const reviewable = !!shot && (shot.status === "new" || shot.status === "changed" || shot.status === "rejected");
  const compare = !!shot && shot.hasBaseline;
  const shownView: View = !compare ? "side" : view === "diff" && !shot!.hasDiff ? "side" : view;

  return (
    <PageContainer wide>
      <PageHeader
        title={t("Visual Regression")}
        description={t("Screenshots from your CI runs or taken by Veriqa on your website, compared with the approved ones.")}
        actions={
          <Select value={projectId ?? ""} onValueChange={(id) => { select(id); setActiveId(null); router.replace(pathname); }} disabled={!project}>
            <SelectTrigger className="w-[240px]" aria-label={t("Project")}><SelectValue placeholder={t("Loading…")} /></SelectTrigger>
            <SelectContent>{projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
          </Select>
        }
      />

      <div className="mb-4 inline-flex rounded-lg bg-elevated p-1 text-sm" role="group" aria-label={t("View")}>
        {([["review", "Review"], ["site", "Monitored website"]] as const).map(([v, l]) => (
          <button key={v} aria-pressed={tab === v} onClick={() => { setTab(v); if (v === "review") setVersion((n) => n + 1); }} className={cn("rounded-md px-3 py-1.5 font-medium", tab === v ? "bg-surface shadow-sm" : "text-muted-foreground hover:text-foreground")}>
            {t(l)}{v === "review" && meta.pending > 0 && <span className="ml-1.5 rounded-full bg-flaky/15 px-1.5 text-2xs text-flaky">{meta.pending}</span>}
          </button>
        ))}
      </div>

      {tab === "site" && projectId ? (
        <SitePanel projectId={projectId} canEdit={canEdit} isAdmin={isAdmin} onReview={() => { setTab("review"); setFilter("review"); setVersion((n) => n + 1); }} />
      ) : !projectsLoading && !projects.length ? (
        <EmptyState icon={<ImageIcon />} title={t("Create a project first")} description={t("Screenshots belong to a project.")} />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
          <section className="self-start rounded-xl border border-border bg-surface">
            <div className="flex items-center gap-2 border-b border-border p-2">
              <Select value={filter} onValueChange={(v) => { setFilter(v as SnapshotFilter); setActiveId(null); }}>
                <SelectTrigger className="h-9 flex-1" aria-label={t("Status")}><SelectValue /></SelectTrigger>
                <SelectContent>{FILTERS.map(([v, l]) => <SelectItem key={v} value={v}>{t(l)}</SelectItem>)}</SelectContent>
              </Select>
              {meta.pending > 0 && <Pill className="border-flaky/40 text-flaky">{meta.pending}</Pill>}
            </div>
            <div className="max-h-[60vh] overflow-y-auto p-1.5">
              {rows === null ? (
                <p className="px-2 py-6 text-center text-xs text-muted-foreground">{t("Loading…")}</p>
              ) : !rows.length ? (
                <p className="px-2 py-6 text-center text-xs text-muted-foreground">{filter === "review" ? t("Nothing to review.") : t("No screenshots here.")}</p>
              ) : (
                rows.map((r) => (
                  <button key={r.id} onClick={() => setActiveId(r.id)} aria-current={r.id === activeId} className={cn("mb-0.5 w-full rounded-md px-2 py-2 text-left", r.id === activeId ? "bg-primary-soft" : "hover:bg-hover/60")}>
                    <div className="truncate text-sm font-medium">{r.name}</div>
                    <div className="truncate text-2xs text-faint">{r.browser} · {r.viewport}px · {r.runId ? t("Run #{n}", { n: r.runNumber ?? "" }) : t("Website check")} · {timeAgo(r.createdAt)}</div>
                    <div className="mt-1 flex items-center gap-1.5">
                      <Pill className={STATUS[r.status].cls}>{t(STATUS[r.status].label)}</Pill>
                      {r.status !== "new" && r.diffRatio > 0 && <span className="text-2xs text-faint">{(r.diffRatio * 100).toFixed(2)}%</span>}
                    </div>
                  </button>
                ))
              )}
            </div>
            <PaginationBar page={page} pageSize={PAGE_SIZE} total={meta.total} onPageChange={setPage} />
          </section>

          <section className="min-w-0">
            {!shot ? (
              rows?.length ? (
                <p className="py-16 text-center text-sm text-muted-foreground">{t("Loading…")}</p>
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
              <div className="grid gap-3">
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-surface p-3">
                  <div className="min-w-60 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="truncate font-semibold">{shot.name}</h2>
                      <Pill className={STATUS[shot.status].cls}>{t(STATUS[shot.status].label)}</Pill>
                    </div>
                    <p className="text-2xs text-faint">
                      {shot.browser} · {shot.viewport}px ·{" "}
                      {shot.runId ? (
                        <Link className="text-primary hover:underline" href={`/executions/${shot.runId}?project=${shot.projectId}`}>{t("Run #{n}", { n: shot.runNumber ?? "" })}</Link>
                      ) : (
                        t("Website check")
                      )}
                      {shot.testTitle && ` · ${shot.testTitle}`}
                    </p>
                  </div>
                  {compare && (
                    <div className="flex rounded-lg bg-elevated p-1 text-xs" role="group" aria-label={t("View")}>
                      {([["side", "Side by side"], ["overlay", "Overlay"], ["diff", "Diff"]] as const).map(([v, l]) => (
                        <button key={v} aria-pressed={shownView === v} disabled={v === "diff" && !shot.hasDiff} onClick={() => setView(v)} className={cn("rounded-md px-2.5 py-1 font-medium disabled:opacity-40", shownView === v ? "bg-surface shadow-sm" : "text-muted-foreground")}>
                          {t(l)}
                        </button>
                      ))}
                    </div>
                  )}
                  {canEdit && (
                    <>
                      {compare && (
                        <Button size="xs" variant={drawing ? "default" : "secondary"} aria-pressed={drawing} onClick={() => { setDrawing((d) => !d); setView("side"); }}>
                          <EyeOff /> {drawing ? t("Drag over the area") : t("Ignore an area")}
                        </Button>
                      )}
                      {shot.regions.length > 0 && (
                        <Button size="xs" variant="ai" disabled={!ai.ready || !!busy} onClick={() => void run("ai", () => visualApi.analyze(projectId!, shot.id))}>
                          {busy === "ai" ? <Loader2 className="animate-spin" /> : <Sparkles />} {t("Explain with AI")}
                        </Button>
                      )}
                      {reviewable && (
                        <>
                          {shot.status !== "rejected" && shot.status !== "new" && (
                            <Button size="xs" variant="secondary" disabled={!!busy} onClick={() => void decide("reject")}><X /> {t("Reject")}</Button>
                          )}
                          <Button size="xs" disabled={!!busy} onClick={() => void decide("approve")}>
                            {busy === "approve" ? <Loader2 className="animate-spin" /> : <Check />} {shot.status === "new" ? t("Approve as baseline") : t("Approve")}
                          </Button>
                        </>
                      )}
                    </>
                  )}
                </div>

                {shot.verdict && (
                  <div className="ai-dashed flex items-start gap-2 rounded-lg p-3 text-sm">
                    <Sparkles className="mt-0.5 size-4 shrink-0 text-ai" /> {shot.verdict}
                  </div>
                )}

                {shownView === "overlay" ? (
                  <OverlayCompare before={image("baseline")} after={image("current")} />
                ) : shownView === "diff" ? (
                  <SnapshotCanvas src={image("diff")} alt={t("Differences")} regions={shot.regions} />
                ) : (
                  <div className={cn("grid items-start gap-3", compare && shot.device === "desktop" ? "xl:grid-cols-2" : compare && "sm:grid-cols-2")}>
                    {compare && (
                      <figure className="grid gap-1">
                        <figcaption className="text-xs font-medium text-muted-foreground">{t("Baseline")}</figcaption>
                        <SnapshotCanvas src={image("baseline")} alt={t("Baseline")} />
                      </figure>
                    )}
                    <figure className="grid gap-1">
                      <figcaption className="text-xs font-medium text-muted-foreground">{t("Current")}</figcaption>
                      <SnapshotCanvas
                        src={image("current")}
                        alt={t("Current")}
                        regions={shot.regions}
                        masks={shot.masks}
                        drawing={drawing}
                        onDraw={(rect) => { setDrawing(false); void run("mask", () => visualApi.addMask(projectId!, shot.id, rect)); }}
                        onRemoveMask={canEdit ? (id) => void run("mask", () => visualApi.removeMask(projectId!, shot.id, id)) : undefined}
                      />
                    </figure>
                  </div>
                )}

                {shot.regions.length > 0 && (
                  <ul className="grid gap-2">
                    {shot.regions.map((r) => (
                      <li key={r.code} className="rounded-lg border border-border bg-surface p-3 text-sm">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-semibold">{r.code}</span>
                          {r.kind ? <Pill className={KIND[r.kind].cls}>{t(KIND[r.kind].label)}</Pill> : <span className="text-2xs text-faint">{t("Not classified")}</span>}
                          <span className="font-medium">{r.title}</span>
                          <span className="ml-auto text-2xs text-faint">{t("{n} pixels", { n: r.pixels })}{r.confidence !== null && ` · ${Math.round(r.confidence * 100)}%`}</span>
                        </div>
                        {r.reasoning && <p className="mt-1 text-xs text-muted-foreground">{t("AI hypothesis")}: {r.reasoning}</p>}
                      </li>
                    ))}
                  </ul>
                )}

                {shot.status === "rejected" && shot.resultId && (
                  <ReportBug projectId={shot.projectId} source={{ resultId: shot.resultId }} defaultTitle={`${t("Visual regression")}: ${shot.name}`} />
                )}
              </div>
            )}
          </section>
        </div>
      )}
    </PageContainer>
  );
}
