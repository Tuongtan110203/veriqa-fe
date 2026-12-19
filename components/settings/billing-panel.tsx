"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, Check, Database, FolderKanban, Info, ListChecks, Loader2, Minus, Sparkles, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Progress, Skeleton } from "@/components/ui/controls";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { workspacesApi, type WorkspaceBillingOverview, type WorkspaceBillingPlan } from "@/lib/api/workspaces.api";
import { errorMessage } from "@/lib/api/client";
import { useRealtime } from "@/lib/realtime";
import { atLeast, PLAN_LABEL, useSession } from "@/lib/session";
import { t, timeAgo } from "@/lib/i18n";
import { cn } from "@/lib/utils";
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
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function fmtVnd(amount: number | null) {
  if (amount === null) return t("Custom");
  if (amount === 0) return "0 ₫";
  return `${amount.toLocaleString("vi-VN")} ₫`;
}

function UsageCard({
  icon: Icon,
  label,
  valueText,
  pct,
  subtext,
  accent,
}: {
  icon: typeof Users;
  label: string;
  valueText: string;
  pct: number | null;
  subtext?: string;
  accent?: boolean;
}) {
  const barTone =
    pct === null
      ? "bg-primary"
      : pct >= 95
        ? "bg-fail-solid"
        : pct >= 80
          ? "bg-warn"
          : accent
            ? "bg-ai"
            : "bg-primary";
  return (
    <div className="flex flex-col gap-2.5 rounded-xl border border-border bg-elevated/35 p-4">
      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5 font-medium">
          <Icon className={cn("size-3.5", accent ? "text-ai" : "text-faint")} />
          {label}
        </span>
        {pct !== null && <span className="tabular text-2xs font-medium text-faint">{Math.min(100, Math.round(pct))}%</span>}
      </div>
      <div className="tabular text-base font-semibold tracking-tight">{valueText}</div>
      {pct !== null && <Progress value={Math.min(100, pct)} indicatorClassName={barTone} />}
      {subtext && <div className="text-2xs text-muted-foreground">{subtext}</div>}
    </div>
  );
}

const FEATURE_ROWS: Array<{ key: keyof WorkspaceBillingPlan["features"]; label: string }> = [
  { key: "core", label: "Test cases, manual runs, bugs, CI reporter" },
  { key: "aiAssistant", label: "AI test generation, failure analysis & assistant" },
  { key: "integrations", label: "GitHub, Slack, Notion & MCP Server" },
  { key: "automation", label: "Automation Scripts & PR Impact Analysis" },
  { key: "selfHealing", label: "Self-Healing, Visual Regression & AI Explorer" },
  { key: "projectRoles", label: "Per-project roles & access control" },
  { key: "sso", label: "Enterprise SSO & dedicated support" },
];

export function BillingPanel() {
  const router = useRouter();
  const { workspace, refresh: refreshSession } = useSession();
  const [cycle, setCycle] = React.useState<"monthly" | "annual">("monthly");
  const [data, setData] = React.useState<WorkspaceBillingOverview | null>(null);
  const [error, setError] = React.useState("");
  const [busyPlan, setBusyPlan] = React.useState<string | null>(null);
  const [startingTrial, setStartingTrial] = React.useState(false);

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

  if (!workspace) return null;

  const canManage = atLeast(workspace.role, "admin");
  const activePlan = data?.plans.find((p) => p.id === (data?.plan ?? workspace.plan));
  const u = data?.usage;

  const startCheckout = async (plan: "team" | "business") => {
    setBusyPlan(plan);
    try {
      const order = await workspacesApi.billingCheckout(workspace.id, { plan, cycle });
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

  return (
    <div className="space-y-5">
      {/* Current plan & live usage */}
      <section className="rounded-xl border border-border bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-semibold">{t("Current plan")}</h2>
              <span className="inline-flex h-5 items-center rounded-full bg-primary-soft px-2.5 text-2xs font-semibold text-primary">
                {t(PLAN_LABEL[data?.plan ?? workspace.plan] ?? "Free")}
              </span>
              {data?.planCycle === "trial" && (
                <span className="inline-flex h-5 items-center rounded-full bg-elevated px-2.5 text-2xs font-semibold text-foreground">
                  {t("14-day trial")}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t("This workspace is on the {plan} plan.", { plan: t(PLAN_LABEL[data?.plan ?? workspace.plan]!) })}
              {data?.planExpiresAt && ` · ${data.planCycle === "trial" ? t("Ends") : t("Renews")} ${new Date(data.planExpiresAt).toLocaleDateString()}`}
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-border bg-elevated/50 px-3 py-1.5 text-xs text-muted-foreground">
            <Info className="size-3.5 shrink-0 text-faint" />
            <span>
              {data?.billingAvailable
                ? t("Instant bank transfer via VietQR.")
                : data?.sandboxAvailable
                  ? t("Test billing mode — click confirm below to preview plan upgrades.")
                  : t("Online billing is currently unavailable.")}
            </span>
          </div>
        </div>

        <div className="p-5">
          {data?.trialAvailable && canManage && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-elevated/40 px-4 py-3">
              <div className="text-xs">
                <div className="font-semibold text-foreground">{t("Try Business free for 14 days")}</div>
                <div className="mt-0.5 text-muted-foreground">
                  {t("Unlock unlimited projects, Self-Healing, Visual Regression and AI Explorer with no card required.")}
                </div>
              </div>
              <Button size="sm" variant="secondary" disabled={startingTrial} onClick={() => void startTrial()}>
                {startingTrial && <Loader2 className="animate-spin" />}
                {t("Start 14-day trial")}
              </Button>
            </div>
          )}
          {data && u && activePlan && (
            (activePlan.limits.editors && u.editors / activePlan.limits.editors >= 0.8) ||
            (activePlan.limits.projects && u.projects / activePlan.limits.projects >= 0.8) ||
            (activePlan.limits.testCases && u.testCases / activePlan.limits.testCases >= 0.8) ||
            (u.ai.turnsLimit && u.ai.turnsUsed / u.ai.turnsLimit >= 0.8)
          ) && (
            <div className="mb-4 flex items-center gap-2 rounded-lg border border-warn/30 bg-warn/10 px-3.5 py-2.5 text-xs text-warn">
              <AlertTriangle className="size-4 shrink-0" />
              <span>{t("You're approaching your plan limits. Upgrade below to keep your team unblocked.")}</span>
            </div>
          )}
          {error ? (
            <p className="text-sm text-fail">{error}</p>
          ) : !data || !u || !activePlan ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              <UsageCard
                icon={Users}
                label={t("Editors")}
                valueText={
                  activePlan.limits.editors
                    ? `${u.editors} / ${activePlan.limits.editors}`
                    : `${u.editors} (${t("Unlimited")})`
                }
                pct={activePlan.limits.editors ? (u.editors / activePlan.limits.editors) * 100 : null}
                subtext={t("{0} viewers (free)", { 0: String(u.viewers) })}
              />
              <UsageCard
                icon={FolderKanban}
                label={t("Active projects")}
                valueText={
                  activePlan.limits.projects
                    ? `${u.projects} / ${activePlan.limits.projects}`
                    : `${u.projects} (${t("Unlimited")})`
                }
                pct={activePlan.limits.projects ? (u.projects / activePlan.limits.projects) * 100 : null}
                subtext={u.archivedProjects ? t("{0} archived", { 0: String(u.archivedProjects) }) : t("No archived projects")}
              />
              <UsageCard
                icon={ListChecks}
                label={t("Test cases")}
                valueText={
                  activePlan.limits.testCases
                    ? `${u.testCases.toLocaleString()} / ${activePlan.limits.testCases.toLocaleString()}`
                    : `${u.testCases.toLocaleString()} (${t("Unlimited")})`
                }
                pct={activePlan.limits.testCases ? (u.testCases / activePlan.limits.testCases) * 100 : null}
                subtext={t("Across active & archived projects")}
              />
              <UsageCard
                icon={Sparkles}
                accent
                label={t("AI turns (this month)")}
                valueText={
                  u.ai.turnsLimit !== null
                    ? `${u.ai.turnsUsed} / ${u.ai.turnsLimit}`
                    : `${u.ai.turnsUsed} (${t("Custom")})`
                }
                pct={u.ai.turnsLimit ? (u.ai.turnsUsed / u.ai.turnsLimit) * 100 : null}
                subtext={
                  u.ai.budgetUsd !== null
                    ? t("{0} AI runs · ${1} / ${2} budget", {
                        0: String(u.ai.jobsThisMonth),
                        1: u.ai.usedUsd.toFixed(2),
                        2: u.ai.budgetUsd.toFixed(2),
                      })
                    : t("{0} AI runs this month", { 0: String(u.ai.jobsThisMonth) })
                }
              />
              <UsageCard
                icon={Database}
                label={t("Storage used")}
                valueText={
                  activePlan.limits.storageBytes
                    ? `${fmtBytes(u.storage.usedBytes)} / ${fmtBytes(activePlan.limits.storageBytes)}`
                    : fmtBytes(u.storage.usedBytes)
                }
                pct={activePlan.limits.storageBytes ? (u.storage.usedBytes / activePlan.limits.storageBytes) * 100 : null}
                subtext={t(u.storage.fileCount === 1 ? "{0} stored file · {1}d retention" : "{0} stored files · {1}d retention", {
                  0: String(u.storage.fileCount),
                  1: activePlan.limits.retentionDays ? String(activePlan.limits.retentionDays) : "∞",
                })}
              />
            </div>
          )}
        </div>
      </section>

      {/* Tier catalog */}
      {data && (
        <section className="rounded-xl border border-border bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold">{t("Plans & limits")}</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {t("Priced per editor per month. Viewers (PMs, stakeholders) are always free.")}
              </p>
            </div>
            <Tabs value={cycle} onValueChange={(v) => setCycle(v as "monthly" | "annual")}>
              <TabsList variant="segmented">
                <TabsTrigger value="monthly">{t("Monthly")}</TabsTrigger>
                <TabsTrigger value="annual">{t("Annual (2 months free)")}</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
          <div className="grid gap-3 p-5 md:grid-cols-2 xl:grid-cols-4">
            {data.plans.map((p) => {
              const isCurrent = p.id === data.plan;
              const currentRank = PLAN_RANK[data.plan] ?? 0;
              const cardRank = PLAN_RANK[p.id] ?? 0;
              const isLowerTier = cardRank < currentRank;
              const isPaidCurrent = isCurrent && data.planCycle !== "trial";
              const price = cycle === "annual" ? p.annualMonthlyPriceVnd : p.monthlyPriceVnd;
              return (
                <div
                  key={p.id}
                  className={cn(
                    "flex flex-col rounded-xl border p-4 transition",
                    isCurrent ? "border-primary bg-primary-soft/20 shadow-sm" : "border-border bg-surface",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold">{t(p.name)}</span>
                    {isCurrent && (
                      <span className="rounded-full bg-primary px-2 py-0.5 text-2xs font-semibold text-primary-foreground">
                        {t("Current")}
                      </span>
                    )}
                  </div>
                  <div className="mt-2 flex items-baseline gap-1">
                    <span className="tabular text-xl font-bold tracking-tight">{fmtVnd(price)}</span>
                    {price !== null && price > 0 && (
                      <span className="text-xs text-muted-foreground">{t("/ editor / mo")}</span>
                    )}
                  </div>
                  <div className="mt-1 min-h-4 text-2xs text-faint">
                    {p.minEditors ? t("Minimum {0} editors", { 0: String(p.minEditors) }) : p.id === "free" ? t("Up to 3 editors") : p.id === "enterprise" ? t("Tailored limits") : t("Unlimited editors")}
                  </div>

                  <div className="mt-3 space-y-1 border-t border-border pt-3 text-xs text-muted-foreground">
                    <div className="flex justify-between">
                      <span>{t("Projects")}</span>
                      <span className="font-medium text-foreground">{p.limits.projects ?? t("Unlimited")}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>{t("Test cases")}</span>
                      <span className="font-medium text-foreground">{p.limits.testCases?.toLocaleString() ?? t("Unlimited")}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>{t("AI turns / mo")}</span>
                      <span className="font-medium text-foreground">
                        {p.limits.aiTurnsPerMonth === null
                          ? t("Custom")
                          : p.limits.aiTurnsPerEditor
                            ? t("{0} / editor", { 0: String(p.limits.aiTurnsPerMonth) })
                            : p.limits.aiTurnsPerMonth}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>{t("Storage")}</span>
                      <span className="font-medium text-foreground">{p.limits.storageBytes ? fmtBytes(p.limits.storageBytes) : t("Custom")}</span>
                    </div>
                  </div>

                  <ul className="mt-3 flex-1 space-y-1.5 border-t border-border pt-3 text-xs">
                    {FEATURE_ROWS.map((f) => {
                      const on = p.features[f.key];
                      return (
                        <li key={f.key} className={cn("flex items-start gap-2", on ? "text-foreground" : "text-faint")}>
                          {on ? <Check className="mt-0.5 size-3.5 shrink-0 text-pass" /> : <Minus className="mt-0.5 size-3.5 shrink-0 text-faint" />}
                          <span>{t(f.label)}</span>
                        </li>
                      );
                    })}
                  </ul>

                  {p.id === "free" && (
                    <Button size="sm" variant="outline" className="mt-4 w-full" disabled>
                      {isCurrent ? t("Current plan") : t("Included")}
                    </Button>
                  )}
                  {(p.id === "team" || p.id === "business") && canManage && (data.billingAvailable || data.sandboxAvailable) && (
                    isLowerTier ? (
                      <Button size="sm" variant="outline" className="mt-4 w-full" disabled>
                        {t("Included in {plan}", { plan: t(PLAN_LABEL[data.plan] ?? data.plan) })}
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant={isPaidCurrent ? "outline" : "default"}
                        className="mt-4 w-full"
                        disabled={busyPlan !== null}
                        onClick={() => void startCheckout(p.id as "team" | "business")}
                      >
                        {busyPlan === p.id && <Loader2 className="animate-spin" />}
                        {isPaidCurrent ? t("Extend / Renew") : t("Upgrade plan")}
                      </Button>
                    )
                  )}
                  {p.id === "enterprise" && (
                    <Button asChild size="sm" variant="outline" className="mt-4 w-full">
                      <Link href="/contact">{t("Contact us")}</Link>
                    </Button>
                  )}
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
                    {t(o.editorsBilled === 1 ? "{0} editor" : "{0} editors", { 0: String(o.editorsBilled) })} · {timeAgo(o.paidAt ?? o.createdAt)}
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
