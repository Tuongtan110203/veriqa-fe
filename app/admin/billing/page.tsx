"use client";

import * as React from "react";
import { CheckCircle2, Undo2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { AdminPage, Card, FilterSelect, Pager, Pill, RowLink, Table, Td, Toolbar, fmtDate, fmtVnd, statusColor, useAdminList } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { adminApi, type OrderRow } from "@/lib/api/admin.api";
import { errorMessage } from "@/lib/api/client";
import { confirmAction } from "@/lib/confirm";
import { t } from "@/lib/i18n";

export default function AdminBilling() {
  const list = useAdminList<OrderRow>((q) => adminApi.orders(q), { status: "" });
  const [busy, setBusy] = React.useState<string | null>(null);

  const act = async (o: OrderRow, work: () => Promise<unknown>, done: string) => {
    setBusy(o.id);
    try {
      await work();
      toast.success(done);
      list.reload();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };
  const markPaid = async (o: OrderRow) => {
    if (!(await confirmAction({ title: t("Mark order {code} paid?", { code: o.orderCode }), description: t("Use it when the money arrived outside SePay. The {plan} plan starts now for {workspace}.", { plan: o.plan, workspace: o.workspaceName ?? "" }), confirmLabel: t("Mark paid"), tone: "default" }))) return;
    await act(o, () => adminApi.markPaid(o.id), t("Order marked paid; the plan started"));
  };
  const cancel = async (o: OrderRow) => {
    if (!(await confirmAction({ title: t("Cancel order {code}?", { code: o.orderCode }), description: t("The customer can no longer pay it; nothing changes on their plan."), confirmLabel: t("Cancel order"), tone: "danger" }))) return;
    await act(o, () => adminApi.cancelOrder(o.id), t("Order cancelled"));
  };
  const refund = async (o: OrderRow) => {
    const keep = await confirmAction({ title: t("Mark order {code} refunded?", { code: o.orderCode }), description: t("Record that the money went back. Next you choose whether the workspace keeps its plan."), confirmLabel: t("Refunded"), tone: "danger" });
    if (!keep) return;
    const downgrade = await confirmAction({ title: t("Put {workspace} back on the Free plan?", { workspace: o.workspaceName ?? "" }), description: t("Choose Cancel to keep their current plan until it ends."), confirmLabel: t("Back to Free"), tone: "danger" });
    await act(o, () => adminApi.refundOrder(o.id, downgrade), t("Order marked refunded"));
  };

  return (
    <AdminPage title={t("Payments")} description={t("Every payment order from every workspace. Mark one paid when the money arrived outside SePay, cancel it, or record a refund.")}>
      <Card>
        <Toolbar>
          <FilterSelect label={t("Status")} value={list.filters.status} onChange={(v) => list.set("status", v)} options={[["", t("Any status")], ["paid", t("Paid")], ["pending", t("Pending")], ["refunded", t("Refunded")], ["expired", t("Expired")], ["cancelled", t("Cancelled")]]} />
        </Toolbar>
        <Table head={[t("Order"), t("Workspace"), t("Plan"), t("Amount"), t("Status"), t("Ordered by"), t("Paid"), t("Created"), ""]} loading={!list.rows} empty={list.rows?.length === 0} error={list.error}>
          {list.rows?.map((o) => (
            <tr key={o.id}>
              <Td className="font-mono text-xs">{o.orderCode}</Td>
              <Td>{o.workspaceId ? <RowLink href={`/admin/workspaces/${o.workspaceId}`}>{o.workspaceName ?? "—"}</RowLink> : "—"}</Td>
              <Td>
                {o.plan} · {o.cycle}
              </Td>
              <Td className="tabular">{fmtVnd(o.amountVnd)}</Td>
              <Td>
                <Pill color={o.status === "refunded" ? "violet" : statusColor(o.status)}>{o.status}</Pill>
              </Td>
              <Td className="text-muted-foreground">{o.createdBy ?? "—"}</Td>
              <Td className="text-muted-foreground">{fmtDate(o.paidAt)}</Td>
              <Td className="text-muted-foreground">{fmtDate(o.createdAt)}</Td>
              <Td className="text-right">
                <div className="flex justify-end gap-1.5">
                  {o.status === "pending" && (
                    <>
                      <Button size="xs" variant="secondary" disabled={busy === o.id} onClick={() => void markPaid(o)}>
                        <CheckCircle2 /> {t("Mark paid")}
                      </Button>
                      <Button size="xs" variant="ghost" className="text-fail hover:text-fail" disabled={busy === o.id} onClick={() => void cancel(o)}>
                        <XCircle /> {t("Cancel")}
                      </Button>
                    </>
                  )}
                  {o.status === "paid" && (
                    <Button size="xs" variant="ghost" disabled={busy === o.id} onClick={() => void refund(o)}>
                      <Undo2 /> {t("Refund")}
                    </Button>
                  )}
                </div>
              </Td>
            </tr>
          ))}
        </Table>
        <Pager page={list.page} pageSize={list.pageSize} total={list.total} onPage={list.setPage} onPageSize={list.setPageSize} />
      </Card>
    </AdminPage>
  );
}
