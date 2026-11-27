"use client";
import * as React from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  FileSpreadsheet,
  FolderClosed,
  Loader2,
  Plug,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Checkbox, Progress, Switch } from "@/components/ui/controls";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { projects } from "@/lib/mock-data";
import type { Priority, TestCase } from "@/lib/types";
import { cn } from "@/lib/utils";

/* ───────── sources ───────── */

type SourceTest = { key: string; title: string; priority: string; labels: string[]; automated: boolean; steps: number; noExpected?: boolean };
type Folder = { id: string; path: string; tests: SourceTest[] };
type Source = {
  id: string;
  name: string;
  mark: string;
  color: string;
  desc: string;
  mcp: string;
  auth: string;
  badge?: string;
  query?: { label: string; value: string };
  priorityMap: Record<string, Priority>;
  fields: { from: string; to: string }[];
  folders: Folder[];
};

const SOURCES: Source[] = [
  {
    id: "testomat",
    name: "Testomat.io",
    mark: "T",
    color: "#6e56cf",
    desc: "Suites, tests (classic & BDD), tags and automation status",
    mcp: "testomatio (local MCP server)",
    auth: "API token",
    badge: "Detected in your MCP config",
    priorityMap: { critical: "Critical", high: "High", normal: "Medium", low: "Low" },
    fields: [
      { from: "title", to: "Title" },
      { from: "description (markdown)", to: "Steps & expected results" },
      { from: "priority", to: "Priority" },
      { from: "tags / labels", to: "Tags" },
      { from: "state: automated | manual", to: "Automated" },
      { from: "suite path", to: "Suite" },
    ],
    folders: [
      { id: "t1", path: "VinaPay Mobile / Payments / QR", tests: [
        { key: "@T8a1f20c", title: "Pay with expired VietQR shows QR-403", priority: "critical", labels: ["qr", "negative"], automated: true, steps: 3 },
        { key: "@T8a1f20d", title: "Pay with tampered QR checksum is rejected", priority: "critical", labels: ["qr", "security"], automated: false, steps: 2 },
        { key: "@T8a1f211", title: "Partial refund for QR payment", priority: "high", labels: ["refund"], automated: false, steps: 5, noExpected: true },
        { key: "@T8a1f212", title: "Pay merchant via valid VietQR code", priority: "critical", labels: ["smoke"], automated: true, steps: 4 },
      ] },
      { id: "t2", path: "VinaPay Mobile / Payments / Bill pay", tests: [
        { key: "@T4c02b17", title: "Pay EVN electricity bill by customer code", priority: "high", labels: ["billpay"], automated: true, steps: 4 },
        { key: "@T4c02b18", title: "Overdue bill shows late fee breakdown", priority: "normal", labels: ["billpay"], automated: false, steps: 3 },
        { key: "@T4c02b19", title: "Auto-pay bill on due date", priority: "normal", labels: ["billpay", "scheduler"], automated: false, steps: 4 },
      ] },
      { id: "t3", path: "VinaPay Mobile / Auth", tests: [
        { key: "@T19de701", title: "OTP resend is throttled after 3 attempts", priority: "high", labels: ["otp", "security"], automated: true, steps: 3 },
        { key: "@T19de702", title: "Logout from all devices revokes sessions", priority: "normal", labels: ["session"], automated: false, steps: 3, noExpected: true },
      ] },
    ],
  },
  {
    id: "jira",
    name: "Jira (Xray / Zephyr)",
    mark: "J",
    color: "#2684ff",
    desc: "Test issues, test repository folders and linked stories",
    mcp: "https://mcp.atlassian.com/v1/sse",
    auth: "OAuth (Atlassian)",
    query: { label: "JQL", value: 'project = VPW AND issuetype = Test AND labels = "regression"' },
    priorityMap: { Highest: "Critical", High: "High", Medium: "Medium", Low: "Low" },
    fields: [
      { from: "Summary", to: "Title" },
      { from: "Test Steps (Action / Data / Expected)", to: "Steps & expected results" },
      { from: "Priority", to: "Priority" },
      { from: "Labels + Components", to: "Tags" },
      { from: "Test Type: Manual | Cucumber | Generic", to: "Automated" },
      { from: "Test Repository folder", to: "Suite" },
      { from: "Linked Story (tests)", to: "Requirement" },
    ],
    folders: [
      { id: "j1", path: "VPW / Regression / Wallet", tests: [
        { key: "VPW-T201", title: "Top-up via linked VCB account", priority: "High", labels: ["wallet", "topup"], automated: false, steps: 4 },
        { key: "VPW-T202", title: "Top-up limit exceeded shows error", priority: "Medium", labels: ["wallet"], automated: false, steps: 2 },
        { key: "VPW-T207", title: "Withdraw to bank account via NAPAS 247", priority: "Highest", labels: ["withdraw"], automated: true, steps: 5 },
      ] },
      { id: "j2", path: "VPW / Smoke", tests: [
        { key: "VPW-T150", title: "App launches and shows home balance", priority: "Highest", labels: ["smoke"], automated: true, steps: 2 },
        { key: "VPW-T151", title: "Login with biometric fallback to PIN", priority: "Highest", labels: ["smoke", "auth"], automated: true, steps: 3 },
      ] },
    ],
  },
  {
    id: "testrail",
    name: "TestRail",
    mark: "TR",
    color: "#65c179",
    desc: "Projects, sections, cases with custom fields",
    mcp: "testrail-mcp (community server)",
    auth: "API key",
    badge: "Community MCP",
    priorityMap: { "4 - Must Test": "Critical", "3 - High": "High", "2 - Medium": "Medium", "1 - Low": "Low" },
    fields: [
      { from: "Title", to: "Title" },
      { from: "Steps (separated)", to: "Steps & expected results" },
      { from: "Priority", to: "Priority" },
      { from: "References", to: "Requirement" },
      { from: "Automation Type", to: "Automated" },
      { from: "Section", to: "Suite" },
    ],
    folders: [
      { id: "r1", path: "ShopNow / Checkout", tests: [
        { key: "C10422", title: "Apply free-shipping voucher on order above 300k", priority: "3 - High", labels: ["voucher"], automated: false, steps: 3 },
        { key: "C10423", title: "COD option hidden for remote provinces", priority: "2 - Medium", labels: ["cod"], automated: false, steps: 2, noExpected: true },
      ] },
    ],
  },
  {
    id: "qase",
    name: "Qase",
    mark: "Q",
    color: "#ff7f50",
    desc: "Suites and cases with steps, severity and layers",
    mcp: "https://mcp.qase.io",
    auth: "API token",
    priorityMap: { high: "High", medium: "Medium", low: "Low" },
    fields: [{ from: "title", to: "Title" }, { from: "steps", to: "Steps & expected results" }, { from: "severity", to: "Priority" }, { from: "suite", to: "Suite" }],
    folders: [{ id: "q1", path: "EDU / Assessments", tests: [{ key: "EDU-41", title: "Quiz auto-submits when timer ends", priority: "high", labels: ["quiz"], automated: true, steps: 3 }, { key: "EDU-44", title: "Resume quiz after network loss", priority: "medium", labels: ["quiz", "offline"], automated: false, steps: 4 }] }],
  },
  {
    id: "azure",
    name: "Azure Test Plans",
    mark: "Az",
    color: "#0078d4",
    desc: "Test plans, suites and test case work items",
    mcp: "azure-devops-mcp",
    auth: "Personal access token",
    priorityMap: { "1": "Critical", "2": "High", "3": "Medium", "4": "Low" },
    fields: [{ from: "Title", to: "Title" }, { from: "Steps", to: "Steps & expected results" }, { from: "Priority", to: "Priority" }, { from: "Area Path", to: "Suite" }],
    folders: [{ id: "a1", path: "CoreBank / Sprint 42 / Consent", tests: [{ key: "TC 88213", title: "Consent expires after 90 days", priority: "2", labels: ["consent"], automated: true, steps: 3 }] }],
  },
];

const CUSTOM: Pick<Source, "id" | "name" | "mark" | "color" | "desc"> = { id: "custom", name: "Other MCP server", mark: "+", color: "#63656e", desc: "Any tool exposing tests over MCP (Linear, GitHub, Notion DB…)" };
const CSV: Pick<Source, "id" | "name" | "mark" | "color" | "desc"> = { id: "csv", name: "CSV / Excel file", mark: "", color: "#199e70", desc: "No MCP? Upload an export from any tool" };

function Mark({ s, size = 32 }: { s: { mark: string; color: string; id: string }; size?: number }) {
  return (
    <span className="flex shrink-0 items-center justify-center rounded-md font-bold text-white" style={{ background: s.color, width: size, height: size, fontSize: size * 0.38 }}>
      {s.id === "csv" ? <FileSpreadsheet className="size-4" /> : s.mark}
    </span>
  );
}

const STEPS = ["Source", "Select tests", "Map fields", "Review & import"];

export function ImportTestsDialog({
  open,
  onOpenChange,
  existingTitles,
  nextNumber,
  onImport,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  existingTitles: string[];
  nextNumber: number;
  onImport: (cases: TestCase[], summary: { source: string; skipped: number }) => void;
}) {
  const [step, setStep] = React.useState(0);
  const [sourceId, setSourceId] = React.useState("testomat");
  const [connected, setConnected] = React.useState<Record<string, boolean>>({});
  const [connecting, setConnecting] = React.useState(false);
  const [customUrl, setCustomUrl] = React.useState("");
  const [urlErr, setUrlErr] = React.useState("");
  const [sel, setSel] = React.useState<string[]>([]);
  const [focus, setFocus] = React.useState<string | null>(null);
  const [query, setQuery] = React.useState("");
  const [project, setProject] = React.useState("p1");
  const [keepStructure, setKeepStructure] = React.useState(true);
  const [dupMode, setDupMode] = React.useState("skip");
  const [aiNormalize, setAiNormalize] = React.useState(true);
  const [sync, setSync] = React.useState(false);
  const [progress, setProgress] = React.useState<number | null>(null);
  const [done, setDone] = React.useState<null | { imported: number; skipped: number; fixed: number }>(null);

  const source = SOURCES.find((s) => s.id === sourceId);

  React.useEffect(() => {
    if (!open) {
      setStep(0); setProgress(null); setDone(null); setUrlErr("");
    }
  }, [open]);

  React.useEffect(() => {
    if (source) {
      setSel(source.folders.map((f) => f.id));
      setFocus(source.folders[0]?.id ?? null);
      setQuery(source.query?.value ?? "");
    }
  }, [sourceId]); // eslint-disable-line react-hooks/exhaustive-deps

  const picked = source ? source.folders.filter((f) => sel.includes(f.id)).flatMap((f) => f.tests.map((t) => ({ ...t, folder: f.path }))) : [];
  const isDup = (title: string) => existingTitles.some((x) => x.toLowerCase() === title.toLowerCase());
  const dups = picked.filter((t) => isDup(t.title));
  const missing = picked.filter((t) => t.noExpected);
  const toImport = dupMode === "skip" ? picked.filter((t) => !isDup(t.title)) : picked;

  const connect = (advance = false) => {
    if (sourceId === "custom") {
      if (!/^(https?:\/\/[\w.-]+(:\d+)?(\/\S*)?|[a-z0-9-]+)$/i.test(customUrl.trim())) { setUrlErr("Enter an MCP server URL (https://…) or a local server name."); return; }
      setUrlErr("");
    }
    setConnecting(true);
    setTimeout(() => {
      setConnecting(false);
      setConnected((c) => ({ ...c, [sourceId]: true }));
      if (advance) setStep(1);
    }, 1400);
  };

  const next = () => {
    if (step === 0) {
      if (sourceId === "csv") { setStep(1); return; }
      if (!connected[sourceId]) { connect(true); return; }
    }
    if (step === 1 && sourceId !== "csv" && !picked.length) return;
    setStep((s) => Math.min(3, s + 1));
  };

  const runImport = () => {
    if (!source) return;
    setProgress(0);
    let n = 0;
    const iv = setInterval(() => {
      n = Math.min(100, n + 12);
      setProgress(n);
      {
        if (n >= 100) {
          clearInterval(iv);
          const cases: TestCase[] = toImport.map((t, i) => {
            const suite = keepStructure ? t.folder.split(" / ").pop()! : "Imported";
            return {
              id: `TC-${nextNumber + i}`,
              title: dupMode === "copy" && isDup(t.title) ? `${t.title} (imported)` : t.title,
              projectId: project,
              module: suite,
              priority: source.priorityMap[t.priority] ?? "Medium",
              type: t.automated ? "E2E" : "Functional",
              status: "In Review",
              lastResult: "Not run",
              automated: t.automated,
              owner: "Linh Nguyen",
              updated: "Just now",
              preconditions: "Imported — review preconditions.",
              steps: Array.from({ length: t.steps }).map((_, k) => ({
                action: `Step ${k + 1} from ${source.name}`,
                expected: t.noExpected && !aiNormalize ? "—" : t.noExpected ? "Expected result drafted by AI — please review" : "Expected result as defined in source",
              })),
              tags: [...t.labels, `from-${source.id}`],
              external: { source: source.name, key: t.key },
            };
          });
          setTimeout(() => {
            setProgress(null);
            setDone({ imported: cases.length, skipped: picked.length - toImport.length, fixed: aiNormalize ? missing.length : 0 });
            onImport(cases, { source: source.name, skipped: picked.length - toImport.length });
          }, 200);
        }
      }
    }, 180);
  };

  const all = [...SOURCES, CUSTOM, CSV];
  const current = all.find((s) => s.id === sourceId)!;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[880px]">
        <DialogHeader>
          <DialogTitle>Import test cases</DialogTitle>
          <DialogDescription>Bring existing tests from other tools over MCP. Veriqa reads only; nothing is changed in the source tool.</DialogDescription>
        </DialogHeader>

        {/* Stepper */}
        <div className="flex items-center gap-2 border-b border-border px-5 py-2.5">
          {STEPS.map((s, i) => (
            <React.Fragment key={s}>
              <div className={cn("flex items-center gap-1.5 text-xs", i === step ? "font-medium text-foreground" : i < step ? "text-muted-foreground" : "text-faint")}>
                <span className={cn("flex size-5 items-center justify-center rounded-full border text-[10px]", i < step ? "border-pass bg-pass text-white" : i === step ? "border-foreground" : "border-border-strong")}>
                  {i < step ? <Check className="size-3" /> : i + 1}
                </span>
                <span className="hidden sm:inline">{s}</span>
              </div>
              {i < STEPS.length - 1 && <span className="h-px flex-1 bg-border" />}
            </React.Fragment>
          ))}
        </div>

        <div className="min-h-[380px]">
          {/* 1 · Source */}
          {step === 0 && (
            <div className="grid gap-4 p-5 md:grid-cols-[1fr_280px]">
              <div className="grid gap-2 sm:grid-cols-2">
                {all.map((s) => {
                  const src = SOURCES.find((x) => x.id === s.id);
                  return (
                    <button
                      key={s.id}
                      onClick={() => setSourceId(s.id)}
                      className={cn("flex items-start gap-3 rounded-md border p-3 text-left transition", sourceId === s.id ? "border-foreground/60 bg-elevated" : "border-border hover:border-border-strong hover:bg-hover/40")}
                    >
                      <Mark s={s} />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5 text-sm font-medium">
                          {s.name}
                          {connected[s.id] && <span className="size-1.5 rounded-full bg-pass" />}
                        </span>
                        <span className="block text-xs text-muted-foreground">{s.desc}</span>
                        {src?.badge && <span className="mt-1 inline-block rounded-[3px] bg-ai-soft px-1.5 py-px text-[10px] text-ai">{src.badge}</span>}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="space-y-3 rounded-md border border-border bg-elevated/30 p-4">
                <div className="flex items-center gap-2"><Mark s={current} size={24} /><span className="text-sm font-semibold">{current.name}</span></div>
                {sourceId === "csv" ? (
                  <p className="text-xs text-muted-foreground">Upload a .csv or .xlsx export. Column mapping is suggested by AI in the next steps.</p>
                ) : (
                  <>
                    <div className="grid gap-1.5">
                      <Label>MCP server</Label>
                      {sourceId === "custom" ? (
                        <>
                          <Input value={customUrl} onChange={(e) => { setCustomUrl(e.target.value); setUrlErr(""); }} placeholder="https://mcp.example.com/sse" aria-invalid={!!urlErr} className="font-mono text-xs" />
                          {urlErr && <p className="text-xs text-fail">{urlErr}</p>}
                        </>
                      ) : (
                        <div className="rounded-md border border-border bg-surface px-2.5 py-1.5 font-mono text-xs">{source?.mcp}</div>
                      )}
                    </div>
                    {source && <div className="text-xs text-muted-foreground">Auth: {source.auth}</div>}
                    <div className="space-y-1 pt-1">
                      {["List projects & folders", "Read test cases and steps", "No write access"].map((t) => (
                        <div key={t} className="flex items-center gap-1.5 text-xs text-muted-foreground"><ShieldCheck className="size-3 text-pass" /> {t}</div>
                      ))}
                    </div>
                    {connected[sourceId] ? (
                      <div className="flex items-center gap-1.5 text-xs text-pass"><CheckCircle2 className="size-3.5" /> Connected · 6 MCP tools available</div>
                    ) : connecting ? (
                      <div className="flex items-center gap-1.5 text-xs text-ai"><Loader2 className="size-3.5 animate-spin" /> Connecting to MCP server…</div>
                    ) : (
                      <Button size="sm" variant="secondary" onClick={() => connect()}><Plug /> Connect</Button>
                    )}
                    <p className="text-2xs text-faint">Prototype: connection and data are simulated.</p>
                  </>
                )}
              </div>
            </div>
          )}

          {/* 2 · Select */}
          {step === 1 && (
            sourceId === "csv" || sourceId === "custom" ? (
              <div className="flex flex-col items-center justify-center p-10 text-center">
                <div className="mb-3 flex size-11 items-center justify-center rounded-lg border border-border-strong bg-elevated"><FileSpreadsheet className="size-5 text-muted-foreground" /></div>
                <div className="text-sm font-medium">{sourceId === "csv" ? "Drop a CSV / Excel export here" : "Connected to custom MCP server"}</div>
                <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                  {sourceId === "csv" ? "This path is shown for completeness; the sample data in this prototype comes from the MCP sources." : "The server exposes no test-management tools that Veriqa recognises yet. Pick Testomat.io or Jira to see the full flow."}
                </p>
                <Button size="sm" variant="secondary" className="mt-4" onClick={() => { setSourceId("testomat"); setStep(0); }}><ArrowLeft /> Choose another source</Button>
              </div>
            ) : source && (
              <div className="grid md:grid-cols-[320px_1fr]">
                <div className="border-b border-border p-3 md:border-b-0 md:border-r">
                  {source.query && (
                    <div className="mb-3 grid gap-1.5">
                      <Label>{source.query.label}</Label>
                      <div className="relative">
                        <Search className="absolute left-2 top-2 size-3.5 text-faint" />
                        <textarea value={query} onChange={(e) => setQuery(e.target.value)} rows={2} className="w-full resize-none rounded-md border border-input bg-surface py-1.5 pl-7 pr-2 font-mono text-[11.5px] outline-none focus:border-ring" />
                      </div>
                    </div>
                  )}
                  <div className="mb-1.5 flex items-center justify-between text-2xs uppercase tracking-wide text-faint">
                    <span>Folders</span>
                    <button className="normal-case tracking-normal text-muted-foreground hover:text-foreground" onClick={() => setSel(sel.length === source.folders.length ? [] : source.folders.map((f) => f.id))}>
                      {sel.length === source.folders.length ? "Clear all" : "Select all"}
                    </button>
                  </div>
                  <div className="space-y-0.5">
                    {source.folders.map((f) => (
                      <div key={f.id} onClick={() => setFocus(f.id)} className={cn("flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm transition", focus === f.id ? "bg-hover" : "hover:bg-hover/50")}>
                        <span onClick={(e) => e.stopPropagation()} className="flex">
                          <Checkbox checked={sel.includes(f.id)} onCheckedChange={(v) => setSel((s) => (v ? [...s, f.id] : s.filter((x) => x !== f.id)))} />
                        </span>
                        <FolderClosed className="size-3.5 shrink-0 text-faint" />
                        <span className="truncate">{f.path}</span>
                        <span className="ml-auto font-mono text-[10px] text-faint">{f.tests.length}</span>
                      </div>
                    ))}
                  </div>
                  {!picked.length && <p className="mt-2 text-xs text-fail">Select at least one folder.</p>}
                </div>
                <div className="max-h-[380px] overflow-y-auto">
                  {source.folders.filter((f) => f.id === focus).map((f) => (
                    <div key={f.id}>
                      <div className="sticky top-0 border-b border-border bg-surface px-4 py-2 text-xs font-medium">{f.path}</div>
                      {f.tests.map((t) => (
                        <div key={t.key} className="flex items-center gap-3 border-b border-border px-4 py-2 text-sm">
                          <span className="w-20 shrink-0 truncate font-mono text-[11px] text-muted-foreground">{t.key}</span>
                          <span className="min-w-0 flex-1 truncate">{t.title}</span>
                          {isDup(t.title) && <span className="shrink-0 rounded-[3px] bg-flaky/10 px-1.5 text-[10px] text-flaky">Duplicate</span>}
                          {t.noExpected && <span className="shrink-0 rounded-[3px] bg-elevated px-1.5 text-[10px] text-muted-foreground">No expected result</span>}
                          <span className="shrink-0 font-mono text-[10px] text-faint">{t.priority}</span>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            )
          )}

          {/* 3 · Map */}
          {step === 2 && source && (
            <div className="grid gap-5 p-5 lg:grid-cols-[1fr_300px]">
              <div>
                <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-ai"><Sparkles className="size-3.5" /> Field mapping suggested by AI</div>
                <div className="overflow-hidden rounded-md border border-border">
                  {source.fields.map((f) => (
                    <div key={f.from} className="grid grid-cols-[1fr_24px_190px] items-center gap-2 border-b border-border px-3 py-2 text-sm last:border-0">
                      <span className="truncate font-mono text-xs text-muted-foreground">{f.from}</span>
                      <ArrowRight className="size-3.5 text-faint" />
                      <Select defaultValue={f.to}>
                        <SelectTrigger className="h-7 text-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {["Title", "Steps & expected results", "Priority", "Tags", "Automated", "Suite", "Requirement", "Preconditions", "— Ignore —"].map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  ))}
                </div>
                <div className="mt-3 text-2xs uppercase tracking-wide text-faint">Priority values</div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {Object.entries(source.priorityMap).map(([k, v]) => (
                    <span key={k} className="inline-flex items-center gap-1 rounded-[4px] border border-border px-1.5 py-0.5 text-xs">
                      <span className="font-mono text-muted-foreground">{k}</span><ArrowRight className="size-3 text-faint" />{v}
                    </span>
                  ))}
                </div>
              </div>
              <div className="space-y-3">
                <div className="grid gap-1.5">
                  <Label>Import into project</Label>
                  <Select value={project} onValueChange={setProject}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="grid gap-1.5">
                  <Label>Duplicates ({dups.length} found by title)</Label>
                  <Select value={dupMode} onValueChange={setDupMode}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="skip">Skip duplicates</SelectItem>
                      <SelectItem value="update">Update existing tests</SelectItem>
                      <SelectItem value="copy">Import as copies</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {[
                  { l: "Keep folder structure as suites", d: "Last folder becomes the suite", v: keepStructure, s: setKeepStructure },
                  { l: "Normalize steps with AI", d: `Split combined steps, draft ${missing.length} missing expected results`, v: aiNormalize, s: setAiNormalize, ai: true },
                  { l: "Keep in sync with source", d: "Re-import when tests change (Phase 2)", v: sync, s: setSync },
                ].map((o) => (
                  <label key={o.l} className="flex cursor-pointer items-center justify-between gap-3 rounded-md border border-border px-3 py-2">
                    <span>
                      <span className={cn("flex items-center gap-1 text-xs font-medium", o.ai && "text-ai")}>{o.ai && <Sparkles className="size-3" />}{o.l}</span>
                      <span className="block text-2xs text-faint">{o.d}</span>
                    </span>
                    <Switch checked={o.v} onCheckedChange={o.s} />
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* 4 · Review */}
          {step === 3 && source && (
            <div className="p-5">
              {done ? (
                <div className="flex flex-col items-center py-8 text-center">
                  <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-pass/10 text-pass"><CheckCircle2 className="size-6" /></div>
                  <div className="text-base font-semibold">{done.imported} test cases imported from {source.name}</div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {done.skipped > 0 && `${done.skipped} duplicate skipped · `}
                    {done.fixed > 0 && `${done.fixed} expected results drafted by AI · `}
                    Status set to <span className="text-run">In Review</span>.
                  </p>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-px overflow-hidden rounded-md border border-border bg-border sm:grid-cols-4">
                    {[
                      { l: "Selected", v: picked.length },
                      { l: "Will import", v: toImport.length, tone: "text-foreground" },
                      { l: "Duplicates", v: dups.length, tone: dups.length ? "text-flaky" : "" , s: dupMode === "skip" ? "skipped" : dupMode === "update" ? "updated" : "copied" },
                      { l: "Need AI fix", v: aiNormalize ? missing.length : 0, tone: "text-ai", s: "missing expected" },
                    ].map((k) => (
                      <div key={k.l} className="bg-surface px-4 py-3">
                        <div className="text-xs text-muted-foreground">{k.l}</div>
                        <div className={cn("tabular text-xl font-semibold", k.tone)}>{k.v}</div>
                        {k.s && <div className="text-2xs text-faint">{k.s}</div>}
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 space-y-1.5">
                    {dups.length > 0 && (
                      <div className="flex items-start gap-2 rounded-md border border-flaky/25 bg-flaky/5 px-3 py-2 text-xs">
                        <Copy className="mt-0.5 size-3.5 text-flaky" />
                        <span>{dups.map((d) => `“${d.title}”`).join(", ")} already exist{dups.length === 1 ? "s" : ""} in Veriqa.</span>
                      </div>
                    )}
                    {missing.length > 0 && (
                      <div className="flex items-start gap-2 rounded-md border border-border px-3 py-2 text-xs">
                        <AlertTriangle className="mt-0.5 size-3.5 text-muted-foreground" />
                        <span>{missing.length} test{missing.length > 1 ? "s have" : " has"} steps without expected results{aiNormalize ? " — AI will draft them for review." : "."}</span>
                      </div>
                    )}
                  </div>
                  {progress !== null && (
                    <div className="mt-5 space-y-1.5">
                      <div className="flex justify-between text-xs"><span className="flex items-center gap-1.5"><Loader2 className="size-3.5 animate-spin" /> Importing via MCP…</span><span className="tabular">{progress}%</span></div>
                      <Progress value={progress} indicatorClassName="bg-ai" />
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          {step > 0 && !done && progress === null && (
            <Button variant="ghost" className="mr-auto" onClick={() => setStep((s) => s - 1)}><ArrowLeft /> Back</Button>
          )}
          {done ? (
            <Button onClick={() => onOpenChange(false)}>Done</Button>
          ) : (
            <>
              <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
              {step < 3 ? (
                <Button
                  onClick={next}
                  disabled={connecting || (step === 1 && (sourceId === "csv" || sourceId === "custom" || !picked.length))}
                >
                  {step === 0 && sourceId !== "csv" && !connected[sourceId] ? (connecting ? <><Loader2 className="animate-spin" /> Connecting…</> : <><Plug /> Connect & continue</>) : <>Continue <ArrowRight /></>}
                </Button>
              ) : (
                <Button onClick={runImport} disabled={progress !== null || !toImport.length}>
                  Import {toImport.length} test{toImport.length === 1 ? "" : "s"}
                </Button>
              )}
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
