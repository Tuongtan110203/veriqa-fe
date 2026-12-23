"use client";

import { AdminPage, Card, FilterSelect, Pager, PersonCell, Pill, Presence, SearchBox, Table, Td, Toolbar, fmtDay, fmtNum, useAdminList } from "@/components/admin/ui";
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
        <Table head={[t("User"), t("Status"), t("Workspaces"), t("Activity"), t("Joined")]} loading={!list.rows} empty={list.rows?.length === 0} error={list.error}>
          {list.rows?.map((u) => (
            <tr key={u.id} className="hover:bg-hover/40">
              <Td>
                <PersonCell href={`/admin/users/${u.id}`} name={u.name} email={u.email} />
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
              <Td>
                <Presence lastSeenAt={u.lastSeenAt} lastSignInAt={u.lastSignInAt} />
              </Td>
              <Td className="text-muted-foreground">{fmtDay(u.createdAt)}</Td>
            </tr>
          ))}
        </Table>
        <Pager page={list.page} pageSize={list.pageSize} total={list.total} more={list.more} loading={list.loading} onPage={list.setPage} onPageSize={list.setPageSize} />
      </Card>
    </AdminPage>
  );
}
