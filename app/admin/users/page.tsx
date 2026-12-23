"use client";

import { AdminPage, Card, FilterSelect, Pager, Pill, RowLink, SearchBox, Table, Td, Toolbar, fmtAgo, fmtDay, fmtNum, useAdminList } from "@/components/admin/ui";
import { adminApi, type UserRow } from "@/lib/api/admin.api";
import { t } from "@/lib/i18n";

export default function AdminUsers() {
  const list = useAdminList<UserRow>((q) => adminApi.users(q), { status: "" });
  return (
    <AdminPage title={t("Users")} description={t("Every account on Veriqa.")}>
      <Card>
        <Toolbar>
          <SearchBox value={list.filters.q} onChange={(v) => list.set("q", v)} placeholder={t("Search by name or email")} />
          <FilterSelect
            label={t("Status")}
            value={list.filters.status}
            onChange={(v) => list.set("status", v)}
            options={[["", t("All accounts")], ["locked", t("Locked")], ["admin", t("Admins")], ["unverified", t("Email not verified")]]}
          />
        </Toolbar>
        <Table head={[t("User"), t("Status"), t("Workspaces"), t("Last sign-in"), t("Joined")]} loading={!list.rows} empty={list.rows?.length === 0} error={list.error}>
          {list.rows?.map((u) => (
            <tr key={u.id} className="hover:bg-hover/40">
              <Td>
                <RowLink href={`/admin/users/${u.id}`}>{u.name}</RowLink>
                <p className="text-xs text-muted-foreground">{u.email}</p>
              </Td>
              <Td>
                <div className="flex flex-wrap gap-1">
                  {u.lockedAt && <Pill color="red">{t("Locked")}</Pill>}
                  {u.isAdmin && <Pill color="violet">{t("Admin")}</Pill>}
                  {!u.emailVerifiedAt && <Pill color="amber">{t("Not verified")}</Pill>}
                  {!u.lockedAt && u.emailVerifiedAt && !u.isAdmin && <Pill color="green">{t("Active")}</Pill>}
                </div>
              </Td>
              <Td className="tabular">{fmtNum(u.workspaces)}</Td>
              <Td className="text-muted-foreground">{fmtAgo(u.lastSignInAt)}</Td>
              <Td className="text-muted-foreground">{fmtDay(u.createdAt)}</Td>
            </tr>
          ))}
        </Table>
        <Pager page={list.page} pageSize={list.pageSize} total={list.total} onPage={list.setPage} />
      </Card>
    </AdminPage>
  );
}
