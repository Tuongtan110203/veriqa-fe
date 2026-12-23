"use client";

import * as React from "react";
import { AdminPage, Card, FilterSelect, Pager, Pill, RowLink, Table, Td, Toolbar, fmtAgo, fmtNum, fmtSec, fmtUsd, statusColor, useAdminItem, useAdminList } from "@/components/admin/ui";
import { type AiGroup, type AiJobRow, adminApi } from "@/lib/api/admin.api";
import { t } from "@/lib/i18n";

const KINDS = ["requirement_analysis", "test_generation", "failure_analysis", "script_generation", "locator_healing", "visual_classification", "pr_impact", "explorer", "assistant"];

function GroupTable({ rows, label }: { rows: AiGroup[]; label: string }) {
  return (
    <Table head={[label, t("Calls"), t("Failed"), t("Cost"), t("Tokens in / out"), t("Average time"), t("95% within")]} loading={false} empty={rows.length === 0}>
      {rows.map((g) => (
        <tr key={g.key}>
          <Td className="font-mono text-xs">{g.key}</Td>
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
  const jobs = useAdminList<AiJobRow>((q) => adminApi.aiJobs(q), { status: "", kind: "" });
  const [open, setOpen] = React.useState<string | null>(null);

  return (
    <AdminPage
      title={t("AI usage")}
      description={t("Every call to the AI: which model, how long, how much, and what failed.")}
      actions={<FilterSelect label={t("Period")} value={days} onChange={setDays} options={[["1", t("Last 24 hours")], ["7", t("Last 7 days")], ["30", t("Last 30 days")]]} />}
    >
      <div className="grid gap-4">
        <Card title={t("By model")}>{stats.item ? <GroupTable rows={stats.item.byModel} label={t("Model")} /> : <Table head={[]} loading empty={false}>{null}</Table>}</Card>
        <Card title={t("By feature")}>{stats.item ? <GroupTable rows={stats.item.byKind} label={t("Feature")} /> : <Table head={[]} loading empty={false}>{null}</Table>}</Card>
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
            <FilterSelect label={t("Feature")} value={jobs.filters.kind} onChange={(v) => jobs.set("kind", v)} options={[["", t("Every feature")], ...KINDS.map((k): [string, string] => [k, k])]} />
          </Toolbar>
          <Table head={[t("When"), t("Feature"), t("Status"), t("Model"), t("Time"), t("Tokens in / out"), t("Cost"), t("Workspace")]} loading={!jobs.rows} empty={jobs.rows?.length === 0} error={jobs.error}>
            {jobs.rows?.map((j) => (
              <React.Fragment key={j.id}>
                <tr className={j.error ? "cursor-pointer hover:bg-hover/40" : undefined} onClick={() => j.error && setOpen(open === j.id ? null : j.id)}>
                  <Td className="text-muted-foreground">{fmtAgo(j.createdAt)}</Td>
                  <Td className="font-mono text-xs">{j.kind}</Td>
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
          <Pager page={jobs.page} pageSize={jobs.pageSize} total={jobs.total} onPage={jobs.setPage} onPageSize={jobs.setPageSize} />
        </Card>
      </div>
    </AdminPage>
  );
}
