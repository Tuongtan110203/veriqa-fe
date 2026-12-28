"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, Bot, CalendarClock, CircleCheck, CircleDollarSign, Headset, type LucideIcon, Receipt, Repeat, ServerCrash, Users } from "lucide-react";
import { actionName } from "@/components/admin/admin-actions";
import { useAdmin } from "@/components/admin/admin-shell";
import { ChartTabs, Donut, Funnel, PALETTE, RankBars, TrendArea, TrendBars } from "@/components/admin/charts";
import { AdminPage, Avatar, Card, KpiCard, Loading, Pill, Segmented, fmtAgo, fmtNum, fmtUsd, fmtVnd, planColor, statusColor, useAdminItem } from "@/components/admin/ui";
import { type AdminActionRow, type Health, type Overview, adminApi } from "@/lib/api/admin.api";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type Range = "7" | "30" | "90";
type Growth = "signUps" | "activeUsers" | "workspaces" | "projects";

const PLAN_COLORS = { free: "#94a3b8", team: "#6366f1", business: "#8b5cf6", enterprise: "#0ea5e9" };
const AI_KINDS: Record<string, string> = { pr_impact: "PR Impact", test_generation: "Test generation", requirement_analysis: "Requirement analysis", failure_analysis: "Failure analysis", script_generation: "Script generation", locator_healing: "Self-healing", visual_classification: "Visual regression", explorer: "AI Explorer", assistant: "Assistant" };
const sum = <T,>(rows: T[], f: (r: T) => number) => rows.reduce((n, r) => n + (Number(f(r)) || 0), 0);
const kVnd = (v: number | string) => (Number(v) >= 1_000_000 ? `${(Number(v) / 1_000_000).toFixed(1)}M` : Number(v) >= 1000 ? `${Math.round(Number(v) / 1000)}k` : String(v));
const greeting = () => {
  const h = new Date().getHours();
  return t(h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening");
};
const More = ({ href, label }: { href: string; label: string }) => (
  <Link href={href} className="inline-flex items-center gap-1 text-[0.8125rem] font-medium text-primary hover:underline">
    {label} <ArrowUpRight className="size-3.5" />
  </Link>
);

/** What needs the admin now: each tile links to where it is handled; calm when there is nothing. */
function Attention({ a }: { a: Overview["attention"] }) {
  const items: { n: number; label: string; hint: string; href: string; icon: LucideIcon; tone: "rose" | "amber" | "indigo" }[] = [
    { n: a.supportWaiting + a.supportReplied, label: t("Customers waiting"), hint: a.supportReplied ? t("{n} wrote again", { n: a.supportReplied }) : t("in the support inbox"), href: "/admin/support", icon: Headset, tone: "rose" },
    { n: a.ordersPending, label: t("Orders not paid"), hint: t("check the bank if they say they paid"), href: "/admin/billing", icon: Receipt, tone: "amber" },
    { n: a.serverErrors24h + a.otherErrors24h, label: t("Errors today"), hint: a.serverErrors24h ? t("{n} seen by customers", { n: a.serverErrors24h }) : t("emails, webhooks, AI"), href: "/admin/errors", icon: ServerCrash, tone: "rose" },
    { n: a.plansEnding7d, label: t("Plans ending in 7 days"), hint: a.trials ? t("{n} on a trial", { n: a.trials }) : t("a nudge may keep them"), href: "/admin/workspaces", icon: CalendarClock, tone: "indigo" },
  ];
  if (!items.some((i) => i.n > 0))
    return (
      <div className="anim-fade-up flex items-center gap-3 rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.06] px-5 py-3.5">
        <CircleCheck className="size-5 shrink-0 text-emerald-600" />
        <p className="text-[0.875rem]">
          <span className="font-semibold text-emerald-700 dark:text-emerald-300">{t("All clear.")}</span> <span className="text-muted-foreground">{t("Nobody is waiting, no unpaid orders, no errors today.")}</span>
        </p>
      </div>
    );
  const tone = { rose: "bg-rose-500 text-white", amber: "bg-amber-500 text-white", indigo: "bg-blue-500 text-white" };
  return (
    <div className="anim-fade-up rounded-2xl border border-border/80 bg-surface p-1.5 shadow-[0_1px_2px_rgb(16_24_40/0.04)]">
      <p className="px-3.5 pb-1.5 pt-2 text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-faint">{t("Needs you")}</p>
      <div className="grid gap-1.5 sm:grid-cols-2 xl:grid-cols-4">
        {items.map((i) => (
          <Link key={i.label} href={i.href} className={cn("group flex items-center gap-3 rounded-xl px-3.5 py-3 transition-colors", i.n ? "hover:bg-elevated/70" : "opacity-55 hover:opacity-100")}>
            <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", i.n ? tone[i.tone] : "bg-elevated text-faint")}>
              {i.n ? <span className="text-[0.9375rem] font-bold tabular">{i.n}</span> : <i.icon className="size-4" />}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[0.84375rem] font-semibold">{i.label}</span>
              <span className="block truncate text-xs text-muted-foreground">{i.hint}</span>
            </span>
            <ArrowUpRight className="size-4 text-faint transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary" />
          </Link>
        ))}
      </div>
    </div>
  );
}

export default function AdminOverview() {
  const admin = useAdmin();
  const [range, setRange] = React.useState<Range>("30");
  const [growth, setGrowth] = React.useState<Growth>("signUps");
  const { item, error } = useAdminItem(() => adminApi.overview(Number(range)), [range]);
  const actions = useAdminItem(() => adminApi.actions({ pageSize: 6 }).then((r) => r.data), []);
  const health = useAdminItem(() => adminApi.health(), []);

  if (error) return <AdminPage title={t("Overview")}><p className="text-sm text-fail">{error}</p></AdminPage>;
  if (!item) return <Loading />;
  const n = item.totals;
  const d = item.daily;
  const b = item.breakdowns;
  const series = (k: keyof (typeof d)[number]) => d.map((x) => Number(x[k]));
  // running totals: a calm rising line reads better in a small card than spiky days
  const cumulative = (k: keyof (typeof d)[number]) => {
    let run = 0;
    return d.map((x) => (run += Number(x[k]) || 0));
  };
  const periodLabel = t("last {n} days", { n: range });
  const revenue = sum(d, (x) => x.revenueVnd);
  const aiCost = sum(d, (x) => x.aiCostUsd);
  const executed = sum(d, (x) => x.passed + x.failed);
  const passRate = executed ? Math.round((sum(d, (x) => x.passed) / executed) * 100) : null;
  const verified = sum(
    b.accounts.filter((a) => a.key !== "unverified"),
    (a) => a.value,
  );
  const errorsToday = item.attention.serverErrors24h + item.attention.otherErrors24h;

  const growthTabs: { key: Growth; label: string; value: string }[] = [
    { key: "signUps", label: t("Sign-ups"), value: fmtNum(sum(d, (x) => x.signUps)) },
    { key: "activeUsers", label: t("Active users (daily)"), value: fmtNum(Math.max(0, ...series("activeUsers"))) },
    { key: "workspaces", label: t("New workspaces"), value: fmtNum(sum(d, (x) => x.workspaces)) },
    { key: "projects", label: t("New projects"), value: fmtNum(sum(d, (x) => x.projects)) },
  ];
  const growthColor = { signUps: PALETTE[0], activeUsers: PALETTE[2], workspaces: PALETTE[1], projects: PALETTE[3] }[growth];

  return (
    <AdminPage
      eyebrow={new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
      title={`${greeting()}, ${admin?.name?.split(" ")[0] ?? ""}`}
      description={t("Everything happening on Veriqa, across every workspace.")}
      actions={<Segmented label={t("Period")} value={range} onChange={setRange} options={[["7", t("7 days")], ["30", t("30 days")], ["90", t("90 days")]]} />}
    >
      <Attention a={item.attention} />

      {/* the business in four numbers */}
      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label={t("Monthly recurring revenue")} value={fmtVnd(n.mrrVnd)} hint={t("{n} paying workspaces", { n: fmtNum(n.workspacesPaying) })} icon={Repeat} accent="emerald" />
        <KpiCard label={t("Revenue")} value={fmtVnd(revenue)} hint={t("{p} · {v} in all", { p: periodLabel, v: fmtVnd(n.revenueAllVnd) })} icon={CircleDollarSign} accent="indigo" series={cumulative("revenueVnd")} delay={40} />
        <KpiCard label={t("Users")} value={fmtNum(n.users)} hint={t("{n} new this week · {s} online now", { n: fmtNum(n.usersNew7d), s: fmtNum(n.usersSignedIn) })} icon={Users} accent="violet" series={cumulative("signUps")} delay={80} />
        <KpiCard label={t("AI cost")} value={fmtUsd(aiCost)} hint={t("{p} · {f} failed today", { p: periodLabel, f: fmtNum(n.aiFailed24h) })} icon={Bot} accent="amber" series={cumulative("aiCostUsd")} delay={120} />
      </div>

      {/* growth + funnel */}
      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card title={t("Growth")} description={t("People and workspaces joining Veriqa, {p}", { p: periodLabel })} className="xl:col-span-2" bodyClassName="pb-4">
          <ChartTabs value={growth} onChange={setGrowth} tabs={growthTabs} />
          <div className="px-3 pt-4">
            <TrendArea data={d} series={[{ key: growth, label: growthTabs.find((x) => x.key === growth)!.label, color: growthColor }]} height={280} />
          </div>
        </Card>
        <Card title={t("From sign-up to paying")} description={t("Everyone so far; the % is how many made it from the step before")} bodyClassName="px-5 pb-5">
          <Funnel
            steps={[
              { label: t("Signed up"), value: n.users },
              { label: t("Verified their email"), value: verified },
              { label: t("Workspaces created"), value: n.workspaces },
              { label: t("Paying workspaces"), value: n.workspacesPaying, hint: item.attention.trials ? t("plus {n} on a trial", { n: item.attention.trials }) : undefined },
            ]}
          />
          <p className="mt-4 rounded-xl bg-elevated/60 px-3.5 py-2.5 text-[0.8125rem] text-muted-foreground">
            {t("Workspaces that pay:")} <span className="font-bold text-foreground tabular">{n.workspaces ? Math.round((n.workspacesPaying / n.workspaces) * 100) : 0}%</span>
          </p>
        </Card>
      </div>

      {/* money */}
      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card title={t("Revenue per day")} description={t("Paid orders, {p}", { p: periodLabel })} actions={<More href="/admin/billing" label={t("Payments")} />} className="xl:col-span-2" bodyClassName="px-3 pb-4">
          {revenue ? <TrendBars data={d} series={[{ key: "revenueVnd", label: t("Revenue"), color: PALETTE[3] }]} format={kVnd} /> : <p className="grid h-[15rem] place-items-center text-sm text-muted-foreground">{t("No payments in this period yet.")}</p>}
        </Card>
        <Card title={t("Workspaces by plan")} description={t("Right now")} bodyClassName="px-5 pb-5">
          <Donut data={b.plans} centerLabel={t("workspaces")} colors={PLAN_COLORS} labels={{ free: "Free", team: "Team", business: "Business", enterprise: "Enterprise" }} />
        </Card>
      </div>

      {/* product use */}
      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card title={t("Test runs per day")} description={t("How much customers use Veriqa: manual and CI runs, {p}", { p: periodLabel })} className="xl:col-span-2" bodyClassName="px-3 pb-4">
          <TrendBars data={d} series={[{ key: "manualRuns", label: t("Manual"), color: PALETTE[0] }, { key: "ciRuns", label: t("CI"), color: PALETTE[2] }]} />
        </Card>
        <Card title={t("In Veriqa now")} bodyClassName="px-5 pb-5">
          <dl className="grid grid-cols-2 gap-2.5">
            {(
              [
                [t("Projects"), fmtNum(n.projects)],
                [t("Test cases"), fmtNum(n.testCases)],
                [t("Automated"), n.testCases ? `${Math.round((n.testCasesAutomated / n.testCases) * 100)}%` : "—"],
                [t("Pass rate"), passRate === null ? "—" : `${passRate}%`],
                [t("Open bugs"), fmtNum(n.bugsOpen)],
                [t("Pull requests"), fmtNum(n.pullRequests)],
              ] as const
            ).map(([k, v]) => (
              <div key={k} className="rounded-xl border border-border/70 bg-elevated/30 px-3.5 py-2.5">
                <dt className="text-xs text-muted-foreground">{k}</dt>
                <dd className="mt-0.5 text-lg font-bold tabular">{v}</dd>
              </div>
            ))}
          </dl>
        </Card>
      </div>

      {/* AI */}
      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card title={t("AI spend per day")} description={t("What AI calls cost Veriqa, {p}", { p: periodLabel })} actions={<More href="/admin/ai" label={t("AI usage")} />} className="xl:col-span-2" bodyClassName="px-3 pb-4">
          <TrendArea data={d} series={[{ key: "aiCostUsd", label: t("AI cost (USD)"), color: PALETTE[4] }]} format={(v) => `$${Number(v).toFixed(2)}`} height={240} />
        </Card>
        <Card title={t("AI calls by feature")} description={periodLabel} bodyClassName="px-5 pb-5">
          <RankBars data={b.aiByKind.slice(0, 6)} labels={Object.fromEntries(Object.entries(AI_KINDS).map(([k, v]) => [k, t(v)]))} color={PALETTE[1]} />
        </Card>
      </div>

      {/* who, what, health */}
      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card title={t("Most active workspaces")} description={periodLabel} actions={<More href="/admin/workspaces" label={t("All")} />}>
          <ul className="divide-y divide-border/60">
            {b.topWorkspaces.map((w, i) => (
              <li key={w.id}>
                <Link href={`/admin/workspaces/${w.id}`} className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-primary/[0.03]">
                  <span className="w-4 text-xs font-semibold text-faint tabular">{i + 1}</span>
                  <Avatar name={w.name} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{w.name}</span>
                    <span className="text-xs text-muted-foreground">{t("{r} runs · {m} members · {c} AI", { r: fmtNum(w.runs), m: fmtNum(w.members), c: fmtUsd(w.aiCostUsd) })}</span>
                  </span>
                  <Pill color={planColor(w.plan)}>{w.plan}</Pill>
                </Link>
              </li>
            ))}
            {!b.topWorkspaces.length && <li className="px-5 py-8 text-center text-sm text-muted-foreground">{t("Nothing here.")}</li>}
          </ul>
        </Card>
        <Card title={t("Recent admin actions")} actions={<More href="/admin/activity" label={t("All")} />}>
          <ol className="relative px-5 pb-4">
            {(actions.item ?? []).map((a: AdminActionRow) => (
              <li key={a.id} className="group relative flex gap-3 pb-4 pl-1 last:pb-0">
                <span className="absolute bottom-0 left-[0.5625rem] top-5 w-px bg-border group-last:hidden" aria-hidden />
                <span className={cn("relative mt-1.5 size-3 shrink-0 rounded-full ring-4 ring-surface", /delete|lock|suspend|revoke|refund|cancel/.test(a.action) ? "bg-rose-500" : "bg-blue-500")} />
                <span className="min-w-0 text-[0.8125rem]">
                  <span className="block truncate font-medium">{actionName(a.action)}</span>
                  <span className="block truncate text-muted-foreground">
                    {a.targetLabel ?? a.targetType} · {a.adminEmail ?? "—"}
                  </span>
                  <span className="text-xs text-faint">{fmtAgo(a.createdAt)}</span>
                </span>
              </li>
            ))}
            {actions.item?.length === 0 && <li className="py-8 text-center text-sm text-muted-foreground">{t("Nothing here.")}</li>}
          </ol>
        </Card>
        <Card title={t("System health")} actions={<More href="/admin/health" label={t("Details")} />}>
          <HealthList health={health.item} />
          <Link href="/admin/errors" className="mx-5 mb-5 flex items-center justify-between rounded-xl bg-elevated/60 px-3.5 py-2.5 text-[0.8125rem] transition hover:bg-elevated">
            <span className="text-muted-foreground">{t("Errors in the last 24 hours")}</span>
            <span className={cn("font-bold tabular", errorsToday ? "text-rose-600" : "text-emerald-600")}>{fmtNum(errorsToday)}</span>
          </Link>
        </Card>
      </div>
    </AdminPage>
  );
}

function HealthList({ health }: { health: Health | null }) {
  if (!health) return <div className="mx-5 mb-4 h-28 animate-pulse rounded-xl bg-elevated/70" />;
  return (
    <ul className="grid gap-2 px-5 pb-3">
      {Object.entries(health.checks).map(([name, c]) => (
        <li key={name} className="flex items-center justify-between rounded-xl border border-border/70 px-3.5 py-2.5 text-sm">
          <span className="font-medium capitalize">{name}</span>
          <span className="flex items-center gap-2 text-xs text-muted-foreground">
            {c.latencyMs !== undefined && <span className="tabular">{c.latencyMs} ms</span>}
            <Pill color={statusColor(c.status)}>{c.status}</Pill>
          </span>
        </li>
      ))}
    </ul>
  );
}
