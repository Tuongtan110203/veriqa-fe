"use client";

import { AdminPage, Card, FilterSelect, Pager, Pill, RowLink, Table, Td, Toolbar, fmtDate, fmtVnd, statusColor, useAdminList } from "@/components/admin/ui";
import { adminApi, type OrderRow } from "@/lib/api/admin.api";
import { t } from "@/lib/i18n";

export default function AdminBilling() {
  const list = useAdminList<OrderRow>((q) => adminApi.orders(q), { status: "" });
  return (
    <AdminPage title={t("Payments")} description={t("Every payment order from every workspace.")}>
      <Card>
        <Toolbar>
          <FilterSelect label={t("Status")} value={list.filters.status} onChange={(v) => list.set("status", v)} options={[["", t("Any status")], ["paid", t("Paid")], ["pending", t("Pending")], ["expired", t("Expired")], ["cancelled", t("Cancelled")]]} />
        </Toolbar>
        <Table head={[t("Order"), t("Workspace"), t("Plan"), t("Amount"), t("Status"), t("Ordered by"), t("Paid"), t("Created")]} loading={!list.rows} empty={list.rows?.length === 0} error={list.error}>
          {list.rows?.map((o) => (
            <tr key={o.id} className="hover:bg-hover/40">
              <Td className="font-mono text-xs">{o.orderCode}</Td>
              <Td>{o.workspaceId ? <RowLink href={`/admin/workspaces/${o.workspaceId}`}>{o.workspaceName ?? "—"}</RowLink> : "—"}</Td>
              <Td>
                {o.plan} · {o.cycle}
              </Td>
              <Td className="tabular">{fmtVnd(o.amountVnd)}</Td>
              <Td>
                <Pill color={statusColor(o.status)}>{o.status}</Pill>
              </Td>
              <Td className="text-muted-foreground">{o.createdBy ?? "—"}</Td>
              <Td className="text-muted-foreground">{fmtDate(o.paidAt)}</Td>
              <Td className="text-muted-foreground">{fmtDate(o.createdAt)}</Td>
            </tr>
          ))}
        </Table>
        <Pager page={list.page} pageSize={list.pageSize} total={list.total} onPage={list.setPage} onPageSize={list.setPageSize} />
      </Card>
    </AdminPage>
  );
}
