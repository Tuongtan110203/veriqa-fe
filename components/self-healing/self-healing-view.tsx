"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  BadgeCheck,
  Bandage,
  Bug,
  Check,
  CheckCircle2,
  Clock,
  GitPullRequest,
  Pencil,
  ShieldCheck,
  Sparkles,
  Timer,
  Wand2,
  X,
  XCircle,
} from "lucide-react";
import { PageContainer } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip } from "@/components/ui/tooltip";
import { EmptyState, PageHeader, SearchInput } from "@/components/shared/primitives";
import { ResizableSplit } from "@/components/shared/resizable-split";
import { MockPage, ScaledFrame } from "@/components/visual-regression/mock-page";
import type { Scenario } from "@/components/visual-regression/visual-data";
import { cn } from "@/lib/utils";

type HealStatus = "Pending review" | "Auto-applied" | "Approved" | "Rejected";
type Candidate = { locator: string; strategy: string; confidence: number; why: string };
type Heal = {
  id: string;
  test: string;
  caseId: string;
  file: string;
  line: number;
  run: string;
  when: string;
  status: HealStatus;
  broken: string;
  cause: string;
  evidence: string[];
  candidates: Candidate[];
  chosen: number;
  verified: string[];
  scenario: Scenario;
  device: "desktop" | "mobile";
  box: { x: number; y: number; w: number; h: number };
  extraStep?: string;
};

const HEALS: Heal[] = [
  {
    id: "H-301", test: "pays merchant with valid VietQR code", caseId: "TC-1042", file: "tests/payments/qr-payment.spec.ts", line: 31,
    run: "RUN-2481", when: "11 min ago", status: "Pending review",
    broken: "page.getByTestId('pay-button')",
    cause: "data-testid renamed in commit 7d3e018 (PaymentSummary.tsx)",
    evidence: ["0 elements matched getByTestId('pay-button') after 10 000 ms", "Same position now renders <button data-testid=\"checkout-pay\">Pay now</button>", "Commit 7d3e018 changed 1 line in src/checkout/PaymentSummary.tsx"],
    candidates: [
      { locator: "page.getByRole('button', { name: 'Pay now' })", strategy: "Role + accessible name", confidence: 97, why: "Unique on the page, matches the visible label, survives test-id and CSS refactors. Stable across the last 14 runs." },
      { locator: "page.getByTestId('checkout-pay')", strategy: "New test id", confidence: 92, why: "Exact replacement, but test ids have been renamed 3 times in this component this quarter." },
      { locator: "page.locator('.summary button.primary')", strategy: "CSS selector", confidence: 41, why: "Matches today, but depends on styling classes — brittle." },
    ],
    chosen: 0,
    verified: ["Re-ran with healed locator: Passed on Chromium (5.4 s)", "Passed on WebKit (6.1 s)", "No other test uses 'pay-button'"],
    scenario: "checkout", device: "desktop", box: { x: 65, y: 59, w: 29.4, h: 10 },
  },
  {
    id: "H-300", test: "requires OTP for high-value payment", caseId: "TC-1043", file: "tests/payments/qr-payment.spec.ts", line: 36,
    run: "RUN-2481", when: "11 min ago", status: "Auto-applied",
    broken: "page.getByPlaceholder('Nhập OTP')",
    cause: "Placeholder copy changed: “Nhập OTP” → “Mã OTP 6 số”",
    evidence: ["0 elements matched placeholder “Nhập OTP”", "Input keeps aria-label=\"OTP code\" and id=\"otp\""],
    candidates: [
      { locator: "page.getByLabel('OTP code')", strategy: "Accessible label", confidence: 98, why: "Labels are part of the a11y contract and rarely change with copy edits." },
      { locator: "page.getByPlaceholder('Mã OTP 6 số')", strategy: "New placeholder", confidence: 88, why: "Works, but copy is localized and changes often." },
    ],
    chosen: 0,
    verified: ["Re-ran: Passed on Chromium", "Auto-applied (≥ 95% and policy allows)"],
    scenario: "qr", device: "mobile", box: { x: 6.2, y: 45, w: 87.7, h: 8 },
  },
  {
    id: "H-298", test: "stacks platform and shop vouchers", caseId: "TC-2210", file: "tests/checkout/vouchers.spec.ts", line: 11,
    run: "RUN-2479", when: "2 h ago", status: "Pending review",
    broken: "page.getByPlaceholder('Enter voucher code')",
    cause: "Voucher input moved into a “Select voucher” dialog",
    evidence: ["Input no longer in initial DOM", "New button “Select voucher” opens role=dialog containing the input"],
    candidates: [
      { locator: "page.getByRole('dialog').getByPlaceholder('Enter voucher code')", strategy: "Scoped to dialog + extra step", confidence: 84, why: "Needs a new step to open the dialog first. AI drafted the step below — review the flow change." },
      { locator: "page.locator('#voucher-input')", strategy: "ID", confidence: 52, why: "Present only after the dialog opens; without the extra step it still fails." },
    ],
    chosen: 0,
    verified: ["Re-ran with extra step: Passed on Chromium", "Flow change → requires human review (never auto-applied)"],
    scenario: "checkout", device: "desktop", box: { x: 65, y: 39, w: 29.4, h: 7 },
    extraStep: "await page.getByRole('button', { name: 'Select voucher' }).click();",
  },
  {
    id: "H-296", test: "transaction history filters by date range", caseId: "TC-1078", file: "tests/history/filters.spec.ts", line: 8,
    run: "RUN-2475", when: "Yesterday", status: "Approved",
    broken: "page.getByRole('link', { name: 'Lịch sử' })",
    cause: "Nav label renamed “Lịch sử” → “Giao dịch”",
    evidence: ["Link with href=\"/history\" now labelled “Giao dịch”"],
    candidates: [{ locator: "page.getByRole('link', { name: /Giao dịch|History/ })", strategy: "Role + i18n-safe name", confidence: 95, why: "Matches both VI and EN builds." }],
    chosen: 0,
    verified: ["Approved by Bao Tran · merged in PR #1187"],
    scenario: "history", device: "desktop", box: { x: 0, y: 0, w: 30, h: 10 },
  },
  {
    id: "H-293", test: "syncs proof-of-delivery after reconnect", caseId: "TC-4019", file: "tests/delivery/offline-sync.spec.ts", line: 18,
    run: "RUN-2476", when: "Today, 05:31", status: "Rejected",
    broken: "app.syncBadge → getByText('Synced')",
    cause: "Badge still shows “1 pending” — the element exists, the state is wrong",
    evidence: ["Element found; text is “1 pending”, expected “Synced”"],
    candidates: [{ locator: "page.getByTestId('sync-status')", strategy: "Test id", confidence: 62, why: "Low confidence: the locator is not the problem; this looks like a real failure." }],
    chosen: 0,
    verified: ["Rejected by Duc Pham: real bug, not a locator change → FA-317"],
    scenario: "wallet", device: "mobile", box: { x: 6.2, y: 12, w: 87.7, h: 22 },
  },
  {
    id: "H-290", test: "falls back to PIN when biometrics unavailable", caseId: "TC-1060", file: "tests/auth/login.spec.ts", line: 17,
    run: "RUN-2473", when: "Nov 23", status: "Auto-applied",
    broken: "pinPad.locator('div.key', { hasText: digit })",
    cause: "PIN keys changed from <div> to <button>",
    evidence: ["div.key matched 0 elements", "10 <button> elements with names 0–9 inside pin-pad"],
    candidates: [{ locator: "pinPad.getByRole('button', { name: digit })", strategy: "Role + name", confidence: 99, why: "Semantic buttons — also improves accessibility coverage." }],
    chosen: 0,
    verified: ["Re-ran: Passed on Chromium & WebKit"],
    scenario: "login", device: "desktop", box: { x: 59, y: 46, w: 34.5, h: 8 },
  },
];

const statusStyle: Record<HealStatus, { cls: string; I: typeof Check }> = {
  "Pending review": { cls: "text-flaky", I: Clock },
  "Auto-applied": { cls: "text-ai", I: Wand2 },
  Approved: { cls: "text-pass", I: CheckCircle2 },
  Rejected: { cls: "text-muted-foreground", I: XCircle },
};

function StatusLabel({ s }: { s: HealStatus }) {
  const { cls, I } = statusStyle[s];
  return (
    <span className={cn("inline-flex items-center gap-1 text-xs font-medium", cls)}>
      <I className="size-3.5" /> {s}
    </span>
  );
}

function Confidence({ v }: { v: number }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-ai">
      <span className="h-1.5 w-12 overflow-hidden rounded-full bg-ai/15"><span className="block h-full rounded-full bg-ai" style={{ width: `${v}%` }} /></span>
      <span className="tabular">{v}%</span>
    </span>
  );
}

export function SelfHealingView() {
  const router = useRouter();
  const [heals, setHeals] = React.useState(HEALS);
  const [activeId, setActiveId] = React.useState(HEALS[0].id);
  const [filter, setFilter] = React.useState<"All" | HealStatus>("Pending review");
  const [q, setQ] = React.useState("");
  const [policy, setPolicy] = React.useState("auto95");

  const list = heals.filter((h) => (filter === "All" || h.status === filter) && (h.test + h.file + h.id).toLowerCase().includes(q.toLowerCase()));
  const h = heals.find((x) => x.id === activeId) ?? heals[0];
  const cand = h.candidates[h.chosen];
  const update = (patch: Partial<Heal>) => setHeals((xs) => xs.map((x) => (x.id === h.id ? { ...x, ...patch } : x)));
  const pending = heals.filter((x) => x.status === "Pending review").length;
  const approvedOpen = heals.filter((x) => x.status === "Approved" && x.id !== "H-296").length;

  return (
    <PageContainer wide>
      <PageHeader
        eyebrow={<span className="inline-flex items-center gap-1.5 rounded-sm bg-ai-soft px-2 py-0.5 text-2xs font-medium text-ai"><Sparkles className="size-3" /> AI agent</span>}
        title="Self-Healing Tests"
        description="When a locator breaks because the UI changed, AI finds the element again, proves the fix by re-running the test, and proposes a code change. Real bugs are never “healed away”."
        actions={
          <>
            <Select value={policy} onValueChange={(v) => { setPolicy(v); toast.success("Healing policy updated"); }}>
              <SelectTrigger className="w-[290px]" aria-label="Healing policy"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="suggest">Policy: Suggest only</SelectItem>
                <SelectItem value="auto95">Policy: Auto-apply ≥ 95% confidence</SelectItem>
                <SelectItem value="off">Policy: Off</SelectItem>
              </SelectContent>
            </Select>
            <Button
              disabled={!approvedOpen}
              onClick={() => toast.success(`PR #1193 opened with ${approvedOpen} healed locator${approvedOpen > 1 ? "s" : ""}`, { description: "aurora/vinapay-e2e · branch veriqa/heal-locators (simulated)" })}
            >
              <GitPullRequest /> Open PR{approvedOpen ? ` (${approvedOpen})` : ""}
            </Button>
          </>
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { l: "Locators healed · 30d", v: "128", s: "across 4 projects", I: Bandage },
          { l: "Auto-applied", v: "71%", s: "policy ≥ 95% confidence", I: Wand2 },
          { l: "Maintenance time saved", v: "≈ 42 h", s: "vs. manual locator fixes", I: Timer },
          { l: "Waiting for review", v: String(pending), s: "flow changes & < 95%", I: Clock, warn: pending > 0 },
        ].map((k) => (
          <div key={k.l} className="rounded-xl border border-border bg-surface p-4">
            <div className="flex items-center gap-2 text-xs text-muted-foreground"><k.I className="size-4" /> {k.l}</div>
            <div className={cn("tabular mt-2 text-2xl font-semibold tracking-tight", k.warn && "text-flaky")}>{k.v}</div>
            <div className="mt-0.5 text-2xs text-faint">{k.s}</div>
          </div>
        ))}
      </div>

      <ResizableSplit
        storageKey="self-healing"
        breakpoint="lg"
        gap={12}
        panes={[
          { defaultWidth: 340, minWidth: 240, maxWidth: 560 },
          { minWidth: 360 },
        ]}
      >
        <aside className="h-fit overflow-hidden rounded-xl border border-border bg-surface lg:sticky lg:top-4">
          <div className="space-y-2.5 border-b border-border p-3">
            <SearchInput value={q} onChange={setQ} placeholder="Search tests or files…" />
            <div className="flex flex-wrap gap-1" role="tablist" aria-label="Filter heal events">
              {(["Pending review", "Auto-applied", "Approved", "Rejected", "All"] as const).map((f) => (
                <button
                  key={f}
                  role="tab"
                  aria-selected={filter === f}
                  onClick={() => setFilter(f)}
                  className={cn("rounded-md px-2 py-1 text-xs transition-colors", filter === f ? "bg-primary text-white" : "text-muted-foreground hover:bg-hover hover:text-foreground")}
                >
                  {f} <span className="opacity-70">{f === "All" ? heals.length : heals.filter((x) => x.status === f).length}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="max-h-[64vh] overflow-y-auto">
            {list.length === 0 ? (
              <EmptyState icon={<CheckCircle2 />} title="Nothing here" description="No heal events match this filter." className="py-10" />
            ) : (
              list.map((x) => (
                <button key={x.id} onClick={() => setActiveId(x.id)} className={cn("block w-full border-b border-border px-4 py-3 text-left transition-colors last:border-0", h.id === x.id ? "bg-primary/8 shadow-[inset_3px_0_0_var(--primary)]" : "hover:bg-hover")}>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-2xs text-faint">{x.id}</span>
                    <span className="ml-auto"><StatusLabel s={x.status} /></span>
                  </div>
                  <div className="mt-1 text-sm font-medium leading-5">{x.test}</div>
                  <div className="mt-1 truncate font-mono text-2xs text-muted-foreground">{x.file}:{x.line}</div>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-2xs text-faint">{x.candidates[x.chosen].strategy} · {x.when}</span>
                    <Confidence v={x.candidates[x.chosen].confidence} />
                  </div>
                </button>
              ))
            )}
          </div>
        </aside>

        <div className="min-w-0 space-y-4">
          <section className="rounded-xl border border-border bg-surface p-5">
            <div className="flex flex-col gap-3 xl:flex-row xl:items-start">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span className="font-mono">{h.id}</span><span className="text-faint">·</span>
                  <button className="font-mono hover:text-foreground" onClick={() => router.push(`/test-cases?open=${h.caseId}`)}>{h.caseId}</button><span className="text-faint">·</span>
                  <button className="font-mono hover:text-foreground" onClick={() => router.push(`/executions/${h.run}`)}>{h.run}</button>
                </div>
                <h2 className="mt-1 text-lg font-semibold">{h.test}</h2>
                <p className="mt-0.5 text-sm text-muted-foreground">{h.cause}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusLabel s={h.status} />
                {h.status === "Pending review" && (
                  <>
                    <Button variant="secondary" onClick={() => { update({ status: "Rejected" }); toast("Heal rejected", { description: "Kept as a failure and sent to AI Failure Analysis." }); }}>
                      <X /> Reject · it&apos;s a bug
                    </Button>
                    <Button onClick={() => { update({ status: "Approved" }); toast.success("Heal approved", { description: "Included in the next healing PR." }); }}>
                      <Check /> Approve fix
                    </Button>
                  </>
                )}
                {h.status !== "Pending review" && (
                  <Button variant="ghost" onClick={() => router.push("/automation")}><Pencil /> Open script</Button>
                )}
              </div>
            </div>
          </section>

          <div className="grid gap-4 2xl:grid-cols-2">
            {/* Evidence */}
            <section className="rounded-lg border border-border-strong bg-surface p-4">
              <h3 className="mb-3 flex items-center gap-1.5 text-2xs font-semibold"><BadgeCheck className="size-4" /> What broke · measured</h3>
              <div className="mb-3 rounded-md border border-fail/30 bg-fail/5 p-3">
                <div className="text-2xs font-medium text-fail">Broken locator</div>
                <code className="mt-1 block break-all font-mono text-[13px]">{h.broken}</code>
              </div>
              <ul className="space-y-2">
                {h.evidence.map((e) => (
                  <li key={e} className="flex items-start gap-2 text-sm"><Check className="mt-0.5 size-4 shrink-0 text-pass" /> <span>{e}</span></li>
                ))}
              </ul>
              <div className={cn("relative mt-4", h.device === "mobile" && "mx-auto max-w-[220px]")}>
                <ScaledFrame device={h.device} className="rounded-md border border-border-strong">
                  <MockPage scenario={h.scenario} version="current" />
                </ScaledFrame>
                <span className="pointer-events-none absolute rounded-md border-2 border-ai bg-ai/15" style={{ left: `${h.box.x}%`, top: `${h.box.y}%`, width: `${h.box.w}%`, height: `${h.box.h}%` }}>
                  <span className="absolute -top-5 left-0 rounded-md bg-ai-solid px-1.5 text-2xs font-medium leading-4 text-white">target element</span>
                </span>
              </div>
            </section>

            {/* AI candidates */}
            <section className="ai-dashed rounded-lg p-4">
              <h3 className="mb-3 flex items-center gap-1.5 text-2xs font-semibold text-ai"><Sparkles className="size-4" /> AI healing candidates · hypotheses</h3>
              <div className="space-y-2" role="radiogroup" aria-label="Locator candidates">
                {h.candidates.map((c, i) => (
                  <button
                    key={c.locator}
                    role="radio"
                    aria-checked={h.chosen === i}
                    disabled={h.status !== "Pending review"}
                    onClick={() => update({ chosen: i })}
                    className={cn("block w-full rounded-md border bg-surface/80 p-3 text-left transition-colors disabled:cursor-default", h.chosen === i ? "border-ai ring-1 ring-ai/40" : "border-transparent hover:border-ai-border")}
                  >
                    <div className="flex items-start gap-2">
                      <span className={cn("mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border", h.chosen === i ? "border-ai" : "border-border-strong")}>
                        {h.chosen === i && <span className="size-2 rounded-full bg-ai" />}
                      </span>
                      <code className="min-w-0 flex-1 break-all font-mono text-[12.5px]">{c.locator}</code>
                      <Confidence v={c.confidence} />
                    </div>
                    <div className="mt-1.5 pl-6 text-xs text-muted-foreground"><span className="font-medium text-foreground">{c.strategy}.</span> {c.why}</div>
                  </button>
                ))}
              </div>
              {h.extraStep && (
                <div className="mt-3 rounded-md border border-flaky/30 bg-flaky/5 p-3 text-xs">
                  <div className="font-medium text-flaky">Flow change detected: AI adds one step before the action</div>
                  <code className="mt-1 block font-mono text-[12px]">{h.extraStep}</code>
                </div>
              )}
            </section>
          </div>

          {/* Diff + verification */}
          <section className="overflow-hidden rounded-xl border border-border bg-surface">
            <header className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3">
              <h3 className="text-sm font-semibold">Proposed change</h3>
              <span className="font-mono text-xs text-muted-foreground">{h.file}</span>
              <Tooltip content="Copy patch">
                <Button size="xs" variant="ghost" className="ml-auto" onClick={() => { navigator.clipboard?.writeText(`- ${h.broken}\n+ ${cand.locator}`); toast.success("Patch copied"); }}>Copy patch</Button>
              </Tooltip>
            </header>
            <pre className="overflow-x-auto bg-code py-2 font-mono text-[12.5px] leading-[22px]">
              <div className="px-4 text-faint">@@ -{h.line},1 +{h.line},{h.extraStep ? 2 : 1} @@</div>
              <div className="bg-fail/10 px-4"><span className="mr-3 select-none text-fail">−</span><span className="text-fail">await {h.broken}.click();</span></div>
              {h.extraStep && <div className="bg-pass/10 px-4"><span className="mr-3 select-none text-pass">+</span>{h.extraStep}</div>}
              <div className="bg-pass/10 px-4"><span className="mr-3 select-none text-pass">+</span>await {cand.locator}.click();</div>
            </pre>
            <div className="border-t border-border px-4 py-3">
              <div className="mb-2 flex items-center gap-1.5 text-2xs font-semibold"><ShieldCheck className="size-4 text-pass" /> Verification</div>
              <ul className="grid gap-1.5 sm:grid-cols-2">
                {h.verified.map((v) => (
                  <li key={v} className="flex items-start gap-2 text-sm">
                    {h.status === "Rejected" ? <Bug className="mt-0.5 size-4 shrink-0 text-fail" /> : <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-pass" />}
                    {v}
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </div>
      </ResizableSplit>
    </PageContainer>
  );
}
