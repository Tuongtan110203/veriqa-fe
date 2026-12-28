"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ChevronLeft, ChevronRight, Headset, Search } from "lucide-react";
import { SUPPORT_REASON } from "@/components/admin/support-meta";
import { Avatar, fmtAgo, useAdminList } from "@/components/admin/ui";
import { type SupportRow, type SupportStatus, adminApi } from "@/lib/api/admin.api";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** Sent after an admin answers or hands back, so the list, the bell and the sidebar count refresh at once. */
export const SUPPORT_CHANGED = "veriqa:support-changed";
export const supportChanged = () => window.dispatchEvent(new Event(SUPPORT_CHANGED));

const DOT: Record<SupportStatus, string> = { waiting: "bg-amber-500", active: "bg-emerald-500", resolved: "bg-zinc-400" };
const PAGE = 10;

function Row({ c, selected }: { c: SupportRow; selected: boolean }) {
  const replied = c.status === "active" && c.lastRole === "user";
  const needsYou = c.status === "waiting" || replied;
  const prefix = c.lastRole === "agent" ? t("You: ") : c.lastRole === "assistant" ? t("AI: ") : "";
  return (
    <Link
      href={`/admin/support/${c.id}`}
      aria-current={selected ? "page" : undefined}
      className={cn(
        "relative flex gap-3 border-b border-border/60 px-4 py-3.5 transition-colors",
        selected ? "bg-primary/[0.07]" : "hover:bg-elevated/60",
      )}
    >
      {selected && <span className="absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-primary" />}
      <span className="relative">
        <Avatar name={c.userName || c.userEmail} />
        <span className={cn("absolute -bottom-0.5 -right-0.5 size-3 rounded-full ring-2 ring-surface", DOT[c.status])} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2">
          <span className={cn("truncate text-[0.875rem]", needsYou ? "font-semibold text-foreground" : "font-medium text-muted-foreground")}>{c.userName || c.userEmail}</span>
          <span className="shrink-0 text-[0.6875rem] text-faint">{fmtAgo(c.updatedAt)}</span>
        </span>
        <span className="block truncate text-xs text-muted-foreground">{c.workspaceName}</span>
        <span className={cn("mt-1 line-clamp-2 text-[0.8125rem] leading-5", needsYou ? "text-foreground" : "text-muted-foreground")}>
          {prefix}
          {c.lastMessage ?? c.question ?? c.title}
        </span>
        <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
          {replied && <span className="rounded-md bg-rose-50 px-1.5 py-0.5 text-[0.6875rem] font-semibold text-rose-600 dark:bg-rose-500/15">{t("New reply")}</span>}
          {c.status === "waiting" && c.reason && <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-[0.6875rem] font-medium text-amber-700 dark:bg-amber-500/15 dark:text-amber-400">{t(SUPPORT_REASON[c.reason])}</span>}
          {c.status !== "waiting" && c.adminName && <span className="text-[0.6875rem] text-faint">{t("with {name}", { name: c.adminName })}</span>}
        </span>
      </span>
    </Link>
  );
}

/** The support inbox: conversations on the left, the open one (children) on the right. */
export function SupportInbox({ children }: { children: React.ReactNode }) {
  const { id } = useParams<{ id?: string }>();
  const list = useAdminList<SupportRow>((q) => adminApi.support(q), { status: "waiting" }, PAGE);
  const [counts, setCounts] = React.useState<{ waiting: number; active: number; replied: number } | null>(null);
  const reloadRef = React.useRef(list.reload);
  React.useEffect(() => {
    reloadRef.current = list.reload;
  });

  React.useEffect(() => {
    const refresh = () => {
      reloadRef.current();
      void adminApi
        .supportCounts()
        .then(setCounts)
        .catch(() => undefined);
    };
    refresh();
    const timer = window.setInterval(refresh, 15_000);
    window.addEventListener(SUPPORT_CHANGED, refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener(SUPPORT_CHANGED, refresh);
    };
  }, []);

  const tabs: [string, string, number | null][] = [
    ["waiting", t("Waiting"), counts?.waiting ?? null],
    ["active", t("Answering"), counts?.active ?? null],
    ["resolved", t("Done"), null],
    ["", t("All"), null],
  ];
  const pages = Math.max(1, Math.ceil(list.total / list.pageSize));

  return (
    <section className="anim-fade-up flex h-[calc(100dvh-14.75rem)] min-h-[32.5rem] overflow-hidden rounded-2xl border border-border/80 bg-surface shadow-[0_1px_2px_rgb(16_24_40/0.04),0_12px_32px_-18px_rgb(79_70_229/0.25)]">
      {/* list */}
      <aside className={cn("flex w-full shrink-0 flex-col border-r border-border/80 md:w-[21.25rem] xl:w-[23.75rem]", id && "hidden md:flex")}>
        <div className="space-y-3 border-b border-border/80 p-3">
          <div role="tablist" aria-label={t("Status")} className="grid grid-cols-4 gap-1 rounded-xl bg-elevated/70 p-1">
            {tabs.map(([v, label, n]) => {
              const on = list.filters.status === v;
              return (
                <button
                  key={v || "all"}
                  role="tab"
                  aria-selected={on}
                  onClick={() => list.set("status", v)}
                  className={cn("flex items-center justify-center gap-1 rounded-lg px-1.5 py-1.5 text-[0.78125rem] font-medium transition-all", on ? "bg-surface text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground")}
                >
                  {label}
                  {!!n && <span className={cn("rounded-full px-1.5 text-[0.625rem] font-bold leading-4", v === "waiting" ? "bg-amber-500 text-white" : "bg-emerald-500 text-white")}>{n}</span>}
                </button>
              );
            })}
          </div>
          <label className="relative block">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint" />
            <input
              value={list.filters.q}
              onChange={(e) => list.set("q", e.target.value)}
              placeholder={t("Search question, email or workspace")}
              aria-label={t("Search question, email or workspace")}
              className="h-9 w-full rounded-lg border border-border bg-background/60 pl-9 pr-3 text-[0.8125rem] outline-none transition focus:border-primary focus:shadow-[0_0_0_4px_rgb(79_70_229/0.12)]"
            />
          </label>
        </div>

        <div className="flex-1 overflow-y-auto">
          {list.error ? (
            <p className="px-4 py-10 text-center text-sm text-fail">{list.error}</p>
          ) : !list.rows ? (
            <div className="grid gap-2 p-3">{[0, 1, 2, 3].map((i) => <div key={i} className="h-20 animate-pulse rounded-xl bg-elevated/70" />)}</div>
          ) : list.rows.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-6 py-16 text-center">
              <span className="grid size-11 place-items-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15">
                <Headset className="size-5" />
              </span>
              <p className="font-semibold">{list.filters.status === "waiting" ? t("Nobody is waiting") : t("Nothing here")}</p>
              <p className="text-[0.8125rem] text-muted-foreground">{t("When the assistant cannot answer a customer, the question lands here and every admin is emailed.")}</p>
            </div>
          ) : (
            list.rows.map((c) => <Row key={c.id} c={c} selected={c.id === id} />)
          )}
        </div>

        {pages > 1 && (
          <div className="flex items-center justify-between border-t border-border/80 px-3 py-2 text-xs text-muted-foreground">
            <span>{t("{from}–{to} of {total}", { from: (list.page - 1) * list.pageSize + 1, to: Math.min(list.total, list.page * list.pageSize), total: list.total })}</span>
            <span className="flex gap-1">
              <button aria-label={t("Previous page")} disabled={list.page <= 1} onClick={() => list.setPage(list.page - 1)} className="grid size-7 place-items-center rounded-md hover:bg-elevated disabled:opacity-40">
                <ChevronLeft className="size-4" />
              </button>
              <button aria-label={t("Next page")} disabled={list.page >= pages} onClick={() => list.setPage(list.page + 1)} className="grid size-7 place-items-center rounded-md hover:bg-elevated disabled:opacity-40">
                <ChevronRight className="size-4" />
              </button>
            </span>
          </div>
        )}
      </aside>

      {/* open conversation */}
      <div className={cn("min-w-0 flex-1", !id && "hidden md:block")}>{children}</div>
    </section>
  );
}
