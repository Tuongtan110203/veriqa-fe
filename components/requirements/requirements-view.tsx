"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { useRealtime } from "@/lib/realtime";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Circle,
  Download,
  ExternalLink,
  FileSearch,
  FileText,
  FolderKanban,
  Link2,
  Loader2,
  MoreHorizontal,
  Plus,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Trash2,
  Unlink,
  Upload,
  XCircle,
} from "lucide-react";
import { PageContainer } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Checkbox, Progress, Skeleton } from "@/components/ui/controls";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip } from "@/components/ui/tooltip";
import { Avatar, EmptyState, PageHeader, SearchInput } from "@/components/shared/primitives";
import { ResizableSplit } from "@/components/shared/resizable-split";
import { AnalysisStatusBadge, ResultIcon } from "@/components/shared/status";
import { useAiStatus, usePoll } from "@/lib/ai/use-ai-status";
import { errorMessage, isApiError } from "@/lib/api/client";
import type { ApiRequirement, ApiRequirementDetail, AnalysisStatusApi } from "@/lib/api/requirements.api";
import { requirementsApi } from "@/lib/api/requirements.api";
import { type ApiTestCase, testCasesApi } from "@/lib/api/test-management.api";
import { timeAgo } from "@/lib/format";
import { atLeast, useAuthed } from "@/lib/session";
import { RESULT_LABEL } from "@/lib/test-cases/labels";
import { useTestProject } from "@/lib/test-cases/use-test-project";
import type { AnalysisStatus } from "@/lib/types";
import { cn } from "@/lib/utils";
import { fmtSize, FormatIcon, UploadDialog } from "./upload-dialog";
import { NotionImportDialog, NotionMark } from "./notion-import-dialog";
import { NotionSyncDialog } from "./notion-sync-dialog";
import { t, t as tr } from "@/lib/i18n";
import { useProjectRole } from "@/lib/projects/use-project-role";

const STATUS_LABEL: Record<AnalysisStatusApi, AnalysisStatus> = {
  pending: "Pending",
  analyzing: "Analyzing",
  analyzed: "Analyzed",
  failed: "Failed",
};
const FILTERS: (AnalysisStatusApi | "all")[] = ["all", "analyzed", "analyzing", "pending", "failed"];
const coverage = (r: Pick<ApiRequirement, "criteriaCount" | "coveredCount">) =>
  r.criteriaCount ? Math.round((r.coveredCount / r.criteriaCount) * 100) : 0;

export function RequirementsView() {
  const params = useSearchParams();
  const router = useRouter();
  const { workspace } = useAuthed();
  const { projects, project, select, loading: projectsLoading } = useTestProject(params.get("project"));
  const ai = useAiStatus();

  const [list, setList] = React.useState<ApiRequirement[] | null>(null);
  const [selectedId, setSelectedId] = React.useState<string | null>(params.get("req"));
  const [detail, setDetail] = React.useState<ApiRequirementDetail | null>(null);
  const [q, setQ] = React.useState("");
  const [filter, setFilter] = React.useState<(typeof FILTERS)[number]>("all");
  const [uploadOpen, setUploadOpen] = React.useState(false);
  const [notionOpen, setNotionOpen] = React.useState(false);
  const [confirmDelete, setConfirmDelete] = React.useState<ApiRequirement | null>(null);
  const projectId = project?.id ?? null;
  const role = useProjectRole(projectId);
  const canEdit = atLeast(role, "member");

  React.useEffect(() => {
    if (params.get("upload") && canEdit) {
      setUploadOpen(true);
      router.replace("/requirements");
    } else if (params.get("notion") === "connected") {
      toast.success(t("Notion workspace connected"));
      setNotionOpen(true);
      router.replace("/requirements");
    } else if (params.get("notion_error")) {
      toast.error(t("Notion authorization failed ({0})", { 0: String(params.get("notion_error")) }));
      router.replace("/requirements");
    }
  }, [params, router, canEdit]);

  const loadList = React.useCallback(async () => {
    if (!projectId) return;
    try {
      setList(await requirementsApi.list(projectId));
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }, [projectId]);

  // Only ids of the current list: avoids asking for another project's requirement while the project switches.
  const selectedInList = !!list?.some((r) => r.id === selectedId);
  const loadDetail = React.useCallback(async () => {
    if (!projectId || !selectedId || !selectedInList) return setDetail(null);
    try {
      setDetail(await requirementsApi.get(projectId, selectedId));
    } catch (e) {
      if (isApiError(e, "REQUIREMENT_NOT_FOUND")) setSelectedId(null);
      else toast.error(errorMessage(e));
    }
  }, [projectId, selectedId, selectedInList]);

  React.useEffect(() => {
    setList(null);
    void loadList();
  }, [loadList]);
  React.useEffect(() => void loadDetail(), [loadDetail]);

  useRealtime("requirements", () => {
    void loadList();
    void loadDetail();
  });

  // Pick the first requirement when nothing (valid) is selected.
  React.useEffect(() => {
    if (list && list.length && !list.some((r) => r.id === selectedId)) setSelectedId(list[0].id);
  }, [list, selectedId]);

  // Analysis runs in the background: poll while any document is being analyzed; toast when one finishes.
  const analyzing = !!list?.some((r) => r.status === "analyzing");
  const prev = React.useRef<Map<string, AnalysisStatusApi>>(new Map());
  usePoll(analyzing, async () => {
    await loadList();
    await loadDetail();
  });
  React.useEffect(() => {
    for (const r of list ?? []) {
      const was = prev.current.get(r.id);
      if (was === "analyzing" && r.status === "analyzed")
        toast.success(t("Analysis complete · {0}", { 0: String(r.code) }), { description: t("{0} acceptance criteria extracted. Ready to generate tests.", { 0: String(r.criteriaCount) }) });
      if (was === "analyzing" && r.status === "failed") toast.error(t("Analysis failed · {0}", { 0: String(r.code) }), { description: r.error ?? undefined });
      prev.current.set(r.id, r.status);
    }
  }, [list]);

  const filtered = (list ?? []).filter(
    (r) => (filter === "all" || r.status === filter) && `${r.title} ${r.code} ${r.fileName ?? ""}`.toLowerCase().includes(q.toLowerCase())
  );

  const analyze = async (id: string) => {
    if (!projectId) return;
    try {
      const r = await requirementsApi.analyze(projectId, id);
      setDetail(r);
      await loadList();
      toast("AI analysis started", { description: t("Extracting acceptance criteria and risks…") });
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const remove = async (r: ApiRequirement) => {
    if (!projectId) return;
    try {
      await requirementsApi.remove(projectId, r.id);
      setConfirmDelete(null);
      setSelectedId(null);
      await loadList();
      toast.success(t("Deleted {0}", { 0: String(r.code) }), { description: t("Its test cases were kept.") });
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const analyzed = (list ?? []).filter((r) => r.status === "analyzed");
  const counts = {
    total: list?.length ?? 0,
    analyzed: analyzed.length,
    coverage: Math.round(analyzed.reduce((a, r) => a + coverage(r), 0) / Math.max(1, analyzed.length)),
    gaps: (list ?? []).reduce((a, r) => a + (r.criteriaCount - r.coveredCount), 0),
    linked: (list ?? []).reduce((a, r) => a + r.linkedCaseCount, 0),
  };

  if (!projectsLoading && projects.length === 0) {
    return (
      <PageContainer>
        <PageHeader title={t("Requirements")} description={t("Source documents that AI turns into acceptance criteria, risks and traceable test coverage.")} />
        <div className="rounded-xl border border-dashed border-border-strong">
          <EmptyState icon={<FolderKanban />} title={t("Create a project first")} description={t("Requirements belong to a project.")} action={<Button onClick={() => router.push("/projects?new=1")}>{t("Create project")}</Button>} />
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer wide>
      <PageHeader
        title={t("Requirements")}
        description={t("Source documents that AI turns into acceptance criteria, risks and traceable test coverage.")}
        actions={
          <>
            <Select value={projectId ?? ""} onValueChange={(id) => { select(id); setSelectedId(null); }} disabled={!project}>
              <SelectTrigger className="w-[240px]" aria-label={t("Project")}>
                <SelectValue placeholder={t("Loading projects…")} />
              </SelectTrigger>
              <SelectContent>
                {projects.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    <span className="inline-flex items-center gap-2">
                      <span className="size-2 rounded-full" style={{ background: p.color }} />
                      {p.name}
                      <span className="font-mono text-2xs text-faint">{p.key}</span>
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {canEdit && (
              <>
                <Button variant="secondary" onClick={() => setNotionOpen(true)} disabled={!project}>
                  <NotionMark />{" "}{t("Import from Notion")}
                </Button>
                <Button onClick={() => setUploadOpen(true)} disabled={!project}>
                  <Upload />{" "}{t("Upload document")}
                </Button>
              </>
            )}
          </>
        }
      />

      {!ai.loading && !ai.ready && (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-ai-border bg-ai-soft px-4 py-3 text-sm">
          <Sparkles className="size-4 shrink-0 text-ai" />
          <span className="min-w-0 flex-1">
            <span className="font-medium">{t("AI is coming soon.")}</span>{" "}
            <span className="text-muted-foreground">{t("You can upload documents now — we’ll analyze them as soon as AI is switched on.")}</span>
          </span>
        </div>
      )}

      <div className="mb-4 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border md:grid-cols-4">
        {[
          { l: t("Documents"), v: counts.total, s: t("{n} analyzed", { n: counts.analyzed }) },
          { l: t("Avg. coverage"), v: `${counts.coverage}%`, s: t("of analyzed criteria") },
          { l: t("Coverage gaps"), v: counts.gaps, s: t("criteria without tests"), warn: counts.gaps > 0 },
          { l: t("Linked test cases"), v: counts.linked, s: t("across all documents") },
        ].map((k) => (
          <div key={k.l} className="bg-surface px-4 py-3">
            <div className="text-xs text-muted-foreground">{k.l}</div>
            <div className={cn("tabular mt-1 text-xl font-semibold", k.warn && "text-flaky")}>{list ? k.v : "—"}</div>
            <div className="text-2xs text-faint">{k.s}</div>
          </div>
        ))}
      </div>

      <ResizableSplit
        storageKey="requirements"
        breakpoint="lg"
        gap={12}
        panes={[
          { defaultWidth: 400, minWidth: 260, maxWidth: 640 },
          { minWidth: 360 },
        ]}
      >
        {/* List */}
        <section className="flex min-h-[560px] flex-col rounded-xl border border-border bg-surface">
          <div className="space-y-2 border-b border-border p-3">
            <SearchInput value={q} onChange={setQ} placeholder={t("Search documents…")} />
            <div className="flex flex-wrap gap-1">
              {FILTERS.map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  aria-pressed={filter === f}
                  className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium capitalize transition", filter === f ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-hover hover:text-foreground")}
                >
                  {f}
                  <span className="ml-1 opacity-60">{f === "all" ? list?.length ?? 0 : (list ?? []).filter((r) => r.status === f).length}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="flex-1 overflow-y-auto">
            {!list ? (
              <div className="space-y-px p-2">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-16" />)}</div>
            ) : filtered.length === 0 ? (
              <EmptyState
                icon={<FileSearch />}
                title={list.length ? t("No documents match") : t("No requirements yet")}
                description={list.length ? t("Adjust the filter or search.") : t("Upload a PDF, DOCX, TXT or Markdown document to start.")}
                action={canEdit ? <Button size="sm" variant="secondary" onClick={() => setUploadOpen(true)}><Upload />{" "}{t("Upload")}</Button> : undefined}
              />
            ) : (
              filtered.map((r) => (
                <button
                  key={r.id}
                  onClick={() => setSelectedId(r.id)}
                  className={cn(
                    "flex w-full gap-3 border-b border-border px-3 py-3 text-left transition last:border-0",
                    selectedId === r.id ? "bg-primary-soft shadow-[inset_3px_0_0_var(--primary)]" : "hover:bg-hover"
                  )}
                >
                  <FormatIcon format={r.format} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-2xs text-faint">{r.code}</span>
                      <span className="ml-auto"><AnalysisStatusBadge status={STATUS_LABEL[r.status]} /></span>
                    </div>
                    <div className="mt-0.5 truncate text-sm font-medium">{r.title}</div>
                    <div className="mt-1 flex items-center gap-2 text-2xs text-muted-foreground">
                      {r.module && <><span>{r.module}</span><span className="text-faint">·</span></>}
                      {timeAgo(r.createdAt)}
                    </div>
                    {r.status === "analyzing" && (
                      <div className="mt-2 h-1 overflow-hidden rounded-full bg-elevated" aria-hidden>
                        <div className="h-full w-1/3 animate-pulse rounded-full bg-ai" />
                      </div>
                    )}
                    {r.status === "analyzed" && r.criteriaCount > 0 && (
                      <div className="mt-2 flex items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-elevated">
                          <div className="h-full rounded-full bg-primary" style={{ width: `${coverage(r)}%` }} />
                        </div>
                        <span className="tabular text-2xs text-muted-foreground">{coverage(r)}{t("% covered")}</span>
                      </div>
                    )}
                  </div>
                </button>
              ))
            )}
          </div>
        </section>

        {/* Detail */}
        {detail && projectId ? (
          <RequirementDetail
            key={detail.id}
            r={detail}
            projectId={projectId}
            canEdit={canEdit}
            aiReady={ai.ready}
            onAnalyze={() => analyze(detail.id)}
            onDelete={() => setConfirmDelete(detail)}
            onChanged={async (next) => {
              setDetail(next);
              await loadList();
            }}
          />
        ) : (
          <div className="rounded-xl border border-dashed border-border-strong">
            <EmptyState icon={<FileText />} title={list && !list.length ? t("Nothing to show yet") : t("Select a document")} description={t("Pick a requirement from the list to see its analysis.")} />
          </div>
        )}
      </ResizableSplit>

      <UploadDialog
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        projects={projects}
        projectId={projectId}
        canAnalyze={ai.ready}
        onUploaded={(created) => {
          if (created[0].projectId !== projectId) select(created[0].projectId);
          setSelectedId(created[0].id);
          setFilter("all");
          void loadList();
          const notStarted = created.find((c) => c.status === "pending" && c.error);
          toast.success(t("{0} document{1} uploaded", { 0: String(created.length), 1: String(created.length > 1 ? "s" : "") }), {
            description: notStarted?.error ?? (created.some((c) => c.status === "analyzing") ? "AI analysis is running…" : created[0].fileName ?? undefined),
          });
        }}
      />

      <NotionImportDialog
        open={notionOpen}
        onOpenChange={setNotionOpen}
        workspaceId={workspace?.id ?? null}
        canManageConnection={atLeast(workspace?.role, "admin")}
        projects={projects}
        projectId={projectId}
        canAnalyze={ai.ready}
        onImported={(created) => {
          if (!created.length) return;
          if (created[0].projectId !== projectId) select(created[0].projectId);
          setSelectedId(created[0].id);
          setFilter("all");
          void loadList();
          const notStarted = created.find((c) => c.status === "pending" && c.error);
          toast.success(t("Imported {0} Notion page{1}", { 0: String(created.length), 1: String(created.length > 1 ? "s" : "") }), {
            description: notStarted?.error ?? (created.some((c) => c.status === "analyzing") ? "AI analysis is running…" : created[0].title),
          });
        }}
      />

      <Dialog open={!!confirmDelete} onOpenChange={(v) => !v && setConfirmDelete(null)}>
        <DialogContent className="max-w-[440px]">
          <DialogHeader>
            <DialogTitle>{t("Delete")}{" "}{confirmDelete?.code}?</DialogTitle>
            <DialogDescription>
              “{confirmDelete?.title}{t("”, its acceptance criteria and AI generations are deleted. Test cases created from it are kept, without the link. This can’t be undone.")}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setConfirmDelete(null)}>{t("Cancel")}</Button>
            <Button variant="destructive" onClick={() => confirmDelete && remove(confirmDelete)}><Trash2 />{" "}{t("Delete")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}

function RequirementDetail({
  r,
  projectId,
  canEdit,
  aiReady,
  onAnalyze,
  onDelete,
  onChanged,
}: {
  r: ApiRequirementDetail;
  projectId: string;
  canEdit: boolean;
  aiReady: boolean;
  onAnalyze: () => void;
  onDelete: () => void;
  onChanged: (next: ApiRequirementDetail) => Promise<void>;
}) {
  const router = useRouter();
  const [linkOpen, setLinkOpen] = React.useState(false);
  const [syncOpen, setSyncOpen] = React.useState(false);
  const [promotingRisk, setPromotingRisk] = React.useState<string | null>(null);
  const pct = coverage(r);
  const generate = () => router.push(`/test-generator?project=${projectId}&req=${r.id}`);

  const findMatchingAc = (riskText: string) =>
    r.criteria.find((c) => c.text.trim().toLowerCase() === riskText.trim().toLowerCase());

  const promoteRisksToAc = async (texts: string[], key: string) => {
    if (!texts.length) return;
    setPromotingRisk(key);
    try {
      const updated = await requirementsApi.addCriteria(projectId, r.id, texts);
      await onChanged(updated);
      toast.success(
        texts.length === 1 ? t("Added risk to Acceptance Criteria") : t("Added {0} risks to Acceptance Criteria", { 0: String(texts.length) }),
      );
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setPromotingRisk(null);
    }
  };

  const unlink = async (caseId: string) => {
    try {
      await onChanged(await requirementsApi.unlinkCase(projectId, r.id, caseId));
      toast.success(t("Test case unlinked"));
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const exportMatrix = () => {
    const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
    const head = ["Criterion", "Text", "Covered", ...r.linkedCases.map((c) => c.code)];
    const rows = r.criteria.map((c) => [c.code, c.text, c.covered ? "yes" : "no", ...r.linkedCases.map((t) => (c.testCaseIds.includes(t.id) ? "x" : ""))]);
    const csv = [head, ...rows].map((row) => row.map((v) => esc(String(v))).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${r.code}-traceability.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="flex min-w-0 flex-col rounded-xl border border-border bg-surface">
      <header className="flex flex-col gap-3 border-b border-border p-5 sm:flex-row sm:items-start">
        <FormatIcon format={r.format} className="h-10 w-9" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span className="font-mono">{r.code}</span>
            {r.module && <><span className="text-faint">·</span><span>{r.module}</span></>}
          </div>
          <h2 className="mt-1 text-lg font-semibold tracking-tight">{r.title}</h2>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            {r.fileName && <span className="font-mono">{r.fileName}</span>}
            {r.source === "notion" && (
              <>
                <span className="inline-flex items-center gap-1 rounded-full bg-elevated px-2 py-0.5 text-2xs font-medium text-foreground">
                  <NotionMark className="size-3.5 text-[10px]" />
                  {r.notionPath ?? "Notion"}
                </span>
                {r.notionUrl && (
                  <a
                    href={r.notionUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-primary hover:underline"
                  >
                    {t("Open in Notion")}{" "}<ExternalLink className="size-3" />
                  </a>
                )}
                {r.lastSyncedAt && (
                  <>
                    <span className="text-faint">·</span>
                    <span>{t("Synced")}{" "}{timeAgo(r.lastSyncedAt)}</span>
                  </>
                )}
              </>
            )}
            {r.fileSizeBytes != null && <><span className="text-faint">·</span>{fmtSize(r.fileSizeBytes)}</>}
            {r.uploadedBy && (
              <>
                <span className="text-faint">·</span>
                <Avatar name={r.uploadedBy.name} color={r.uploadedBy.color} size={16} /> {r.uploadedBy.name}, {timeAgo(r.createdAt)}
              </>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          {r.source === "notion" && canEdit && (
            <Button variant="secondary" size="sm" onClick={() => setSyncOpen(true)} disabled={r.status === "analyzing"}>
              <RefreshCw className="size-3.5" />
              {t("Sync Notion")}
            </Button>
          )}
          {r.status === "analyzed" && canEdit && (
            <Button variant="ai" size="sm" onClick={generate} disabled={!aiReady}>
              <Sparkles />{" "}{t("Generate tests")}
            </Button>
          )}
          {canEdit && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label={t("More actions")}><MoreHorizontal /></Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem disabled={r.status === "analyzing" || !aiReady} onSelect={onAnalyze}><RefreshCw />{" "}{t("Re-analyze")}</DropdownMenuItem>
                <DropdownMenuItem disabled={!r.criteria.length} onSelect={exportMatrix}><Download />{" "}{t("Export traceability (CSV)")}</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onSelect={onDelete}><Trash2 />{" "}{t("Delete")}</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </header>

      {r.status === "analyzing" && (
        <div className="flex flex-1 flex-col items-center justify-center p-10 text-center" aria-live="polite">
          <div className="relative mb-5 flex size-14 items-center justify-center">
            <span className="absolute inset-0 animate-ping rounded-full bg-ai/10" />
            <span className="relative flex size-12 items-center justify-center rounded-full border border-ai-border bg-ai-soft text-ai">
              <Sparkles className="size-5" />
            </span>
          </div>
          <h3 className="text-sm font-medium">{t("Analyzing document…")}</h3>
          <p className="mt-1 max-w-sm text-xs text-muted-foreground">{t("Extracting acceptance criteria and detecting risks. This usually takes under a minute.")}</p>
          <div className="mt-6 grid w-full max-w-md gap-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-10" />)}</div>
        </div>
      )}

      {r.status === "pending" && (
        <EmptyState
          className="flex-1"
          icon={<Circle />}
          title={t("Not analyzed yet")}
          description={r.error ?? t("Run AI analysis to extract acceptance criteria, detect risks and map coverage.")}
          action={canEdit ? <Button variant="ai" onClick={onAnalyze} disabled={!aiReady}><Sparkles />{" "}{t("Analyze with AI")}</Button> : undefined}
        />
      )}

      {r.status === "failed" && (
        <div className="flex flex-1 flex-col items-center justify-center p-10 text-center">
          <div className="mb-4 flex size-11 items-center justify-center rounded-xl bg-fail/10 text-fail">
            <XCircle className="size-5" />
          </div>
          <h3 className="text-sm font-medium">{t("We couldn't analyze this document")}</h3>
          <p className="mt-1 max-w-md text-xs text-muted-foreground">{r.error}</p>
          {canEdit && (
            <div className="mt-4 flex gap-2">
              <Button variant="secondary" onClick={onAnalyze} disabled={!aiReady}><RefreshCw />{" "}{t("Retry analysis")}</Button>
            </div>
          )}
        </div>
      )}

      {r.status === "analyzed" && (
        <Tabs defaultValue="overview" className="flex flex-1 flex-col">
          <div className="px-5">
            <TabsList>
              <TabsTrigger value="overview">{t("Overview")}</TabsTrigger>
              <TabsTrigger value="criteria">{t("Acceptance criteria")}{" "}<span className="text-faint">{r.criteria.length}</span></TabsTrigger>
              <TabsTrigger value="trace">{t("Traceability")}{" "}<span className="text-faint">{r.linkedCases.length}</span></TabsTrigger>
              <TabsTrigger value="source">{t("Source")}</TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="overview" className="space-y-5 p-5">
            <div className="ai-dashed rounded-lg p-4">
              <div className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-ai">
                <Sparkles className="size-3.5" />{" "}{t("AI summary")}
              </div>
              <p className="text-sm leading-6">{r.summary}</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-border p-3">
                <div className="text-xs text-muted-foreground">{t("Coverage")}</div>
                <div className="tabular mt-1 text-xl font-semibold">{pct}%</div>
                <Progress value={pct} className="mt-2 h-1.5" />
              </div>
              <div className="rounded-lg border border-border p-3">
                <div className="text-xs text-muted-foreground">{t("Acceptance criteria")}</div>
                <div className="tabular mt-1 text-xl font-semibold">
                  {r.coveredCount}
                  <span className="text-sm text-faint"> / {r.criteriaCount}{" "}{t("covered")}</span>
                </div>
              </div>
              <div className="rounded-lg border border-border p-3">
                <div className="text-xs text-muted-foreground">{t("Linked test cases")}</div>
                <div className="tabular mt-1 text-xl font-semibold">{r.linkedCases.length}</div>
              </div>
            </div>
            {r.risks.length > 0 && (() => {
              const unaddedRisks = r.risks.filter((x) => !findMatchingAc(x));
              return (
                <div>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-xs font-medium text-muted-foreground">{t("Risks & ambiguities detected")}</h4>
                    {canEdit && unaddedRisks.length > 1 && (
                      <Button
                        type="button"
                        size="xs"
                        variant="secondary"
                        disabled={promotingRisk !== null}
                        onClick={() => void promoteRisksToAc(unaddedRisks, "__all__")}
                      >
                        {promotingRisk === "__all__" ? (
                          <Loader2 className="size-3 animate-spin" />
                        ) : (
                          <Plus className="size-3" />
                        )}
                        {t("Add all (")}{unaddedRisks.length}{t(") to AC")}
                      </Button>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    {r.risks.map((x) => {
                      const matched = findMatchingAc(x);
                      const busy = promotingRisk === x || promotingRisk === "__all__";
                      return (
                        <div key={x} className="flex items-start justify-between gap-3 rounded-lg bg-flaky/5 px-3 py-2 text-sm">
                          <div className="flex min-w-0 flex-1 items-start gap-2">
                            <ShieldAlert className="mt-0.5 size-3.5 shrink-0 text-flaky" />
                            <span className="min-w-0 flex-1">{x}</span>
                          </div>
                          {matched ? (
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-pass/10 px-2 py-0.5 font-mono text-2xs font-medium text-pass">
                              <Check className="size-3" /> {matched.code}
                            </span>
                          ) : canEdit ? (
                            <Button
                              type="button"
                              size="xs"
                              variant="ghost"
                              className="h-7 shrink-0 text-xs text-primary hover:bg-primary-soft hover:text-primary"
                              disabled={promotingRisk !== null}
                              onClick={() => void promoteRisksToAc([x], x)}
                            >
                              {busy ? <Loader2 className="size-3 animate-spin" /> : <Plus className="size-3" />}
                              {t("Add to AC")}
                            </Button>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </TabsContent>

          <TabsContent value="criteria" className="p-5">
            <div className="divide-y divide-border rounded-lg border border-border">
              {r.criteria.map((c) => (
                <div key={c.id} className="flex items-start gap-3 px-4 py-3">
                  <span className="mt-0.5 font-mono text-xs text-faint">{c.code}</span>
                  <p className="flex-1 text-sm">{c.text}</p>
                  {c.covered ? (
                    <span className="inline-flex shrink-0 items-center gap-1 text-xs text-pass"><CheckCircle2 className="size-3.5" />{" "}{t("Covered")}</span>
                  ) : (
                    <span className="inline-flex shrink-0 items-center gap-1 text-xs text-flaky"><AlertTriangle className="size-3.5" />{" "}{t("No tests")}</span>
                  )}
                </div>
              ))}
              {r.criteria.length === 0 && <p className="px-4 py-8 text-center text-sm text-muted-foreground">{t("No acceptance criteria were found in this document.")}</p>}
            </div>
          </TabsContent>

          <TabsContent value="trace" className="overflow-x-auto p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <p className="text-xs text-muted-foreground">{t("Each mark shows the linked test’s latest result. Criteria without tests are labelled “No tests”.")}</p>
              {canEdit && <Button size="sm" variant="secondary" onClick={() => setLinkOpen(true)}><Link2 />{" "}{t("Link test case")}</Button>}
            </div>
            {r.linkedCases.length === 0 ? (
              <EmptyState icon={<Link2 />} title={t("No linked test cases")} description={t("Generate tests with AI or link existing ones to build the traceability matrix.")} />
            ) : (
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr>
                    <th className="h-10 border-b border-border pr-3 text-left text-xs font-medium text-muted-foreground">{t("Criteria")}</th>
                    {r.linkedCases.map((t) => (
                      <th key={t.id} className="h-10 border-b border-border px-2 text-center">
                        <Tooltip content={t.title}>
                          <Link href={`/test-cases?project=${projectId}&open=${t.id}`} className="font-mono text-2xs font-normal text-muted-foreground hover:text-foreground">{t.code}</Link>
                        </Tooltip>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {r.criteria.map((c) => (
                    <tr key={c.id} className="hover:bg-hover/40">
                      <td className="max-w-[320px] border-b border-border py-2.5 pr-3">
                        <span className="mr-2 font-mono text-xs text-faint">{c.code}</span>
                        <span className="text-sm">{c.text}</span>
                        {!c.covered && <span className="ml-1.5 inline-flex rounded-full bg-flaky/10 px-1.5 text-2xs font-medium text-flaky">{t("No tests")}</span>}
                      </td>
                      {r.linkedCases.map((t) => (
                        <td key={t.id} className="border-b border-border px-2 text-center">
                          {c.testCaseIds.includes(t.id) ? (
                            <Tooltip content={`${t.code} · ${RESULT_LABEL[t.lastResult]}`}>
                              <span className="inline-flex"><ResultIcon result={RESULT_LABEL[t.lastResult]} /></span>
                            </Tooltip>
                          ) : (
                            <span className="text-faint/50" aria-hidden>·</span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {r.linkedCases.length > 0 && (
              <div className="mt-5 divide-y divide-border rounded-lg border border-border">
                {r.linkedCases.map((t) => (
                  <div key={t.id} className="group flex items-center gap-3 px-3 py-2">
                    <ResultIcon result={RESULT_LABEL[t.lastResult]} />
                    <span className="font-mono text-2xs text-faint">{t.code}</span>
                    <Link href={`/test-cases?project=${projectId}&open=${t.id}`} className="min-w-0 flex-1 truncate text-sm hover:underline">{t.title}</Link>
                    {canEdit && (
                      <Tooltip content={tr("Unlink from this requirement")}>
                        <Button size="icon-xs" variant="ghost" className="reveal-on-hover" onClick={() => unlink(t.id)} aria-label={tr("Unlink {0}", { 0: t.code })}><Unlink /></Button>
                      </Tooltip>
                    )}
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="source" className="p-5">
            <div className="mx-auto max-w-3xl rounded-lg border border-border bg-background p-6">
              <div className="mb-3 border-b border-border pb-3">
                <div className="text-2xs text-faint">{t("Extracted text ·")}{" "}{r.fileName ?? r.notionPath ?? "Notion"}</div>
                <div className="text-base font-semibold">{r.title}</div>
              </div>
              <pre className="max-h-[560px] overflow-auto whitespace-pre-wrap break-words font-sans text-[13px] leading-6">{r.contentText}</pre>
            </div>
          </TabsContent>
        </Tabs>
      )}

      {syncOpen && (
        <NotionSyncDialog
          open={syncOpen}
          onOpenChange={setSyncOpen}
          projectId={projectId}
          requirement={r}
          aiReady={aiReady}
          onApplied={onChanged}
        />
      )}

      {linkOpen && (
        <LinkCaseDialog
          projectId={projectId}
          r={r}
          onClose={() => setLinkOpen(false)}
          onLinked={async (next) => {
            await onChanged(next);
            setLinkOpen(false);
            toast.success(t("Test case linked"));
          }}
        />
      )}
    </section>
  );
}

/** Pick an existing test case of the project and the criteria it covers. */
function LinkCaseDialog({
  projectId,
  r,
  onClose,
  onLinked,
}: {
  projectId: string;
  r: ApiRequirementDetail;
  onClose: () => void;
  onLinked: (next: ApiRequirementDetail) => Promise<void>;
}) {
  const [q, setQ] = React.useState("");
  const [results, setResults] = React.useState<ApiTestCase[] | null>(null);
  const [caseId, setCaseId] = React.useState<string | null>(null);
  const [criteria, setCriteria] = React.useState<string[]>([]);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    const t = setTimeout(async () => {
      try {
        setResults((await testCasesApi.list(projectId, { q: q || undefined, pageSize: 20, sort: "number", order: "asc" })).data);
      } catch (e) {
        toast.error(errorMessage(e));
      }
    }, 250);
    return () => clearTimeout(t);
  }, [projectId, q]);

  const submit = async () => {
    if (!caseId) return;
    setSaving(true);
    try {
      await onLinked(await requirementsApi.linkCase(projectId, r.id, caseId, criteria));
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-[560px]">
        <DialogHeader>
          <DialogTitle>{t("Link a test case to")}{" "}{r.code}</DialogTitle>
          <DialogDescription>{t("Choose an existing test case and the acceptance criteria it covers.")}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 p-6 pt-3">
          <SearchInput value={q} onChange={setQ} placeholder={t("Search test cases by title or ID…")} />
          <div className="max-h-56 overflow-y-auto rounded-lg border border-border">
            {!results ? (
              <div className="flex items-center justify-center py-8 text-muted-foreground"><Loader2 className="size-4 animate-spin" /></div>
            ) : results.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">{t("No test cases found.")}</p>
            ) : (
              results.map((t) => {
                const linked = r.linkedCases.some((x) => x.id === t.id);
                return (
                  <button
                    key={t.id}
                    onClick={() => {
                      setCaseId(t.id);
                      setCriteria(r.criteria.filter((c) => c.testCaseIds.includes(t.id)).map((c) => c.code));
                    }}
                    className={cn("flex w-full items-center gap-3 border-b border-border px-3 py-2 text-left text-sm last:border-0", caseId === t.id ? "bg-primary-soft" : "hover:bg-hover")}
                  >
                    <span className="font-mono text-2xs text-faint">{t.code}</span>
                    <span className="min-w-0 flex-1 truncate">{t.title}</span>
                    {linked && <span className="text-2xs text-muted-foreground">linked</span>}
                  </button>
                );
              })
            )}
          </div>
          {caseId && r.criteria.length > 0 && (
            <fieldset className="grid gap-1.5">
              <legend className="mb-1 text-[13px] font-medium">{t("Covers")}</legend>
              {r.criteria.map((c) => (
                <label key={c.id} className="flex cursor-pointer items-start gap-2.5 rounded-md px-1 py-1 text-sm hover:bg-hover">
                  <Checkbox
                    className="mt-0.5"
                    checked={criteria.includes(c.code)}
                    onCheckedChange={(v) => setCriteria((xs) => (v ? [...xs, c.code] : xs.filter((x) => x !== c.code)))}
                  />
                  <span><span className="mr-1.5 font-mono text-xs text-faint">{c.code}</span>{c.text}</span>
                </label>
              ))}
            </fieldset>
          )}
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>{t("Cancel")}</Button>
          <Button onClick={submit} disabled={!caseId || saving}>{saving ? <Loader2 className="animate-spin" /> : <Link2 />}{" "}{t("Link test case")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
