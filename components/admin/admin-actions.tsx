"use client";

import * as React from "react";
import { Pager, Pill, type PillColor, RowLink, Table, Td, fmtDate, useAdminList } from "@/components/admin/ui";
import { type AdminActionRow, adminApi } from "@/lib/api/admin.api";
import { t } from "@/lib/i18n";

const brief = (v: unknown) => {
  if (!v || typeof v !== "object") return "";
  const s = JSON.stringify(v);
  return s === "{}" ? "" : s.length > 140 ? `${s.slice(0, 140)}…` : s;
};

const SIGN_IN: Record<string, string> = {
  "admin.sign_in": "Signed in to the admin site",
  "admin.sign_out": "Signed out of the admin site",
  "admin.mfa_enabled": "Turned on two-step sign-in",
  "admin.recovery_code_used": "Used a recovery code",
};

const colorOf = (action: string): PillColor =>
  action in SIGN_IN ? "gray" : /delete|lock|suspend|refund|cancel|remove/.test(action) ? "red" : "blue";

/** What admins did on this site; `adminId` keeps one admin's own lines. */
export function AdminActions({ adminId, pageSize = 10 }: { adminId?: string; pageSize?: number }) {
  const list = useAdminList<AdminActionRow>((q) => adminApi.actions(adminId ? { ...q, adminId } : q), {}, pageSize);
  return (
    <>
      <Table head={[t("When"), ...(adminId ? [] : [t("Admin")]), t("Action"), t("Target"), t("Details")]} loading={!list.rows} empty={list.rows?.length === 0} error={list.error}>
        {list.rows?.map((a) => (
          <tr key={a.id}>
            <Td className="text-muted-foreground">{fmtDate(a.createdAt)}</Td>
            {!adminId && <Td>{a.adminEmail ?? "—"}</Td>}
            <Td>
              <Pill color={colorOf(a.action)}>{SIGN_IN[a.action] ? t(SIGN_IN[a.action]) : a.action}</Pill>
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
      <Pager page={list.page} pageSize={list.pageSize} total={list.total} onPage={list.setPage} onPageSize={list.setPageSize} />
    </>
  );
}
