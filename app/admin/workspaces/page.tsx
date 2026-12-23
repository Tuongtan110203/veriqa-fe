"use client";

import { AdminPage, Avatar, Card, FilterSelect, PLANS, Pager, Pill, RowLink, SearchBox, Table, Td, Toolbar, fmtDay, fmtNum, fmtUsd, planColor, useAdminList } from "@/components/admin/ui";
import { adminApi, type WorkspaceRow } from "@/lib/api/admin.api";
import { t } from "@/lib/i18n";

export default function AdminWorkspaces() {
  const list = useAdminList<WorkspaceRow>((q) => adminApi.workspaces(q), { plan: "", status: "" });
  return (
    <AdminPage title={t("Workspaces")} description={t("Every customer workspace, its plan and how much it uses.")}>
      <Card>
        <Toolbar>
          <SearchBox value={list.filters.q} onChange={(v) => list.set("q", v)} placeholder={t("Search by name")} />
          <FilterSelect label={t("Plan")} value={list.filters.plan} onChange={(v) => list.set("plan", v)} options={[["", t("All plans")], ...PLANS]} />
          <FilterSelect label={t("Status")} value={list.filters.status} onChange={(v) => list.set("status", v)} options={[["", t("Any status")], ["active", t("Active")], ["suspended", t("Suspended")]]} />
        </Toolbar>
        <Table head={[t("Workspace"), t("Plan"), t("Owner"), t("Members"), t("Projects"), t("Test cases"), t("AI this month"), t("Created")]} loading={!list.rows} empty={list.rows?.length === 0} error={list.error}>
          {list.rows?.map((w) => (
            <tr key={w.id} className="hover:bg-hover/40">
              <Td>
                <div className="flex items-center gap-3">
                  <Avatar name={w.name} />
                  <div>
                    <RowLink href={`/admin/workspaces/${w.id}`}>{w.name}</RowLink> {w.suspendedAt && <Pill color="red">{t("Suspended")}</Pill>}
                    <p className="text-xs text-muted-foreground">{w.slug}</p>
                  </div>
                </div>
              </Td>
              <Td>
                <Pill color={planColor(w.plan)}>{w.plan}</Pill>
              </Td>
              <Td className="text-muted-foreground">{w.ownerEmail ?? "—"}</Td>
              <Td className="tabular">{fmtNum(w.members)}</Td>
              <Td className="tabular">{fmtNum(w.projects)}</Td>
              <Td className="tabular">{fmtNum(w.testCases)}</Td>
              <Td className="tabular">{fmtUsd(w.aiCostMonthUsd)}</Td>
              <Td className="text-muted-foreground">{fmtDay(w.createdAt)}</Td>
            </tr>
          ))}
        </Table>
        <Pager page={list.page} pageSize={list.pageSize} total={list.total} more={list.more} loading={list.loading} onPage={list.setPage} onPageSize={list.setPageSize} />
      </Card>
    </AdminPage>
  );
}
