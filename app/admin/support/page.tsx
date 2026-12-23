"use client";

import Link from "next/link";
import { Headset, MessageSquareText } from "lucide-react";
import { AdminPage, Avatar, Card, Pager, Pill, SearchBox, Segmented, Toolbar, fmtAgo, useAdminList } from "@/components/admin/ui";
import { SUPPORT_REASON, SUPPORT_STATUS } from "@/components/admin/support-meta";
import { type SupportRow, type SupportStatus, adminApi } from "@/lib/api/admin.api";
import { t } from "@/lib/i18n";

export default function AdminSupport() {
  const list = useAdminList<SupportRow>((q) => adminApi.support(q), { status: "waiting" });
  return (
    <AdminPage
      title={t("Support inbox")}
      description={t("Questions the assistant could not answer, or where a customer asked for a person. Join the chat and answer them; teach the assistant so it knows next time.")}
    >
      <Card>
        <Toolbar>
          <Segmented
            label={t("Status")}
            value={list.filters.status as SupportStatus | ""}
            onChange={(v) => list.set("status", v)}
            options={[
              ["waiting", t("Waiting")],
              ["active", t("Answering")],
              ["resolved", t("Done")],
              ["", t("All")],
            ]}
          />
          <SearchBox value={list.filters.q} onChange={(v) => list.set("q", v)} placeholder={t("Search question, email or workspace")} />
        </Toolbar>
        {list.error ? (
          <p className="px-5 py-10 text-center text-sm text-fail">{list.error}</p>
        ) : !list.rows ? (
          <div className="grid gap-2 px-5 py-4">{[0, 1, 2].map((i) => <div key={i} className="h-16 animate-pulse rounded-xl bg-elevated/70" />)}</div>
        ) : list.rows.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-5 py-16 text-center">
            <span className="grid size-12 place-items-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15"><Headset className="size-5" /></span>
            <p className="font-semibold">{t("Nobody is waiting")}</p>
            <p className="max-w-sm text-sm text-muted-foreground">{t("When the assistant cannot answer a customer, the question lands here and every admin is emailed.")}</p>
          </div>
        ) : (
          <ul>
            {list.rows.map((c) => (
              <li key={c.id} className="border-b border-border/60 last:border-0">
                <Link href={`/admin/support/${c.id}`} className="flex items-start gap-3 px-5 py-4 transition-colors hover:bg-primary/[0.03]">
                  <Avatar name={c.userName || c.userEmail} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{c.userName}</span>
                      <span className="text-xs text-muted-foreground">{c.userEmail} · {c.workspaceName}</span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-sm">“{c.question ?? c.title}”</p>
                    <p className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      {c.reason && <span>{t(SUPPORT_REASON[c.reason])}</span>}
                      <span>·</span>
                      <span className="inline-flex items-center gap-1"><MessageSquareText className="size-3" /> {c.messages}</span>
                      {c.adminName && <><span>·</span><span>{t("with {name}", { name: c.adminName })}</span></>}
                      {c.lastRole === "user" && c.status === "active" && <Pill color="amber">{t("Customer replied")}</Pill>}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <Pill color={SUPPORT_STATUS[c.status].color}>{t(SUPPORT_STATUS[c.status].label)}</Pill>
                    <span className="text-xs text-faint">{fmtAgo(c.updatedAt)}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <Pager page={list.page} pageSize={list.pageSize} total={list.total} onPage={list.setPage} onPageSize={list.setPageSize} />
      </Card>
    </AdminPage>
  );
}
