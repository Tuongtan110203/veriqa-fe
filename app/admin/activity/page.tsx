"use client";

import * as React from "react";
import { AdminPage, Card, Pager, Pill, RowLink, SearchBox, Table, Td, Toolbar, fmtDate, useAdminList } from "@/components/admin/ui";
import { type ActivityRow, type AdminActionRow, adminApi } from "@/lib/api/admin.api";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const brief = (v: unknown) => {
  if (!v || typeof v !== "object") return "";
  const s = JSON.stringify(v);
  return s === "{}" ? "" : s.length > 140 ? `${s.slice(0, 140)}…` : s;
};

function CustomerActivity() {
  const list = useAdminList<ActivityRow>((q) => adminApi.activity(q));
  return (
    <>
      <Toolbar>
        <SearchBox value={list.filters.q} onChange={(v) => list.set("q", v)} placeholder={t("Search by action, type or email")} />
      </Toolbar>
      <Table head={[t("When"), t("Who"), t("Action"), t("On"), t("Workspace"), t("Details")]} loading={!list.rows} empty={list.rows?.length === 0} error={list.error}>
        {list.rows?.map((a) => (
          <tr key={a.id}>
            <Td className="text-muted-foreground">{fmtDate(a.createdAt)}</Td>
            <Td>{a.actorEmail ?? <Pill>{a.actorType}</Pill>}</Td>
            <Td className="font-mono text-xs">{a.action}</Td>
            <Td className="text-xs text-muted-foreground">{a.entityType}</Td>
            <Td>{a.workspaceId ? <RowLink href={`/admin/workspaces/${a.workspaceId}`}>{a.workspaceName ?? "—"}</RowLink> : "—"}</Td>
            <Td className="max-w-[320px] truncate font-mono text-2xs text-faint">{brief(a.metadata)}</Td>
          </tr>
        ))}
      </Table>
      <Pager page={list.page} pageSize={list.pageSize} total={list.total} onPage={list.setPage} />
    </>
  );
}

function AdminActions() {
  const list = useAdminList<AdminActionRow>((q) => adminApi.actions(q));
  return (
    <>
      <Table head={[t("When"), t("Admin"), t("Action"), t("Target"), t("Details")]} loading={!list.rows} empty={list.rows?.length === 0} error={list.error}>
        {list.rows?.map((a) => (
          <tr key={a.id}>
            <Td className="text-muted-foreground">{fmtDate(a.createdAt)}</Td>
            <Td>{a.adminEmail ?? "—"}</Td>
            <Td>
              <Pill color={a.action.endsWith("delete") || a.action.endsWith("lock") || a.action.endsWith("suspend") ? "red" : "blue"}>{a.action}</Pill>
            </Td>
            <Td>
              {a.targetType === "user" && a.targetId ? (
                <RowLink href={`/admin/users/${a.targetId}`}>{a.targetLabel}</RowLink>
              ) : a.targetType === "workspace" && a.targetId ? (
                <RowLink href={`/admin/workspaces/${a.targetId}`}>{a.targetLabel}</RowLink>
              ) : (
                (a.targetLabel ?? "—")
              )}
            </Td>
            <Td className="max-w-[320px] truncate font-mono text-2xs text-faint">{brief(a.details)}</Td>
          </tr>
        ))}
      </Table>
      <Pager page={list.page} pageSize={list.pageSize} total={list.total} onPage={list.setPage} />
    </>
  );
}

export default function AdminActivity() {
  const [tab, setTab] = React.useState<"customers" | "admins">("customers");
  return (
    <AdminPage title={t("Activity log")} description={t("What people did in their workspaces, and what admins did here.")}>
      <Card
        title={
          <span className="inline-flex gap-1 rounded-lg bg-elevated p-0.5">
            {(
              [
                ["customers", t("In workspaces")],
                ["admins", t("By admins")],
              ] as const
            ).map(([k, l]) => (
              <button key={k} onClick={() => setTab(k)} className={cn("rounded-md px-3 py-1 text-xs font-medium", tab === k ? "bg-surface text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground")}>
                {l}
              </button>
            ))}
          </span>
        }
      >
        {tab === "customers" ? <CustomerActivity /> : <AdminActions />}
      </Card>
    </AdminPage>
  );
}
