"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, Building2, CheckCheck, Inbox, Search, User } from "lucide-react";
import { SUPPORT_CHANGED } from "@/components/admin/support-inbox";
import { Avatar, fmtAgo } from "@/components/admin/ui";
import { adminApi, type SupportRow, type UserRow, type WorkspaceRow } from "@/lib/api/admin.api";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/**
 * Customers who need an admin — waiting for one, or written to again while an admin is in the chat — polled
 * every 15 s and refreshed at once after an answer; also shown in the tab title.
 */
export function useSupportWaiting(enabled: boolean) {
  const [waiting, setWaiting] = React.useState(0);
  React.useEffect(() => {
    if (!enabled) return;
    let alive = true;
    const load = () =>
      adminApi
        .supportCounts()
        .then((c) => alive && setWaiting(c.waiting + (c.replied ?? 0)))
        .catch(() => undefined);
    void load();
    const timer = window.setInterval(load, 15_000);
    window.addEventListener(SUPPORT_CHANGED, load);
    return () => {
      alive = false;
      window.clearInterval(timer);
      window.removeEventListener(SUPPORT_CHANGED, load);
    };
  }, [enabled]);
  React.useEffect(() => {
    document.title = waiting ? `(${waiting}) Veriqa Admin` : "Veriqa Admin";
  }, [waiting]);
  return waiting;
}

/** The bell: opens the conversations that need an answer, newest first, without leaving the page. */
export function SupportBell({ waiting }: { waiting: number }) {
  const [open, setOpen] = React.useState(false);
  const [rows, setRows] = React.useState<SupportRow[] | null>(null);
  const box = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!open) return;
    let alive = true;
    void Promise.all([adminApi.support({ status: "waiting", pageSize: 10 }), adminApi.support({ status: "active", pageSize: 30 })])
      .then(([w, a]) => {
        if (!alive) return;
        const replied = a.data.filter((c) => c.lastRole === "user");
        setRows([...replied, ...w.data].sort((x, y) => Date.parse(y.updatedAt ?? "") - Date.parse(x.updatedAt ?? "")).slice(0, 10));
      })
      .catch(() => alive && setRows([]));
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onClick = (e: MouseEvent) => box.current && !box.current.contains(e.target as Node) && setOpen(false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onClick);
    return () => {
      alive = false;
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onClick);
    };
  }, [open, waiting]);

  const label = waiting ? t("{n} customers waiting for an answer", { n: waiting }) : t("Notifications");
  return (
    <div ref={box} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label={label}
        aria-expanded={open}
        aria-haspopup="dialog"
        title={label}
        className={cn("relative grid size-9 place-items-center rounded-xl border border-border bg-surface text-muted-foreground transition-colors hover:text-foreground", open && "border-primary/40 text-foreground")}
      >
        <Bell className="size-4" />
        {waiting > 0 && (
          <span className="absolute -right-1 -top-1 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-rose-500 px-1 text-[0.625rem] font-bold text-white ring-2 ring-background">
            {waiting > 99 ? "99+" : waiting}
          </span>
        )}
      </button>
      {open && (
        <div role="dialog" aria-label={t("Notifications")} className="absolute right-0 top-11 z-50 w-[23.75rem] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-border bg-surface shadow-pop">
          <div className="flex items-center justify-between border-b border-border/80 px-4 py-3">
            <p className="text-[0.875rem] font-semibold">{t("Notifications")}</p>
            {waiting > 0 && <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[0.6875rem] font-semibold text-rose-600 dark:bg-rose-500/15">{t("{n} need you", { n: waiting })}</span>}
          </div>
          <div className="max-h-[26.25rem] overflow-y-auto">
            {!rows ? (
              <div className="grid gap-2 p-3">{[0, 1, 2].map((i) => <div key={i} className="h-14 animate-pulse rounded-xl bg-elevated/70" />)}</div>
            ) : rows.length === 0 ? (
              <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
                <span className="grid size-10 place-items-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15">
                  <CheckCheck className="size-5" />
                </span>
                <p className="text-[0.8125rem] font-semibold">{t("You are all caught up")}</p>
                <p className="text-xs text-muted-foreground">{t("New questions from customers show up here.")}</p>
              </div>
            ) : (
              rows.map((c) => {
                const replied = c.status === "active";
                return (
                  <Link key={c.id} href={`/admin/support/${c.id}`} onClick={() => setOpen(false)} className="flex gap-3 border-b border-border/60 px-4 py-3 transition-colors last:border-0 hover:bg-elevated/60">
                    <Avatar name={c.userName || c.userEmail} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[0.8125rem] leading-5">
                        <span className="font-semibold">{c.userName || c.userEmail}</span>{" "}
                        <span className="text-muted-foreground">{replied ? t("replied") : c.reason === "asked_for_human" ? t("asked for a person") : t("needs an answer")}</span>
                      </span>
                      <span className="mt-0.5 line-clamp-2 text-[0.78125rem] leading-5 text-muted-foreground">“{c.lastMessage ?? c.question ?? c.title}”</span>
                      <span className="mt-1 block text-[0.6875rem] text-faint">
                        {c.workspaceName} · {fmtAgo(c.updatedAt)}
                      </span>
                    </span>
                    <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", replied ? "bg-rose-500" : "bg-amber-500")} />
                  </Link>
                );
              })
            )}
          </div>
          <Link href="/admin/support" onClick={() => setOpen(false)} className="flex items-center justify-center gap-1.5 border-t border-border/80 bg-elevated/30 px-4 py-2.5 text-[0.8125rem] font-medium text-primary hover:bg-elevated/60">
            <Inbox className="size-4" /> {t("Open support inbox")}
          </Link>
        </div>
      )}
    </div>
  );
}

/** Find a person or a workspace from anywhere (Ctrl/⌘ K). */
export function QuickFind() {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [q, setQ] = React.useState("");
  const [users, setUsers] = React.useState<UserRow[]>([]);
  const [workspaces, setWorkspaces] = React.useState<WorkspaceRow[]>([]);
  const [index, setIndex] = React.useState(0);
  const box = React.useRef<HTMLDivElement>(null);
  const input = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(true);
        input.current?.focus();
      }
      if (e.key === "Escape") setOpen(false);
    };
    const onClick = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onClick);
    };
  }, []);

  React.useEffect(() => {
    const text = q.trim();
    if (text.length < 2) {
      setUsers([]);
      setWorkspaces([]);
      return;
    }
    const timer = window.setTimeout(() => {
      void Promise.all([adminApi.users({ q: text, pageSize: 5 }), adminApi.workspaces({ q: text, pageSize: 5 })])
        .then(([u, w]) => {
          setUsers(u.data);
          setWorkspaces(w.data);
          setIndex(0);
        })
        .catch(() => undefined);
    }, 200);
    return () => window.clearTimeout(timer);
  }, [q]);

  const results = [
    ...users.map((u) => ({ key: `u-${u.id}`, href: `/admin/users/${u.id}`, title: u.name, sub: u.email, kind: "user" as const })),
    ...workspaces.map((w) => ({ key: `w-${w.id}`, href: `/admin/workspaces/${w.id}`, title: w.name, sub: `${w.plan} · ${w.members} ${t("members")}`, kind: "workspace" as const })),
  ];
  const go = (href: string) => {
    setOpen(false);
    setQ("");
    router.push(href);
  };

  return (
    <div ref={box} className="relative w-full max-w-md">
      <label className="relative block">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint" />
        <input
          ref={input}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") setIndex((i) => Math.min(results.length - 1, i + 1));
            if (e.key === "ArrowUp") setIndex((i) => Math.max(0, i - 1));
            if (e.key === "Enter" && results[index]) go(results[index].href);
          }}
          placeholder={t("Find a person or a workspace")}
          aria-label={t("Find a person or a workspace")}
          className="h-9 w-full rounded-xl border border-border bg-surface pl-9 pr-14 text-sm outline-none transition focus:border-primary focus:shadow-[0_0_0_4px_rgb(79_70_229/0.12)]"
        />
        <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md border border-border bg-elevated px-1.5 py-0.5 font-sans text-[0.625rem] font-semibold text-muted-foreground">Ctrl K</kbd>
      </label>
      {open && q.trim().length >= 2 && (
        <div className="absolute inset-x-0 top-11 z-50 overflow-hidden rounded-xl border border-border bg-surface shadow-pop">
          {results.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-muted-foreground">{t("No person or workspace matches.")}</p>
          ) : (
            <ul className="max-h-80 overflow-y-auto py-1">
              {results.map((r, i) => (
                <li key={r.key}>
                  <button
                    onMouseEnter={() => setIndex(i)}
                    onClick={() => go(r.href)}
                    className={cn("flex w-full items-center gap-3 px-3 py-2 text-left", i === index && "bg-primary/[0.06]")}
                  >
                    {r.kind === "user" ? <Avatar name={r.title || r.sub} size="sm" /> : <span className="grid size-7 place-items-center rounded-full bg-elevated text-muted-foreground"><Building2 className="size-3.5" /></span>}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{r.title}</span>
                      <span className="block truncate text-xs text-muted-foreground">{r.sub}</span>
                    </span>
                    <span className="text-[0.625rem] font-semibold uppercase tracking-wider text-faint">{r.kind === "user" ? <User className="size-3.5" /> : t("Workspace")}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
