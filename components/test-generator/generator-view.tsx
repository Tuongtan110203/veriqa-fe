"use client";
import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  Check,
  CheckCheck,
  ChevronDown,
  CircleCheck,
  Code2,
  Copy,
  FileText,
  Loader2,
  Pencil,
  RotateCcw,
  Save,
  Sparkles,
  Wand2,
  X,
  Layers,
  ListChecks,
  Lightbulb,
} from "lucide-react";
import { PageContainer } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Input, Kbd, Label, Textarea } from "@/components/ui/input";
import { Checkbox, Progress, Switch } from "@/components/ui/controls";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip } from "@/components/ui/tooltip";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { EmptyState, PageHeader, Th } from "@/components/shared/primitives";
import { PriorityIndicator, TypeTag } from "@/components/shared/status";
import { projects, requirements } from "@/lib/mock-data";
import { cn } from "@/lib/utils";
import { generateFor, type GenCase, type GenScenario } from "./generator-data";

const TYPES = ["Functional", "Negative", "Boundary", "Security", "API", "UI", "E2E", "Performance"];
const COVERAGE = [
  { id: "smoke", label: "Smoke", desc: "Critical paths", est: "≈5" },
  { id: "standard", label: "Standard", desc: "All criteria", est: "≈11" },
  { id: "comprehensive", label: "Deep", desc: "+ edge & devices", est: "≈14" },
];

const STAGES = ["Reading requirement & acceptance criteria", "Identifying test scenarios", "Drafting test cases & test data", "Checking coverage & duplicates"];

export function GeneratorView() {
  const params = useSearchParams();
  const router = useRouter();
  const initialReq = requirements.find((r) => r.id === params.get("req")) ?? requirements[0];
  const [projectId, setProjectId] = React.useState(initialReq.projectId);
  const [reqId, setReqId] = React.useState(initialReq.id);
  const [types, setTypes] = React.useState<string[]>(["Functional", "Negative", "Boundary", "Security"]);
  const [coverage, setCoverage] = React.useState("standard");
  const [negative, setNegative] = React.useState(true);
  const [scripts, setScripts] = React.useState(false);
  const [lang, setLang] = React.useState("en");
  const [notes, setNotes] = React.useState("");
  const [advanced, setAdvanced] = React.useState(false);

  const [phase, setPhase] = React.useState<"idle" | "running" | "done">("idle");
  const [stage, setStage] = React.useState(0);
  const [scenarios, setScenarios] = React.useState<GenScenario[]>([]);
  const [cases, setCases] = React.useState<GenCase[]>([]);
  const [visible, setVisible] = React.useState(0);
  const [selected, setSelected] = React.useState<string | null>(null);
  const [checked, setChecked] = React.useState<string[]>([]);
  const [tab, setTab] = React.useState("cases");
  const [scenarioFilter, setScenarioFilter] = React.useState<string | null>(null);

  const reqOptions = requirements.filter((r) => r.projectId === projectId && r.status === "Analyzed");
  const req = requirements.find((r) => r.id === reqId);

  React.useEffect(() => {
    if (!reqOptions.find((r) => r.id === reqId)) setReqId(reqOptions[0]?.id ?? "");
  }, [projectId]); // eslint-disable-line react-hooks/exhaustive-deps

  const generate = React.useCallback(() => {
    if (!req) {
      toast.error("Select an analyzed requirement first");
      return;
    }
    if (!types.length) {
      toast.error("Choose at least one test type");
      return;
    }
    const out = generateFor(req, { coverage, types });
    setPhase("running");
    setStage(0);
    setVisible(0);
    setSelected(null);
    setChecked([]);
    setScenarioFilter(null);
    setScenarios(out.scenarios);
    setCases(out.cases);
    let s = 0;
    const iv = setInterval(() => {
      s += 1;
      setStage(s);
      if (s >= STAGES.length) clearInterval(iv);
    }, 700);
    setTimeout(() => {
      let v = 0;
      const iv2 = setInterval(() => {
        v += 1;
        setVisible(v);
        if (v >= out.cases.length) {
          clearInterval(iv2);
          setPhase("done");
          setSelected(out.cases[0]?.id ?? null);
          toast.success(`${out.cases.length} test cases generated`, { description: `${out.scenarios.length} scenarios · ${req.id}` });
        }
      }, 140);
    }, 1500);
  }, [req, types, coverage]);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") generate();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [generate]);

  const setStatus = (ids: string[], status: GenCase["status"]) => setCases((cs) => cs.map((c) => (ids.includes(c.id) ? { ...c, status } : c)));

  const shown = cases.slice(0, visible).filter((c) => !scenarioFilter || c.scenarioId === scenarioFilter);
  const current = cases.find((c) => c.id === selected);
  const accepted = cases.filter((c) => c.status === "Accepted").length;
  const coveredAC = new Set(cases.filter((c) => c.status !== "Rejected").flatMap((c) => c.criteria));

  return (
    <PageContainer wide>
      <PageHeader
        eyebrow={<span className="inline-flex items-center gap-1.5 rounded-sm bg-ai-soft px-1.5 py-0.5 text-2xs font-medium text-ai"><Sparkles className="size-3" /> AI workspace</span>}
        title="AI Test Generator"
        description="Turn requirements into structured scenarios and review-ready test cases. You stay in control: nothing is saved until you accept it."
      />

      <div className="grid gap-4 xl:grid-cols-[280px_1fr] 2xl:grid-cols-[320px_1fr]">
        {/* Config */}
        <aside className="h-fit rounded-lg border border-border bg-surface xl:sticky xl:top-4">
          <div className="border-b border-border px-4 py-3">
            <h2 className="text-sm font-medium">Configuration</h2>
          </div>
          <div className="space-y-4 p-4">
            <div className="grid gap-1.5">
              <Label>Project</Label>
              <Select value={projectId} onValueChange={setProjectId}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {projects.map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label>Requirement</Label>
              <Select value={reqId} onValueChange={setReqId} disabled={!reqOptions.length}>
                <SelectTrigger aria-invalid={!reqOptions.length}>
                  <SelectValue placeholder="No analyzed requirements" />
                </SelectTrigger>
                <SelectContent>
                  {reqOptions.map((r) => (
                    <SelectItem key={r.id} value={r.id}>{r.id} · {r.title}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {!reqOptions.length && (
                <p className="text-xs text-muted-foreground">
                  No analyzed documents in this project.{" "}
                  <button className="text-foreground underline underline-offset-2" onClick={() => router.push("/requirements?upload=1")}>Upload one</button>
                </p>
              )}
              {req && reqOptions.length > 0 && (
                <div className="mt-1 rounded-md border border-border bg-elevated/40 p-2.5">
                  <div className="mb-1.5 flex items-center justify-between text-2xs text-faint">
                    <span>{req.acceptanceCriteria.length} acceptance criteria</span>
                    <span>{req.coverage}% covered today</span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {req.acceptanceCriteria.map((c) => (
                      <Tooltip key={c.id} content={c.text}>
                        <span className={cn("cursor-default rounded-[3px] border px-1.5 py-px font-mono text-[10px]", c.covered ? "border-border text-muted-foreground" : "border-flaky/40 text-flaky")}>
                          {c.id}
                        </span>
                      </Tooltip>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="grid gap-1.5">
              <Label>Test types</Label>
              <div className="flex flex-wrap gap-1">
                {TYPES.map((t) => {
                  const on = types.includes(t);
                  return (
                    <button
                      key={t}
                      onClick={() => setTypes((xs) => (on ? xs.filter((x) => x !== t) : [...xs, t]))}
                      className={cn("inline-flex h-6 items-center gap-1 rounded-[4px] border px-2 text-xs transition", on ? "border-foreground/50 bg-elevated text-foreground" : "border-border text-muted-foreground hover:border-border-strong hover:text-foreground")}
                    >
                      {on && <Check className="size-3" />}
                      {t}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-1.5">
              <Label>Coverage depth</Label>
              <div className="grid grid-cols-3 gap-1 rounded-md border border-border bg-elevated p-0.5">
                {COVERAGE.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setCoverage(c.id)}
                    className={cn("rounded-[4px] px-2 py-1.5 text-left transition", coverage === c.id ? "bg-surface shadow-[0_0_0_1px_var(--border)]" : "hover:bg-surface/50")}
                  >
                    <span className={cn("block text-xs font-medium", coverage === c.id ? "text-foreground" : "text-muted-foreground")}>{c.label}</span>
                    <span className="block text-[10px] text-faint">{c.desc}</span>
                  </button>
                ))}
              </div>
              <p className="text-2xs text-faint">Estimated {COVERAGE.find((c) => c.id === coverage)?.est} test cases for this requirement.</p>
            </div>

            <button onClick={() => setAdvanced((a) => !a)} className="flex w-full items-center justify-between text-xs font-medium text-muted-foreground hover:text-foreground">
              Advanced options
              <ChevronDown className={cn("size-3.5 transition", advanced && "rotate-180")} />
            </button>
            {advanced && (
              <div className="space-y-3 animate-in fade-in-0 slide-in-from-top-1">
                <label className="flex items-center justify-between text-sm">
                  Include negative paths <Switch checked={negative} onCheckedChange={setNegative} />
                </label>
                <label className="flex items-center justify-between text-sm">
                  Also draft Playwright scripts <Switch checked={scripts} onCheckedChange={setScripts} />
                </label>
                <div className="grid gap-1.5">
                  <Label>Output language</Label>
                  <Select value={lang} onValueChange={setLang}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="en">English</SelectItem>
                      <SelectItem value="vi">Tiếng Việt</SelectItem>
                      <SelectItem value="both">Bilingual (EN + VI)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-1.5">
                  <Label>Additional instructions</Label>
                  <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Use VND amounts with thousand separators; prefer data-testid selectors." className="min-h-16 text-xs" />
                </div>
              </div>
            )}

            <Button variant="ai" size="lg" className="w-full" onClick={generate} disabled={phase === "running" || !req}>
              {phase === "running" ? <Loader2 className="animate-spin" /> : <Wand2 />}
              {phase === "running" ? "Generating…" : phase === "done" ? "Regenerate" : "Generate test cases"}
              {phase !== "running" && <Kbd className="ml-1 border-white/20 bg-white/10 text-white/80">⌘↵</Kbd>}
            </Button>
          </div>
        </aside>

        {/* Workspace */}
        <section className="min-w-0 rounded-lg border border-border bg-surface">
          {phase === "idle" && (
            <div className="flex min-h-[620px] flex-col items-center justify-center p-10 text-center">
              <div className="relative mb-6">
                <div className="absolute -inset-6 rounded-full bg-ai/5 blur-2xl" />
                <div className="relative grid grid-cols-3 gap-1.5">
                  {[FileText, Layers, ListChecks].map((I, i) => (
                    <div key={i} className={cn("flex size-12 items-center justify-center rounded-lg border bg-surface", i === 1 ? "border-ai-border text-ai" : "border-border-strong text-muted-foreground")}>
                      <I className="size-5" />
                    </div>
                  ))}
                </div>
              </div>
              <h3 className="text-base font-semibold">Requirement → Scenarios → Test cases</h3>
              <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
                Choose a requirement and press <span className="text-foreground">Generate</span>. AI maps every acceptance criterion to scenarios, adds boundary and negative cases, and flags gaps.
              </p>
              <div className="mt-6 grid w-full max-w-lg gap-2 text-left sm:grid-cols-2">
                {[
                  "Boundary values are derived from thresholds in the spec",
                  "Each case links back to its acceptance criteria",
                  "Confidence score highlights cases to review closely",
                  "Accepted cases sync to Test Cases & Automation",
                ].map((t) => (
                  <div key={t} className="flex items-start gap-2 rounded-md border border-border p-2.5 text-xs text-muted-foreground">
                    <Lightbulb className="mt-px size-3.5 shrink-0 text-ai" /> {t}
                  </div>
                ))}
              </div>
            </div>
          )}

          {phase !== "idle" && (
            <>
              {/* Summary bar */}
              <div className="flex flex-col gap-3 border-b border-border p-4 lg:flex-row lg:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span className={cn("flex size-8 items-center justify-center rounded-md", phase === "running" ? "bg-ai-soft text-ai" : "bg-pass/10 text-pass")}>
                    {phase === "running" ? <Loader2 className="size-4 animate-spin" /> : <CircleCheck className="size-4" />}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-medium">
                      {phase === "running" ? STAGES[Math.min(stage, STAGES.length - 1)] + "…" : `${cases.length} test cases across ${scenarios.length} scenarios`}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {req?.id} · {req?.title} ·{" "}
                      <span className={cn(coveredAC.size === req?.acceptanceCriteria.length ? "text-pass" : "text-flaky")}>
                        covers {coveredAC.size}/{req?.acceptanceCriteria.length} criteria
                      </span>
                    </div>
                  </div>
                </div>
                {phase === "running" ? (
                  <div className="flex w-full items-center gap-3 lg:w-72">
                    <Progress value={Math.round(((stage + visible / Math.max(cases.length, 1)) / (STAGES.length + 1)) * 100)} indicatorClassName="bg-ai" />
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-muted-foreground">
                      <span className="text-foreground">{accepted}</span> accepted
                    </span>
                    <Button size="sm" variant="secondary" onClick={() => { setStatus(cases.filter((c) => c.status === "New").map((c) => c.id), "Accepted"); toast.success("All new cases accepted"); }}>
                      <CheckCheck /> Accept all
                    </Button>
                    <Button size="sm" variant="ghost" onClick={generate}>
                      <RotateCcw /> Regenerate
                    </Button>
                    <Button
                      size="sm"
                      disabled={!accepted}
                      onClick={() =>
                        toast.success(`${accepted} test cases saved to ${projects.find((p) => p.id === projectId)?.name}`, {
                          description: scripts ? "Playwright drafts queued in Automation Scripts." : "Linked to " + req?.id,
                          action: { label: "Open", onClick: () => router.push("/test-cases") },
                        })
                      }
                    >
                      <Save /> Save {accepted || ""} to Test Cases
                    </Button>
                  </div>
                )}
              </div>

              {phase === "running" && (
                <div className="grid gap-1.5 border-b border-border px-4 py-3 sm:grid-cols-4">
                  {STAGES.map((s, i) => (
                    <div key={s} className={cn("flex items-center gap-1.5 text-xs transition", i < stage ? "text-foreground" : i === stage ? "text-ai" : "text-faint")}>
                      {i < stage ? <Check className="size-3.5 text-pass" /> : i === stage ? <Loader2 className="size-3.5 animate-spin" /> : <span className="size-3.5 rounded-full border border-border-strong" />}
                      <span className="truncate">{s}</span>
                    </div>
                  ))}
                </div>
              )}

              <Tabs value={tab} onValueChange={setTab}>
                <div className="flex items-center justify-between px-4">
                  <TabsList className="border-0">
                    <TabsTrigger value="cases">Test cases <span className="text-faint">{visible}</span></TabsTrigger>
                    <TabsTrigger value="scenarios">Scenarios <span className="text-faint">{scenarios.length}</span></TabsTrigger>
                  </TabsList>
                  {scenarioFilter && (
                    <button onClick={() => setScenarioFilter(null)} className="inline-flex items-center gap-1 rounded-sm bg-elevated px-2 py-0.5 text-xs text-muted-foreground hover:text-foreground">
                      {scenarioFilter} <X className="size-3" />
                    </button>
                  )}
                </div>
                <div className="border-t border-border" />

                <TabsContent value="scenarios" className="grid gap-2 p-4 md:grid-cols-2">
                  {scenarios.map((s) => {
                    const n = cases.filter((c) => c.scenarioId === s.id).length;
                    return (
                      <button
                        key={s.id}
                        onClick={() => { setScenarioFilter(s.id); setTab("cases"); }}
                        className="group rounded-md border border-border p-3.5 text-left transition hover:border-border-strong hover:bg-hover/40"
                      >
                        <div className="mb-1.5 flex items-center gap-2">
                          <span className="font-mono text-2xs text-faint">{s.id}</span>
                          <span className={cn(
                            "rounded-[3px] px-1.5 py-px text-[10px] font-medium",
                            s.kind === "Positive" && "bg-pass/10 text-pass",
                            s.kind === "Negative" && "bg-fail/10 text-fail",
                            s.kind === "Boundary" && "bg-flaky/10 text-flaky",
                            s.kind === "Security" && "bg-ai-soft text-ai"
                          )}>{s.kind}</span>
                          <span className="ml-auto text-xs text-muted-foreground">{n} cases</span>
                        </div>
                        <div className="text-sm font-medium">{s.title}</div>
                        <p className="mt-0.5 text-xs text-muted-foreground">{s.description}</p>
                        <div className="mt-2 flex gap-1">
                          {s.criteria.map((c) => <span key={c} className="rounded-[3px] border border-border px-1 font-mono text-[10px] text-muted-foreground">{c}</span>)}
                        </div>
                      </button>
                    );
                  })}
                </TabsContent>

                <TabsContent value="cases">
                  <div className={cn("grid", current && "2xl:grid-cols-[1fr_420px]")}>
                    <div className="min-w-0 overflow-x-auto">
                      {checked.length > 0 && (
                        <div className="flex items-center gap-2 border-b border-border bg-elevated/60 px-4 py-2 text-xs">
                          <span className="font-medium">{checked.length} selected</span>
                          <Button size="xs" variant="secondary" onClick={() => { setStatus(checked, "Accepted"); setChecked([]); }}><Check /> Accept</Button>
                          <Button size="xs" variant="ghost" onClick={() => { setStatus(checked, "Rejected"); setChecked([]); }}><X /> Reject</Button>
                          <button className="ml-auto text-muted-foreground hover:text-foreground" onClick={() => setChecked([])}>Clear</button>
                        </div>
                      )}
                      <table className="w-full min-w-[760px] text-sm">
                        <thead className="border-b border-border">
                          <tr>
                            <th className="w-10 pl-4">
                              <Checkbox
                                checked={shown.length > 0 && checked.length === shown.length ? true : checked.length ? "indeterminate" : false}
                                onCheckedChange={(v) => setChecked(v ? shown.map((c) => c.id) : [])}
                                aria-label="Select all"
                              />
                            </th>
                            <Th>Test case ID</Th>
                            <Th>Test scenario</Th>
                            <Th>Priority</Th>
                            <Th>Test type</Th>
                            <Th>Status</Th>
                            <Th className="text-right">Actions</Th>
                          </tr>
                        </thead>
                        <tbody>
                          {shown.map((c) => (
                            <tr
                              key={c.id}
                              onClick={() => setSelected(c.id)}
                              className={cn(
                                "cursor-pointer border-b border-border transition-colors animate-in fade-in-0 slide-in-from-bottom-1 duration-300",
                                selected === c.id ? "bg-hover" : "hover:bg-hover/50",
                                c.status === "Rejected" && "opacity-45"
                              )}
                            >
                              <td className="pl-4" onClick={(e) => e.stopPropagation()}>
                                <Checkbox checked={checked.includes(c.id)} onCheckedChange={(v) => setChecked((xs) => (v ? [...xs, c.id] : xs.filter((x) => x !== c.id)))} aria-label={`Select ${c.id}`} />
                              </td>
                              <td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs text-muted-foreground">{c.id}</td>
                              <td className="max-w-[320px] px-3 py-2.5">
                                <div className={cn("truncate font-medium", c.status === "Rejected" && "line-through")}>{c.title}</div>
                                <div className="mt-0.5 flex items-center gap-1.5 text-2xs text-faint">
                                  {c.scenarioId} · {c.criteria.join(", ")}
                                  <span className={cn("ml-1", c.confidence < 80 ? "text-flaky" : "")}>· {c.confidence}% confidence</span>
                                </div>
                              </td>
                              <td className="whitespace-nowrap px-3 py-2.5"><PriorityIndicator priority={c.priority} /></td>
                              <td className="whitespace-nowrap px-3 py-2.5"><TypeTag type={c.type} /></td>
                              <td className="px-3 py-2.5">
                                <span className={cn(
                                  "inline-flex items-center gap-1 text-xs",
                                  c.status === "New" && "text-ai",
                                  c.status === "Accepted" && "text-pass",
                                  c.status === "Rejected" && "text-muted-foreground"
                                )}>
                                  {c.status === "New" ? <Sparkles className="size-3" /> : c.status === "Accepted" ? <Check className="size-3" /> : <X className="size-3" />}
                                  {c.status}
                                </span>
                              </td>
                              <td className="px-3 py-2.5" onClick={(e) => e.stopPropagation()}>
                                <div className="flex justify-end gap-0.5">
                                  <Tooltip content="Accept"><Button size="icon-xs" variant="ghost" className="hover:text-pass" onClick={() => setStatus([c.id], "Accepted")}><Check /></Button></Tooltip>
                                  <Tooltip content="Reject"><Button size="icon-xs" variant="ghost" className="hover:text-fail" onClick={() => setStatus([c.id], "Rejected")}><X /></Button></Tooltip>
                                  <DropdownMenu>
                                    <DropdownMenuTrigger asChild><Button size="icon-xs" variant="ghost" aria-label="More"><ChevronDown /></Button></DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                      <DropdownMenuItem onSelect={() => setSelected(c.id)}><Pencil /> Edit</DropdownMenuItem>
                                      <DropdownMenuItem onSelect={() => toast("Refining with AI…", { description: `Adding more edge data to ${c.id}` })}><Sparkles /> Refine with AI</DropdownMenuItem>
                                      <DropdownMenuItem onSelect={() => router.push("/automation")}><Code2 /> Draft Playwright script</DropdownMenuItem>
                                      <DropdownMenuItem onSelect={() => { navigator.clipboard?.writeText(c.title); toast.success("Copied"); }}><Copy /> Copy</DropdownMenuItem>
                                    </DropdownMenuContent>
                                  </DropdownMenu>
                                </div>
                              </td>
                            </tr>
                          ))}
                          {phase === "running" && visible < cases.length && (
                            <tr>
                              <td colSpan={7} className="px-4 py-3">
                                <div className="flex items-center gap-2 text-xs text-ai">
                                  <span className="flex gap-0.5">{[0, 1, 2].map((i) => <span key={i} className="size-1 animate-pulse-dot rounded-full bg-ai" style={{ animationDelay: `${i * 0.15}s` }} />)}</span>
                                  Writing test cases…
                                </div>
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                      {phase === "done" && shown.length === 0 && <EmptyState icon={<ListChecks />} title="No cases in this scenario" />}
                    </div>

                    {current && <CasePreview key={current.id} c={current} onChange={(nc) => setCases((cs) => cs.map((x) => (x.id === nc.id ? nc : x)))} onClose={() => setSelected(null)} />}
                  </div>
                </TabsContent>
              </Tabs>
            </>
          )}
        </section>
      </div>
    </PageContainer>
  );
}

function CasePreview({ c, onChange, onClose }: { c: GenCase; onChange: (c: GenCase) => void; onClose: () => void }) {
  const [edit, setEdit] = React.useState(false);
  const [title, setTitle] = React.useState(c.title);
  const [titleErr, setTitleErr] = React.useState("");
  return (
    <aside className="border-t border-border bg-elevated/20 2xl:border-l 2xl:border-t-0">
      <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs text-muted-foreground">{c.id}</span>
          <span className="rounded-[3px] bg-ai-soft px-1.5 py-px text-[10px] font-medium text-ai">AI draft · {c.confidence}%</span>
        </div>
        <div className="flex gap-0.5">
          <Tooltip content={edit ? "Done" : "Edit"}>
            <Button
              size="icon-xs"
              variant="ghost"
              onClick={() => {
                if (edit) {
                  if (title.trim().length < 5) {
                    setTitleErr("Title must be at least 5 characters.");
                    return;
                  }
                  onChange({ ...c, title: title.trim() });
                  toast.success("Test case updated");
                }
                setTitleErr("");
                setEdit((e) => !e);
              }}
            >
              {edit ? <Check /> : <Pencil />}
            </Button>
          </Tooltip>
          <Button size="icon-xs" variant="ghost" onClick={onClose} aria-label="Close preview"><X /></Button>
        </div>
      </div>
      <div className="space-y-4 p-4">
        {edit ? (
          <div className="grid gap-1">
            <Input value={title} onChange={(e) => setTitle(e.target.value)} aria-invalid={!!titleErr} autoFocus />
            {titleErr && <p className="text-xs text-fail">{titleErr}</p>}
          </div>
        ) : (
          <h3 className="text-[15px] font-semibold leading-6">{c.title}</h3>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <PriorityIndicator priority={c.priority} />
          <TypeTag type={c.type} />
          {c.criteria.map((a) => <span key={a} className="rounded-[3px] border border-border px-1 font-mono text-[10px] text-muted-foreground">{a}</span>)}
        </div>
        <div>
          <div className="mb-1 text-2xs font-medium uppercase tracking-wide text-faint">Preconditions</div>
          <p className="text-sm text-muted-foreground">{c.preconditions}</p>
        </div>
        {c.testData && (
          <div>
            <div className="mb-1 text-2xs font-medium uppercase tracking-wide text-faint">Test data</div>
            <code className="rounded-[3px] bg-elevated px-1.5 py-0.5 font-mono text-xs">{c.testData}</code>
          </div>
        )}
        <div>
          <div className="mb-2 text-2xs font-medium uppercase tracking-wide text-faint">Steps</div>
          <ol className="space-y-2">
            {c.steps.map((s, i) => (
              <li key={i} className="grid grid-cols-[20px_1fr] gap-2 rounded-md border border-border bg-surface p-2.5">
                <span className="flex size-5 items-center justify-center rounded-full bg-elevated font-mono text-[10px] text-muted-foreground">{i + 1}</span>
                <div className="space-y-1">
                  <div className="text-sm">{s.action}</div>
                  {s.data && <div className="font-mono text-2xs text-muted-foreground">Data: {s.data}</div>}
                  <div className="flex gap-1.5 text-xs text-muted-foreground">
                    <span className="text-pass">→</span> {s.expected}
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <div className="flex gap-2 pt-1">
          <Button size="sm" className="flex-1" onClick={() => onChange({ ...c, status: "Accepted" })} disabled={c.status === "Accepted"}>
            <Check /> {c.status === "Accepted" ? "Accepted" : "Accept"}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => onChange({ ...c, status: "Rejected" })}>
            <X /> Reject
          </Button>
        </div>
      </div>
    </aside>
  );
}
