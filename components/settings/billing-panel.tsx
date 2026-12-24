"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, Check, Database, FolderKanban, Info, ListChecks, Loader2, Sparkles, TicketPercent, Users, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/controls";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip } from "@/components/ui/tooltip";
import { type CouponPreview, workspacesApi, type WorkspaceBillingOverview } from "@/lib/api/workspaces.api";
import { errorMessage } from "@/lib/api/client";
import { useRealtime } from "@/lib/realtime";
import { atLeast, PLAN_LABEL, useSession } from "@/lib/session";
import { t, timeAgo } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { AiModelCard } from "./ai-model-card";
import { PlanComparison } from "./plan-comparison";

const PLAN_RANK: Record<string, number> = {
  free: 0,
  team: 1,
  business: 2,
  enterprise: 3,
};

function fmtBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Number((bytes / (1024 * 1024 * 1024)).toFixed(2))} GB`;
}

function fmtVnd(amount: number | null) {
  if (amount === null) return t("Custom");
  if (amount === 0) return "0 ₫";
  return `${amount.toLocaleString("vi-VN")} ₫`;
}

function UsageCard({
  icon: Icon,
  label,
  value,
  limit,
  pct,
  subtext,
  accent,
  hint,
}: {
  icon: typeof Users;
  label: string;
  value: string;
  limit: string | null;
  pct: number | null;
  subtext?: string;
  accent?: boolean;
  /** Explains how the number is counted (an info icon with a tooltip). */
  hint?: string;
}) {
  const tone =
    pct === null ? ("bg-primary") : pct >= 95 ? "bg-fail-solid" : pct >= 80 ? "bg-warn" : "bg-primary";
  return (
    <div className="flex flex-col rounded-xl border border-border bg-surface p-4">
      <div className="flex items-center gap-2">
        <span className={cn("grid size-7 place-items-center rounded-lg", accent ? "bg-primary-soft text-primary dark:text-ring" : "bg-primary-soft text-primary")}>
          <Icon className="size-3.5" />
        </span>
        <span className="truncate text-xs font-medium text-muted-foreground">{label}</span>
        {hint && (
          <Tooltip content={hint}>
            <button type="button" className="ml-auto rounded-sm text-faint hover:text-foreground">
              <Info className="size-3.5" />
            </button>
          </Tooltip>
        )}
      </div>
      <div className="mt-3 flex flex-wrap items-baseline gap-x-1">
        <span className="tabular whitespace-nowrap text-xl font-semibold tracking-tight">{value}</span>
        <span className="tabular whitespace-nowrap text-xs text-faint">/ {limit ?? t("Unlimited")}</span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-elevated">
        <div className={cn("h-full rounded-full transition-all", tone)} style={{ width: `${pct === null ? 4 : Math.max(2, Math.min(100, pct))}%` }} />
      </div>
      {subtext && <div className="mt-2 text-2xs text-faint">{subtext}</div>}
    </div>
  );
}

/** Detailed features shown on each plan card (synced with WORKSPACE_PLANS and lib/access-matrix.ts). */
const PLAN_PITCH: Record<string, { tagline: string; plus: string[] }> = {
  free: {
    tagline: "For trying Veriqa on one project.",
    plus: [
      "1 project and 300 test cases",
      "Up to 3 editors, unlimited viewers",
      "Test cases, suites, Archive & import/export",
      "Manual runs, bugs and Playwright CI reporter",
      "AI test generation, failure analysis & assistant",
      "10 AI turns / month (Qwen 3.8 Flash)",
      "1 GB storage · 14-day retention",
    ],
  },
  team: {
    tagline: "For QA teams shipping every week.",
    plus: [
      "10 projects and 5,000 test cases",
      "Unlimited editors and viewers",
      "GitHub, Slack, Notion, Testomat.io & MCP Server",
      "Automation Scripts & PR Impact Analysis",
      "500 AI turns / month (shared workspace)",
      "AI models: Qwen 3.7 Plus, DeepSeek V4.1 Flash, Qwen 4 35B",
      "20 GB storage · 90-day retention",
    ],
  },
  business: {
    tagline: "For teams that automate and scale.",
    plus: [
      "Unlimited projects and test cases",
      "Self-Healing locators (auto PR fixes)",
      "Visual Regression (CI & monitored sites)",
      "Autonomous AI Explorer",
      "Per-project roles & hidden projects",
      "2,000 AI turns / month (shared workspace)",
      "AI models: Qwen 3.8 Max, Qwen 4 Max, Kimi K3.1 Pro",
      "100 GB storage · 1-year retention",
    ],
  },
  enterprise: {
    tagline: "For organisations with custom needs.",
    plus: [
      "Unlimited AI turns per month",
      "All AI models unlocked (incl. Claude Opus/Sonnet 5.5, GPT-6.2 Astra, Gemini 4 Argon)",
      "Enterprise single sign-on (SSO)",
      "Custom storage, limits and retention",
      "Contract, invoicing & dedicated support",
    ],
  },
};

export function BillingPanel() {
  const router = useRouter();
  const { workspace, refresh: refreshSession } = useSession();
  const [cycle, setCycle] = React.useState<"monthly" | "annual">("monthly");
  const [data, setData] = React.useState<WorkspaceBillingOverview | null>(null);
  const [error, setError] = React.useState("");
  const [busyPlan, setBusyPlan] = React.useState<string | null>(null);
  const [startingTrial, setStartingTrial] = React.useState(false);
  // a discount code: typed, then checked for each paid plan in the chosen billing cycle
  const [codeOpen, setCodeOpen] = React.useState(false);
  const [codeText, setCodeText] = React.useState("");
  const [code, setCode] = React.useState<string | null>(null);
  const [codeResult, setCodeResult] = React.useState<Partial<Record<"team" | "business", CouponPreview | string>>>({});
  const [checkingCode, setCheckingCode] = React.useState(false);

  const load = React.useCallback(async () => {
    if (!workspace) return;
    setError("");
    try {
      const res = await workspacesApi.billing(workspace.id);
      setData(res);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [workspace]);

  React.useEffect(() => {
    void load();
  }, [load]);

  useRealtime("workspace", () => {
    void load();
  });

  const checkCode = React.useCallback(
    async (value: string, forCycle: "monthly" | "annual") => {
      if (!workspace) return;
      setCheckingCode(true);
      const results = await Promise.all(
        (["team", "business"] as const).map((plan) =>
          workspacesApi
            .billingPreviewCoupon(workspace.id, { code: value, plan, cycle: forCycle })
            .then((r): [typeof plan, CouponPreview | string] => [plan, r])
            .catch((e: unknown): [typeof plan, CouponPreview | string] => [plan, errorMessage(e)]),
        ),
      );
      setCheckingCode(false);
      setCodeResult(Object.fromEntries(results));
      if (results.every(([, r]) => typeof r === "string")) {
        toast.error(String(results[0][1]));
        setCode(null);
      } else setCode(value);
    },
    [workspace],
  );
  React.useEffect(() => {
    if (code) void checkCode(code, cycle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cycle]);

  if (!workspace) return null;

  const canManage = atLeast(workspace.role, "admin");
  const basePlan = data?.plans.find((p) => p.id === (data?.plan ?? workspace.plan));
  // the workspace's own limits (the Veriqa team may have given it more than its plan)
  const activePlan = basePlan && data?.limits ? { ...basePlan, limits: data.limits } : basePlan;
  const u = data?.usage;

  const startCheckout = async (plan: "team" | "business") => {
    setBusyPlan(plan);
    try {
      const valid = code && typeof codeResult[plan] === "object" ? code : undefined;
      const order = await workspacesApi.billingCheckout(workspace.id, { plan, cycle, coupon: valid });
      if (order.status === "paid") {
        // nothing to pay (a 100 % code): the plan already started
        toast.success(t("{plan} is active — enjoy!", { plan: t(PLAN_LABEL[plan] ?? plan) }));
        setBusyPlan(null);
        setCode(null);
        setCodeResult({});
        await Promise.all([load(), refreshSession()]);
        return;
      }
      router.push(`/settings/billing/checkout?order=${order.orderCode}`);
    } catch (e) {
      toast.error(errorMessage(e));
      setBusyPlan(null);
    }
  };

  const startTrial = async () => {
    setStartingTrial(true);
    try {
      const updated = await workspacesApi.billingStartTrial(workspace.id);
      setData(updated);
      toast.success(t("14-day Business trial activated!"));
      await refreshSession();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setStartingTrial(false);
    }
  };

  const paidOrders = data?.orders.filter((o) => o.status === "paid") ?? [];

  const planId = data?.plan ?? workspace.plan;
  const nearLimit =
    !!data && !!u && !!activePlan && (
      (!!activePlan.limits.editors && u.editors / activePlan.limits.editors >= 0.8) ||
      (!!activePlan.limits.projects && u.projects / activePlan.limits.projects >= 0.8) ||
      (!!activePlan.limits.testCases && u.testCases / activePlan.limits.testCases >= 0.8) ||
      (!!u.ai.turnsLimit && u.ai.turnsUsed / u.ai.turnsLimit >= 0.8)
    );

  return (
    <div className="space-y-5">
      {/* Current plan */}
      <section className="relative overflow-hidden rounded-xl border border-border bg-surface">
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative flex flex-wrap items-start justify-between gap-6 px-6 py-6">
          <div className="min-w-0">
            <div className="text-2xs font-semibold uppercase tracking-wider text-faint">{t("Current plan")}</div>
            <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
              <h2 className="text-2xl font-semibold tracking-tight">{t(PLAN_LABEL[planId] ?? "Free")}</h2>
              {data?.planCycle === "trial" ? (
                <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-2xs font-semibold text-primary dark:text-ring">{t("14-day trial")}</span>
              ) : data?.planCycle ? (
                <span className="rounded-full bg-elevated px-2.5 py-0.5 text-2xs font-semibold text-muted-foreground">
                  {t(data.planCycle === "annual" ? "Annual" : "Monthly")}
                </span>
              ) : null}
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              {PLAN_PITCH[planId]?.tagline ? t(PLAN_PITCH[planId].tagline) : null}
              {data?.planExpiresAt && (
                <>
                  {" · "}
                  {data.planCycle === "trial" ? t("Ends") : t("Renews")} {new Date(data.planExpiresAt).toLocaleDateString()}
                </>
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {data?.trialAvailable && canManage && (
              <Button variant="secondary" disabled={startingTrial} onClick={() => void startTrial()}>
                {startingTrial ? <Loader2 className="animate-spin" /> : <Sparkles />}
                {t("Try Business free for 14 days")}
              </Button>
            )}
            {planId !== "enterprise" && canManage && (
              <Button
                variant={planId === "business" ? "secondary" : "default"}
                onClick={() => document.getElementById("plans")?.scrollIntoView({ behavior: "smooth" })}
              >
                {/* Business is the highest plan bought here: nothing above it to upgrade to */}
                {planId === "business" ? t("Change plan") : t("Upgrade plan")}
              </Button>
            )}
          </div>
        </div>

        <div className="relative border-t border-border px-6 py-5">
          {nearLimit && (
            <div className="mb-4 flex items-center gap-2 rounded-lg border border-warn/30 bg-warn/10 px-3.5 py-2.5 text-xs text-warn">
              <AlertTriangle className="size-4 shrink-0" />
              <span>{t("You're approaching your plan limits. Upgrade below to keep your team unblocked.")}</span>
            </div>
          )}
          {error ? (
            <p className="text-sm text-fail">{error}</p>
          ) : !data || !u || !activePlan ? (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
              {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
              <UsageCard
                icon={Users}
                label={t("Editors")}
                value={String(u.editors)}
                limit={activePlan.limits.editors ? String(activePlan.limits.editors) : null}
                pct={activePlan.limits.editors ? (u.editors / activePlan.limits.editors) * 100 : null}
                subtext={t("{0} viewers (free)", { 0: String(u.viewers) })}
              />
              <UsageCard
                icon={FolderKanban}
                label={t("Active projects")}
                value={String(u.projects)}
                limit={activePlan.limits.projects ? String(activePlan.limits.projects) : null}
                pct={activePlan.limits.projects ? (u.projects / activePlan.limits.projects) * 100 : null}
                subtext={u.archivedProjects ? t("{0} archived", { 0: String(u.archivedProjects) }) : t("No archived projects")}
              />
              <UsageCard
                icon={ListChecks}
                label={t("Test cases")}
                value={u.testCases.toLocaleString()}
                limit={activePlan.limits.testCases ? activePlan.limits.testCases.toLocaleString() : null}
                pct={activePlan.limits.testCases ? (u.testCases / activePlan.limits.testCases) * 100 : null}
                subtext={t("Across active & archived projects")}
              />
              <UsageCard
                icon={Sparkles}
                accent
                label={t("AI turns (this month)")}
                value={String(u.ai.turnsUsed)}
                limit={u.ai.turnsLimit !== null ? u.ai.turnsLimit.toLocaleString() : null}
                pct={u.ai.turnsLimit ? (u.ai.turnsUsed / u.ai.turnsLimit) * 100 : null}
                subtext={t("{0} AI runs this month", { 0: String(u.ai.jobsThisMonth) })}
                hint={t("Most AI actions count as 1 turn. An assistant message counts as 0.2, so the total can have a decimal; an AI Explorer run counts as 10.")}
              />
              <UsageCard
                icon={Database}
                label={t("Storage used")}
                value={fmtBytes(u.storage.usedBytes)}
                limit={activePlan.limits.storageBytes ? fmtBytes(activePlan.limits.storageBytes) : null}
                pct={activePlan.limits.storageBytes ? (u.storage.usedBytes / activePlan.limits.storageBytes) * 100 : null}
                subtext={t("{0}d retention", { 0: activePlan.limits.retentionDays ? String(activePlan.limits.retentionDays) : "∞" })}
              />
            </div>
          )}
        </div>
        <div className="relative flex items-center gap-2 border-t border-border bg-elevated/30 px-6 py-2.5 text-xs text-muted-foreground">
          <Info className="size-3.5 shrink-0 text-faint" />
          {data?.billingAvailable
            ? t("Instant bank transfer via VietQR.")
            : data?.sandboxAvailable
              ? t("Test billing mode — click confirm below to preview plan upgrades.")
              : t("Online billing is currently unavailable.")}
        </div>
      </section>

      {/* Workspace AI Model selector (gated by plan; Enterprise = all models + unlimited) */}
      <AiModelCard planKey={planId} />

      {/* Plans */}
      {data && (
        <section id="plans" className="scroll-mt-6 rounded-xl border border-border bg-surface">
          <div className="flex flex-wrap items-end justify-between gap-3 px-6 pt-6">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">{t("Choose a plan")}</h2>
              <p className="mt-0.5 text-sm text-muted-foreground">
                {t("One price for the whole workspace. Paid plans include unlimited editors and viewers.")}
              </p>
            </div>
            <Tabs value={cycle} onValueChange={(v) => setCycle(v as "monthly" | "annual")}>
              <TabsList variant="segmented">
                <TabsTrigger value="monthly">{t("Monthly")}</TabsTrigger>
                <TabsTrigger value="annual">
                  {t("Annual")}
                  <span className="ml-1.5 rounded-full bg-pass/15 px-1.5 text-[10px] font-semibold text-pass">−17%</span>
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
          {canManage && (data.billingAvailable || data.sandboxAvailable) && (
            <div className="px-6 pt-4">
              {code ? (
                <div className="inline-flex flex-wrap items-center gap-2 rounded-xl border border-pass/30 bg-pass/[0.07] px-3 py-2 text-sm">
                  <TicketPercent className="size-4 text-pass" />
                  <span className="font-mono font-semibold tracking-wider">{code}</span>
                  <span className="text-muted-foreground">
                    {(["team", "business"] as const)
                      .map((pl) => {
                        const r = codeResult[pl];
                        return typeof r === "object" ? t("{plan}: −{x}", { plan: t(PLAN_LABEL[pl] ?? pl), x: fmtVnd(r.discountVnd) }) : null;
                      })
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                  <button
                    onClick={() => {
                      setCode(null);
                      setCodeResult({});
                      setCodeText("");
                    }}
                    aria-label={t("Remove the code")}
                    className="rounded-md p-0.5 text-muted-foreground hover:text-foreground"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
              ) : codeOpen ? (
                <form
                  className="flex max-w-md items-center gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (codeText.trim()) void checkCode(codeText.trim().toUpperCase(), cycle);
                  }}
                >
                  <input
                    autoFocus
                    value={codeText}
                    onChange={(e) => setCodeText(e.target.value.toUpperCase())}
                    placeholder={t("Discount code")}
                    aria-label={t("Discount code")}
                    maxLength={32}
                    className="h-9 flex-1 rounded-lg border border-border bg-surface px-3 font-mono text-sm uppercase tracking-wider outline-none focus:border-primary"
                  />
                  <Button type="submit" size="sm" variant="secondary" disabled={!codeText.trim() || checkingCode}>
                    {checkingCode && <Loader2 className="animate-spin" />} {t("Apply")}
                  </Button>
                </form>
              ) : (
                <button onClick={() => setCodeOpen(true)} className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">
                  <TicketPercent className="size-4" /> {t("Have a discount code?")}
                </button>
              )}
            </div>
          )}
          <div className="grid gap-4 p-6 md:grid-cols-2 xl:grid-cols-4">
            {data.plans.map((p, idx) => {
              const isCurrent = p.id === data.plan;
              const isLowerTier = (PLAN_RANK[p.id] ?? 0) < (PLAN_RANK[data.plan] ?? 0);
              const isPaidCurrent = isCurrent && data.planCycle !== "trial";
              const price = cycle === "annual" ? p.annualMonthlyPriceVnd : p.monthlyPriceVnd;
              const deal = code && (p.id === "team" || p.id === "business") ? codeResult[p.id] : undefined;
              const dealOk = typeof deal === "object" ? deal : null;
              const featured = p.id === "business";
              const pitch = PLAN_PITCH[p.id];
              const prev = idx > 0 ? data.plans[idx - 1] : null;
              const canBuy = (p.id === "team" || p.id === "business") && canManage && (data.billingAvailable || data.sandboxAvailable);
              return (
                <div
                  key={p.id}
                  className={cn(
                    "relative flex flex-col rounded-2xl border p-5 transition",
                    featured ? "border-primary shadow-lg shadow-primary/10" : "border-border",
                    isCurrent && !featured && "border-foreground/30",
                  )}
                >
                  {featured && (
                    <span className="absolute -top-2.5 left-5 rounded-full bg-primary px-2.5 py-0.5 text-2xs font-semibold text-primary-foreground">
                      {t("Most popular")}
                    </span>
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-base font-semibold">{t(p.name)}</span>
                    {isCurrent && (
                      <span className="rounded-full bg-elevated px-2 py-0.5 text-2xs font-semibold text-foreground">{t("Current")}</span>
                    )}
                  </div>
                  <p className="mt-1 min-h-10 text-xs leading-5 text-muted-foreground">{pitch ? t(pitch.tagline) : null}</p>

                  <div className="mt-4 flex flex-wrap items-baseline gap-x-1">
                    <span className="tabular whitespace-nowrap text-3xl font-bold tracking-tight">{price === null ? t("Custom") : fmtVnd(price)}</span>
                    {price !== null && price > 0 && <span className="whitespace-nowrap text-xs text-muted-foreground">{t("/ workspace / mo")}</span>}
                  </div>
                  {dealOk && (
                    <div className="mt-1 inline-flex items-center gap-1.5 rounded-md bg-pass/10 px-2 py-0.5 text-xs font-semibold text-pass">
                      <TicketPercent className="size-3.5" /> {dealOk.amountVnd === 0 ? t("Free with {code}", { code: dealOk.code }) : cycle === "annual" ? t("{x} for the year with {code}", { x: fmtVnd(dealOk.amountVnd), code: dealOk.code }) : t("{x} with {code}", { x: fmtVnd(dealOk.amountVnd), code: dealOk.code })}
                    </div>
                  )}
                  {typeof deal === "string" && <div className="mt-1 text-xs text-muted-foreground">{t("The code does not apply here")}</div>}
                  <div className="mt-1 h-4 text-2xs text-faint">
                    {cycle === "annual" && price ? t("{0} billed yearly", { 0: fmtVnd((p.monthlyPriceVnd ?? 0) * 10) }) : p.id === "free" ? t("Free forever") : p.id === "enterprise" ? t("Tailored to your team") : t("Billed monthly")}
                  </div>

                  <div className="mt-4">
                    {p.id === "enterprise" ? (
                      <Button asChild variant="outline" className="w-full">
                        <Link href="/contact">{t("Contact sales")}</Link>
                      </Button>
                    ) : p.id === "free" || isLowerTier ? (
                      <Button variant="outline" className="w-full" disabled>
                        {isCurrent ? t("Current plan") : t("Included in {plan}", { plan: t(PLAN_LABEL[data.plan] ?? data.plan) })}
                      </Button>
                    ) : canBuy ? (
                      <Button
                        variant={featured && !isPaidCurrent ? "default" : "outline"}
                        className="w-full"
                        disabled={busyPlan !== null}
                        onClick={() => void startCheckout(p.id as "team" | "business")}
                      >
                        {busyPlan === p.id && <Loader2 className="animate-spin" />}
                        {isPaidCurrent ? t("Extend / Renew") : t("Upgrade to {plan}", { plan: t(p.name) })}
                      </Button>
                    ) : (
                      <Button variant="outline" className="w-full" disabled>
                        {isCurrent ? t("Current plan") : t("Ask an admin to upgrade")}
                      </Button>
                    )}
                  </div>

                  <div className="mt-5 border-t border-border pt-4">
                    <div className="mb-2.5 text-xs font-medium text-foreground">
                      {prev ? t("Everything in {plan}, plus:", { plan: t(prev.name) }) : t("Includes:")}
                    </div>
                    <ul className="space-y-2 text-xs">
                      {(pitch?.plus ?? []).map((f) => (
                        <li key={f} className="flex items-start gap-2">
                          <Check className="mt-0.5 size-3.5 shrink-0 text-pass" strokeWidth={2.5} />
                          <span>{t(f)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <PlanComparison current={String(data?.plan ?? workspace?.plan ?? "free")} />

      {/* Payment history (completed transfers only) */}
      {paidOrders.length > 0 && (
        <section className="rounded-xl border border-border bg-surface">
          <div className="border-b border-border px-5 py-4">
            <h2 className="text-sm font-semibold">{t("Payment history")}</h2>
          </div>
          <div className="divide-y divide-border">
            {paidOrders.map((o) => (
              <div key={o.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-xs">
                <div className="space-y-0.5">
                  <div className="font-medium">
                    #{o.orderCode} · {t(PLAN_LABEL[o.plan] ?? o.plan)} ({t(o.cycle === "annual" ? "Annual" : "Monthly")})
                  </div>
                  <div className="text-muted-foreground">
                    {timeAgo(o.paidAt ?? o.createdAt)}
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="tabular font-semibold">{fmtVnd(o.amountVnd)}</span>
                  <span className="rounded-full bg-pass/15 px-2 py-0.5 text-2xs font-semibold text-pass">
                    {t("Paid")}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
