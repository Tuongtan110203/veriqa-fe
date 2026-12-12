"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  Download,
  GitBranch,
  GitCommit,
  Globe,
  Link2,
  Maximize2,
  RotateCcw,
  ScanSearch,
  Sparkles,
  Timer,
  FileBarChart,
  Terminal,
  Image as ImageIcon,
  ListTree,
  GanttChart,
} from "lucide-react";
import { PageContainer } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip } from "@/components/ui/tooltip";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { EmptyState, Panel, ResultMeter, SearchInput } from "@/components/shared/primitives";
import { ChartFrame } from "@/components/shared/chart";
import { CodeView } from "@/components/shared/code-view";
import { EnvBadge, ResultBadge, ResultIcon, RunStatusBadge } from "@/components/shared/status";
import { failures, members, projectById, resultsFor } from "@/lib/mock-data";
import type { Execution, TestResult } from "@/lib/types";
import { cn, formatDuration } from "@/lib/utils";
import { MockScreenshot } from "./mock-screenshot";
import { Avatar } from "@/components/shared/primitives";
import { Calendar, User, Webhook } from "lucide-react";

/* Design reference for automated (Playwright) runs — phase 3b. Still on mock data. */
const triggerIcon = { Manual: User, CI: GitBranch, Schedule: Calendar, API: Webhook } as const;

function TriggeredBy({ e }: { e: Execution }) {
  const isPerson = members.some((m) => m.name === e.triggeredBy);
  const I = triggerIcon[e.trigger];
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
      {isPerson ? <Avatar name={e.triggeredBy} size={18} /> : <span className="flex size-[18px] items-center justify-center rounded-full bg-elevated"><I className="size-3" /></span>}
      <span className="truncate">{e.triggeredBy}</span>
    </span>
  );
}

const LOGS = [
  { t: "09:42:01.114", l: "info", m: "Runner ubuntu-22.04 · Node 22.11 · Playwright 1.57.0" },
  { t: "09:42:03.502", l: "info", m: "Installing browsers (cache hit: chromium-1194)" },
  { t: "09:42:08.120", l: "info", m: "Global setup: seeding 3 synthetic users on Production (read-only scope)" },
  { t: "09:42:09.876", l: "info", m: "Running 50 tests using 4 workers" },
  { t: "09:42:14.331", l: "pass", m: "✓ [chromium] › auth/login.spec.ts:10 › falls back to PIN when biometrics unavailable (4.1s)" },
  { t: "09:42:16.019", l: "pass", m: "✓ [chromium] › payments/qr-payment.spec.ts:14 › pays merchant with valid VietQR code (5.7s)" },
  { t: "09:42:19.448", l: "warn", m: "⚠ [chromium] › payments/receipt.spec.ts:22 › e-receipt within 3s — retry #1 (3.4s > 3.0s)" },
  { t: "09:42:27.902", l: "error", m: "✘ [chromium] › payments/qr-payment.spec.ts:30 › requires OTP for high-value payment (10.3s)" },
  { t: "09:42:27.903", l: "error", m: "    TimeoutError: locator.waitFor: Timeout 10000ms exceeded — getByTestId('otp-input')" },
  { t: "09:42:27.905", l: "debug", m: "    ↳ network: POST /api/v2/risk/step-up → 500 {\"code\":\"RISK_RULE_NOT_FOUND\"}" },
  { t: "09:42:41.220", l: "error", m: "✘ [chromium] › payments/qr-payment.spec.ts:30 › requires OTP for high-value payment (retry #1)" },
  { t: "09:43:02.417", l: "pass", m: "✓ [chromium] › transfers/p2p.spec.ts:8 › P2P transfer to saved contact (6.2s)" },
  { t: "09:45:12.880", l: "info", m: "Attachments uploaded: 3 traces, 3 videos, 6 screenshots (14.2 MB)" },
  { t: "09:45:35.001", l: "info", m: "46 passed · 3 failed · 1 flaky · 3m 34s" },
];

function SummaryTile({ label, value, tone, sub }: { label: string; value: React.ReactNode; tone?: string; sub?: string }) {
  return (
    <div className="bg-surface px-4 py-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className={cn("tabular mt-1 text-xl font-semibold", tone)}>{value}</div>
      {sub && <div className="text-2xs text-faint">{sub}</div>}
    </div>
  );
}

export function ExecutionDetail({ exec }: { exec: Execution }) {
  const router = useRouter();
  const results = React.useMemo(() => resultsFor(exec), [exec]);
  const [expanded, setExpanded] = React.useState<string | null>(results.find((r) => r.status === "Failed")?.id ?? null);
  const [resultFilter, setResultFilter] = React.useState<"All" | TestResult>("All");
  const [logLevel, setLogLevel] = React.useState("all");
  const [logQ, setLogQ] = React.useState("");
  const [shot, setShot] = React.useState<null | { v: "spinner" | "receipt" | "error" | "checkout"; title: string }>(null);
  const total = exec.passed + exec.failed + exec.skipped + exec.flaky;
  const failure = failures.find((f) => f.executionId === exec.id) ?? failures[0];

  const shownResults = results.filter((r) => resultFilter === "All" || r.status === resultFilter);
  const logs = LOGS.filter((l) => (logLevel === "all" || l.l === logLevel) && l.m.toLowerCase().includes(logQ.toLowerCase()));

  const shots = [
    { v: "spinner" as const, title: "requires OTP for high-value payment · failure", status: "Failed" as TestResult },
    { v: "error" as const, title: "requires OTP · retry #1 · failure", status: "Failed" as TestResult },
    { v: "receipt" as const, title: "pays merchant with valid VietQR · final", status: "Passed" as TestResult },
    { v: "checkout" as const, title: "stacks platform and shop vouchers · final", status: "Passed" as TestResult },
  ];

  return (
    <PageContainer wide>
      <Link href="/executions" className="mb-3 inline-flex items-center gap-1 text-xs text-muted-foreground transition hover:text-foreground">
        <ArrowLeft className="size-3.5" /> All executions
      </Link>

      <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[22px] font-semibold tracking-tight">{exec.name}</h1>
            <RunStatusBadge status={exec.status} />
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
            <span className="font-mono">{exec.id}</span>
            <span className="inline-flex items-center gap-1.5"><span className="size-1.5 rounded-full" style={{ background: projectById(exec.projectId).color }} />{projectById(exec.projectId).name}</span>
            <EnvBadge env={exec.environment} />
            <span className="inline-flex items-center gap-1 font-mono"><GitBranch className="size-3" /> {exec.branch}</span>
            <span className="inline-flex items-center gap-1 font-mono"><GitCommit className="size-3" /> {exec.commit}</span>
            <span className="inline-flex items-center gap-1"><Globe className="size-3" /> {exec.browsers.join(", ")}</span>
            <TriggeredBy e={exec} />
            <span>{exec.startedAt}</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {exec.failed > 0 && (
            <Button variant="ai" onClick={() => router.push("/failure-analysis")}>
              <ScanSearch /> AI failure analysis
            </Button>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="secondary"><RotateCcw /> Re-run <ChevronDown /></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem disabled={!exec.failed} onSelect={() => toast.success(`Re-running ${exec.failed} failed tests`, { description: "RUN-2482 queued" })}>Re-run failed only ({exec.failed})</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => toast.success(`Re-running all ${total} tests`, { description: "RUN-2482 queued" })}>Re-run all ({total})</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => toast.success("Re-running with trace: on", { description: "Full traces will be collected" })}>Re-run with full tracing</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Tooltip content="Copy share link">
            <Button variant="secondary" size="icon" aria-label="Copy share link" onClick={() => { navigator.clipboard?.writeText(`https://app.veriqa.ai/r/${exec.id}`); toast.success("Share link copied"); }}><Link2 /></Button>
          </Tooltip>
          <Tooltip content="Download artifacts (traces, videos)">
            <Button variant="secondary" size="icon" aria-label="Download artifacts" onClick={() => toast("Preparing artifacts.zip", { description: "14.2 MB · traces, videos, screenshots (simulated)" })}><Download /></Button>
          </Tooltip>
        </div>
      </div>

      <div className="mb-4 grid grid-cols-3 gap-px overflow-hidden rounded-lg border border-border bg-border md:grid-cols-6">
        <SummaryTile label="Total tests" value={total} />
        <SummaryTile label="Passed" value={exec.passed} tone="text-pass" sub={`${total ? ((exec.passed / total) * 100).toFixed(1) : 0}%`} />
        <SummaryTile label="Failed" value={exec.failed} tone={exec.failed ? "text-fail" : undefined} />
        <SummaryTile label="Flaky" value={exec.flaky} tone={exec.flaky ? "text-flaky" : undefined} sub="passed on retry" />
        <SummaryTile label="Skipped" value={exec.skipped} />
        <SummaryTile label="Duration" value={exec.duration ? formatDuration(exec.duration) : "—"} sub="4 workers" />
      </div>
      <ResultMeter passed={exec.passed} failed={exec.failed} skipped={exec.skipped} flaky={exec.flaky} className="mb-6 h-2" />

      <Tabs defaultValue="results">
        <TabsList className="mb-4">
          <TabsTrigger value="results"><ListTree /> Test results</TabsTrigger>
          <TabsTrigger value="timeline"><GanttChart /> Timeline</TabsTrigger>
          <TabsTrigger value="logs"><Terminal /> Logs</TabsTrigger>
          <TabsTrigger value="screenshots"><ImageIcon /> Screenshots</TabsTrigger>
          <TabsTrigger value="allure"><FileBarChart /> Allure report</TabsTrigger>
        </TabsList>

        {/* Results */}
        <TabsContent value="results">
          <div className="rounded-xl border border-border bg-surface">
            <div className="flex flex-wrap items-center gap-1 border-b border-border p-2">
              {(["All", "Failed", "Flaky", "Passed", "Skipped"] as const).map((s) => (
                <button key={s} onClick={() => setResultFilter(s)} className={cn("inline-flex items-center gap-1.5 rounded-sm px-2 py-1 text-xs transition", resultFilter === s ? "bg-hover text-foreground" : "text-muted-foreground hover:text-foreground")}>
                  {s !== "All" && <ResultIcon result={s} className="size-3" />}
                  {s} <span className="text-faint">{s === "All" ? results.length : results.filter((r) => r.status === s).length}</span>
                </button>
              ))}
            </div>
            {shownResults.length === 0 && <EmptyState icon={<ListTree />} title={`No ${resultFilter.toLowerCase()} tests`} description="Nothing to show for this filter in the sampled results." />}
            {shownResults.map((r) => {
              const open = expanded === r.id;
              const canExpand = r.status === "Failed" || r.status === "Flaky";
              return (
                <div key={r.id} className="border-b border-border last:border-0">
                  <button
                    onClick={() => canExpand && setExpanded(open ? null : r.id)}
                    className={cn("flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm transition", canExpand ? "hover:bg-hover" : "cursor-default", open && "bg-hover/40")}
                  >
                    {canExpand ? (open ? <ChevronDown className="size-3.5 text-faint" /> : <ChevronRight className="size-3.5 text-faint" />) : <span className="w-3.5" />}
                    <ResultIcon result={r.status} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{r.title}</span>
                      <span className="block truncate font-mono text-2xs text-faint">{r.file} · {r.caseId}</span>
                    </span>
                    <span className="hidden text-xs text-muted-foreground sm:inline">{r.browser}</span>
                    {r.retries > 0 && <span className="rounded-md bg-flaky/10 px-1.5 text-2xs text-flaky">{r.retries} {r.retries === 1 ? "retry" : "retries"}</span>}
                    <span className="tabular w-14 text-right font-mono text-xs text-muted-foreground">{r.duration}.{(r.duration * 7) % 10}s</span>
                  </button>
                  {open && (
                    <div className="grid gap-4 border-t border-border bg-elevated/20 p-4 lg:grid-cols-[1fr_200px] animate-in fade-in-0">
                      <div className="min-w-0 space-y-3">
                        {r.error ? (
                          <div className="rounded-md border border-fail/30 bg-fail/5 p-3">
                            <div className="mb-1 text-2xs font-medium text-fail">Error</div>
                            <pre className="whitespace-pre-wrap font-mono text-xs leading-5 text-foreground">{r.error}</pre>
                          </div>
                        ) : (
                          <div className="rounded-md border border-flaky/30 bg-flaky/5 p-3 text-xs">
                            Passed on retry #1. First attempt exceeded 3.0s receipt budget (3.4s) in WebKit.
                          </div>
                        )}
                        <div className="overflow-hidden rounded-md border border-border">
                          <div className="border-b border-border bg-surface px-3 py-1.5 font-mono text-2xs text-muted-foreground">{r.file}:30</div>
                          <CodeView
                            compact
                            startLine={28}
                            highlightLines={[31]}
                            code={`  test('requires OTP for high-value payment', async ({ page }) => {\n    const qr = new QrPaymentPage(page);\n    await qr.openWith(merchants.electronics.qrHighValue);\n    await qr.confirmWithPin('246810');\n    const otp = page.getByTestId('otp-input');\n    await expect(otp).toBeVisible();`}
                            className="py-2"
                          />
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Button size="sm" variant="ai" onClick={() => router.push("/failure-analysis")}><Sparkles /> Analyze with AI</Button>
                          <Button size="sm" variant="secondary" onClick={() => toast("Opening trace viewer", { description: "trace.zip · 2.1 MB (simulated)" })}><Timer /> Open trace</Button>
                          <Button size="sm" variant="ghost" onClick={() => router.push(`/test-cases?open=${r.caseId}`)}>View test case</Button>
                        </div>
                      </div>
                      <button onClick={() => setShot({ v: "spinner", title: r.title })} className="group relative" aria-label={`View screenshot: ${r.title}`}>
                        <MockScreenshot variant="spinner" />
                        <span className="absolute inset-0 flex items-center justify-center rounded-md bg-black/0 text-white opacity-0 transition group-hover:bg-black/40 group-hover:opacity-100">
                          <Maximize2 className="size-5" />
                        </span>
                        <span className="mt-1 block text-center text-2xs text-faint">screenshot-on-failure.png</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
            <div className="border-t border-border px-3 py-2 text-xs text-faint">
              Showing {results.length} of {total} tests (sampled for prototype).
            </div>
          </div>
        </TabsContent>

        {/* Timeline */}
        <TabsContent value="timeline">
          <Panel title="Execution timeline" description="Stages and worker utilisation" bodyClassName="p-4">
            <div className="space-y-5">
              <div>
                <div className="mb-2 flex justify-between font-mono text-2xs text-faint">
                  {["0s", "30s", "60s", "90s", "120s", "150s", "180s", "214s"].map((t) => <span key={t}>{t}</span>)}
                </div>
                {[
                  { label: "Queue & provision", start: 0, w: 4, c: "bg-skip/60" },
                  { label: "Install browsers", start: 4, w: 6, c: "bg-skip/60" },
                  { label: "Global setup", start: 10, w: 4, c: "bg-[var(--chart-7)]" },
                  { label: "Worker 1", start: 14, w: 74, c: "bg-pass/70", fails: [42] },
                  { label: "Worker 2", start: 14, w: 70, c: "bg-pass/70", fails: [] },
                  { label: "Worker 3", start: 14, w: 80, c: "bg-pass/70", fails: [55, 61] },
                  { label: "Worker 4", start: 14, w: 66, c: "bg-pass/70", flaky: [28] },
                  { label: "Upload artifacts", start: 94, w: 4, c: "bg-[var(--chart-1)]" },
                  { label: "Report", start: 98, w: 2, c: "bg-[var(--chart-1)]" },
                ].map((s) => (
                  <div key={s.label} className="grid grid-cols-[130px_1fr] items-center gap-3 py-1">
                    <span className="truncate text-xs text-muted-foreground">{s.label}</span>
                    <div className="relative h-5 rounded-md bg-elevated/50">
                      <Tooltip content={`${s.label} · ${Math.round((s.w / 100) * 214)}s`}>
                        <div className={cn("absolute inset-y-0 rounded-md transition hover:brightness-110", s.c)} style={{ left: `${s.start}%`, width: `${s.w}%` }} />
                      </Tooltip>
                      {s.fails?.map((f) => <span key={f} className="absolute inset-y-0 w-[3px] bg-fail" style={{ left: `${f}%` }} />)}
                      {s.flaky?.map((f) => <span key={f} className="absolute inset-y-0 w-[3px] bg-flaky" style={{ left: `${f}%` }} />)}
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-4 border-t border-border pt-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5"><span className="h-2 w-3 rounded-[2px] bg-pass/70" /> Tests running</span>
                <span className="flex items-center gap-1.5"><span className="h-2 w-[3px] bg-fail" /> Failure</span>
                <span className="flex items-center gap-1.5"><span className="h-2 w-[3px] bg-flaky" /> Retry</span>
                <span className="flex items-center gap-1.5"><span className="h-2 w-3 rounded-[2px] bg-skip/60" /> Infrastructure</span>
                <span className="ml-auto">Worker utilisation <span className="tabular text-foreground">87%</span></span>
              </div>
            </div>
          </Panel>
        </TabsContent>

        {/* Logs */}
        <TabsContent value="logs">
          <div className="overflow-hidden rounded-lg border border-border">
            <div className="flex flex-wrap items-center gap-2 border-b border-border bg-surface p-2">
              <SearchInput value={logQ} onChange={setLogQ} placeholder="Filter logs…" className="w-64" />
              <div className="flex gap-0.5">
                {["all", "info", "pass", "warn", "error", "debug"].map((l) => (
                  <button key={l} onClick={() => setLogLevel(l)} className={cn("rounded-sm px-2 py-1 font-mono text-2xs uppercase transition", logLevel === l ? "bg-hover text-foreground" : "text-faint hover:text-foreground")}>{l}</button>
                ))}
              </div>
              <Button size="xs" variant="ghost" className="ml-auto" onClick={() => { navigator.clipboard?.writeText(LOGS.map((l) => `${l.t} ${l.m}`).join("\n")); toast.success("Logs copied"); }}>Copy</Button>
            </div>
            <div className="max-h-[460px] overflow-auto bg-code p-3 font-mono text-[12px] leading-[20px]">
              {logs.map((l, i) => (
                <div key={i} className="flex gap-3 rounded-sm px-1 hover:bg-hover/40">
                  <span className="shrink-0 text-faint">{l.t}</span>
                  <span className={cn("whitespace-pre-wrap", l.l === "error" && "text-fail", l.l === "warn" && "text-flaky", l.l === "pass" && "text-pass", l.l === "debug" && "text-faint", l.l === "info" && "text-muted-foreground")}>{l.m}</span>
                </div>
              ))}
              {logs.length === 0 && <div className="py-8 text-center text-faint">No log lines match.</div>}
            </div>
          </div>
        </TabsContent>

        {/* Screenshots */}
        <TabsContent value="screenshots">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {shots.map((s, i) => (
              <button key={i} onClick={() => setShot(s)} className="group text-left">
                <div className="relative">
                  <MockScreenshot variant={s.v} className="transition group-hover:border-foreground/40" />
                  <span className="absolute left-1.5 top-[8%]"><ResultBadge result={s.status} /></span>
                </div>
                <div className="mt-1.5 line-clamp-2 text-xs text-muted-foreground group-hover:text-foreground">{s.title}</div>
              </button>
            ))}
          </div>
        </TabsContent>

        {/* Allure */}
        <TabsContent value="allure">
          <AllurePreview exec={exec} />
        </TabsContent>
      </Tabs>

      {exec.failed > 0 && (
        <div className="ai-dashed mt-6 flex flex-col gap-3 rounded-lg p-4 sm:flex-row sm:items-center">
          <Sparkles className="size-5 shrink-0 text-ai" />
          <div className="flex-1">
            <div className="text-sm font-medium">AI grouped {exec.failed} failures into 1 likely root cause</div>
            <div className="text-xs text-muted-foreground">{failure.title} · {failure.classification} · {failure.confidence}% confidence (hypothesis — review evidence)</div>
          </div>
          <Button size="sm" variant="ai" onClick={() => router.push("/failure-analysis")}>Open analysis</Button>
        </div>
      )}

      <Dialog open={!!shot} onOpenChange={(v) => !v && setShot(null)}>
        <DialogContent className="max-w-sm p-4">
          <DialogTitle className="mb-3 pr-8 text-sm">{shot?.title}</DialogTitle>
          {shot && <MockScreenshot variant={shot.v} />}
          <div className="mt-3 flex justify-between text-xs text-muted-foreground">
            <span className="font-mono">1170 × 2532 · 284 KB</span>
            <button className="hover:text-foreground" onClick={() => toast("Screenshot download simulated")}>Download</button>
          </div>
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}

function AllurePreview({ exec }: { exec: Execution }) {
  const data = [
    { name: "Passed", value: exec.passed, color: "var(--chart-pass)" },
    { name: "Failed", value: exec.failed, color: "var(--chart-fail)" },
    { name: "Broken", value: exec.flaky, color: "var(--flaky)" },
    { name: "Skipped", value: exec.skipped, color: "var(--skip)" },
  ].filter((d) => d.value > 0);
  const total = data.reduce((a, d) => a + d.value, 0);
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-surface">
      <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
        <div className="flex items-center gap-2 text-sm">
          <FileBarChart className="size-4 text-muted-foreground" />
          <span className="font-medium">Allure Report</span>
          <span className="text-xs text-faint">allure-results · {exec.id}</span>
        </div>
        <Button size="xs" variant="secondary" onClick={() => toast("Full Allure report would open in a new tab")}>Open full report</Button>
      </div>
      <div className="grid gap-px bg-border md:grid-cols-3">
        <div className="bg-surface p-4">
          <div className="mb-2 text-2xs font-medium text-faint">Overview</div>
          <div className="flex items-center gap-4">
            <div className="relative size-28">
              <ChartFrame height={112}>
                <ResponsiveContainer>
                  <PieChart>
                    <Pie isAnimationActive={false} data={data} dataKey="value" innerRadius={38} outerRadius={54} stroke="var(--surface)" strokeWidth={2} startAngle={90} endAngle={-270}>
                      {data.map((d) => <Cell key={d.name} fill={d.color} />)}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
              </ChartFrame>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="tabular text-lg font-semibold">{total ? Math.round((exec.passed / total) * 100) : 0}%</span>
              </div>
            </div>
            <div className="space-y-1 text-xs">
              {data.map((d) => (
                <div key={d.name} className="flex items-center gap-2">
                  <span className="size-2 rounded-[2px]" style={{ background: d.color }} />
                  <span className="w-14 text-muted-foreground">{d.name}</span>
                  <span className="tabular">{d.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="bg-surface p-4">
          <div className="mb-2 text-2xs font-medium text-faint">Suites</div>
          <div className="space-y-2">
            {[
              { s: "payments", p: 18, f: exec.failed },
              { s: "auth", p: 11, f: 0 },
              { s: "transfers", p: 9, f: 0 },
              { s: "history", p: 8, f: 0 },
            ].map((x) => (
              <div key={x.s}>
                <div className="mb-1 flex justify-between text-xs"><span className="font-mono">{x.s}</span><span className="tabular text-muted-foreground">{x.p + x.f}</span></div>
                <ResultMeter passed={x.p} failed={x.f} skipped={0} />
              </div>
            ))}
          </div>
        </div>
        <div className="bg-surface p-4">
          <div className="mb-2 text-2xs font-medium text-faint">Categories</div>
          <div className="space-y-1.5 text-sm">
            {[
              { c: "Product defects", n: exec.failed, cls: "text-fail" },
              { c: "Test defects", n: 0, cls: "text-muted-foreground" },
              { c: "Flaky (passed on retry)", n: exec.flaky, cls: "text-flaky" },
              { c: "Ignored", n: exec.skipped, cls: "text-muted-foreground" },
            ].map((x) => (
              <div key={x.c} className="flex items-center justify-between rounded-md border border-border px-2.5 py-1.5">
                <span>{x.c}</span>
                <span className={cn("tabular font-medium", x.cls)}>{x.n}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 text-2xs text-faint">Severity</div>
          <div className="mt-1.5 flex h-2 gap-[2px] overflow-hidden rounded-full">
            <span className="bg-fail" style={{ width: "20%" }} />
            <span className="bg-[#ec835a]" style={{ width: "35%" }} />
            <span className="bg-flaky" style={{ width: "30%" }} />
            <span className="bg-skip" style={{ width: "15%" }} />
          </div>
          <div className="mt-1 flex justify-between text-2xs text-faint"><span>blocker</span><span>critical</span><span>normal</span><span>minor</span></div>
        </div>
      </div>
    </div>
  );
}
