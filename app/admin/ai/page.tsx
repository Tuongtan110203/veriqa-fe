"use client";

import * as React from "react";
import { Bot, CircleAlert, Coins, Timer } from "lucide-react";
import { PALETTE, RankBars, TrendBars } from "@/components/admin/charts";
import { AI_KINDS, aiKindLabel } from "@/components/admin/labels";
import { AdminPage, Card, FilterSelect, KpiCard, Pager, Pill, RowLink, Table, Td, Toolbar, fmtAgo, fmtNum, fmtSec, fmtUsd, statusColor, useAdminItem, useAdminList } from "@/components/admin/ui";
import { type AiGroup, type AiJobRow, adminApi } from "@/lib/api/admin.api";
import { t } from "@/lib/i18n";

const KINDS = Object.keys(AI_KINDS);

function GroupTable({ rows, label, names }: { rows: AiGroup[]; label: string; names?: (k: string) => string }) {
  return (
    <Table head={[label, t("Calls"), t("Failed"), t("Cost"), t("Tokens in / out"), t("Average time"), t("95% within")]} loading={false} empty={rows.length === 0}>
      {rows.map((g) => (
        <tr key={g.key}>
          <Td className={names ? "font-medium" : "font-mono text-xs"}>{names ? names(g.key) : g.key}</Td>
          <Td className="tabular">{fmtNum(g.jobs)}</Td>
          <Td className={g.failed ? "tabular text-fail" : "tabular"}>
            {fmtNum(g.failed)} {g.jobs ? <span className="text-faint">({Math.round((g.failed / g.jobs) * 100)}%)</span> : null}
          </Td>
          <Td className="tabular">{fmtUsd(g.costUsd)}</Td>
          <Td className="tabular text-muted-foreground">
            {fmtNum(g.inputTokens)} / {fmtNum(g.outputTokens)}
          </Td>
          <Td className="tabular">{fmtSec(g.avgSeconds)}</Td>
          <Td className="tabular">{fmtSec(g.p95Seconds)}</Td>
        </tr>
      ))}
    </Table>
  );
}

export default function AdminAi() {
  const [days, setDays] = React.useState("7");
  const stats = useAdminItem(() => adminApi.aiStats(Number(days)), [days]);
  const daily = useAdminItem(() => adminApi.overview(Math.max(2, Number(days))).then((o) => o.daily.map((d) => ({ day: d.day, ok: d.aiJobs - d.aiFailed, failed: d.aiFailed }))), [days]);
  const all = stats.item?.byKind ?? [];
  const calls = all.reduce((n, g) => n + g.jobs, 0);
  const failed = all.reduce((n, g) => n + g.failed, 0);
  const cost = all.reduce((n, g) => n + g.costUsd, 0);
  const avg = calls ? all.reduce((n, g) => n + (g.avgSeconds ?? 0) * g.jobs, 0) / calls : null;
  const jobs = useAdminList<AiJobRow>((q) => adminApi.aiJobs(q), { status: "", kind: "" });
  const [open, setOpen] = React.useState<string | null>(null);

  return (
    <AdminPage
      title={t("AI usage")}
      description={t("Every call to the AI: which model, how long, how much, and what failed.")}
      actions={<FilterSelect label={t("Period")} value={days} onChange={setDays} options={[["1", t("Last 24 hours")], ["7", t("Last 7 days")], ["30", t("Last 30 days")]]} />}
    >
      <div className="grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard label={t("AI calls")} value={stats.item ? fmtNum(calls) : "—"} icon={Bot} accent="violet" />
          <KpiCard label={t("Failed")} value={stats.item ? fmtNum(failed) : "—"} hint={calls ? t("{p}% of calls", { p: Math.round((failed / calls) * 100) }) : undefined} icon={CircleAlert} accent="rose" delay={40} />
          <KpiCard label={t("Cost")} value={stats.item ? fmtUsd(cost) : "—"} hint={calls ? t("{x} a call", { x: fmtUsd(cost / calls) }) : undefined} icon={Coins} accent="amber" delay={80} />
          <KpiCard label={t("Average time")} value={fmtSec(avg)} icon={Timer} accent="sky" delay={120} />
        </div>
        <div className="grid gap-4 xl:grid-cols-3">
          <Card title={t("Calls per day")} description={t("Succeeded and failed")} className="xl:col-span-2" bodyClassName="px-3 pb-4">
            {daily.item ? <TrendBars data={daily.item} series={[{ key: "ok", label: t("Succeeded"), color: PALETTE[1] }, { key: "failed", label: t("Failed"), color: PALETTE[5] }]} /> : <div className="mx-2 h-[240px] animate-pulse rounded-xl bg-elevated/60" />}
          </Card>
          <Card title={t("Cost by feature")} bodyClassName="px-5 pb-5">
            <RankBars data={all.map((g) => ({ key: g.key, value: g.costUsd })).sort((a, b) => b.value - a.value).slice(0, 6)} labels={Object.fromEntries(KINDS.map((k) => [k, aiKindLabel(k)]))} format={(v) => fmtUsd(v)} color={PALETTE[4]} />
          </Card>
        </div>
        <Card title={t("By model")}>{stats.item ? <GroupTable rows={stats.item.byModel} label={t("Model")} /> : <Table head={[]} loading empty={false}>{null}</Table>}</Card>
        <Card title={t("By feature")}>{stats.item ? <GroupTable rows={stats.item.byKind} label={t("Feature")} names={aiKindLabel} /> : <Table head={[]} loading empty={false}>{null}</Table>}</Card>
        <Card title={t("Costliest workspaces")}>
          <Table head={[t("Workspace"), t("Calls"), t("Cost")]} loading={!stats.item} empty={stats.item?.byWorkspace.length === 0}>
            {stats.item?.byWorkspace.map((w) => (
              <tr key={w.workspaceId ?? "none"}>
                <Td>{w.workspaceId ? <RowLink href={`/admin/workspaces/${w.workspaceId}`}>{w.workspaceName}</RowLink> : w.workspaceName}</Td>
                <Td className="tabular">{fmtNum(w.jobs)}</Td>
                <Td className="tabular">{fmtUsd(w.costUsd)}</Td>
              </tr>
            ))}
          </Table>
        </Card>
        <Card title={t("Calls")}>
          <Toolbar>
            <FilterSelect label={t("Status")} value={jobs.filters.status} onChange={(v) => jobs.set("status", v)} options={[["", t("Any status")], ["succeeded", t("Succeeded")], ["failed", t("Failed")], ["running", t("Running")], ["queued", t("Queued")]]} />
            <FilterSelect label={t("Feature")} value={jobs.filters.kind} onChange={(v) => jobs.set("kind", v)} options={[["", t("Every feature")], ...KINDS.map((k): [string, string] => [k, aiKindLabel(k)])]} />
          </Toolbar>
          <Table head={[t("When"), t("Feature"), t("Status"), t("Model"), t("Time"), t("Tokens in / out"), t("Cost"), t("Workspace")]} loading={!jobs.rows} empty={jobs.rows?.length === 0} error={jobs.error}>
            {jobs.rows?.map((j) => (
              <React.Fragment key={j.id}>
                <tr className={j.error ? "cursor-pointer hover:bg-hover/40" : undefined} onClick={() => j.error && setOpen(open === j.id ? null : j.id)}>
                  <Td className="text-muted-foreground">{fmtAgo(j.createdAt)}</Td>
                  <Td className="font-medium">{aiKindLabel(j.kind)}</Td>
                  <Td>
                    <Pill color={statusColor(j.status)}>{j.status}</Pill>
                  </Td>
                  <Td className="font-mono text-xs">{j.model ?? "—"}</Td>
                  <Td className="tabular">{fmtSec(j.seconds)}</Td>
                  <Td className="tabular text-muted-foreground">
                    {fmtNum(j.inputTokens)} / {fmtNum(j.outputTokens)}
                  </Td>
                  <Td className="tabular">{fmtUsd(j.costUsd)}</Td>
                  <Td>{j.workspaceId ? <RowLink href={`/admin/workspaces/${j.workspaceId}`}>{j.workspaceName ?? "—"}</RowLink> : "—"}</Td>
                </tr>
                {open === j.id && j.error && (
                  <tr>
                    <td colSpan={8} className="bg-fail/5 px-4 py-2 text-xs text-fail">
                      {j.error}
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ))}
          </Table>
          <Pager page={jobs.page} pageSize={jobs.pageSize} total={jobs.total} more={jobs.more} loading={jobs.loading} onPage={jobs.setPage} onPageSize={jobs.setPageSize} />
        </Card>
      </div>
    </AdminPage>
  );
}
