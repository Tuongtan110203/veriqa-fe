"use client";
import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  ChevronLeft,
  ChevronRight,
  Code2,
  FileSpreadsheet,
  Filter,
  ListChecks,
  Play,
  Plus,
  Trash2,
  UserPlus,
  X,
  Flag,
  Sparkles,
} from "lucide-react";
import { PageContainer } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Checkbox, Skeleton } from "@/components/ui/controls";
import { Tooltip } from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, EmptyState, PageHeader, SearchInput, SortHeader, Th, useMockLoading, useSort } from "@/components/shared/primitives";
import { CaseStatusBadge, PriorityIndicator, ResultIcon, TypeTag } from "@/components/shared/status";
import { members, projectById, projects, testCases as seed } from "@/lib/mock-data";
import type { CaseStatus, Priority, TestCase, TestResult, TestType } from "@/lib/types";
import { cn } from "@/lib/utils";
import { CaseDrawer } from "./case-drawer";
import { CreateCaseDialog } from "./create-case-dialog";
import { SuitesWorkspace } from "./suites-workspace";
import { ImportTestsDialog } from "./import-dialog";
import { Import } from "lucide-react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FolderTree, Table2 } from "lucide-react";

type Filters = { priority: Priority[]; type: TestType[]; status: CaseStatus[]; result: TestResult[]; project: string[] };
const EMPTY: Filters = { priority: [], type: [], status: [], result: [], project: [] };
const OPTIONS = {
  priority: ["Critical", "High", "Medium", "Low"],
  type: ["Functional", "Regression", "Smoke", "API", "UI", "E2E", "Performance", "Security"],
  status: ["Active", "Draft", "In Review", "Deprecated"],
  result: ["Passed", "Failed", "Flaky", "Skipped", "Not run"],
  project: projects.map((p) => p.id),
} as const;
const LABEL: Record<keyof Filters, string> = { priority: "Priority", type: "Type", status: "Status", result: "Last result", project: "Project" };
const PAGE = 12;

function exportCsv(rows: TestCase[]) {
  const header = ["ID", "Title", "Project", "Module", "Priority", "Type", "Status", "Last result", "Automated", "Owner"];
  const body = rows.map((r) => [r.id, r.title, projectById(r.projectId).name, r.module, r.priority, r.type, r.status, r.lastResult, r.automated ? "Yes" : "No", r.owner]);
  const csv = [header, ...body].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `veriqa-test-cases-${rows.length}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

export function TestCasesView() {
  const params = useSearchParams();
  const router = useRouter();
  const loading = useMockLoading(600);
  const [rows, setRows] = React.useState<TestCase[]>(seed);
  const [q, setQ] = React.useState("");
  const [f, setF] = React.useState<Filters>(EMPTY);
  const [selected, setSelected] = React.useState<string[]>([]);
  const [openId, setOpenId] = React.useState<string | null>(null);
  const [createOpen, setCreateOpen] = React.useState(false);
  const [page, setPage] = React.useState(0);
  const [view, setView] = React.useState<"suites" | "table">("suites");
  const [importOpen, setImportOpen] = React.useState(false);

  React.useEffect(() => {
    if (params.get("import")) {
      setImportOpen(true);
      router.replace("/test-cases");
    }
  }, [params, router]);

  React.useEffect(() => {
    const o = params.get("open");
    if (o) {
      setOpenId(o);
      router.replace("/test-cases");
    }
  }, [params, router]);

  const filtered = React.useMemo(
    () =>
      rows.filter(
        (r) =>
          (r.id + r.title + r.module).toLowerCase().includes(q.toLowerCase()) &&
          (!f.priority.length || f.priority.includes(r.priority)) &&
          (!f.type.length || f.type.includes(r.type)) &&
          (!f.status.length || f.status.includes(r.status)) &&
          (!f.result.length || f.result.includes(r.lastResult)) &&
          (!f.project.length || f.project.includes(r.projectId))
      ),
    [rows, q, f]
  );
  const { sorted, sort, toggle } = useSort(filtered, { key: "id", dir: "asc" });
  const pages = Math.max(1, Math.ceil(sorted.length / PAGE));
  const pageRows = sorted.slice(page * PAGE, page * PAGE + PAGE);
  React.useEffect(() => setPage(0), [q, f]);

  const activeFilters = (Object.keys(f) as (keyof Filters)[]).flatMap((k) => f[k].map((v) => ({ k, v: v as string })));
  const toggleFilter = (k: keyof Filters, v: string) =>
    setF((x) => ({ ...x, [k]: (x[k] as string[]).includes(v) ? (x[k] as string[]).filter((y) => y !== v) : [...(x[k] as string[]), v] }));

  const allOnPage = pageRows.length > 0 && pageRows.every((r) => selected.includes(r.id));
  const someOnPage = pageRows.some((r) => selected.includes(r.id));

  const bulk = (fn: (r: TestCase) => TestCase, msg: string) => {
    setRows((rs) => rs.map((r) => (selected.includes(r.id) ? fn(r) : r)));
    toast.success(msg);
    setSelected([]);
  };

  const stats = {
    total: rows.length,
    automated: rows.filter((r) => r.automated).length,
    failing: rows.filter((r) => r.lastResult === "Failed").length,
    flaky: rows.filter((r) => r.lastResult === "Flaky").length,
  };

  return (
    <PageContainer wide>
      <PageHeader
        title="Test Cases"
        description="The single source of truth for manual and automated tests across all projects."
        actions={
          <>
            <Tabs value={view} onValueChange={(v) => setView(v as "suites" | "table")}>
              <TabsList variant="segmented">
                <TabsTrigger value="suites"><FolderTree /> Suites</TabsTrigger>
                <TabsTrigger value="table"><Table2 /> Table</TabsTrigger>
              </TabsList>
            </Tabs>
            <Button
              variant="secondary"
              onClick={() => {
                const set = selected.length ? sorted.filter((r) => selected.includes(r.id)) : sorted;
                const id = toast.loading(`Preparing export of ${set.length} test cases…`);
                setTimeout(() => {
                  exportCsv(set);
                  toast.success("Export ready", { id, description: "CSV opens directly in Excel / Google Sheets." });
                }, 900);
              }}
            >
              <FileSpreadsheet /> Export to Excel
            </Button>
            <Button variant="secondary" onClick={() => setImportOpen(true)}>
              <Import /> Import
            </Button>
            <Button variant="secondary" className="text-ai" onClick={() => router.push("/test-generator")}>
              <Sparkles /> Generate
            </Button>
            <Button onClick={() => setCreateOpen(true)}>
              <Plus /> Create test case
            </Button>
          </>
        }
      />

      <div className="mb-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <span className="text-muted-foreground"><span className="tabular font-medium text-foreground">{stats.total}</span> test cases</span>
        <span className="text-muted-foreground"><span className="tabular font-medium text-foreground">{Math.round((stats.automated / stats.total) * 100)}%</span> automated</span>
        <button onClick={() => { setView("table"); setF({ ...EMPTY, result: ["Failed"] }); }} className="text-muted-foreground transition hover:text-foreground"><span className="tabular font-medium text-fail">{stats.failing}</span> failing</button>
        <button onClick={() => { setView("table"); setF({ ...EMPTY, result: ["Flaky"] }); }}className="text-muted-foreground transition hover:text-foreground"><span className="tabular font-medium text-flaky">{stats.flaky}</span> flaky</button>
      </div>

      {view === "suites" ? (
        <SuitesWorkspace rows={rows} setRows={setRows} />
      ) : (
      <div className="rounded-lg border border-border bg-surface">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-2 border-b border-border p-3">
          <SearchInput value={q} onChange={setQ} placeholder="Search by ID, title or module…" className="w-full sm:w-80" />
          {(Object.keys(OPTIONS) as (keyof Filters)[]).map((k) => (
            <DropdownMenu key={k}>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className={cn("border-dashed", f[k].length && "border-solid border-border-strong bg-elevated")}>
                  <Filter className="size-3" /> {LABEL[k]}
                  {f[k].length > 0 && <span className="rounded-[3px] bg-foreground px-1 font-mono text-[10px] text-background">{f[k].length}</span>}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-52">
                <DropdownMenuLabel>{LABEL[k]}</DropdownMenuLabel>
                {OPTIONS[k].map((v) => (
                  <DropdownMenuCheckboxItem key={v} checked={(f[k] as string[]).includes(v)} onCheckedChange={() => toggleFilter(k, v)} onSelect={(e) => e.preventDefault()}>
                    {k === "priority" ? <PriorityIndicator priority={v as Priority} /> : k === "result" ? <span className="flex items-center gap-2"><ResultIcon result={v as TestResult} />{v}</span> : k === "project" ? projectById(v).name : v}
                    <span className="ml-auto text-2xs text-faint">
                      {rows.filter((r) => (k === "project" ? r.projectId : k === "result" ? r.lastResult : r[k]) === v).length}
                    </span>
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          ))}
          {activeFilters.length > 0 && (
            <Button variant="ghost" size="sm" onClick={() => setF(EMPTY)}>
              Reset <X />
            </Button>
          )}
        </div>
        {activeFilters.length > 0 && (
          <div className="flex flex-wrap gap-1.5 border-b border-border px-3 py-2">
            {activeFilters.map(({ k, v }) => (
              <span key={k + v} className="inline-flex h-6 items-center gap-1 rounded-[4px] border border-border-strong bg-elevated pl-2 pr-1 text-xs">
                <span className="text-faint">{LABEL[k]}:</span> {k === "project" ? projectById(v).name : v}
                <button onClick={() => toggleFilter(k, v)} className="rounded-sm p-0.5 text-faint hover:bg-hover hover:text-foreground" aria-label="Remove filter"><X className="size-3" /></button>
              </span>
            ))}
          </div>
        )}

        {/* Bulk bar */}
        {selected.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-b border-border bg-elevated/60 px-3 py-2 animate-in fade-in-0 slide-in-from-top-1">
            <span className="text-sm font-medium">{selected.length} selected</span>
            <span className="h-4 w-px bg-border" />
            <Button size="xs" variant="secondary" onClick={() => { toast.success(`Queued ${selected.length} tests`, { description: "Ad-hoc run on Staging · Chromium" }); setSelected([]); }}>
              <Play /> Run
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild><Button size="xs" variant="secondary"><Flag /> Priority</Button></DropdownMenuTrigger>
              <DropdownMenuContent>
                {(["Critical", "High", "Medium", "Low"] as Priority[]).map((p) => (
                  <DropdownMenuItem key={p} onSelect={() => bulk((r) => ({ ...r, priority: p }), `Priority set to ${p}`)}><PriorityIndicator priority={p} /></DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <DropdownMenu>
              <DropdownMenuTrigger asChild><Button size="xs" variant="secondary"><UserPlus /> Assign</Button></DropdownMenuTrigger>
              <DropdownMenuContent>
                {members.map((m) => (
                  <DropdownMenuItem key={m.id} onSelect={() => bulk((r) => ({ ...r, owner: m.name }), `Assigned to ${m.name}`)}><Avatar name={m.name} size={18} className="ring-0" /> {m.name}</DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <DropdownMenu>
              <DropdownMenuTrigger asChild><Button size="xs" variant="secondary">Status</Button></DropdownMenuTrigger>
              <DropdownMenuContent>
                {(["Active", "Draft", "In Review", "Deprecated"] as CaseStatus[]).map((s) => (
                  <DropdownMenuItem key={s} onSelect={() => bulk((r) => ({ ...r, status: s }), `Status set to ${s}`)}><CaseStatusBadge status={s} /></DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <DropdownMenuSeparator />
            <Button
              size="xs"
              variant="ghost"
              className="text-fail hover:text-fail"
              onClick={() => {
                const removed = rows.filter((r) => selected.includes(r.id));
                setRows((rs) => rs.filter((r) => !selected.includes(r.id)));
                setSelected([]);
                toast(`Deleted ${removed.length} test cases`, { action: { label: "Undo", onClick: () => setRows((rs) => [...rs, ...removed]) } });
              }}
            >
              <Trash2 /> Delete
            </Button>
            <button onClick={() => setSelected([])} className="ml-auto text-xs text-muted-foreground hover:text-foreground">Clear selection</button>
          </div>
        )}

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1080px] text-sm">
            <thead className="border-b border-border bg-elevated/30">
              <tr>
                <th className="w-10 pl-3">
                  <Checkbox
                    checked={allOnPage ? true : someOnPage ? "indeterminate" : false}
                    onCheckedChange={(v) => setSelected((s) => (v ? Array.from(new Set([...s, ...pageRows.map((r) => r.id)])) : s.filter((x) => !pageRows.some((r) => r.id === x))))}
                    aria-label="Select page"
                  />
                </th>
                <SortHeader label="ID" k="id" sort={sort} onSort={toggle} />
                <SortHeader label="Title" k="title" sort={sort} onSort={toggle} />
                <SortHeader label="Project" k="projectId" sort={sort} onSort={toggle} />
                <SortHeader label="Priority" k="priority" sort={sort} onSort={toggle} />
                <SortHeader label="Type" k="type" sort={sort} onSort={toggle} />
                <SortHeader label="Status" k="status" sort={sort} onSort={toggle} />
                <SortHeader label="Last result" k="lastResult" sort={sort} onSort={toggle} />
                <Th>Owner</Th>
                <SortHeader label="Updated" k="updated" sort={sort} onSort={toggle} />
              </tr>
            </thead>
            <tbody>
              {loading
                ? Array.from({ length: 8 }).map((_, i) => (
                    <tr key={i} className="border-b border-border">
                      <td colSpan={10} className="px-3 py-3"><Skeleton className="h-5" /></td>
                    </tr>
                  ))
                : pageRows.map((r) => (
                    <tr
                      key={r.id}
                      onClick={() => setOpenId(r.id)}
                      className={cn("group cursor-pointer border-b border-border transition-colors last:border-0", selected.includes(r.id) ? "bg-hover/70" : "hover:bg-hover/50")}
                    >
                      <td className="pl-3" onClick={(e) => e.stopPropagation()}>
                        <Checkbox checked={selected.includes(r.id)} onCheckedChange={(v) => setSelected((s) => (v ? [...s, r.id] : s.filter((x) => x !== r.id)))} aria-label={`Select ${r.id}`} />
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs text-muted-foreground">{r.id}</td>
                      <td className="max-w-[380px] px-3 py-2.5">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate font-medium">{r.title}</span>
                          {r.automated && (
                            <Tooltip content="Automated with Playwright">
                              <Code2 className="size-3 shrink-0 text-faint" />
                            </Tooltip>
                          )}
                        </div>
                        <div className="text-xs text-faint">{r.module}{r.requirementId && ` · ${r.requirementId}`}</div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="size-1.5 rounded-full" style={{ background: projectById(r.projectId).color }} />
                          {projectById(r.projectId).name}
                        </span>
                      </td>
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
                      <td className="whitespace-nowrap px-3 py-2.5 text-xs text-faint">{r.updated}</td>
                    </tr>
                  ))}
            </tbody>
          </table>
          {!loading && sorted.length === 0 && (
            <EmptyState
              icon={<ListChecks />}
              title="No test cases found"
              description={q || activeFilters.length ? "No test cases match your search and filters." : "Create your first test case or generate them from a requirement."}
              action={
                <div className="flex gap-2">
                  <Button variant="secondary" onClick={() => { setQ(""); setF(EMPTY); }}>Clear filters</Button>
                  <Button onClick={() => setCreateOpen(true)}><Plus /> Create</Button>
                </div>
              }
            />
          )}
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-border px-3 py-2 text-xs text-muted-foreground">
          <span>
            {sorted.length ? `${page * PAGE + 1}–${Math.min(sorted.length, (page + 1) * PAGE)}` : 0} of {sorted.length}
          </span>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon-xs" disabled={page === 0} onClick={() => setPage((p) => p - 1)} aria-label="Previous page"><ChevronLeft /></Button>
            {Array.from({ length: pages }).map((_, i) => (
              <button key={i} onClick={() => setPage(i)} className={cn("size-6 rounded-sm font-mono transition", page === i ? "bg-foreground text-background" : "hover:bg-hover")}>{i + 1}</button>
            ))}
            <Button variant="ghost" size="icon-xs" disabled={page >= pages - 1} onClick={() => setPage((p) => p + 1)} aria-label="Next page"><ChevronRight /></Button>
          </div>
        </div>
      </div>
      )}

      <ImportTestsDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        existingTitles={rows.map((r) => r.title)}
        nextNumber={8000 + rows.length}
        onImport={(cases, s) => {
          setRows((rs) => [...rs, ...cases]);
          toast.success(`Imported ${cases.length} test cases from ${s.source}`, {
            description: `${s.skipped ? `${s.skipped} duplicate skipped · ` : ""}Find them in the Suites view, tagged @from-${cases[0]?.tags.at(-1)?.replace("from-", "") ?? "import"}.`,
          });
        }}
      />
      <CaseDrawer
        tc={rows.find((r) => r.id === openId) ?? null}
        onOpenChange={(v) => !v && setOpenId(null)}
        onDelete={(id) => {
          const removed = rows.find((r) => r.id === id)!;
          setRows((rs) => rs.filter((r) => r.id !== id));
          setOpenId(null);
          toast(`Deleted ${id}`, { action: { label: "Undo", onClick: () => setRows((rs) => [...rs, removed]) } });
        }}
      />
      <CreateCaseDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        nextId={`TC-${7000 + rows.length}`}
        onCreate={(t) => {
          setRows((rs) => [t, ...rs]);
          setSort();
          toast.success(`${t.id} created`, { description: t.title, action: { label: "Open", onClick: () => setOpenId(t.id) } });
        }}
      />
    </PageContainer>
  );

  function setSort() {
    setQ("");
    setF(EMPTY);
  }
}
