"use client";

import * as React from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AdminPage, Card, FilterSelect, Loading, Stat, fmtNum, fmtUsd, fmtVnd, useAdminItem } from "@/components/admin/ui";
import { adminApi } from "@/lib/api/admin.api";
import { t } from "@/lib/i18n";

const SERIES = [
  { key: "signUps", label: "Sign-ups" },
  { key: "workspaces", label: "New workspaces" },
  { key: "runs", label: "Test runs" },
  { key: "aiJobs", label: "AI calls" },
  { key: "aiCostUsd", label: "AI cost (USD)" },
] as const;

export default function AdminOverview() {
  const [days, setDays] = React.useState("30");
  const { item, error } = useAdminItem(() => adminApi.overview(Number(days)), [days]);
  if (error) return <AdminPage title={t("Overview")}>{<p className="text-sm text-fail">{error}</p>}</AdminPage>;
  if (!item) return <Loading />;
  const n = item.totals;
  return (
    <AdminPage
      title={t("Overview")}
      description={t("Everything happening on Veriqa, across every workspace.")}
      actions={<FilterSelect label={t("Period")} value={days} onChange={setDays} options={[["7", t("Last 7 days")], ["30", t("Last 30 days")], ["90", t("Last 90 days")]]} />}
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label={t("Users")} value={fmtNum(n.users)} hint={t("{n} new in 7 days · {s} signed in now", { n: fmtNum(n.usersNew7d), s: fmtNum(n.usersSignedIn) })} />
        <Stat label={t("Workspaces")} value={fmtNum(n.workspaces)} hint={t("{n} paying · {s} suspended", { n: fmtNum(n.workspacesPaid), s: fmtNum(n.workspacesSuspended) })} />
        <Stat label={t("Revenue this month")} value={fmtVnd(n.revenueMonthVnd)} tone="pass" />
        <Stat label={t("AI cost this month")} value={fmtUsd(n.aiCostMonthUsd)} hint={t("{n} calls in 24 h · {f} failed", { n: fmtNum(n.aiJobs24h), f: fmtNum(n.aiFailed24h) })} tone={n.aiFailed24h ? "warn" : undefined} />
        <Stat label={t("Projects")} value={fmtNum(n.projects)} />
        <Stat label={t("Test cases")} value={fmtNum(n.testCases)} />
        <Stat label={t("Test runs")} value={fmtNum(n.runs)} />
        <Stat label={t("Bugs · pull requests")} value={`${fmtNum(n.bugs)} · ${fmtNum(n.pullRequests)}`} hint={n.usersLocked ? t("{n} locked accounts", { n: fmtNum(n.usersLocked) }) : undefined} />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        {SERIES.map((s) => (
          <Card key={s.key} title={t(s.label)}>
            <div className="h-48 px-2 py-3">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={item.daily} margin={{ left: 0, right: 8, top: 4, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="var(--border)" />
                  <XAxis dataKey="day" tickFormatter={(d: string) => d.slice(5)} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} minTickGap={16} />
                  <YAxis allowDecimals={s.key === "aiCostUsd"} width={36} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ fill: "var(--hover)" }} contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }} formatter={(v) => [s.key === "aiCostUsd" ? fmtUsd(Number(v)) : fmtNum(Number(v)), t(s.label)]} />
                  <Bar dataKey={s.key} fill={s.key.startsWith("ai") ? "var(--ai-solid)" : "var(--primary)"} radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        ))}
      </div>
    </AdminPage>
  );
}
