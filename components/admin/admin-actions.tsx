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
const NAMES: Record<string, string> = {
  ...SIGN_IN,
  "user.lock": "Locked an account",
  "user.unlock": "Unlocked an account",
  "user.sign_out": "Signed a person out",
  "user.grant_admin": "Made an admin",
  "user.revoke_admin": "Removed admin rights",
  "user.delete": "Deleted an account",
  "user.reset_mfa": "Reset two-step sign-in",
  "user.impersonate": "Viewed as a user",
  "workspace.set_plan": "Changed a plan",
  "workspace.set_limits": "Changed limits",
  "workspace.suspend": "Suspended a workspace",
  "workspace.restore": "Restored a workspace",
  "workspace.delete": "Deleted a workspace",
  "workspace.member_role": "Changed a member's role",
  "workspace.member_remove": "Removed a member",
  "project.delete": "Deleted a project",
  "order.mark_paid": "Marked an order paid",
  "order.cancel": "Cancelled an order",
  "order.refund": "Refunded an order",
  "coupon.create": "Created a discount code",
  "coupon.enable": "Turned a code on",
  "coupon.disable": "Turned a code off",
  "announcement.create": "Published an announcement",
  "announcement.end": "Stopped an announcement",
  "announcement.delete": "Deleted an announcement",
  "ops.settings": "Changed alerts & digest",
  "ops.digest_sent": "Sent the digest",
  "support.reply": "Answered a customer",
  "support.reply_and_teach": "Answered and taught the assistant",
  "support.resolve": "Handed a chat back to the AI",
  "knowledge.add": "Taught the assistant",
  "knowledge.delete": "Removed a taught answer",
};
/** "Locked an account" for "user.lock"; unknown actions stay as they are. */
export const actionName = (action: string) => (NAMES[action] ? t(NAMES[action]) : action);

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
              <Pill color={colorOf(a.action)}>{actionName(a.action)}</Pill>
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
      <Pager page={list.page} pageSize={list.pageSize} total={list.total} more={list.more} loading={list.loading} onPage={list.setPage} onPageSize={list.setPageSize} />
    </>
  );
}
