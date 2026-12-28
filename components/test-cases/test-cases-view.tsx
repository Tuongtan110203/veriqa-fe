"use client";
import { confirmDelete } from "@/lib/confirm";
import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { useRealtime } from "@/lib/realtime";
import {
  MoreHorizontal,
  Code2,
  FileSpreadsheet,
  Filter,
  Flag,
  FolderInput,
  Hand,
  FolderTree,
  Import,
  ListChecks,
  Loader2,
  Play,
  Plus,
  Sparkles,
  Table2,
  Tag,
  Trash2,
  UserPlus,
  X,
  Zap,
} from "lucide-react";
import { PageContainer } from "@/components/layout/app-shell";
import { PaginationBar } from "@/components/shared/pagination";
import { Button } from "@/components/ui/button";
import { Checkbox, Skeleton } from "@/components/ui/controls";
import { Tooltip } from "@/components/ui/tooltip";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input, Label } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, EmptyState, PageHeader, SearchInput, SortHeader, Th } from "@/components/shared/primitives";
import { CaseStatusBadge, PriorityIndicator, ResultIcon, TypeTag } from "@/components/shared/status";
import { errorMessage } from "@/lib/api/client";
import { membersApi, type WorkspaceMember } from "@/lib/api/workspaces.api";
import type { ApiProject } from "@/lib/api/projects.api";
import { RunSuiteDialog } from "@/components/shared/run-dialog";
import { CiRunDialog } from "@/components/executions/ci-run-dialog";
import { type TagRun, TagsPanel } from "./tags-panel";
import { type ApiSuite, type BulkPatch, type CaseSort, type ListCasesQuery, suitesApi, testCasesApi } from "@/lib/api/test-management.api";
import { atLeast, useAuthed } from "@/lib/session";
import { timeAgo } from "@/lib/format";
import { toRow, type CaseRow } from "@/lib/test-cases/case-row";
import { downloadCsv, downloadExcel, downloadMarkdown } from "@/lib/test-cases/export-cases";
import { PRIORITY_LABEL, PRIORITY_VALUE, RESULT_LABEL, RESULT_VALUE, STATUS_LABEL, STATUS_VALUE, TYPE_LABEL, TYPE_VALUE } from "@/lib/test-cases/labels";
import { buildSuiteTree, flattenTree } from "@/lib/test-cases/suite-tree";
import { useTestProject } from "@/lib/test-cases/use-test-project";
import type { CaseStatus, Priority, TestResult, TestType } from "@/lib/types";
import { NoProject } from "@/components/shared/no-project";
import { cn } from "@/lib/utils";
import { CaseDrawer } from "./case-drawer";
import { CreateCaseDialog } from "./create-case-dialog";
import { ImportTestsDialog } from "./import-dialog";
import { MoveSuiteDialog } from "./move-suite-dialog";
import { SuitesWorkspace } from "./suites-workspace";
import { getCached, setCached } from "@/lib/cache/swr-cache";
import { t } from "@/lib/i18n";
import { useProjectRole } from "@/lib/projects/use-project-role";

type Filters = { priority: Priority[]; type: TestType[]; status: CaseStatus[]; result: TestResult[] };
const EMPTY: Filters = { priority: [], type: [], status: [], result: [] };
const OPTIONS: { [K in keyof Filters]: Filters[K] } = {
  priority: Object.values(PRIORITY_LABEL),
  type: Object.values(TYPE_LABEL),
  status: ["Active", "Draft", "In Review", "Deprecated"],
  result: Object.values(RESULT_LABEL),
};
const LABEL: Record<keyof Filters, string> = { priority: "Priority", type: "Type", status: "Status", result: "Last result" };
const PAGE = 25;
type SortKeys = Record<CaseSort, unknown>;

/** Filters/search/sort in the API's terms. */
function toQuery(q: string, f: Filters, sort: { key: CaseSort; dir: "asc" | "desc" }): ListCasesQuery {
  return {
    q: q.trim() || undefined,
    priority: f.priority.map((x) => PRIORITY_VALUE[x]),
    type: f.type.map((x) => TYPE_VALUE[x]),
    status: f.status.map((x) => STATUS_VALUE[x]),
    lastResult: f.result.map((x) => RESULT_VALUE[x]),
    sort: sort.key,
    order: sort.dir,
  };
}

function useDebounced<T>(value: T, ms = 300) {
  const [v, setV] = React.useState(value);
  React.useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

export function TestCasesView() {
  const params = useSearchParams();
  const router = useRouter();
  const { workspace } = useAuthed();
  /** From a link (⌘K, notifications): ?project=<id>&open=<caseId>. Kept after the URL is cleaned up. */
  const [linked, setLinked] = React.useState<{ project: string | null; open: string | null; q?: string | null }>({ project: null, open: null });
  const { projects, project, select, loading: projectsLoading } = useTestProject(linked.project);
  const role = useProjectRole(project?.id);
  const canEdit = atLeast(role, "member");

  const [view, setView] = React.useState<"suites" | "table">("suites");
  /** null while they load */
  const [suites, setSuites] = React.useState<ApiSuite[] | null>(null);
  const [members, setMembers] = React.useState<WorkspaceMember[]>([]);
  /** Bumped after every change so lists, counts and the tree reload. */
  const [version, setVersion] = React.useState(0);
  const changed = React.useCallback(() => setVersion((v) => v + 1), []);
  const [stats, setStats] = React.useState<{ total: number; automated: number; failing: number; flaky: number } | null>(null);

  const [openId, setOpenId] = React.useState<string | null>(null);
  const [createOpen, setCreateOpen] = React.useState(false);
  const [createSuite, setCreateSuite] = React.useState<string | null>(null);
  const [importOpen, setImportOpen] = React.useState(false);
  const [tagsOpen, setTagsOpen] = React.useState(false);
  /** The Suites view shows only tests with this tag. */
  const [tag, setTag] = React.useState<string | null>(null);
  const [tagRun, setTagRun] = React.useState<TagRun | null>(null);
  const [exportingHeader, setExportingHeader] = React.useState(false);

  const exportFromHeader = async (format: "csv" | "xlsx" | "md") => {
    if (!project) return;
    setExportingHeader(true);
    try {
      const out: CaseRow[] = [];
      for (let p = 1; p <= 25; p++) {
        const res = await testCasesApi.list(project.id, { page: p, pageSize: 200 });
        out.push(...res.data.map(toRow));
        if (p * 200 >= res.meta.total) break;
      }
      if (format === "csv") await downloadCsv(project, out);
      else if (format === "md") await downloadMarkdown(project, out);
      else await downloadExcel(project, out);
      toast.success(t("Exported {0} test cases", { 0: String(out.length) }), {
        description:
          format === "csv"
            ? t("CSV opens directly in Excel / Google Sheets.")
            : format === "xlsx"
              ? t("Excel (.xlsx) workbook downloaded.")
              : t("Markdown (.md) file downloaded."),
      });
    } catch (e) {
      toast.error(t("Export failed"), { description: errorMessage(e) });
    } finally {
      setExportingHeader(false);
    }
  };
  const [presetResult, setPresetResult] = React.useState<TestResult | null>(null);
  const [presetQuery, setPresetQuery] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (params.get("import") && canEdit) {
      setImportOpen(true);
      router.replace("/test-cases");
    }
    const p = params.get("project");
    const o = params.get("open");
    const lq = params.get("q");
    if (p || o) {
      setLinked({ project: p, open: o, q: lq });
      router.replace("/test-cases");
    }
  }, [params, router, canEdit]);

  // Open the linked case once its project is the selected one (else the drawer would ask the wrong project → 404).
  React.useEffect(() => {
    if ((!linked.open && !linked.project) || !project) return;
    if (linked.project && project.id !== linked.project) return;
    if (linked.open) setOpenId(linked.open);
    // a link that names the case (e.g. from PR Impact) shows it in the list too
    if (linked.q) {
      setView("table");
      setPresetQuery(linked.q);
    }
    if (linked.project) select(project.id); // remember it like a manual pick
    setLinked({ project: null, open: null });
  }, [linked, project, select]);

  // Suites of the project (tree, dialogs, "move to suite").
  const suitesOf = React.useRef<string | null>(null);
  React.useEffect(() => {
    if (!project) return;
    let alive = true;
    if (suitesOf.current !== project.id) {
      suitesOf.current = project.id;
      setSuites(null);
      setTag(null);
    }
    suitesApi
      .list(project.id)
      .then((s) => alive && setSuites(s))
      .catch((e) => {
        if (!alive) return;
        setSuites((s) => s ?? []);
        toast.error(t("Couldn't load suites"), { description: errorMessage(e) });
      });
    return () => {
      alive = false;
    };
  }, [project, version]);

  React.useEffect(() => {
    if (!workspace) return;
    membersApi.list(workspace.id).then(setMembers).catch(() => setMembers([]));
  }, [workspace]);

  // Header numbers: totals from the API (failing / flaky fill in once runs arrive in phase 3).
  React.useEffect(() => {
    if (!project) return;
    let alive = true;
    testCasesApi
      .stats(project.id)
      .then((s) => alive && setStats({ total: s.total, automated: s.automated, failing: s.byResult.failed, flaky: s.byResult.flaky }))
      .catch(() => alive && setStats(null));
    return () => {
      alive = false;
    };
  }, [project, version]);

  const openCreate = (suiteId: string | null = null) => {
    setCreateSuite(suiteId);
    setCreateOpen(true);
  };

  if (!projectsLoading && !projects.length) {
    return (
      <PageContainer wide>
        <PageHeader title={t("Test Cases")} description={t("The single source of truth for manual and automated tests.")} />
        <NoProject description={t("Test cases live inside a project. Create one, then come back to add or import tests.")} />
      </PageContainer>
    );
  }

  return (
    <PageContainer wide>
      <PageHeader
        className="pb-4"
        title={t("Test Cases")}
        description={t("The single source of truth for manual and automated tests.")}
        actions={
          <>
            {/* phones: Tags, Import and Export live in one "more" menu so the bar stays on one row */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="icon" variant="secondary" className="md:hidden" disabled={!project} aria-label={t("More actions")}>
                  <MoreHorizontal />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={() => setTagsOpen(true)}>
                  <Tag className="size-3.5" /> {t("Tags")}
                </DropdownMenuItem>
                {canEdit && (
                  <DropdownMenuItem onSelect={() => setImportOpen(true)}>
                    <Import className="size-3.5" /> {t("Import")}
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuLabel>{t("Export")}</DropdownMenuLabel>
                <DropdownMenuItem disabled={exportingHeader || !stats?.total} onSelect={() => void exportFromHeader("xlsx")}>
                  <FileSpreadsheet className="size-3.5" /> {t("Excel (.xlsx)")}
                </DropdownMenuItem>
                <DropdownMenuItem disabled={exportingHeader || !stats?.total} onSelect={() => void exportFromHeader("csv")}>
                  <FileSpreadsheet className="size-3.5" /> {t("Spreadsheet (.csv)")}
                </DropdownMenuItem>
                <DropdownMenuItem disabled={exportingHeader || !stats?.total} onSelect={() => void exportFromHeader("md")}>
                  <Code2 className="size-3.5" /> {t("Markdown (.md)")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            {/* the tree has its own, beside the search */}
            {view === "table" && (
              <Button variant="secondary" className="hidden md:inline-flex" onClick={() => setTagsOpen(true)} disabled={!project}>
                <Tag />{" "}{t("Tags")}
              </Button>
            )}
            {canEdit && (
              <Button variant="secondary" className="hidden md:inline-flex" onClick={() => setImportOpen(true)} disabled={!project}>
                <Import />{" "}{t("Import")}
              </Button>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="secondary" className="hidden md:inline-flex" disabled={!project || exportingHeader || !stats?.total}>
                  {exportingHeader ? <Loader2 className="animate-spin" /> : <FileSpreadsheet />}
                  {" "}{t("Export")}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={() => void exportFromHeader("xlsx")}>
                  <FileSpreadsheet className="size-3.5" /> {t("Excel (.xlsx)")}
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => void exportFromHeader("csv")}>
                  <FileSpreadsheet className="size-3.5" /> {t("Spreadsheet (.csv)")}
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => void exportFromHeader("md")}>
                  <Code2 className="size-3.5" /> {t("Markdown (.md)")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            {canEdit && (
              <Button variant="secondary" className="text-ai" onClick={() => router.push("/test-generator")}>
                <Sparkles />{" "}{t("Generate")}
              </Button>
            )}
            {canEdit && (
              <Button onClick={() => openCreate()} disabled={!project}>
                <Plus />{" "}{t("Create test case")}
              </Button>
            )}
          </>
        }
      />

      {/* the two views on the left, what the project holds on the right */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6 border-b border-border">
        <Tabs value={view} onValueChange={(v) => setView(v as "suites" | "table")}>
          <TabsList className="border-b-0">
            <TabsTrigger value="suites"><FolderTree className="size-3.5" />{" "}{t("Suites")}</TabsTrigger>
            <TabsTrigger value="table"><Table2 className="size-3.5" />{" "}{t("Table")}</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 py-2 text-sm max-sm:gap-x-3 max-sm:text-xs">
          {stats ? (
            <>
              <span className="text-muted-foreground"><span className="tabular font-medium text-foreground">{stats.total}</span>{" "}{t("test cases")}</span>
              <span className="text-muted-foreground">
                <span className="tabular font-medium text-foreground">{stats.total ? Math.round((stats.automated / stats.total) * 100) : 0}%</span>{" "}{t("automated")}
              </span>
              <button onClick={() => { setView("table"); setPresetResult("Failed"); }} className="text-muted-foreground transition hover:text-foreground">
                <span className="tabular font-medium text-fail">{stats.failing}</span>{" "}{t("failing")}
              </button>
              <button onClick={() => { setView("table"); setPresetResult("Flaky"); }} className="text-muted-foreground transition hover:text-foreground">
                <span className="tabular font-medium text-flaky">{stats.flaky}</span>{" "}{t("flaky")}
              </button>
            </>
          ) : (
            <Skeleton className="h-5 w-72" />
          )}
        </div>
      </div>

      {!project ? (
        <Skeleton className="h-[35rem] rounded-lg" />
      ) : view === "suites" ? (
        <SuitesWorkspace
          key={project.id}
          project={project}
          suites={suites}
          canEdit={canEdit}
          version={version}
          tag={tag}
          onTag={setTag}
          onOpenTags={() => setTagsOpen(true)}
          onChanged={changed}
          onOpenDetails={setOpenId}
        />
      ) : (
        <CasesTable
          key={project.id}
          project={project}
          suites={suites ?? []}
          members={members}
          canEdit={canEdit}
          version={version}
          onChanged={changed}
          onOpen={setOpenId}
          onCreate={() => openCreate()}
          presetResult={presetResult}
          onPresetUsed={() => setPresetResult(null)}
          presetQuery={presetQuery}
          onPresetQueryUsed={() => setPresetQuery(null)}
        />
      )}

      {project && (
        <>
          <ImportTestsDialog open={importOpen} onOpenChange={setImportOpen} project={project} suites={suites ?? []} onImported={changed} />
          <CaseDrawer
            projectId={project.id}
            caseId={openId}
            canEdit={canEdit}
            suites={suites ?? []}
            members={members}
            onOpenChange={(v) => !v && setOpenId(null)}
            onChanged={changed}
            onOpenCase={setOpenId}
          />
          <CreateCaseDialog
            open={createOpen}
            onOpenChange={setCreateOpen}
            project={project}
            suites={suites ?? []}
            defaultSuiteId={createSuite}
            onCreated={(c) => {
              changed();
              toast.success(t("{0} created", { 0: String(c.code) }), { description: c.title, action: { label: t("Open"), onClick: () => setOpenId(c.id) } });
            }}
          />
          <TagsPanel
            open={tagsOpen}
            onOpenChange={setTagsOpen}
            projectId={project.id}
            canEdit={canEdit}
            version={version}
            selected={tag}
            onSelect={(name) => {
              setTag(name);
              if (!name) return;
              setView("suites");
              setTagsOpen(false);
            }}
            onRun={(run) => {
              setTagsOpen(false);
              setTagRun(run);
            }}
            onChanged={changed}
          />
          <RunSuiteDialog
            open={tagRun?.how === "manual"}
            onOpenChange={(v) => !v && setTagRun(null)}
            defaultProject={project.id}
            tag={tagRun?.tag}
            defaultName={tagRun ? t("Tag @{0}", { 0: tagRun.tag.name }) : undefined}
          />
          <CiRunDialog open={tagRun?.how === "ci"} onOpenChange={(v) => !v && setTagRun(null)} projectId={project.id} tag={tagRun?.tag} />
        </>
      )}
    </PageContainer>
  );
}

/* ───────── Table view (server-side search / filter / sort / pagination) ───────── */

function CasesTable({
  project,
  suites,
  members,
  canEdit,
  version,
  onChanged,
  onOpen,
  onCreate,
  presetResult,
  presetQuery,
  onPresetQueryUsed,
  onPresetUsed,
}: {
  project: ApiProject;
  suites: ApiSuite[];
  members: WorkspaceMember[];
  canEdit: boolean;
  version: number;
  onChanged: () => void;
  onOpen: (id: string) => void;
  onCreate: () => void;
  presetResult: TestResult | null;
  presetQuery: string | null;
  onPresetQueryUsed: () => void;
  onPresetUsed: () => void;
}) {
  const [q, setQ] = React.useState("");
  const dq = useDebounced(q);
  const [f, setF] = React.useState<Filters>(EMPTY);
  const [sort, setSort] = React.useState<{ key: CaseSort; dir: "asc" | "desc" }>({ key: "number", dir: "asc" });
  const [page, setPage] = React.useState(1);
  const [rows, setRows] = React.useState<CaseRow[]>([]);
  const [total, setTotal] = React.useState(0);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState("");
  const [selected, setSelected] = React.useState<string[]>([]);
  const [busy, setBusy] = React.useState(false);
  const [runCaseIds, setRunCaseIds] = React.useState<string[] | null>(null);
  const [moveOpen, setMoveOpen] = React.useState(false);
  const [exporting, setExporting] = React.useState(false);

  React.useEffect(() => {
    if (!presetResult) return;
    setF({ ...EMPTY, result: [presetResult] });
    onPresetUsed();
  }, [presetResult, onPresetUsed]);

  React.useEffect(() => {
    if (!presetQuery) return;
    setF(EMPTY);
    setQ(presetQuery);
    onPresetQueryUsed();
  }, [presetQuery, onPresetQueryUsed]);

  const query = React.useMemo(() => toQuery(dq, f, sort), [dq, f, sort]);
  React.useEffect(() => setPage(1), [query]);

  const load = React.useCallback(async () => {
    const cacheKey = `cases:${project.id}:${JSON.stringify(query)}:${page}`;
    const cached = getCached<{ rows: CaseRow[]; total: number }>(cacheKey);
    if (cached) {
      setRows(cached.rows);
      setTotal(cached.total);
      setLoading(false);
    } else {
      setLoading(true);
    }
    setLoadError("");
    try {
      const res = await testCasesApi.list(project.id, { ...query, page, pageSize: PAGE });
      const nextRows = res.data.map(toRow);
      setRows(nextRows);
      setTotal(res.meta.total);
      setCached(cacheKey, { rows: nextRows, total: res.meta.total });
    } catch (e) {
      if (!cached) setLoadError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [project.id, query, page]);

  React.useEffect(() => {
    void load();
  }, [load, version]);

  useRealtime(["test_cases", "requirements"], () => {
    void load();
  });

  const activeFilters = (Object.keys(f) as (keyof Filters)[]).flatMap((k) => (f[k] as string[]).map((v) => ({ k, v })));
  const toggleFilter = (k: keyof Filters, v: string) =>
    setF((x) => ({ ...x, [k]: (x[k] as string[]).includes(v) ? (x[k] as string[]).filter((y) => y !== v) : [...(x[k] as string[]), v] }));
  const toggleSort = (k: keyof SortKeys) =>
    setSort((s) => (s.key === k ? { key: k, dir: s.dir === "asc" ? "desc" : "asc" } : { key: k, dir: "asc" }));

  const allOnPage = rows.length > 0 && rows.every((r) => selected.includes(r.id));
  const someOnPage = rows.some((r) => selected.includes(r.id));

  const bulk = async (patch: BulkPatch, msg: string) => {
    setBusy(true);
    try {
      const { updated } = await testCasesApi.bulkUpdate(project.id, selected, patch);
      toast.success(msg, { description: t("{0} test case{1} updated", { 0: String(updated), 1: String(updated === 1 ? "" : "s") }) });
      setSelected([]);
      onChanged();
    } catch (e) {
      toast.error(t("Couldn't update the selection"), { description: errorMessage(e) });
    } finally {
      setBusy(false);
    }
  };

  const bulkDelete = async () => {
    const ids = selected;
    if (!(await confirmDelete(t("{n} test cases", { n: ids.length }), t("It moves to the archive; you can restore it from there.")))) return;
    setBusy(true);
    try {
      const { deleted } = await testCasesApi.bulkDelete(project.id, ids);
      setSelected([]);
      onChanged();
      toast(t("Deleted {0} test case{1}", { 0: String(deleted), 1: String(deleted === 1 ? "" : "s") }), {
        action: {
          label: t("Undo"),
          onClick: async () => {
            try {
              await Promise.all(ids.map((id) => testCasesApi.restore(project.id, id)));
              onChanged();
              toast.success(t("Restored"));
            } catch (e) {
              toast.error(t("Couldn't restore"), { description: errorMessage(e) });
            }
          },
        },
      });
    } catch (e) {
      toast.error(t("Couldn't delete"), { description: errorMessage(e) });
    } finally {
      setBusy(false);
    }
  };

  /** Selection, or every case matching the filters (all pages, ≤ 5,000). */
  const exportCases = async (format: "csv" | "xlsx" | "md") => {
    setExporting(true);
    try {
      const out: CaseRow[] = [];
      for (let p = 1; p <= 25; p++) {
        const res = await testCasesApi.list(project.id, { ...query, page: p, pageSize: 200 });
        out.push(...res.data.map(toRow));
        if (p * 200 >= res.meta.total) break;
      }
      const set = selected.length ? out.filter((r) => selected.includes(r.id)) : out;
      if (format === "csv") {
        await downloadCsv(project, set);
      } else if (format === "md") {
        await downloadMarkdown(project, set);
      } else {
        await downloadExcel(project, set);
      }
      toast.success(t("Exported {0} test cases", { 0: String(set.length) }), {
        description:
          format === "csv"
            ? t("CSV opens directly in Excel / Google Sheets.")
            : format === "xlsx"
              ? t("Excel (.xlsx) workbook downloaded.")
              : t("Markdown (.md) file downloaded."),
      });
    } catch (e) {
      toast.error(t("Export failed"), { description: errorMessage(e) });
    } finally {
      setExporting(false);
    }
  };

  const suiteOptions = flattenTree(buildSuiteTree(suites));

  return (
    <div className="rounded-xl border border-border bg-surface">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-border p-3">
        <SearchInput value={q} onChange={setQ} placeholder={t("Search by {0}-…, title or module…", { 0: String(project.key) })} className="w-full sm:w-80" />
        {(Object.keys(OPTIONS) as (keyof Filters)[]).map((k) => (
          <DropdownMenu key={k}>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className={cn("border-dashed", f[k].length && "border-solid border-border-strong bg-elevated")}>
                <Filter className="size-3" /> {t(LABEL[k])}
                {f[k].length > 0 && <span className="rounded-md bg-foreground px-1 font-mono text-2xs text-background">{f[k].length}</span>}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-52">
              <DropdownMenuLabel>{t(LABEL[k])}</DropdownMenuLabel>
              {(OPTIONS[k] as string[]).map((v) => (
                <DropdownMenuCheckboxItem key={v} checked={(f[k] as string[]).includes(v)} onCheckedChange={() => toggleFilter(k, v)} onSelect={(e) => e.preventDefault()}>
                  {k === "priority" ? <PriorityIndicator priority={v as Priority} /> : k === "result" ? <span className="flex items-center gap-2"><ResultIcon result={v as TestResult} />{v}</span> : v}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        ))}
        {activeFilters.length > 0 && (
          <Button variant="ghost" size="sm" onClick={() => setF(EMPTY)}>
            {t("Reset")}{" "}<X />
          </Button>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="secondary" size="sm" className="ml-auto" disabled={exporting || !total}>
              {exporting ? <Loader2 className="animate-spin" /> : <FileSpreadsheet />}
              {" "}{t("Export")}{selected.length ? ` ${selected.length}` : ""}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => void exportCases("xlsx")}>
              <FileSpreadsheet className="size-3.5" /> {t("Excel (.xlsx)")}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => void exportCases("csv")}>
              <FileSpreadsheet className="size-3.5" /> {t("Spreadsheet (.csv)")}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => void exportCases("md")}>
              <Code2 className="size-3.5" /> {t("Markdown (.md)")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {activeFilters.length > 0 && (
        <div className="flex flex-wrap gap-1.5 border-b border-border px-3 py-2">
          {activeFilters.map(({ k, v }) => (
            <span key={k + v} className="inline-flex h-6 items-center gap-1 rounded-md border border-border-strong bg-elevated pl-2 pr-1 text-xs">
              <span className="text-faint">{t(LABEL[k])}:</span> {v}
              <button onClick={() => toggleFilter(k, v)} className="rounded-sm p-0.5 text-faint hover:bg-hover hover:text-foreground" aria-label={t("Remove filter")}><X className="size-3" /></button>
            </span>
          ))}
        </div>
      )}

      {/* Bulk bar */}
      {selected.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-b border-border bg-elevated/60 px-3 py-2 animate-in fade-in-0 slide-in-from-top-1">
          <span className="text-sm font-medium">{selected.length}{" "}{t("selected")}</span>
          {busy && <Loader2 className="size-3.5 animate-spin text-muted-foreground" />}
          <span className="h-4 w-px bg-border" />
          {canEdit && (
            <>
              <Button size="xs" variant="secondary" onClick={() => setRunCaseIds(selected)}>
                <Play />{" "}{t("Run")}
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild><Button size="xs" variant="secondary" disabled={busy}><Flag />{" "}{t("Priority")}</Button></DropdownMenuTrigger>
                <DropdownMenuContent>
                  {(Object.keys(PRIORITY_LABEL) as (keyof typeof PRIORITY_LABEL)[]).map((p) => (
                    <DropdownMenuItem key={p} onSelect={() => void bulk({ priority: p }, t("Priority set to {0}", { 0: String(PRIORITY_LABEL[p]) }))}><PriorityIndicator priority={PRIORITY_LABEL[p]} /></DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
              <DropdownMenu>
                <DropdownMenuTrigger asChild><Button size="xs" variant="secondary" disabled={busy}><UserPlus />{" "}{t("Assign")}</Button></DropdownMenuTrigger>
                <DropdownMenuContent className="max-h-72 overflow-y-auto">
                  {members.map((m) => (
                    <DropdownMenuItem key={m.userId} onSelect={() => void bulk({ ownerId: m.userId }, t("Assigned to {0}", { 0: String(m.name) }))}>
                      <Avatar name={m.name} size={18} className="ring-0" /> {m.name}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
              <DropdownMenu>
                <DropdownMenuTrigger asChild><Button size="xs" variant="secondary" disabled={busy}>{t("Status")}</Button></DropdownMenuTrigger>
                <DropdownMenuContent>
                  {(Object.keys(STATUS_LABEL) as (keyof typeof STATUS_LABEL)[]).map((s) => (
                    <DropdownMenuItem key={s} onSelect={() => void bulk({ status: s }, t("Status set to {0}", { 0: String(STATUS_LABEL[s]) }))}><CaseStatusBadge status={STATUS_LABEL[s]} /></DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
              <DropdownMenu>
                <DropdownMenuTrigger asChild><Button size="xs" variant="secondary" disabled={busy}><Zap />{" "}{t("Automation")}</Button></DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem onSelect={() => void bulk({ automated: true }, t("Marked as automated"))}><Zap /> {t("Automated")}</DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => void bulk({ automated: false }, t("Marked as manual"))}><Hand /> {t("Manual")}</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <Button size="xs" variant="secondary" disabled={busy} onClick={() => setMoveOpen(true)}>
                <FolderInput />{" "}{t("Move")}
              </Button>
              <BulkTags disabled={busy} onApply={(addTags, removeTags) => bulk({ addTags, removeTags }, "Tags updated")} />
              <Button size="xs" variant="ghost" className="text-fail hover:text-fail" onClick={() => void bulkDelete()} disabled={busy}>
                <Trash2 />{" "}{t("Delete")}
              </Button>
            </>
          )}
          <button onClick={() => setSelected([])} className="ml-auto text-xs text-muted-foreground hover:text-foreground">{t("Clear selection")}</button>
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[60rem] text-sm">
          <thead className="border-b border-border bg-elevated/30">
            <tr>
              <th className="w-10 pl-3">
                <Checkbox
                  checked={allOnPage ? true : someOnPage ? "indeterminate" : false}
                  onCheckedChange={(v) => setSelected((s) => (v ? Array.from(new Set([...s, ...rows.map((r) => r.id)])) : s.filter((x) => !rows.some((r) => r.id === x))))}
                  aria-label={t("Select page")}
                />
              </th>
              <SortHeader<SortKeys> label="ID" k="number" sort={sort} onSort={toggleSort} />
              <SortHeader<SortKeys> label={t("Title")} k="title" sort={sort} onSort={toggleSort} />
              <Th>{t("Suite")}</Th>
              <SortHeader<SortKeys> label={t("Priority")} k="priority" sort={sort} onSort={toggleSort} />
              <SortHeader<SortKeys> label={t("Type")} k="type" sort={sort} onSort={toggleSort} />
              <SortHeader<SortKeys> label={t("Status")} k="status" sort={sort} onSort={toggleSort} />
              <SortHeader<SortKeys> label={t("Last result")} k="lastResult" sort={sort} onSort={toggleSort} />
              <Th>{t("Owner")}</Th>
              <SortHeader<SortKeys> label={t("Updated")} k="updatedAt" sort={sort} onSort={toggleSort} />
              {canEdit && <th className="w-11" aria-label={t("Actions")} />}
            </tr>
          </thead>
          <tbody>
            {loading && !rows.length
              ? Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i} className="border-b border-border">
                    <td colSpan={canEdit ? 11 : 10} className="px-3 py-3"><Skeleton className="h-5" /></td>
                  </tr>
                ))
              : rows.map((r) => (
                  <tr
                    key={r.id}
                    onClick={() => onOpen(r.id)}
                    className={cn("group cursor-pointer border-b border-border transition-colors last:border-0", selected.includes(r.id) ? "bg-hover/70" : "hover:bg-hover", loading && "opacity-60")}
                  >
                    <td className="pl-3" onClick={(e) => e.stopPropagation()}>
                      <Checkbox checked={selected.includes(r.id)} onCheckedChange={(v) => setSelected((s) => (v ? [...s, r.id] : s.filter((x) => x !== r.id)))} aria-label={t("Select {0}", { 0: String(r.code) })} />
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs text-muted-foreground">{r.code}</td>
                    <td className="w-full max-w-0 px-3 py-2.5">
                      <div className="flex items-center gap-1.5">
                        <button type="button" onClick={(e) => { e.stopPropagation(); onOpen(r.id); }} className="truncate rounded-sm text-left font-medium hover:underline" aria-label={t("Open {0}: {1}", { 0: String(r.code), 1: String(r.title) })}>{r.title}</button>
                        {r.automated && (
                          <Tooltip content={t("Automated with Playwright")}>
                            <Zap className="size-3.5 shrink-0 text-primary" />
                          </Tooltip>
                        )}
                      </div>
                      <div className="truncate text-xs text-faint">{[r.module, ...r.tags.slice(0, 3).map((t) => `#${t}`)].filter(Boolean).join(" · ")}</div>
                    </td>
                    <td className="max-w-[10rem] truncate whitespace-nowrap px-3 py-2.5 text-xs text-muted-foreground">{r.suiteName ?? <span className="text-faint">—</span>}</td>
                    <td className="px-3 py-2.5"><PriorityIndicator priority={r.priority} /></td>
                    <td className="px-3 py-2.5"><TypeTag type={r.type} /></td>
                    <td className="whitespace-nowrap px-3 py-2.5"><CaseStatusBadge status={r.status} /></td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <span className="inline-flex items-center gap-1.5 text-xs">
                        <ResultIcon result={r.lastResult} /> {r.lastResult}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <Tooltip content={r.owner}><span><Avatar name={r.owner} size={20} /></span></Tooltip>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-xs text-faint" suppressHydrationWarning>{timeAgo(r.updatedAt)}</td>
                    {canEdit && (
                      <td className="py-2.5 pr-3 text-right" onClick={(e) => e.stopPropagation()}>
                        <Tooltip content={t("Run")}>
                          <Button size="icon-xs" variant="ghost" className="reveal-on-hover" onClick={() => setRunCaseIds([r.id])} aria-label={t("Run {0}", { 0: String(r.code) })}>
                            <Play />
                          </Button>
                        </Tooltip>
                      </td>
                    )}
                  </tr>
                ))}
          </tbody>
        </table>
        {!loading && loadError && (
          <EmptyState
            icon={<ListChecks />}
            title={t("Couldn't load test cases")}
            description={loadError}
            action={<Button variant="secondary" onClick={() => void load()}>{t("Try again")}</Button>}
          />
        )}
        {!loading && !loadError && total === 0 && (
          <EmptyState
            icon={<ListChecks />}
            title={t("No test cases found")}
            description={q || activeFilters.length ? t("No test cases match your search and filters.") : t("{0} has no test cases yet. Create one, import a spreadsheet or generate them from a requirement.", { 0: String(project.name) })}
            action={
              <div className="flex gap-2">
                {(q || activeFilters.length > 0) && <Button variant="secondary" onClick={() => { setQ(""); setF(EMPTY); }}>{t("Clear filters")}</Button>}
                {canEdit && <Button onClick={onCreate}><Plus />{" "}{t("Create")}</Button>}
              </div>
            }
          />
        )}
      </div>

      <PaginationBar
        page={page}
        pageSize={PAGE}
        total={total}
        onPageChange={setPage}
        summaryExtra={selected.length > 0 ? t(" · {0} selected", { 0: String(selected.length) }) : undefined}
      />
      <RunSuiteDialog open={!!runCaseIds} onOpenChange={(v) => !v && setRunCaseIds(null)} defaultProject={project.id} caseIds={runCaseIds ?? []} />
      <MoveSuiteDialog
        open={moveOpen}
        onOpenChange={setMoveOpen}
        title={t("Move {0} test case{1}", { 0: String(selected.length), 1: String(selected.length === 1 ? "" : "s") })}
        description={t("Choose a suite or sub-suite from the tree.")}
        suites={suites}
        rootLabel="No suite"
        accentColor={project.color}
        onConfirm={async (suiteId) => {
          const targetName = suiteId ? suites.find((s) => s.id === suiteId)?.name ?? "suite" : t("No suite");
          await bulk({ suiteId }, t("Moved to {0}", { 0: String(targetName) }));
        }}
      />
    </div>
  );
}

const tagInput = (s: string) => [...new Set(s.split(/[,\s]+/).map((t) => t.replace(/^[#@]/, "").trim()).filter(Boolean))];

/** Add and/or remove tags on the selection (bulk). */
function BulkTags({ disabled, onApply }: { disabled: boolean; onApply: (add: string[], remove: string[]) => Promise<void> }) {
  const [open, setOpen] = React.useState(false);
  const [add, setAdd] = React.useState("");
  const [remove, setRemove] = React.useState("");
  const [err, setErr] = React.useState("");
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const a = tagInput(add);
    const r = tagInput(remove);
    if (!a.length && !r.length) return setErr("Enter at least one tag.");
    if (a.length > 20 || r.length > 20) return setErr("At most 20 tags at a time.");
    if ([...a, ...r].some((t) => t.length > 40)) return setErr("Each tag must be 40 characters or fewer.");
    setOpen(false);
    setAdd("");
    setRemove("");
    setErr("");
    await onApply(a, r);
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button size="xs" variant="secondary" disabled={disabled}><Tag />{" "}{t("Tags")}</Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72 p-3">
        <form onSubmit={(e) => void submit(e)} className="grid gap-2.5" noValidate>
          <div className="grid gap-1">
            <Label htmlFor="bulk-add-tags">{t("Add tags")}</Label>
            <Input id="bulk-add-tags" value={add} onChange={(e) => { setAdd(e.target.value); setErr(""); }} placeholder={t("regression, sprint-42")} autoFocus />
          </div>
          <div className="grid gap-1">
            <Label htmlFor="bulk-remove-tags">{t("Remove tags")}</Label>
            <Input id="bulk-remove-tags" value={remove} onChange={(e) => { setRemove(e.target.value); setErr(""); }} placeholder={t("legacy")} />
          </div>
          {err && <p className="text-xs text-fail">{err}</p>}
          <Button type="submit" size="sm">{t("Apply to selection")}</Button>
        </form>
      </PopoverContent>
    </Popover>
  );
}
