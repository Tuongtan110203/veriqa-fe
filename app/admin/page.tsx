"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, Bot, Building2, Bug, CircleDollarSign, FlaskConical, FolderKanban, GitPullRequest, ListChecks, PlayCircle, ShieldCheck, Users } from "lucide-react";
import { useAdmin } from "@/components/admin/admin-shell";
import { ChartTabs, Donut, PALETTE, RankBars, TrendArea, TrendBars, TrendLine } from "@/components/admin/charts";
import { AdminPage, Avatar, Card, KpiCard, Loading, Pill, Segmented, fmtAgo, fmtNum, fmtUsd, fmtVnd, planColor, statusColor, useAdminItem } from "@/components/admin/ui";
import { type AdminActionRow, type Health, adminApi } from "@/lib/api/admin.api";
import { t } from "@/lib/i18n";

type Range = "7" | "30" | "90";
type Growth = "signUps" | "activeUsers" | "workspaces" | "projects";

const PLAN_COLORS = { free: "#94a3b8", team: "#6366f1", business: "#8b5cf6", enterprise: "#0ea5e9" };
const RUN_COLORS = { passed: "#10b981", failed: "#f43f5e", running: "#f59e0b", queued: "#94a3b8", cancelled: "#64748b" };
const SEVERITY_COLORS = { critical: "#e11d48", major: "#f97316", high: "#f97316", medium: "#f59e0b", minor: "#0ea5e9", low: "#10b981", trivial: "#94a3b8" };
const sum = <T,>(rows: T[], f: (r: T) => number) => rows.reduce((n, r) => n + (Number(f(r)) || 0), 0);
const greeting = () => {
  const h = new Date().getHours();
  return t(h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening");
};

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
  const runsWithRate = d.map((x) => ({ ...x, passRate: x.passed + x.failed ? Math.round((x.passed / (x.passed + x.failed)) * 100) : null }));
  const executed = sum(d, (x) => x.passed + x.failed);
  const passRate = executed ? Math.round((sum(d, (x) => x.passed) / executed) * 100) : null;
  const periodLabel = t("last {n} days", { n: range });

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
      {/* headline numbers */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label={t("Users")} value={fmtNum(n.users)} hint={t("{n} new this week · {s} signed in now", { n: fmtNum(n.usersNew7d), s: fmtNum(n.usersSignedIn) })} icon={Users} accent="indigo" series={series("signUps")} />
        <KpiCard label={t("Workspaces")} value={fmtNum(n.workspaces)} hint={t("{n} paying · {s} suspended", { n: fmtNum(n.workspacesPaid), s: fmtNum(n.workspacesSuspended) })} icon={Building2} accent="violet" series={series("workspaces")} delay={40} />
        <KpiCard label={t("Revenue this month")} value={fmtVnd(n.revenueMonthVnd)} hint={t("{v} in all · {p} orders pending", { v: fmtVnd(n.revenueAllVnd), p: fmtNum(n.ordersPending) })} icon={CircleDollarSign} accent="emerald" series={series("revenueVnd")} delay={80} />
        <KpiCard label={t("AI cost this month")} value={fmtUsd(n.aiCostMonthUsd)} hint={t("{n} calls in 24 h · {f} failed", { n: fmtNum(n.aiJobs24h), f: fmtNum(n.aiFailed24h) })} icon={Bot} accent="amber" series={series("aiCostUsd")} delay={120} />
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label={t("Projects")} value={fmtNum(n.projects)} hint={t("{n} new in {p}", { n: fmtNum(sum(d, (x) => x.projects)), p: periodLabel })} icon={FolderKanban} accent="sky" series={series("projects")} delay={160} />
        <KpiCard label={t("Test cases")} value={fmtNum(n.testCases)} hint={t("{a} automated ({p}%)", { a: fmtNum(n.testCasesAutomated), p: n.testCases ? Math.round((n.testCasesAutomated / n.testCases) * 100) : 0 })} icon={ListChecks} accent="indigo" series={series("testCases")} delay={200} />
        <KpiCard label={t("Test runs")} value={fmtNum(n.runs)} hint={passRate === null ? t("no results in {p}", { p: periodLabel }) : t("{r}% passed in {p}", { r: passRate, p: periodLabel })} icon={PlayCircle} accent="emerald" series={series("runs")} delay={240} />
        <KpiCard label={t("Bugs · pull requests")} value={`${fmtNum(n.bugs)} · ${fmtNum(n.pullRequests)}`} hint={t("{n} bugs still open", { n: fmtNum(n.bugsOpen) })} icon={Bug} accent="rose" series={series("bugs")} delay={280} />
      </div>

      {/* growth */}
      <div className="mt-6 grid gap-4 xl:grid-cols-3">
        <Card title={t("Growth")} description={t("People and workspaces joining Veriqa, {p}", { p: periodLabel })} className="xl:col-span-2" bodyClassName="pb-4">
          <ChartTabs value={growth} onChange={setGrowth} tabs={growthTabs} />
          <div className="px-3 pt-4">
            <TrendArea data={d} series={[{ key: growth, label: growthTabs.find((x) => x.key === growth)!.label, color: growthColor }]} height={280} />
          </div>
        </Card>
        <Card title={t("Workspaces by plan")} description={t("Right now")} bodyClassName="px-5 pb-5">
          <Donut data={b.plans} centerLabel={t("workspaces")} colors={PLAN_COLORS} labels={{ free: "Free", team: "Team", business: "Business", enterprise: "Enterprise" }} />
          <div className="mt-5 border-t border-border/70 pt-4">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.08em] text-faint">{t("Accounts")}</p>
            <Donut data={b.accounts} centerLabel={t("users")} colors={{ active: "#10b981", unverified: "#f59e0b", locked: "#f43f5e" }} labels={{ active: t("Active"), unverified: t("Email not verified"), locked: t("Locked") }} />
          </div>
        </Card>
      </div>

      {/* testing */}
      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card title={t("Test runs per day")} description={t("Manual runs and CI runs, {p}", { p: periodLabel })} className="xl:col-span-2" bodyClassName="px-3 pb-4">
          <TrendBars data={d} series={[{ key: "manualRuns", label: t("Manual"), color: PALETTE[0] }, { key: "ciRuns", label: t("CI"), color: PALETTE[2] }]} />
        </Card>
        <Card title={t("Run results")} description={periodLabel} bodyClassName="px-5 pb-5">
          <Donut data={b.runStatus} centerLabel={t("runs")} colors={RUN_COLORS} labels={{ passed: t("Passed"), failed: t("Failed"), running: t("Running"), queued: t("Queued"), cancelled: t("Cancelled") }} />
        </Card>
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card title={t("Pass rate")} description={t("Tests passed out of tests executed, per day")} className="xl:col-span-2" bodyClassName="px-3 pb-4">
          <TrendLine data={runsWithRate} dataKey="passRate" label={t("Pass rate")} />
        </Card>
        <Card title={t("Test cases")} description={t("Automated or run by hand")} bodyClassName="px-5 pb-5">
          <Donut data={b.automation} centerLabel={t("test cases")} colors={{ automated: "#8b5cf6", manual: "#94a3b8" }} labels={{ automated: t("Automated"), manual: t("Manual") }} />
        </Card>
      </div>

      {/* money & AI */}
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card title={t("Revenue")} description={t("Paid orders per day, {p}", { p: periodLabel })} bodyClassName="px-3 pb-4">
          <TrendBars data={d} series={[{ key: "revenueVnd", label: t("Revenue"), color: PALETTE[3] }]} format={(v) => (Number(v) >= 1000 ? `${Math.round(Number(v) / 1000)}k` : String(v))} />
        </Card>
        <Card title={t("AI spend")} description={t("Cost of AI calls per day, {p}", { p: periodLabel })} bodyClassName="px-3 pb-4">
          <TrendArea data={d} series={[{ key: "aiCostUsd", label: t("AI cost (USD)"), color: PALETTE[4] }]} format={(v) => `$${Number(v).toFixed(2)}`} height={240} />
        </Card>
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card title={t("AI cost by model")} description={periodLabel} bodyClassName="px-5 pb-5">
          <Donut data={b.aiByModel} centerLabel="USD" format={(v) => `$${v.toFixed(2)}`} />
        </Card>
        <Card title={t("AI calls by feature")} description={periodLabel} bodyClassName="px-5 pb-5">
          <RankBars data={b.aiByKind} labels={{ pr_impact: "PR Impact", test_generation: t("Test generation"), requirement_analysis: t("Requirement analysis"), failure_analysis: t("Failure analysis"), script_generation: t("Script generation"), locator_healing: t("Self-healing"), visual_classification: t("Visual regression"), explorer: "AI Explorer", assistant: t("Assistant") }} />
        </Card>
        <Card title={t("Bugs by severity")} description={periodLabel} bodyClassName="px-5 pb-5">
          <Donut data={b.bugSeverity} centerLabel={t("bugs")} colors={SEVERITY_COLORS} />
        </Card>
      </div>

      {/* who, what, health */}
      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card title={t("Most active workspaces")} description={periodLabel} actions={<Link href="/admin/workspaces" className="inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline">{t("All")} <ArrowUpRight className="size-3.5" /></Link>}>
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
        <Card title={t("Recent admin actions")} actions={<Link href="/admin/activity" className="inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline">{t("All")} <ArrowUpRight className="size-3.5" /></Link>}>
          <ol className="relative px-5 pb-4">
            {(actions.item ?? []).map((a: AdminActionRow) => (
              <li key={a.id} className="relative flex gap-3 pb-4 pl-1 last:pb-0">
                <span className="absolute bottom-0 left-[9px] top-5 w-px bg-border last:hidden" aria-hidden />
                <span className={`relative mt-1.5 size-3 shrink-0 rounded-full ring-4 ring-surface ${/delete|lock|suspend|revoke/.test(a.action) ? "bg-rose-500" : "bg-indigo-500"}`} />
                <span className="min-w-0 text-[13px]">
                  <span className="block truncate font-medium">{a.action}</span>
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
        <Card title={t("System health")} actions={<Link href="/admin/health" className="inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline">{t("Details")} <ArrowUpRight className="size-3.5" /></Link>}>
          <HealthList health={health.item} />
          <div className="mx-5 mb-5 mt-1 grid grid-cols-3 gap-2">
            <Mini icon={ShieldCheck} label={t("Admins with 2FA")} value={`${fmtNum(n.adminsWithMfa)}/${fmtNum(n.admins)}`} />
            <Mini icon={GitPullRequest} label={t("Pull requests")} value={fmtNum(n.pullRequests)} />
            <Mini icon={FlaskConical} label={t("AI calls today")} value={fmtNum(n.aiJobs24h)} />
          </div>
        </Card>
      </div>
    </AdminPage>
  );
}

function HealthList({ health }: { health: Health | null }) {
  if (!health) return <div className="mx-5 mb-4 h-28 animate-pulse rounded-xl bg-elevated/70" />;
  return (
    <ul className="grid gap-2 px-5 pb-4">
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

function Mini({ icon: Icon, label, value }: { icon: React.ComponentType<{ className?: string }>; label: string; value: string }) {
  return (
    <div className="rounded-xl bg-elevated/60 px-3 py-2.5">
      <Icon className="mb-1 size-4 text-primary dark:text-ring" />
      <p className="text-base font-bold tabular">{value}</p>
      <p className="text-[11px] leading-4 text-muted-foreground">{label}</p>
    </div>
  );
}
