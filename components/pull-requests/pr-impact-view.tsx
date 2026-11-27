"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileCode2,
  GitBranch,
  GitPullRequest,
  Loader2,
  Play,
  Sparkles,
  Timer,
  XCircle,
  Layers,
  ListChecks,
} from "lucide-react";
import { PageContainer } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/controls";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, PageHeader, Th } from "@/components/shared/primitives";
import { ResultIcon } from "@/components/shared/status";
import { LogoMark } from "@/components/shared/logo";
import type { TestResult } from "@/lib/types";
import { cn } from "@/lib/utils";

type Level = "Low" | "Medium" | "High";
type PR = {
  id: number;
  title: string;
  branch: string;
  author: string;
  project: string;
  add: number;
  del: number;
  risk: number;
  level: Level;
  selected: number;
  total: number;
  duration: [string, string, number];
  checks: "running" | "passed" | "failed";
  updated: string;
  files: { path: string; add: number; del: number; areas: string[]; covered: boolean }[];
  areas: { id: string; label: string; tests: number }[];
  factors: { label: string; weight: number }[];
  tests: { id: string; title: string; area: string; reason: string; kind: "Direct" | "Indirect"; last: TestResult }[];
};

const PRS: PR[] = [
  {
    id: 1185, title: "fix: surface risk step-up errors on payment confirm", branch: "fix/otp-step-up", author: "Bao Tran", project: "VinaPay Wallet",
    add: 86, del: 12, risk: 72, level: "High", selected: 38, total: 1032, duration: ["4m 10s", "54m", 92], checks: "running", updated: "8 min ago",
    files: [
      { path: "src/payments/PaymentConfirm.tsx", add: 41, del: 6, areas: ["confirm", "otp"], covered: true },
      { path: "src/payments/api/riskClient.ts", add: 28, del: 4, areas: ["risk"], covered: false },
      { path: "src/payments/components/PaymentError.tsx", add: 12, del: 0, areas: ["confirm"], covered: false },
      { path: "src/i18n/vi/payments.json", add: 4, del: 2, areas: ["copy"], covered: true },
      { path: "src/i18n/en/payments.json", add: 1, del: 0, areas: ["copy"], covered: true },
    ],
    areas: [
      { id: "confirm", label: "Payment confirm flow", tests: 18 },
      { id: "otp", label: "OTP step-up", tests: 9 },
      { id: "risk", label: "POST /risk/step-up", tests: 6 },
      { id: "copy", label: "Payment copy (VI/EN)", tests: 5 },
    ],
    factors: [
      { label: "Touches a critical path (Payments)", weight: 30 },
      { label: "riskClient.ts has no direct test coverage", weight: 15 },
      { label: "PaymentConfirm.tsx failed in 18% of runs (30d)", weight: 12 },
      { label: "Related to open failure FA-318", weight: 10 },
      { label: "Small diff (98 lines)", weight: -5 },
    ],
    tests: [
      { id: "TC-1043", title: "Require OTP for payments above 10,000,000 VND", area: "otp", reason: "Exercises PaymentConfirm → riskClient.stepUp()", kind: "Direct", last: "Failed" },
      { id: "TC-1042", title: "Pay merchant via valid VietQR code", area: "confirm", reason: "Renders PaymentConfirm", kind: "Direct", last: "Passed" },
      { id: "TC-1044", title: "Show top-up shortcut on insufficient balance", area: "confirm", reason: "Shares PaymentError component", kind: "Direct", last: "Passed" },
      { id: "TC-1047", title: "E-receipt rendered within 3 seconds", area: "confirm", reason: "Downstream of confirm step", kind: "Indirect", last: "Flaky" },
      { id: "TC-5020", title: "Payment initiation idempotency key", area: "risk", reason: "Calls the same risk API contract", kind: "Indirect", last: "Passed" },
      { id: "TC-1051", title: "Push notification after successful payment", area: "copy", reason: "Uses payments.json strings", kind: "Indirect", last: "Passed" },
    ],
  },
  {
    id: 1182, title: "feat: voucher stacking caps", branch: "feat/voucher-caps", author: "David Miller", project: "ShopNow Checkout",
    add: 412, del: 58, risk: 58, level: "Medium", selected: 64, total: 610, duration: ["6m 30s", "31m", 79], checks: "passed", updated: "1 h ago",
    files: [
      { path: "src/checkout/vouchers/stacking.ts", add: 210, del: 30, areas: ["voucher"], covered: true },
      { path: "src/checkout/Summary.tsx", add: 120, del: 20, areas: ["summary"], covered: true },
      { path: "src/checkout/api/quote.ts", add: 82, del: 8, areas: ["quote"], covered: true },
    ],
    areas: [
      { id: "voucher", label: "Voucher rules", tests: 28 },
      { id: "summary", label: "Order summary", tests: 22 },
      { id: "quote", label: "POST /checkout/quote", tests: 14 },
    ],
    factors: [
      { label: "Large diff (470 lines)", weight: 20 },
      { label: "Pricing logic — revenue impact", weight: 25 },
      { label: "All changed files covered by tests", weight: -10 },
    ],
    tests: [
      { id: "TC-2210", title: "Apply platform + shop voucher together", area: "voucher", reason: "Covers stacking.ts", kind: "Direct", last: "Passed" },
      { id: "TC-2211", title: "Reject second platform voucher", area: "voucher", reason: "Covers stacking.ts", kind: "Direct", last: "Passed" },
      { id: "TC-2215", title: "Order total never below 1,000 VND", area: "summary", reason: "Renders Summary.tsx", kind: "Direct", last: "Passed" },
    ],
  },
  {
    id: 1179, title: "refactor: extract payment-service client", branch: "refactor/payment-client", author: "Linh Nguyen", project: "VinaPay Wallet",
    add: 1204, del: 987, risk: 86, level: "High", selected: 212, total: 1032, duration: ["14m", "54m", 74], checks: "failed", updated: "Yesterday",
    files: [
      { path: "packages/payment-client/src/index.ts", add: 640, del: 0, areas: ["client"], covered: false },
      { path: "src/payments/**/*.ts (27 files)", add: 564, del: 987, areas: ["client", "confirm"], covered: true },
    ],
    areas: [
      { id: "client", label: "Payment client (all calls)", tests: 160 },
      { id: "confirm", label: "Payment confirm flow", tests: 52 },
    ],
    factors: [
      { label: "Very large diff (2,191 lines)", weight: 30 },
      { label: "New package without tests", weight: 20 },
      { label: "Touches every payment call", weight: 30 },
    ],
    tests: [{ id: "TC-1071", title: "P2P transfer to saved contact", area: "client", reason: "Uses payment client", kind: "Direct", last: "Failed" }],
  },
  {
    id: 1190, title: "chore: bump date-fns to 4.1", branch: "deps/date-fns-4.1", author: "deps-bot", project: "VinaPay Wallet",
    add: 8, del: 8, risk: 12, level: "Low", selected: 9, total: 1032, duration: ["1m 05s", "54m", 98], checks: "passed", updated: "3 h ago",
    files: [{ path: "package.json", add: 4, del: 4, areas: ["dates"], covered: true }, { path: "pnpm-lock.yaml", add: 4, del: 4, areas: ["dates"], covered: true }],
    areas: [{ id: "dates", label: "Date formatting", tests: 9 }],
    factors: [{ label: "Minor version bump", weight: 5 }, { label: "Used in history & receipts", weight: 7 }],
    tests: [{ id: "TC-1078", title: "Transaction history filters by date range", area: "dates", reason: "Formats dates with date-fns", kind: "Direct", last: "Not run" }],
  },
];

const levelStyle: Record<Level, string> = {
  High: "border-fail/30 bg-fail/10 text-fail",
  Medium: "border-flaky/30 bg-flaky/10 text-flaky",
  Low: "border-pass/30 bg-pass/10 text-pass",
};

function ChecksIcon({ s }: { s: PR["checks"] }) {
  if (s === "running") return <Loader2 className="size-4 animate-spin text-run" aria-label="Checks running" />;
  if (s === "passed") return <CheckCircle2 className="size-4 text-pass" aria-label="Checks passed" />;
  return <XCircle className="size-4 text-fail" aria-label="Checks failed" />;
}

export function PrImpactView() {
  const router = useRouter();
  const [activeId, setActiveId] = React.useState(PRS[0].id);
  const [hoverArea, setHoverArea] = React.useState<string | null>(null);
  const [mode, setMode] = React.useState("smart");
  const pr = PRS.find((p) => p.id === activeId)!;
  const [picked, setPicked] = React.useState<string[]>(pr.tests.map((t) => t.id));
  React.useEffect(() => setPicked(pr.tests.map((t) => t.id)), [pr]);

  const count = mode === "smart" ? pr.selected : mode === "smoke" ? pr.selected + 52 : pr.total;
  const gaps = pr.files.filter((f) => !f.covered);
  const hl = (areas: string[]) => hoverArea !== null && areas.includes(hoverArea);

  return (
    <PageContainer wide>
      <PageHeader
        eyebrow={<span className="inline-flex items-center gap-1.5 rounded-sm bg-ai-soft px-2 py-0.5 text-2xs font-medium text-ai"><Sparkles className="size-3" /> Test Impact Analysis</span>}
        title="Pull Request Impact"
        description="Veriqa reads each PR diff, maps changed code to the tests that exercise it, and runs only what matters — with a risk score for reviewers."
        actions={<Button variant="secondary" onClick={() => router.push("/settings?tab=api")}><GitBranch /> Connect repository</Button>}
      />

      {/* PR list */}
      <div className="mb-5 grid gap-3 md:grid-cols-2 2xl:grid-cols-4">
        {PRS.map((p) => (
          <button
            key={p.id}
            onClick={() => setActiveId(p.id)}
            aria-pressed={activeId === p.id}
            className={cn("rounded-lg border bg-surface p-4 text-left transition-colors", activeId === p.id ? "border-primary ring-1 ring-primary/40" : "border-border hover:border-border-strong")}
          >
            <div className="flex items-center gap-2">
              <GitPullRequest className="size-4 text-pass" />
              <span className="font-mono text-xs text-muted-foreground">#{p.id}</span>
              <span className={cn("ml-auto inline-flex h-6 items-center rounded-md border px-2 text-xs font-semibold", levelStyle[p.level])}>Risk {p.risk}</span>
            </div>
            <div className="mt-2 line-clamp-2 text-sm font-medium leading-5">{p.title}</div>
            <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
              <Avatar name={p.author} size={18} />
              <span className="truncate">{p.author}</span>
              <span className="ml-auto inline-flex items-center gap-1.5"><ChecksIcon s={p.checks} /> <span className="tabular">{p.selected}</span>/<span className="tabular">{p.total.toLocaleString()}</span> tests</span>
            </div>
          </button>
        ))}
      </div>

      {/* Detail header */}
      <section className="mb-4 rounded-lg border border-border bg-surface p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span className="font-mono">#{pr.id}</span><span className="text-faint">·</span>{pr.project}<span className="text-faint">·</span>
              <span className="inline-flex items-center gap-1 font-mono"><GitBranch className="size-3.5" />{pr.branch} → main</span><span className="text-faint">·</span>
              <span className="text-pass">+{pr.add}</span><span className="text-fail">−{pr.del}</span><span className="text-faint">·</span>updated {pr.updated}
            </div>
            <h2 className="mt-1 text-lg font-semibold">{pr.title}</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" onClick={() => toast("Opens the PR on GitHub", { description: `aurora/vinapay#${pr.id}` })}><ExternalLink /> View on GitHub</Button>
            <Button onClick={() => toast.success(`Queued ${count.toLocaleString()} tests for #${pr.id}`, { description: `RUN-2483 · Staging · est. ${mode === "full" ? pr.duration[1] : pr.duration[0]}`, action: { label: "View", onClick: () => router.push("/executions") } })}>
              <Play /> Run {count.toLocaleString()} tests
            </Button>
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-md border border-border p-3">
            <div className="text-xs text-muted-foreground">Risk score</div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="tabular text-2xl font-semibold">{pr.risk}</span>
              <span className={cn("rounded-md border px-1.5 text-xs font-medium", levelStyle[pr.level])}>{pr.level}</span>
            </div>
            <div className="mt-2 flex h-1.5 gap-[2px] overflow-hidden rounded-full" aria-hidden>
              <span className="bg-pass" style={{ width: "33%", opacity: pr.risk > 0 ? 1 : 0.2 }} />
              <span className="bg-flaky" style={{ width: "33%", opacity: pr.risk > 33 ? 1 : 0.2 }} />
              <span className="bg-fail" style={{ width: "34%", opacity: pr.risk > 66 ? 1 : 0.2 }} />
            </div>
          </div>
          <div className="rounded-md border border-border p-3">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground"><ListChecks className="size-4" /> Tests selected</div>
            <div className="mt-1 text-2xl font-semibold"><span className="tabular">{pr.selected}</span><span className="text-base font-normal text-faint"> / {pr.total.toLocaleString()}</span></div>
            <div className="text-2xs text-faint">{((pr.selected / pr.total) * 100).toFixed(1)}% of the suite</div>
          </div>
          <div className="rounded-md border border-border p-3">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground"><Timer className="size-4" /> Estimated run time</div>
            <div className="mt-1 text-2xl font-semibold"><span className="tabular">{pr.duration[0]}</span></div>
            <div className="text-2xs text-pass">−{pr.duration[2]}% vs full suite ({pr.duration[1]})</div>
          </div>
          <div className="rounded-md border border-border p-3">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground"><AlertTriangle className="size-4" /> Coverage gaps</div>
            <div className={cn("mt-1 text-2xl font-semibold", gaps.length ? "text-flaky" : "text-pass")}>{gaps.length}</div>
            <div className="text-2xs text-faint">{gaps.length ? "changed files without tests" : "every changed file is tested"}</div>
          </div>
        </div>
      </section>

      <div className="mb-4 grid gap-4 2xl:grid-cols-[1.5fr_1fr]">
        {/* Impact map */}
        <section className="rounded-lg border border-border bg-surface">
          <header className="flex items-center justify-between border-b border-border px-4 py-3">
            <h3 className="text-sm font-semibold">Impact map</h3>
            <span className="text-xs text-muted-foreground">Hover an area to trace files → tests</span>
          </header>
          <div className="grid gap-3 p-4 md:grid-cols-[1.3fr_auto_1fr_auto_0.8fr] md:items-center">
            <div className="space-y-1.5">
              <div className="mb-1 text-2xs font-semibold uppercase tracking-wider text-faint">Changed files</div>
              {pr.files.map((f) => (
                <div key={f.path} className={cn("flex items-center gap-2 rounded-md border px-2.5 py-2 text-xs transition-colors", hl(f.areas) ? "border-primary bg-primary/10" : "border-border")}>
                  <FileCode2 className="size-4 shrink-0 text-faint" />
                  <span className="min-w-0 flex-1 truncate font-mono" title={f.path}>{f.path}</span>
                  {!f.covered && <AlertTriangle className="size-3.5 shrink-0 text-flaky" aria-label="No tests cover this file" />}
                  <span className="shrink-0 font-mono text-pass">+{f.add}</span>
                </div>
              ))}
            </div>
            <ArrowRight className="mx-auto hidden size-4 text-faint md:block" aria-hidden />
            <div className="space-y-1.5">
              <div className="mb-1 text-2xs font-semibold uppercase tracking-wider text-faint">Affected areas</div>
              {pr.areas.map((a) => (
                <div
                  key={a.id}
                  onMouseEnter={() => setHoverArea(a.id)}
                  onMouseLeave={() => setHoverArea(null)}
                  onFocus={() => setHoverArea(a.id)}
                  onBlur={() => setHoverArea(null)}
                  tabIndex={0}
                  className={cn("flex cursor-default items-center gap-2 rounded-md border px-2.5 py-2 text-sm transition-colors", hoverArea === a.id ? "border-primary bg-primary/10" : "border-border hover:border-border-strong")}
                >
                  <Layers className="size-4 text-faint" />
                  <span className="flex-1">{a.label}</span>
                </div>
              ))}
            </div>
            <ArrowRight className="mx-auto hidden size-4 text-faint md:block" aria-hidden />
            <div className="space-y-1.5">
              <div className="mb-1 text-2xs font-semibold uppercase tracking-wider text-faint">Impacted tests</div>
              {pr.areas.map((a) => (
                <div key={a.id} className={cn("flex items-center justify-between rounded-md border px-2.5 py-2 text-sm transition-colors", hoverArea === a.id ? "border-primary bg-primary/10" : "border-border")}>
                  <span className="text-muted-foreground">tests</span>
                  <span className="tabular font-semibold">{a.tests}</span>
                </div>
              ))}
            </div>
          </div>
          {gaps.length > 0 && (
            <div className="flex flex-wrap items-center gap-3 border-t border-border bg-flaky/5 px-4 py-3 text-sm">
              <AlertTriangle className="size-4 text-flaky" />
              <span className="flex-1"><span className="font-mono text-xs">{gaps.map((g) => g.path.split("/").pop()).join(", ")}</span> {gaps.length > 1 ? "have" : "has"} no tests.</span>
              <Button size="sm" variant="ai" onClick={() => router.push("/test-generator")}><Sparkles /> Generate tests</Button>
            </div>
          )}
        </section>

        {/* Risk factors (AI) + bot comment */}
        <div className="space-y-4">
          <section className="ai-dashed rounded-lg p-4">
            <h3 className="mb-3 flex items-center gap-1.5 text-2xs font-semibold uppercase tracking-wider text-ai"><Sparkles className="size-4" /> Why this risk score · AI estimate</h3>
            <ul className="space-y-2.5">
              {pr.factors.map((f) => (
                <li key={f.label} className="grid grid-cols-[1fr_96px_36px] items-center gap-3 text-sm">
                  <span>{f.label}</span>
                  <span className="h-1.5 overflow-hidden rounded-full bg-ai/15"><span className={cn("block h-full rounded-full", f.weight < 0 ? "bg-pass" : "bg-ai")} style={{ width: `${Math.min(100, Math.abs(f.weight) * 3)}%` }} /></span>
                  <span className={cn("tabular text-right text-xs font-medium", f.weight < 0 ? "text-pass" : "text-ai")}>{f.weight > 0 ? "+" : ""}{f.weight}</span>
                </li>
              ))}
            </ul>
          </section>
          <section className="rounded-lg border border-border bg-surface">
            <header className="flex items-center gap-2 border-b border-border px-4 py-2.5 text-xs text-muted-foreground">
              <LogoMark className="size-5" />
              <span className="font-medium text-foreground">veriqa-bot</span> commented on #{pr.id} · preview
            </header>
            <div className="space-y-2 p-4 text-sm">
              <div className="font-semibold">🧪 Veriqa impact analysis</div>
              <div>Risk <strong>{pr.risk} ({pr.level})</strong> · <strong>{pr.selected}</strong> of {pr.total.toLocaleString()} tests selected · est. {pr.duration[0]}</div>
              {gaps.length > 0 && <div className="text-flaky">⚠ {gaps.length} changed file{gaps.length > 1 ? "s" : ""} without tests</div>}
              <div className="flex items-center gap-1.5 text-muted-foreground"><ChecksIcon s={pr.checks} /> Check “Veriqa / impacted-tests” {pr.checks}</div>
            </div>
          </section>
        </div>
      </div>

      {/* Impacted tests */}
      <section className="rounded-lg border border-border bg-surface">
        <header className="flex flex-wrap items-center gap-3 border-b border-border px-4 py-3">
          <h3 className="text-sm font-semibold">Selected tests</h3>
          <Tabs value={mode} onValueChange={setMode}>
            <TabsList variant="segmented">
              <TabsTrigger value="smart">Smart ({pr.selected})</TabsTrigger>
              <TabsTrigger value="smoke">Smart + smoke ({pr.selected + 52})</TabsTrigger>
              <TabsTrigger value="full">Full suite ({pr.total.toLocaleString()})</TabsTrigger>
            </TabsList>
          </Tabs>
          <span className="ml-auto text-xs text-muted-foreground">Showing top matches · {picked.length} checked</span>
        </header>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="border-b border-border">
              <tr>
                <th className="w-10 pl-4"><span className="sr-only">Select</span></th>
                <Th>Test</Th>
                <Th>Why it&apos;s selected</Th>
                <Th>Link</Th>
                <Th>Last result</Th>
              </tr>
            </thead>
            <tbody>
              {pr.tests.map((t) => (
                <tr key={t.id} className="border-b border-border last:border-0 hover:bg-hover">
                  <td className="pl-4">
                    <Checkbox checked={picked.includes(t.id)} onCheckedChange={(v) => setPicked((xs) => (v ? [...xs, t.id] : xs.filter((x) => x !== t.id)))} aria-label={`Include ${t.id}`} />
                  </td>
                  <td className="px-3 py-3">
                    <button className="text-left" onClick={() => router.push(`/test-cases?open=${t.id}`)}>
                      <span className="mr-2 font-mono text-xs text-muted-foreground">{t.id}</span>
                      <span className="font-medium hover:underline">{t.title}</span>
                    </button>
                  </td>
                  <td className="px-3 py-3 text-muted-foreground">{t.reason}</td>
                  <td className="px-3 py-3">
                    <span className={cn("inline-flex h-6 items-center rounded-md border px-2 text-xs", t.kind === "Direct" ? "border-primary/40 text-run" : "border-border text-muted-foreground")}>{t.kind}</span>
                  </td>
                  <td className="px-3 py-3"><span className="inline-flex items-center gap-1.5 text-xs"><ResultIcon result={t.last} /> {t.last}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center gap-2 border-t border-border px-4 py-2.5 text-xs text-muted-foreground">
          <Clock className="size-3.5" /> Selection is computed from code coverage maps of the last 30 runs plus import graphs. Re-computed on every push.
        </div>
      </section>
    </PageContainer>
  );
}
