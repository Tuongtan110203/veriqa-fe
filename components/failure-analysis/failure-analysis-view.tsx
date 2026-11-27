"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  BadgeCheck,
  Bug,
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  FileCode2,
  GitPullRequest,
  Lightbulb,
  ListChecks,
  RefreshCw,
  ScanSearch,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  UserPlus,
  Wrench,
  Info,
} from "lucide-react";
import { PageContainer } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Checkbox, Skeleton } from "@/components/ui/controls";
import { Tooltip } from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, PageHeader, SearchInput } from "@/components/shared/primitives";
import { CodeView } from "@/components/shared/code-view";
import { ClassificationBadge, EnvBadge, ResultIcon } from "@/components/shared/status";
import { failures as seed, members, projectById } from "@/lib/mock-data";
import type { FailureAnalysis, FailureClass } from "@/lib/types";
import { cn } from "@/lib/utils";

const CLASSES: FailureClass[] = ["Product Bug", "Test Script Issue", "Environment", "Flaky / Timing", "Test Data"];

function ConfidenceBar({ value, className }: { value: number; className?: string }) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div className="flex h-1.5 w-20 gap-[2px]">
        {Array.from({ length: 10 }).map((_, i) => (
          <span key={i} className={cn("flex-1 rounded-[1px]", i < Math.round(value / 10) ? "bg-ai" : "bg-ai/15")} />
        ))}
      </div>
      <span className="tabular text-xs text-ai">{value}%</span>
    </div>
  );
}

function SectionLabel({ kind, children }: { kind: "evidence" | "ai"; children: React.ReactNode }) {
  return (
    <div className={cn("mb-2.5 flex items-center gap-1.5 text-2xs font-semibold uppercase tracking-wider", kind === "evidence" ? "text-foreground" : "text-ai")}>
      {kind === "evidence" ? <BadgeCheck className="size-3.5" /> : <Sparkles className="size-3.5" />}
      {children}
    </div>
  );
}

export function FailureAnalysisView() {
  const [list, setList] = React.useState(seed);
  const [activeId, setActiveId] = React.useState(seed[0].id);
  const [q, setQ] = React.useState("");
  const [cls, setCls] = React.useState<FailureClass | "All">("All");
  const [reanalyzing, setReanalyzing] = React.useState(false);

  const filtered = list.filter((f) => (cls === "All" || f.classification === cls) && (f.title + f.id + f.testCaseId).toLowerCase().includes(q.toLowerCase()));
  const active = list.find((f) => f.id === activeId) ?? list[0];
  const update = (patch: Partial<FailureAnalysis>) => setList((xs) => xs.map((x) => (x.id === active.id ? { ...x, ...patch } : x)));

  return (
    <PageContainer wide>
      <PageHeader
        eyebrow={<span className="inline-flex items-center gap-1.5 rounded-sm bg-ai-soft px-1.5 py-0.5 text-2xs font-medium text-ai"><Sparkles className="size-3" /> AI workspace</span>}
        title="AI Failure Analysis"
        description="Failures are clustered by root cause. Facts from logs, traces and history are kept separate from AI reasoning so you can verify before acting."
      />

      <div className="grid gap-4 lg:grid-cols-[300px_1fr] 2xl:grid-cols-[340px_1fr]">
        {/* Cluster list */}
        <aside className="h-fit overflow-hidden rounded-lg border border-border bg-surface lg:sticky lg:top-4">
          <div className="space-y-2 border-b border-border p-3">
            <SearchInput value={q} onChange={setQ} placeholder="Search failures…" />
            <div className="flex flex-wrap gap-1">
              {(["All", ...CLASSES] as const).map((c) => (
                <button key={c} onClick={() => setCls(c)} className={cn("rounded-sm px-1.5 py-0.5 text-2xs transition", cls === c ? "bg-foreground text-background" : "text-muted-foreground hover:bg-hover hover:text-foreground")}>
                  {c}
                </button>
              ))}
            </div>
          </div>
          <div className="max-h-[70vh] overflow-y-auto">
            {filtered.map((f) => (
              <button key={f.id} onClick={() => setActiveId(f.id)} className={cn("block w-full border-b border-border px-3 py-3 text-left transition last:border-0", active.id === f.id ? "bg-hover" : "hover:bg-hover/50")}>
                <div className="mb-1 flex items-center gap-2">
                  <span className="font-mono text-2xs text-faint">{f.id}</span>
                  <span className={cn("ml-auto text-2xs", f.status === "New" ? "text-ai" : f.status === "Resolved" ? "text-pass" : "text-muted-foreground")}>
                    {f.status === "New" && <span className="mr-1 inline-block size-1.5 rounded-full bg-ai" />}
                    {f.status}
                  </span>
                </div>
                <div className={cn("text-sm font-medium leading-5", f.status === "Resolved" && "text-muted-foreground")}>{f.title}</div>
                <div className="mt-1.5 flex items-center gap-2">
                  <ClassificationBadge c={f.classification} />
                  <span className="text-2xs text-muted-foreground">{f.occurrences}× · {f.lastSeen}</span>
                </div>
              </button>
            ))}
            {filtered.length === 0 && <p className="px-4 py-10 text-center text-xs text-muted-foreground">No failure clusters match.</p>}
          </div>
        </aside>

        {/* Workspace */}
        <div className="min-w-0 space-y-4">
          {/* Header card */}
          <section className="rounded-lg border border-border bg-surface p-5">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-start">
              <div className="min-w-0 flex-1">
                <div className="mb-1.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span className="font-mono">{active.id}</span>
                  <span className="text-faint">·</span>
                  <span>{projectById(active.projectId).name}</span>
                  <span className="text-faint">·</span>
                  <button className="font-mono hover:text-foreground" onClick={() => toast(active.testCaseId)}>{active.testCaseId}</button>
                </div>
                <h2 className="text-lg font-semibold tracking-tight">{active.title}</h2>
                <p className="mt-0.5 text-sm text-muted-foreground">{active.testTitle}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="secondary" size="sm">{active.status} <ChevronDown /></Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuRadioGroup value={active.status} onValueChange={(v) => { update({ status: v as FailureAnalysis["status"] }); toast.success(`Marked as ${v}`); }}>
                      {["New", "Investigating", "Resolved", "Ignored"].map((s) => <DropdownMenuRadioItem key={s} value={s}>{s}</DropdownMenuRadioItem>)}
                    </DropdownMenuRadioGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="secondary" size="sm"><UserPlus /> Assign</Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuLabel>Assign to</DropdownMenuLabel>
                    {members.map((m) => <DropdownMenuItem key={m.id} onSelect={() => toast.success(`Assigned to ${m.name}`)}><Avatar name={m.name} size={18} className="ring-0" /> {m.name}</DropdownMenuItem>)}
                  </DropdownMenuContent>
                </DropdownMenu>
                <Button size="sm" variant="secondary" onClick={() => toast.success("Jira issue VPW-2297 created", { description: "Includes evidence, stack trace and AI summary (simulated)." })}>
                  <Bug /> Create issue
                </Button>
                <Button
                  size="sm"
                  variant="ai"
                  disabled={reanalyzing}
                  onClick={() => {
                    setReanalyzing(true);
                    setTimeout(() => { setReanalyzing(false); toast.success("Analysis refreshed", { description: "No change in classification. Confidence +2%." }); update({ confidence: Math.min(99, active.confidence + 2) }); }, 1600);
                  }}
                >
                  <RefreshCw className={cn(reanalyzing && "animate-spin")} /> {reanalyzing ? "Analyzing…" : "Re-analyze"}
                </Button>
              </div>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-md border border-border bg-border sm:grid-cols-3 2xl:grid-cols-6">
              {[
                { l: "Classification", v: <ClassificationBadge c={active.classification} /> },
                { l: "AI confidence", v: <ConfidenceBar value={active.confidence} /> },
                { l: "Occurrences", v: <span className="tabular text-sm font-medium">{active.occurrences}</span> },
                { l: "Affected tests", v: <span className="tabular text-sm font-medium">{active.affectedTests}</span> },
                { l: "First seen", v: <span className="text-sm">{active.firstSeen}</span> },
                { l: "Last seen", v: <span className="text-sm">{active.lastSeen}</span> },
              ].map((x) => (
                <div key={x.l} className="bg-surface px-3 py-2.5">
                  <div className="mb-1 text-2xs text-faint">{x.l}</div>
                  {x.v}
                </div>
              ))}
            </div>
          </section>

          {/* Legend */}
          <div className="flex flex-wrap items-center gap-4 rounded-md border border-border bg-surface/60 px-3 py-2 text-xs text-muted-foreground">
            <Info className="size-3.5" />
            <span className="flex items-center gap-1.5"><span className="h-3 w-5 rounded-[3px] border border-border-strong bg-surface" /> <BadgeCheck className="size-3.5 text-foreground" /> Confirmed evidence — observed facts</span>
            <span className="flex items-center gap-1.5"><span className="ai-dashed h-3 w-5 rounded-[3px]" /> <Sparkles className="size-3.5 text-ai" /> AI hypothesis — inferred, needs verification</span>
          </div>

          {reanalyzing ? (
            <div className="grid gap-4 2xl:grid-cols-2">
              <Skeleton className="h-72 rounded-lg" />
              <Skeleton className="h-72 rounded-lg" />
            </div>
          ) : (
            <div className="grid gap-4 2xl:grid-cols-2">
              {/* Evidence */}
              <section className="rounded-lg border border-border-strong bg-surface p-4">
                <SectionLabel kind="evidence">Confirmed evidence</SectionLabel>
                <div className="mb-3 overflow-hidden rounded-md border border-fail/30">
                  <div className="flex items-center justify-between border-b border-fail/20 bg-fail/5 px-3 py-1.5">
                    <span className="text-2xs font-medium uppercase tracking-wide text-fail">Error message</span>
                    <button onClick={() => { navigator.clipboard?.writeText(active.errorMessage); toast.success("Error copied"); }} className="text-faint hover:text-foreground" aria-label="Copy error"><Copy className="size-3.5" /></button>
                  </div>
                  <pre className="whitespace-pre-wrap bg-code px-3 py-2 font-mono text-xs leading-5">{active.errorMessage}</pre>
                </div>
                <StackTrace trace={active.stackTrace} />
                <div className="mt-3 space-y-2">
                  {active.evidence.map((e) => (
                    <div key={e.label} className="flex gap-2.5 rounded-md border border-border p-3">
                      <Check className="mt-0.5 size-3.5 shrink-0 text-pass" />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-medium">{e.label}</span>
                          <span className="rounded-[3px] bg-elevated px-1.5 py-px font-mono text-[10px] text-muted-foreground">{e.source}</span>
                        </div>
                        <p className="mt-0.5 text-xs text-muted-foreground">{e.detail}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* AI reasoning */}
              <section className="ai-dashed rounded-lg p-4">
                <SectionLabel kind="ai">AI root cause analysis</SectionLabel>
                <p className="mb-4 text-sm leading-6">
                  The failure is most likely a <strong>{active.classification.toLowerCase()}</strong>. {active.hypotheses[0]?.detail}
                </p>
                <div className="space-y-2">
                  {active.hypotheses.map((h, i) => (
                    <div key={h.title} className={cn("rounded-md border bg-surface/70 p-3", i === 0 ? "border-ai-border" : "border-dashed border-ai-border/60")}>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <span className="flex size-5 items-center justify-center rounded-full bg-ai-soft font-mono text-[10px] text-ai">H{i + 1}</span>
                          <span className="text-sm font-medium">{h.title}</span>
                        </div>
                        <ConfidenceBar value={h.confidence} />
                      </div>
                      <p className="mt-1.5 pl-7 text-xs text-muted-foreground">{h.detail}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-ai-border/50 pt-3 text-xs text-muted-foreground">
                  Is this classification right?
                  <Button size="xs" variant="ghost" onClick={() => toast.success("Thanks — confirmed as " + active.classification)}><ThumbsUp /> Yes</Button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild><Button size="xs" variant="ghost"><ThumbsDown /> Reclassify</Button></DropdownMenuTrigger>
                    <DropdownMenuContent>
                      {CLASSES.filter((c) => c !== active.classification).map((c) => (
                        <DropdownMenuItem key={c} onSelect={() => { update({ classification: c }); toast.success(`Reclassified as ${c}`, { description: "AI will learn from this correction." }); }}>{c}</DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </section>
            </div>
          )}

          <div className="grid gap-4 2xl:grid-cols-[1fr_1.4fr]">
            <InvestigationSteps key={active.id} steps={active.steps} />
            <section className="rounded-lg border border-border bg-surface">
              <header className="flex items-center gap-2 border-b border-border px-4 py-3">
                <Wrench className="size-4 text-muted-foreground" />
                <h3 className="text-sm font-medium">Recommended fixes</h3>
                <span className="ml-auto inline-flex items-center gap-1 text-2xs text-ai"><Sparkles className="size-3" /> AI suggested</span>
              </header>
              <div className="divide-y divide-border">
                {active.fixes.map((f, i) => (
                  <div key={f.title} className="p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 text-sm font-medium">
                          <span className="font-mono text-xs text-faint">{i + 1}.</span> {f.title}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1 font-mono text-2xs text-muted-foreground"><FileCode2 className="size-3" />{f.target}</div>
                      </div>
                      <div className="flex gap-1">
                        {f.code && (
                          <Button size="xs" variant="ghost" onClick={() => { navigator.clipboard?.writeText(f.code!); toast.success("Patch copied"); }}><Copy /> Copy</Button>
                        )}
                        <Button size="xs" variant="secondary" onClick={() => toast.success("Draft PR #1191 opened", { description: `${f.target} (simulated)` })}><GitPullRequest /> Draft PR</Button>
                      </div>
                    </div>
                    <p className="mt-1.5 text-xs text-muted-foreground">{f.detail}</p>
                    {f.code && (
                      <div className="mt-2 overflow-hidden rounded-md border border-border">
                        <CodeView code={f.code} compact className="py-2" />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          </div>

          <section className="rounded-lg border border-border bg-surface">
            <header className="flex items-center justify-between border-b border-border px-4 py-3">
              <h3 className="text-sm font-medium">Related test executions</h3>
              <span className="text-xs text-muted-foreground">Regression boundary detected between the last pass and first failure</span>
            </header>
            <RelatedRuns f={active} />
          </section>
        </div>
      </div>
    </PageContainer>
  );
}

function StackTrace({ trace }: { trace: string }) {
  const [open, setOpen] = React.useState(false);
  const lines = trace.split("\n");
  const shown = open ? lines : lines.slice(0, 4);
  return (
    <div className="overflow-hidden rounded-md border border-border">
      <div className="flex items-center justify-between border-b border-border bg-elevated/40 px-3 py-1.5">
        <span className="text-2xs font-medium uppercase tracking-wide text-muted-foreground">Stack trace</span>
        <button onClick={() => setOpen((o) => !o)} className="flex items-center gap-1 text-2xs text-muted-foreground hover:text-foreground">
          {open ? "Collapse" : `Show all ${lines.length} lines`} <ChevronDown className={cn("size-3 transition", open && "rotate-180")} />
        </button>
      </div>
      <pre className="overflow-x-auto bg-code px-3 py-2 font-mono text-[11.5px] leading-5">
        {shown.map((l, i) => (
          <div key={i} className={cn(/500|Error/.test(l) ? "text-fail" : /at /.test(l) ? "text-muted-foreground" : "text-foreground")}>{l || " "}</div>
        ))}
      </pre>
    </div>
  );
}

function InvestigationSteps({ steps }: { steps: string[] }) {
  const [done, setDone] = React.useState<number[]>([]);
  return (
    <section className="rounded-lg border border-border bg-surface">
      <header className="flex items-center gap-2 border-b border-border px-4 py-3">
        <ListChecks className="size-4 text-muted-foreground" />
        <h3 className="text-sm font-medium">Suggested investigation steps</h3>
        <span className="tabular ml-auto text-xs text-muted-foreground">{done.length}/{steps.length}</span>
      </header>
      <div className="space-y-1 p-2">
        {steps.map((s, i) => (
          <label key={i} className="flex cursor-pointer items-start gap-3 rounded-md p-2 transition hover:bg-hover/50">
            <Checkbox className="mt-0.5" checked={done.includes(i)} onCheckedChange={(v) => setDone((d) => (v ? [...d, i] : d.filter((x) => x !== i)))} />
            <span className={cn("text-sm", done.includes(i) && "text-muted-foreground line-through")}>{s}</span>
          </label>
        ))}
      </div>
      {done.length === steps.length && steps.length > 0 && (
        <div className="m-2 mt-0 flex items-center gap-2 rounded-md bg-pass/10 px-3 py-2 text-xs text-pass">
          <Lightbulb className="size-3.5" /> Investigation complete — update the status or reclassify.
        </div>
      )}
    </section>
  );
}

function RelatedRuns({ f }: { f: FailureAnalysis }) {
  const router = useRouter();
  return (
    <div className="divide-y divide-border">
      {f.relatedRuns.map((r, i) => {
        const boundary = r.status === "Passed" && i > 0 && f.relatedRuns[i - 1].status !== "Passed";
        return (
          <React.Fragment key={r.id}>
            {boundary && (
              <div className="flex items-center gap-2 bg-ai-soft px-4 py-1.5 text-2xs text-ai">
                <ScanSearch className="size-3" /> Regression introduced between this run and the one above
              </div>
            )}
            <button onClick={() => router.push(`/executions/${r.id}`)} className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm transition hover:bg-hover/50">
              <ResultIcon result={r.status} />
              <span className="font-mono text-xs text-muted-foreground">{r.id}</span>
              <span className="flex-1">{r.status}</span>
              <EnvBadge env={r.env} />
              <span className="w-28 text-right text-xs text-faint">{r.when}</span>
              <Tooltip content="Open execution"><ExternalLink className="size-3.5 text-faint" /></Tooltip>
            </button>
          </React.Fragment>
        );
      })}
    </div>
  );
}
