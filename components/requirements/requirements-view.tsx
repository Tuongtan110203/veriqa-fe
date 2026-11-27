"use client";
import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  AlertTriangle,
  CheckCircle2,
  Circle,
  Download,
  FileSearch,
  FileText,
  Link2,
  Loader2,
  MoreHorizontal,
  RefreshCw,
  Sparkles,
  Trash2,
  Upload,
  XCircle,
  ShieldAlert,
} from "lucide-react";
import { PageContainer } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Progress, Skeleton } from "@/components/ui/controls";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip } from "@/components/ui/tooltip";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Avatar, EmptyState, PageHeader, SearchInput, useMockLoading } from "@/components/shared/primitives";
import { AnalysisStatusBadge, ResultIcon } from "@/components/shared/status";
import { projectById, requirements as seed, testCases } from "@/lib/mock-data";
import type { AnalysisStatus, Requirement } from "@/lib/types";
import { cn } from "@/lib/utils";
import { FormatIcon, UploadDialog } from "./upload-dialog";
import { NotionImportDialog, NotionMark } from "./notion-import-dialog";
import { ExternalLink } from "lucide-react";

const FILTERS: (AnalysisStatus | "All")[] = ["All", "Analyzed", "Analyzing", "Pending", "Failed"];

const generatedAC = [
  { id: "AC1", text: "Driver captures at least one photo before marking a stop delivered.", covered: false },
  { id: "AC2", text: "Recipient e-signature is mandatory for COD orders.", covered: false },
  { id: "AC3", text: "Offline captures sync automatically within 60s of reconnect.", covered: false },
];

export function RequirementsView() {
  const params = useSearchParams();
  const router = useRouter();
  const loading = useMockLoading(550);
  const [list, setList] = React.useState<Requirement[]>(seed);
  const [selectedId, setSelectedId] = React.useState(seed[0].id);
  const [q, setQ] = React.useState("");
  const [filter, setFilter] = React.useState<(typeof FILTERS)[number]>("All");
  const [uploadOpen, setUploadOpen] = React.useState(false);
  const [notionOpen, setNotionOpen] = React.useState(false);
  const [notionConnected, setNotionConnected] = React.useState(false);

  React.useEffect(() => {
    if (params.get("upload")) {
      setUploadOpen(true);
      router.replace("/requirements");
    }
    if (params.get("notion")) {
      setNotionOpen(true);
      router.replace("/requirements");
    }
  }, [params, router]);

  const resync = (id: string) => {
    setList((xs) =>
      xs.map((r) =>
        r.id === id && r.source
          ? { ...r, status: "Analyzing", progress: 4, source: { ...r.source, changed: undefined, lastSynced: "Just now" }, risks: undefined }
          : r
      )
    );
    toast("Pulled latest version from Notion", { description: "Re-analyzing changes and checking impacted test cases…" });
  };

  // simulate analysis progress for "Analyzing" docs
  const listRef = React.useRef(list);
  listRef.current = list;
  React.useEffect(() => {
    const iv = setInterval(() => {
      const xs = listRef.current;
      if (!xs.some((r) => r.status === "Analyzing")) return;
      const finished: Requirement[] = [];
      const next = xs.map((r) => {
        if (r.status !== "Analyzing") return r;
        const p = Math.min(100, (r.progress ?? 0) + 6);
        if (p >= 100) {
          const done: Requirement = {
            ...r,
            status: "Analyzed",
            progress: 100,
            acceptanceCriteria: r.acceptanceCriteria.length ? r.acceptanceCriteria : generatedAC,
            summary: r.summary || "AI extracted 3 acceptance criteria and 2 risks from this document.",
            risks: r.risks ?? ["No acceptance criteria cover photo quality", "Sync conflict resolution undefined"],
          };
          finished.push(done);
          return done;
        }
        return { ...r, progress: p };
      });
      setList(next);
      finished.forEach((f) =>
        toast.success(`Analysis complete · ${f.id}`, { description: `${f.acceptanceCriteria.length} acceptance criteria extracted. Ready to generate tests.` })
      );
    }, 900);
    return () => clearInterval(iv);
  }, []);

  const filtered = list.filter(
    (r) => (filter === "All" || r.status === filter) && (r.title + r.id + r.fileName).toLowerCase().includes(q.toLowerCase())
  );
  const selected = list.find((r) => r.id === selectedId) ?? filtered[0];

  const analyze = (id: string) => {
    setList((xs) => xs.map((r) => (r.id === id ? { ...r, status: "Analyzing", progress: 4, error: undefined } : r)));
    toast("AI analysis started", { description: "Extracting features, acceptance criteria and risks…" });
  };

  const counts = {
    total: list.length,
    analyzed: list.filter((r) => r.status === "Analyzed").length,
    coverage: Math.round(list.filter((r) => r.status === "Analyzed").reduce((a, r) => a + r.coverage, 0) / Math.max(1, list.filter((r) => r.status === "Analyzed").length)),
    gaps: list.reduce((a, r) => a + r.acceptanceCriteria.filter((c) => !c.covered).length, 0),
  };

  return (
    <PageContainer wide>
      <PageHeader
        title="Requirements"
        description="Source documents that AI turns into acceptance criteria, risks and traceable test coverage."
        actions={
          <>
            <Button variant="secondary" onClick={() => toast("Traceability matrix exported", { description: "requirements-traceability.xlsx (simulated)" })}>
              <Download /> Export matrix
            </Button>
            <Button variant="secondary" onClick={() => setNotionOpen(true)}>
              <NotionMark /> Import from Notion
            </Button>
            <Button onClick={() => setUploadOpen(true)}>
              <Upload /> Upload document
            </Button>
          </>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border md:grid-cols-4">
        {[
          { l: "Documents", v: counts.total, s: `${counts.analyzed} analyzed` },
          { l: "Avg. coverage", v: `${counts.coverage}%`, s: "of analyzed criteria" },
          { l: "Coverage gaps", v: counts.gaps, s: "criteria without tests", warn: true },
          { l: "Linked test cases", v: list.reduce((a, r) => a + r.linkedCases.length, 0), s: "across all documents" },
        ].map((k) => (
          <div key={k.l} className="bg-surface px-4 py-3">
            <div className="text-xs text-muted-foreground">{k.l}</div>
            <div className={cn("tabular mt-1 text-xl font-semibold", k.warn && "text-flaky")}>{k.v}</div>
            <div className="text-2xs text-faint">{k.s}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[400px_1fr]">
        {/* List */}
        <section className="flex min-h-[560px] flex-col rounded-lg border border-border bg-surface">
          <div className="space-y-2 border-b border-border p-3">
            <SearchInput value={q} onChange={setQ} placeholder="Search documents…" />
            <div className="flex flex-wrap gap-1">
              {FILTERS.map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={cn("rounded-sm px-2 py-0.5 text-xs transition", filter === f ? "bg-foreground text-background" : "text-muted-foreground hover:bg-hover hover:text-foreground")}
                >
                  {f}
                  <span className="ml-1 opacity-60">{f === "All" ? list.length : list.filter((r) => r.status === f).length}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <div className="space-y-px p-2">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-16" />)}</div>
            ) : filtered.length === 0 ? (
              <EmptyState icon={<FileSearch />} title="No documents found" description="Adjust the filter or upload a new requirement document." action={<Button size="sm" variant="secondary" onClick={() => setUploadOpen(true)}><Upload /> Upload</Button>} />
            ) : (
              filtered.map((r) => (
                <button
                  key={r.id}
                  onClick={() => setSelectedId(r.id)}
                  className={cn(
                    "flex w-full gap-3 border-b border-border px-3 py-3 text-left transition last:border-0",
                    selected?.id === r.id ? "bg-hover" : "hover:bg-hover/50"
                  )}
                >
                  <FormatIcon format={r.format} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-2xs text-faint">{r.id}</span>
                      <span className="ml-auto"><AnalysisStatusBadge status={r.status} progress={r.progress} /></span>
                    </div>
                    <div className="mt-0.5 truncate text-sm font-medium">{r.title}</div>
                    <div className="mt-1 flex items-center gap-2 text-2xs text-muted-foreground">
                      <span className="size-1.5 rounded-full" style={{ background: projectById(r.projectId).color }} />
                      {projectById(r.projectId).name}
                      <span className="text-faint">·</span>
                      {r.uploadedAt}
                    </div>
                    {r.source?.changed && (
                      <div className="mt-1.5 inline-flex items-center gap-1 rounded-[3px] bg-flaky/10 px-1.5 py-px text-2xs text-flaky">
                        <RefreshCw className="size-3" /> Changed in Notion
                      </div>
                    )}
                    {r.status === "Analyzing" && <Progress value={r.progress} className="mt-2 h-1" indicatorClassName="bg-ai" />}
                    {r.status === "Analyzed" && r.acceptanceCriteria.length > 0 && (
                      <div className="mt-2 flex items-center gap-2">
                        <div className="h-1 flex-1 overflow-hidden rounded-full bg-elevated">
                          <div className="h-full rounded-full bg-foreground/70" style={{ width: `${r.coverage}%` }} />
                        </div>
                        <span className="tabular text-2xs text-muted-foreground">{r.coverage}% covered</span>
                      </div>
                    )}
                  </div>
                </button>
              ))
            )}
          </div>
        </section>

        {/* Detail */}
        {selected ? (
          <RequirementDetail
            key={selected.id}
            r={selected}
            onAnalyze={() => analyze(selected.id)}
            onResync={() => resync(selected.id)}
            onDelete={() => {
              const removed = selected;
              setList((xs) => xs.filter((x) => x.id !== removed.id));
              toast(`Deleted ${removed.id}`, { action: { label: "Undo", onClick: () => setList((xs) => [removed, ...xs]) } });
            }}
          />
        ) : (
          <div className="rounded-lg border border-dashed border-border-strong">
            <EmptyState icon={<FileText />} title="Select a document" description="Pick a requirement from the list to see its analysis." />
          </div>
        )}
      </div>

      <NotionImportDialog
        open={notionOpen}
        onOpenChange={setNotionOpen}
        connected={notionConnected}
        onConnectedChange={(v) => {
          setNotionConnected(v);
          if (v) toast.success("Notion connected via MCP", { description: "Aurora Labs workspace · read-only access" });
          else toast("Notion disconnected");
        }}
        onImport={(items, opts) => {
          const now = items.map((p, i): Requirement => ({
            id: `REQ-${260 + i}`,
            title: p.title.replace(/^PRD-\d+ · /, ""),
            projectId: opts.projectId,
            fileName: `${p.path} / ${p.title}`,
            format: "NOTION",
            size: "Notion page",
            uploadedBy: "Linh Nguyen",
            uploadedAt: "Just now",
            status: opts.analyze ? "Analyzing" : "Pending",
            progress: opts.analyze ? 3 : undefined,
            module: p.path.split(" / ").pop() ?? "Notion",
            summary: p.excerpt,
            acceptanceCriteria: [],
            linkedCases: [],
            coverage: 0,
            source: opts.sync ? { kind: "notion", path: `${p.path} / ${p.title}`, url: "https://www.notion.so/auroralabs", lastSynced: "Just now" } : undefined,
          }));
          setList((xs) => [...now, ...xs]);
          setSelectedId(now[0].id);
          setFilter("All");
          toast.success(`Imported ${items.length} page${items.length > 1 ? "s" : ""} from Notion`, {
            description: opts.sync ? "Sync is on: you'll be alerted when these pages change." : undefined,
          });
        }}
      />
      <UploadDialog
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        onUploaded={(files) => {
          const now = files.map((f, i): Requirement => ({
            id: `REQ-${250 + list.length + i}`,
            title: f.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "),
            projectId: f.projectId,
            fileName: f.name,
            format: (f.ext.toUpperCase() === "MD" ? "MD" : f.ext.toUpperCase()) as Requirement["format"],
            size: f.size,
            uploadedBy: "Linh Nguyen",
            uploadedAt: "Just now",
            status: f.autoAnalyze ? "Analyzing" : "Pending",
            progress: f.autoAnalyze ? 3 : undefined,
            module: "Unassigned",
            summary: "",
            acceptanceCriteria: [],
            linkedCases: [],
            coverage: 0,
          }));
          setList((xs) => [...now, ...xs]);
          setSelectedId(now[0].id);
          setFilter("All");
          toast.success(`${files.length} document${files.length > 1 ? "s" : ""} uploaded`, { description: files[0].name });
        }}
      />
    </PageContainer>
  );
}

function RequirementDetail({ r, onAnalyze, onDelete, onResync }: { r: Requirement; onAnalyze: () => void; onDelete: () => void; onResync: () => void }) {
  const router = useRouter();
  const linked = testCases.filter((t) => r.linkedCases.includes(t.id));
  const p = projectById(r.projectId);

  return (
    <section className="flex min-w-0 flex-col rounded-lg border border-border bg-surface">
      <header className="flex flex-col gap-3 border-b border-border p-5 sm:flex-row sm:items-start">
        <FormatIcon format={r.format} className="h-10 w-9" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span className="font-mono">{r.id}</span>
            <span className="text-faint">·</span>
            <span>{p.name}</span>
            <span className="text-faint">·</span>
            <span>{r.module}</span>
          </div>
          <h2 className="mt-1 text-lg font-semibold tracking-tight">{r.title}</h2>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span className="font-mono">{r.fileName}</span>
            <span className="text-faint">·</span>
            {r.size}
            <span className="text-faint">·</span>
            <Avatar name={r.uploadedBy} size={16} /> {r.uploadedBy}, {r.uploadedAt}
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          {r.status === "Analyzed" && (
            <Button variant="ai" size="sm" onClick={() => router.push(`/test-generator?req=${r.id}`)}>
              <Sparkles /> Generate tests
            </Button>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label="More"><MoreHorizontal /></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={onAnalyze}><RefreshCw /> Re-analyze</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => toast("Downloading original", { description: r.fileName })}><Download /> Download original</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={onDelete}><Trash2 /> Delete</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      {r.source && (
        <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-border px-5 py-2.5 text-xs", r.source.changed ? "bg-flaky/5" : "bg-elevated/30")}>
          <NotionMark />
          <span className="text-muted-foreground">
            Synced from Notion via MCP · last synced <span className="text-foreground">{r.source.lastSynced}</span>
          </span>
          {r.source.changed && (
            <span className="inline-flex items-center gap-1 font-medium text-flaky">
              <RefreshCw className="size-3" /> Page changed: {r.source.changed}
            </span>
          )}
          <div className="ml-auto flex gap-1">
            <Button size="xs" variant={r.source.changed ? "default" : "ghost"} onClick={onResync}>
              <RefreshCw /> {r.source.changed ? "Pull changes & re-analyze" : "Sync now"}
            </Button>
            <Button size="xs" variant="ghost" onClick={() => toast("Opens the page in Notion", { description: r.source!.url })}>
              <ExternalLink /> Open in Notion
            </Button>
          </div>
        </div>
      )}

      {r.status === "Analyzing" && (
        <div className="flex flex-1 flex-col items-center justify-center p-10 text-center">
          <div className="relative mb-5 flex size-14 items-center justify-center">
            <span className="absolute inset-0 animate-ping rounded-full bg-ai/10" />
            <span className="relative flex size-12 items-center justify-center rounded-full border border-ai-border bg-ai-soft text-ai">
              <Sparkles className="size-5" />
            </span>
          </div>
          <h3 className="text-sm font-medium">Analyzing document… {r.progress}%</h3>
          <p className="mt-1 max-w-sm text-xs text-muted-foreground">
            {(r.progress ?? 0) < 35 ? "Parsing document structure and tables" : (r.progress ?? 0) < 70 ? "Extracting features and acceptance criteria" : "Detecting ambiguities and risks"}
          </p>
          <Progress value={r.progress} className="mt-4 w-64" indicatorClassName="bg-ai" />
          <div className="mt-6 grid w-full max-w-md gap-2">
            {[0, 1, 2].map((i) => <Skeleton key={i} className="h-10" />)}
          </div>
        </div>
      )}

      {r.status === "Pending" && (
        <EmptyState
          className="flex-1"
          icon={<Circle />}
          title="Not analyzed yet"
          description="Run AI analysis to extract acceptance criteria, detect risks and map coverage."
          action={<Button variant="ai" onClick={onAnalyze}><Sparkles /> Analyze with AI</Button>}
        />
      )}

      {r.status === "Failed" && (
        <div className="flex flex-1 flex-col items-center justify-center p-10 text-center">
          <div className="mb-4 flex size-11 items-center justify-center rounded-lg border border-fail/30 bg-fail/10 text-fail">
            <XCircle className="size-5" />
          </div>
          <h3 className="text-sm font-medium">We couldn&apos;t analyze this document</h3>
          <p className="mt-1 max-w-md text-xs text-muted-foreground">{r.error}</p>
          <div className="mt-4 flex gap-2">
            <Button variant="secondary" onClick={onAnalyze}><RefreshCw /> Retry analysis</Button>
            <Button variant="ghost" onClick={() => toast("Upload a new version", { description: "Use Upload document to replace this file." })}><Upload /> Replace file</Button>
          </div>
        </div>
      )}

      {r.status === "Analyzed" && (
        <Tabs defaultValue="overview" className="flex flex-1 flex-col">
          <div className="px-5">
            <TabsList>
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="criteria">Acceptance criteria <span className="text-faint">{r.acceptanceCriteria.length}</span></TabsTrigger>
              <TabsTrigger value="trace">Traceability</TabsTrigger>
              <TabsTrigger value="source">Source</TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="overview" className="space-y-5 p-5">
            <div className="ai-dashed rounded-md p-4">
              <div className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-ai">
                <Sparkles className="size-3.5" /> AI summary
              </div>
              <p className="text-sm leading-6">{r.summary}</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-md border border-border p-3">
                <div className="text-xs text-muted-foreground">Coverage</div>
                <div className="tabular mt-1 text-xl font-semibold">{r.coverage}%</div>
                <Progress value={r.coverage} className="mt-2 h-1" />
              </div>
              <div className="rounded-md border border-border p-3">
                <div className="text-xs text-muted-foreground">Acceptance criteria</div>
                <div className="tabular mt-1 text-xl font-semibold">
                  {r.acceptanceCriteria.filter((c) => c.covered).length}
                  <span className="text-sm text-faint"> / {r.acceptanceCriteria.length} covered</span>
                </div>
              </div>
              <div className="rounded-md border border-border p-3">
                <div className="text-xs text-muted-foreground">Linked test cases</div>
                <div className="tabular mt-1 text-xl font-semibold">{r.linkedCases.length}</div>
              </div>
            </div>
            {r.risks && r.risks.length > 0 && (
              <div>
                <h4 className="mb-2 text-xs font-medium uppercase tracking-wide text-faint">Risks & ambiguities detected</h4>
                <div className="space-y-1.5">
                  {r.risks.map((x) => (
                    <div key={x} className="flex items-start gap-2 rounded-md border border-flaky/25 bg-flaky/5 px-3 py-2 text-sm">
                      <ShieldAlert className="mt-0.5 size-3.5 shrink-0 text-flaky" />
                      {x}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="criteria" className="p-5">
            <div className="divide-y divide-border rounded-md border border-border">
              {r.acceptanceCriteria.map((c) => (
                <div key={c.id} className="flex items-start gap-3 px-4 py-3">
                  <span className="mt-0.5 font-mono text-xs text-faint">{c.id}</span>
                  <p className="flex-1 text-sm">{c.text}</p>
                  {c.covered ? (
                    <span className="inline-flex items-center gap-1 text-xs text-pass"><CheckCircle2 className="size-3.5" /> Covered</span>
                  ) : (
                    <Button size="xs" variant="secondary" className="border-ai-border text-ai" onClick={() => router.push(`/test-generator?req=${r.id}`)}>
                      <Sparkles /> Generate
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="trace" className="overflow-x-auto p-5">
            {linked.length === 0 ? (
              <EmptyState icon={<Link2 />} title="No linked test cases" description="Generate tests to build a traceability matrix." />
            ) : (
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr>
                    <th className="h-9 border-b border-border pr-3 text-left text-2xs font-medium uppercase tracking-wide text-faint">Criteria</th>
                    {linked.map((t) => (
                      <th key={t.id} className="h-9 border-b border-border px-2 text-center">
                        <Tooltip content={t.title}>
                          <span className="cursor-default font-mono text-2xs font-normal text-muted-foreground">{t.id}</span>
                        </Tooltip>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {r.acceptanceCriteria.map((c, ci) => (
                    <tr key={c.id} className="hover:bg-hover/40">
                      <td className="max-w-[320px] border-b border-border py-2.5 pr-3">
                        <span className="mr-2 font-mono text-xs text-faint">{c.id}</span>
                        <span className="text-sm">{c.text}</span>
                      </td>
                      {linked.map((t, ti) => {
                        const hit = c.covered && (ti === ci || ti === ci + 1 || (ci === 0 && ti === 0));
                        return (
                          <td key={t.id} className="border-b border-border px-2 text-center">
                            {hit ? (
                              <span className="inline-flex"><ResultIcon result={t.lastResult} /></span>
                            ) : !c.covered && ti === 0 ? (
                              <Tooltip content="Coverage gap"><AlertTriangle className="inline size-3.5 text-flaky" /></Tooltip>
                            ) : (
                              <span className="text-faint/50">·</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <p className="mt-3 text-xs text-muted-foreground">Icons show each linked test&apos;s latest result. Amber marks criteria with no tests.</p>
          </TabsContent>

          <TabsContent value="source" className="p-5">
            <div className="mx-auto max-w-2xl rounded-md border border-border bg-background p-8 font-serif text-[13px] leading-6 shadow-inner">
              <div className="mb-4 border-b border-border pb-3 font-sans">
                <div className="text-2xs uppercase tracking-wider text-faint">Software Requirements Specification</div>
                <div className="text-base font-semibold">{r.title}</div>
              </div>
              <p className="mb-3"><strong>1. Purpose.</strong> {r.summary}</p>
              <p className="mb-2"><strong>2. Acceptance criteria.</strong></p>
              <ol className="list-decimal space-y-1 pl-5">
                {r.acceptanceCriteria.map((c) => (
                  <li key={c.id}>
                    <mark className="rounded-sm bg-ai-soft px-0.5 text-foreground">{c.text}</mark>
                  </li>
                ))}
              </ol>
              <p className="mt-4 font-sans text-2xs text-faint">Highlighted passages were extracted by AI.</p>
            </div>
          </TabsContent>
        </Tabs>
      )}
    </section>
  );
}

export function RequirementsLoading() {
  return <Loader2 className="animate-spin" />;
}
