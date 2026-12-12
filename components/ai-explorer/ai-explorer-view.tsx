"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Accessibility,
  Bot,
  Bug,
  CheckCircle2,
  Compass,
  FileText,
  Gauge,
  Globe,
  ListChecks,
  MousePointer2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Square,
  Terminal,
  X,
} from "lucide-react";
import { PageContainer } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Progress, Switch } from "@/components/ui/controls";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState, PageHeader } from "@/components/shared/primitives";
import { ResizableSplit } from "@/components/shared/resizable-split";
import { MockPage, ScaledFrame } from "@/components/visual-regression/mock-page";
import type { Scenario } from "@/components/visual-regression/visual-data";
import { cn } from "@/lib/utils";

type Severity = "Critical" | "High" | "Medium" | "Low";
type FindingKind = "Bug" | "Accessibility" | "Console error" | "UX" | "Performance";
type Finding = { id: string; severity: Severity; kind: FindingKind; title: string; page: string; evidence: string; ai: string };
type Step = { page: Scenario; url: string; action: string; x: number; y: number; finding?: Finding };

const STEPS: Step[] = [
  { page: "login", url: "/login", action: "Open /login and read page structure (4 inputs, 2 buttons)", x: 70, y: 40 },
  { page: "login", url: "/login", action: "Type test account +84 90 *** 1234 into “Phone number”", x: 76, y: 40 },
  { page: "login", url: "/login", action: "Enter PIN with keyboard only (Tab ×3, digits)", x: 76, y: 50 },
  { page: "login", url: "/login", action: "Press Continue", x: 76, y: 61,
    finding: { id: "F-1", severity: "High", kind: "Accessibility", title: "“Continue” button has no visible focus ring", page: "/login", evidence: "Focused via Tab: outline: none, no box-shadow change (WCAG 2.4.7)", ai: "Likely a global `button:focus { outline: none }` reset. Add a :focus-visible style." } },
  { page: "history", url: "/history", action: "Navigate to Transaction history", x: 20, y: 6 },
  { page: "history", url: "/history", action: "Scroll list to the end (8 rows rendered)", x: 50, y: 80,
    finding: { id: "F-2", severity: "Low", kind: "Performance", title: "History loads 2.8 MB JSON without pagination", page: "/history", evidence: "GET /api/v2/transactions → 2.8 MB, 1,240 items, 1.9 s", ai: "Paginate or virtualize; only 8 rows are visible on first paint." } },
  { page: "history", url: "/history", action: "Open row “Shopee order” → back", x: 45, y: 58 },
  { page: "checkout", url: "/checkout", action: "Open checkout from cart", x: 30, y: 30 },
  { page: "checkout", url: "/checkout", action: "Apply voucher SALE11", x: 80, y: 42,
    finding: { id: "F-3", severity: "Medium", kind: "Console error", title: "TypeError on voucher apply", page: "/checkout", evidence: "TypeError: Cannot read properties of undefined (reading 'merchantLogo') at VoucherBanner.tsx:42", ai: "Banner renders before the merchant object loads. Guard the optional field." } },
  { page: "checkout", url: "/checkout", action: "Edge input: type −50 000 ₫ into the amount field and continue", x: 80, y: 50,
    finding: { id: "F-4", severity: "Critical", kind: "Bug", title: "Negative amount accepted and sent to payment API", page: "/checkout", evidence: "POST /payments/qr/confirm {amount: -50000} → 200 OK; OTP sheet shown", ai: "Server-side validation missing for amount ≤ 0. Possible money-movement bug — escalate." } },
  { page: "checkout", url: "/checkout", action: "Switch locale to Tiếng Việt and re-check copy", x: 70, y: 84,
    finding: { id: "F-5", severity: "Medium", kind: "UX", title: "“Price updated” timestamp not translated in VI locale", page: "/checkout", evidence: "Text node stays “Price updated 09:58:47” with lang=vi", ai: "Missing key payments.priceUpdated in vi/payments.json." } },
  { page: "checkout", url: "/checkout", action: "Click “Pay now” (stopped: guardrail blocks real payment submission)", x: 80, y: 64 },
  { page: "login", url: "/login", action: "Sign out and verify session cleared", x: 40, y: 50 },
  { page: "history", url: "/history", action: "Deep-link /history while signed out → redirected to /login ✓", x: 50, y: 30 },
];

const sevStyle: Record<Severity, string> = {
  Critical: "border-fail/40 bg-fail/15 text-fail",
  High: "border-fail/30 bg-fail/10 text-fail",
  Medium: "border-flaky/30 bg-flaky/10 text-flaky",
  Low: "border-border-strong bg-elevated text-muted-foreground",
};
const kindIcon: Record<FindingKind, typeof Bug> = { Bug, Accessibility, "Console error": Terminal, UX: Compass, Performance: Gauge };

const PAST = [
  { id: "EX-14", goal: "Explore checkout as a new user", when: "Yesterday", pages: 12, findings: 3 },
  { id: "EX-13", goal: "Keyboard-only accessibility sweep", when: "Nov 22", pages: 18, findings: 7 },
  { id: "EX-12", goal: "Hunt for crashes in bill pay", when: "Nov 19", pages: 9, findings: 1 },
];

export function AiExplorerView() {
  const router = useRouter();
  const [phase, setPhase] = React.useState<"setup" | "running" | "done">("setup");
  const [url, setUrl] = React.useState("https://staging.vinapay.local");
  const [goal, setGoal] = React.useState("Explore payments like a new user. Try edge-case inputs and look for crashes, broken flows and accessibility issues.");
  const [persona, setPersona] = React.useState("new");
  const [budget, setBudget] = React.useState("15");
  const [stayOnDomain, setStayOnDomain] = React.useState(true);
  const [noPayments, setNoPayments] = React.useState(true);
  const [errors, setErrors] = React.useState<{ url?: string; goal?: string }>({});
  const [idx, setIdx] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const [dismissed, setDismissed] = React.useState<string[]>([]);
  const [converted, setConverted] = React.useState<string[]>([]);
  const logRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (phase !== "running" || paused) return;
    const t = setTimeout(() => {
      if (idx >= STEPS.length - 1) {
        setPhase("done");
        toast.success("Exploration finished", { description: `${STEPS.length} steps · ${STEPS.filter((s) => s.finding).length} findings` });
      } else setIdx(idx + 1);
    }, 1300);
    return () => clearTimeout(t);
  }, [phase, paused, idx]);

  React.useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "smooth" });
  }, [idx]);

  const start = () => {
    const e: typeof errors = {};
    if (!/^https?:\/\/[\w.-]+(:\d+)?(\/\S*)?$/.test(url.trim())) e.url = "Enter a full URL, e.g. https://staging.example.com";
    if (goal.trim().length < 15) e.goal = "Describe the goal in at least 15 characters so the agent knows what to focus on.";
    setErrors(e);
    if (Object.keys(e).length) return;
    setIdx(0);
    setPaused(false);
    setDismissed([]);
    setConverted([]);
    setPhase("running");
  };

  const visible = STEPS.slice(0, idx + 1);
  const findings = visible.map((s) => s.finding).filter((f): f is Finding => !!f && !dismissed.includes(f.id));
  const step = STEPS[idx];
  const pages = Array.from(new Set(visible.map((s) => s.url)));

  if (phase === "setup") {
    return (
      <PageContainer>
        <PageHeader
          eyebrow={<span className="inline-flex items-center gap-1.5 rounded-sm bg-ai-soft px-2 py-0.5 text-2xs font-medium text-ai"><Sparkles className="size-3" /> AI agent</span>}
          title="AI Explorer"
          description="An autonomous agent explores your app like a real user, tries edge cases, and reports bugs, accessibility and performance issues — each one with evidence and a one-click test case."
        />
        <ResizableSplit
          storageKey="ai-explorer-setup"
          breakpoint="lg"
          gap={12}
          panes={[
            { minWidth: 360 },
            { defaultWidth: 340, minWidth: 240, maxWidth: 540 },
          ]}
        >
          <section className="rounded-xl border border-border bg-surface">
            <header className="border-b border-border px-5 py-4">
              <h2 className="text-base font-semibold">New exploration session</h2>
              <p className="text-sm text-muted-foreground">The agent only uses the test account and guardrails you set here.</p>
            </header>
            <div className="grid gap-5 p-5">
              <div className="grid gap-1.5">
                <Label htmlFor="ex-url">Start URL</Label>
                <div className="relative">
                  <Globe className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint" />
                  <Input id="ex-url" value={url} onChange={(e) => { setUrl(e.target.value); setErrors((x) => ({ ...x, url: undefined })); }} onBlur={() => !/^https?:\/\//.test(url) && setErrors((x) => ({ ...x, url: "URL must start with http:// or https://" }))} aria-invalid={!!errors.url} aria-describedby="ex-url-err" className="pl-9 font-mono" />
                </div>
                {errors.url && <p id="ex-url-err" className="text-xs text-fail">{errors.url}</p>}
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="ex-goal">Goal</Label>
                <Textarea id="ex-goal" value={goal} onChange={(e) => { setGoal(e.target.value); setErrors((x) => ({ ...x, goal: undefined })); }} aria-invalid={!!errors.goal} aria-describedby="ex-goal-err" className="min-h-24" />
                {errors.goal ? <p id="ex-goal-err" className="text-xs text-fail">{errors.goal}</p> : <p className="text-xs text-faint">Plain language. The agent plans its own path.</p>}
                <div className="flex flex-wrap gap-1.5">
                  {["Find crashes in checkout", "Keyboard-only accessibility sweep", "Try invalid and boundary inputs on every form"].map((g) => (
                    <button key={g} onClick={() => setGoal(g)} className="rounded-md border border-border px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground">{g}</button>
                  ))}
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="grid gap-1.5">
                  <Label>Persona</Label>
                  <Select value={persona} onValueChange={setPersona}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="new">New user</SelectItem>
                      <SelectItem value="power">Power user</SelectItem>
                      <SelectItem value="keyboard">Keyboard-only (a11y)</SelectItem>
                      <SelectItem value="adversarial">Adversarial inputs</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-1.5">
                  <Label>Time budget</Label>
                  <Select value={budget} onValueChange={setBudget}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="5">5 minutes</SelectItem>
                      <SelectItem value="15">15 minutes</SelectItem>
                      <SelectItem value="30">30 minutes</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-1.5">
                  <Label>Test account</Label>
                  <Select defaultValue="verified">
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="verified">verified-user (seed)</SelectItem>
                      <SelectItem value="kyc1">kyc-tier-1 (seed)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="rounded-md border border-border p-4">
                <div className="mb-3 flex items-center gap-1.5 text-sm font-medium"><ShieldAlert className="size-4 text-pass" /> Guardrails</div>
                <div className="space-y-3">
                  <label className="flex items-center justify-between gap-3 text-sm">
                    <span>Stay on <span className="font-mono">{url.replace(/^https?:\/\//, "").split("/")[0] || "this domain"}</span><span className="block text-xs text-muted-foreground">Never follow links to other domains</span></span>
                    <Switch checked={stayOnDomain} onCheckedChange={setStayOnDomain} />
                  </label>
                  <label className="flex items-center justify-between gap-3 text-sm">
                    <span>Never submit payments or delete data<span className="block text-xs text-muted-foreground">Stops before irreversible actions and logs them</span></span>
                    <Switch checked={noPayments} onCheckedChange={setNoPayments} />
                  </label>
                </div>
              </div>
            </div>
            <footer className="flex items-center justify-end gap-2 rounded-b-lg border-t border-border bg-elevated/40 px-5 py-3">
              <span className="mr-auto text-xs text-muted-foreground">Runs on a hosted browser · simulated in this prototype</span>
              <Button variant="ai" size="lg" onClick={start}><Bot /> Start exploring</Button>
            </footer>
          </section>

          <aside className="space-y-4">
            <section className="rounded-xl border border-border bg-surface p-4">
              <h3 className="mb-3 text-sm font-semibold">What the agent checks</h3>
              <ul className="space-y-2.5 text-sm">
                {[
                  { I: Bug, t: "Crashes, 4xx/5xx, broken flows" },
                  { I: Accessibility, t: "Focus, labels, contrast (WCAG 2.2)" },
                  { I: Terminal, t: "Console errors & warnings" },
                  { I: Gauge, t: "Slow requests and heavy payloads" },
                  { I: Compass, t: "Copy, i18n and UX inconsistencies" },
                ].map((x) => (
                  <li key={x.t} className="flex items-center gap-2.5"><x.I className="size-4 text-muted-foreground" /> {x.t}</li>
                ))}
              </ul>
            </section>
            <section className="rounded-xl border border-border bg-surface">
              <h3 className="border-b border-border px-4 py-3 text-sm font-semibold">Recent sessions</h3>
              {PAST.map((p) => (
                <button key={p.id} onClick={() => toast(`${p.id} replay`, { description: "Session replay opens here (simulated)." })} className="block w-full border-b border-border px-4 py-3 text-left transition-colors last:border-0 hover:bg-hover">
                  <div className="text-sm font-medium">{p.goal}</div>
                  <div className="mt-0.5 text-xs text-muted-foreground"><span className="font-mono">{p.id}</span> · {p.when} · {p.pages} pages · {p.findings} findings</div>
                </button>
              ))}
            </section>
          </aside>
        </ResizableSplit>
      </PageContainer>
    );
  }

  return (
    <PageContainer wide>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className={cn("flex size-8 items-center justify-center rounded-md", phase === "done" ? "bg-pass/10 text-pass" : "bg-ai-soft text-ai")}>
              {phase === "done" ? <CheckCircle2 className="size-4" /> : <Bot className="size-4" />}
            </span>
            <div>
              <h1 className="text-lg font-semibold">{phase === "done" ? "Exploration complete" : paused ? "Paused" : "Exploring…"} <span className="font-mono text-sm font-normal text-muted-foreground">EX-15</span></h1>
              <p className="max-w-2xl truncate text-xs text-muted-foreground">{goal}</p>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          {phase === "running" && (
            <>
              <Button variant="secondary" onClick={() => setPaused((p) => !p)}>{paused ? <Play /> : <Pause />} {paused ? "Resume" : "Pause"}</Button>
              <Button variant="secondary" onClick={() => { setPhase("done"); toast("Session stopped", { description: `${idx + 1} steps recorded` }); }}><Square /> Stop</Button>
            </>
          )}
          {phase === "done" && (
            <>
              <Button variant="secondary" onClick={() => setPhase("setup")}><RotateCcw /> New session</Button>
              <Button onClick={() => { setConverted(findings.map((f) => f.id)); toast.success(`${findings.length} test cases drafted`, { description: "Added to Test Cases → Explorer suite, status In Review." }); }}>
                <ListChecks /> Convert all to test cases
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          { l: "Steps", v: `${idx + 1}`, s: `of ~${STEPS.length} planned` },
          { l: "Pages discovered", v: String(pages.length), s: pages.join(" · ") },
          { l: "Findings", v: String(findings.length), s: `${findings.filter((f) => f.severity === "Critical" || f.severity === "High").length} high or critical`, tone: findings.some((f) => f.severity === "Critical") ? "text-fail" : undefined },
          { l: "Time", v: `${Math.round(((idx + 1) / STEPS.length) * Number(budget))} / ${budget} min`, s: "time budget" },
        ].map((k) => (
          <div key={k.l} className="rounded-xl border border-border bg-surface p-3.5">
            <div className="text-xs text-muted-foreground">{k.l}</div>
            <div className={cn("tabular mt-1 text-xl font-semibold", k.tone)}>{k.v}</div>
            <div className="truncate font-mono text-2xs text-faint">{k.s}</div>
          </div>
        ))}
      </div>
      <Progress value={((idx + 1) / STEPS.length) * 100} className="mb-4 h-1" indicatorClassName={phase === "done" ? "bg-pass" : "bg-ai"} />

      <ResizableSplit
        storageKey="ai-explorer-live"
        breakpoint="xl"
        gap={12}
        panes={[
          { defaultWidth: 300, minWidth: 220, maxWidth: 520 },
          { minWidth: 360 },
          { defaultWidth: 360, minWidth: 240, maxWidth: 560 },
        ]}
      >
        {/* Step log */}
        <section className="flex max-h-[560px] flex-col rounded-xl border border-border bg-surface xl:order-1">
          <h2 className="border-b border-border px-4 py-3 text-sm font-semibold">Agent steps</h2>
          <div ref={logRef} className="flex-1 overflow-y-auto p-2" aria-live="polite">
            {visible.map((s, i) => (
              <div key={i} className={cn("flex gap-2.5 rounded-md p-2 text-sm", i === idx && phase === "running" && "bg-ai-soft")}>
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-elevated font-mono text-2xs text-muted-foreground">{i + 1}</span>
                <div className="min-w-0">
                  <div className="leading-5">{s.action}</div>
                  <div className="font-mono text-2xs text-faint">{s.url}</div>
                  {s.finding && <div className="mt-1 inline-flex items-center gap-1 text-xs text-flaky"><Bug className="size-3.5" /> {s.finding.id} found</div>}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Live view */}
        <section className="overflow-hidden rounded-xl border border-border bg-surface xl:order-2">
          <div className="flex items-center gap-2 border-b border-border bg-elevated/50 px-3 py-2">
            <span className="flex gap-1.5" aria-hidden><span className="size-2.5 rounded-full bg-fail/60" /><span className="size-2.5 rounded-full bg-flaky/60" /><span className="size-2.5 rounded-full bg-pass/60" /></span>
            <span className="flex-1 truncate rounded-md bg-surface px-3 py-1 font-mono text-xs text-muted-foreground">{url.replace(/\/$/, "")}{step.url}</span>
            {phase === "running" && !paused && <span className="flex items-center gap-1.5 text-xs text-ai"><span className="size-2 animate-pulse-dot rounded-full bg-ai" /> Live</span>}
          </div>
          <div className="relative bg-[radial-gradient(var(--border)_1px,transparent_1px)] p-4 [background-size:16px_16px]">
            <div className="relative">
              <ScaledFrame device="desktop" className="rounded-md border border-border-strong">
                <MockPage scenario={step.page} version="current" />
              </ScaledFrame>
              <span className="pointer-events-none absolute z-10 transition-all duration-700 ease-out" style={{ left: `${step.x}%`, top: `${step.y}%` }} aria-hidden>
                <MousePointer2 className="size-5 fill-ai text-white drop-shadow" />
                <span className="absolute left-4 top-4 whitespace-nowrap rounded-md bg-ai-solid px-2 py-0.5 text-2xs text-white shadow">agent</span>
              </span>
              {step.finding && (
                <span className="pointer-events-none absolute z-10 rounded-md border-2 border-fail bg-fail/10" style={{ left: `${step.x - 12}%`, top: `${step.y - 6}%`, width: "24%", height: "12%" }} aria-hidden />
              )}
            </div>
          </div>
          <div className="border-t border-border px-4 py-2.5 text-sm"><span className="text-muted-foreground">Now:</span> {step.action}</div>
        </section>

        {/* Findings */}
        <section className="flex max-h-[560px] flex-col rounded-xl border border-border bg-surface xl:order-3">
          <Tabs defaultValue="findings" className="flex min-h-0 flex-1 flex-col">
            <div className="border-b border-border px-4">
              <TabsList className="border-0">
                <TabsTrigger value="findings">Findings <span className="text-faint">{findings.length}</span></TabsTrigger>
                <TabsTrigger value="pages">Site map <span className="text-faint">{pages.length}</span></TabsTrigger>
              </TabsList>
            </div>
            <TabsContent value="findings" className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
              {findings.length === 0 && <EmptyState icon={<Bot />} title="No findings yet" description="Issues appear here as the agent discovers them." className="py-8" />}
              {[...findings].reverse().map((f) => {
                const I = kindIcon[f.kind];
                return (
                  <article key={f.id} className="rounded-md border border-border p-3 animate-in fade-in-0 slide-in-from-top-1 duration-300">
                    <div className="flex items-center gap-2">
                      <span className={cn("inline-flex h-6 items-center rounded-md border px-2 text-xs font-semibold", sevStyle[f.severity])}>{f.severity}</span>
                      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><I className="size-3.5" /> {f.kind}</span>
                      <span className="ml-auto font-mono text-2xs text-faint">{f.id} · {f.page}</span>
                    </div>
                    <h3 className="mt-2 text-sm font-semibold leading-5">{f.title}</h3>
                    <p className="mt-1.5 rounded-md bg-code px-2 py-1.5 font-mono text-[12px] leading-5 text-muted-foreground">{f.evidence}</p>
                    <p className="ai-dashed mt-1.5 rounded-md px-2 py-1.5 text-xs"><Sparkles className="mr-1 inline size-3 text-ai" />{f.ai}</p>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      <Button size="xs" variant="secondary" disabled={converted.includes(f.id)} onClick={() => { setConverted((c) => [...c, f.id]); toast.success("Test case drafted from finding", { description: f.title }); }}>
                        {converted.includes(f.id) ? <CheckCircle2 /> : <Plus />} {converted.includes(f.id) ? "Test case created" : "Create test case"}
                      </Button>
                      <Button size="xs" variant="ghost" onClick={() => toast.success("Bug VPW-2310 created", { description: "Steps, screenshot and network log attached (simulated)." })}><FileText /> Report bug</Button>
                      <Button size="xs" variant="ghost" aria-label={`Dismiss ${f.id}`} onClick={() => setDismissed((d) => [...d, f.id])}><X /></Button>
                    </div>
                  </article>
                );
              })}
            </TabsContent>
            <TabsContent value="pages" className="space-y-1.5 overflow-y-auto p-3">
              {pages.map((p) => (
                <div key={p} className="flex items-center gap-2 rounded-md border border-border px-3 py-2 text-sm">
                  <Globe className="size-4 text-faint" />
                  <span className="flex-1 font-mono">{p}</span>
                  <span className="tabular text-xs text-muted-foreground">{visible.filter((s) => s.url === p).length} actions</span>
                </div>
              ))}
              <button onClick={() => router.push("/analytics")} className="mt-2 w-full text-left text-xs text-muted-foreground hover:text-foreground">Coverage of discovered pages feeds Reports → Test coverage</button>
            </TabsContent>
          </Tabs>
        </section>
      </ResizableSplit>
    </PageContainer>
  );
}
