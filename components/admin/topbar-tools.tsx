"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, Building2, Search, User } from "lucide-react";
import { Avatar } from "@/components/admin/ui";
import { adminApi, type UserRow, type WorkspaceRow } from "@/lib/api/admin.api";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** Customers waiting for an expert, polled every 30 s; also shown in the tab title. */
export function useSupportWaiting(enabled: boolean) {
  const [waiting, setWaiting] = React.useState(0);
  React.useEffect(() => {
    if (!enabled) return;
    let alive = true;
    const load = () =>
      adminApi
        .supportCounts()
        .then((c) => alive && setWaiting(c.waiting))
        .catch(() => undefined);
    void load();
    const timer = window.setInterval(load, 30_000);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, [enabled]);
  React.useEffect(() => {
    document.title = waiting ? `(${waiting}) Veriqa Admin` : "Veriqa Admin";
  }, [waiting]);
  return waiting;
}

export function SupportBell({ waiting }: { waiting: number }) {
  return (
    <Link
      href="/admin/support"
      aria-label={waiting ? t("{n} customers waiting for an answer", { n: waiting }) : t("Support inbox")}
      title={waiting ? t("{n} customers waiting for an answer", { n: waiting }) : t("Support inbox")}
      className="relative grid size-9 place-items-center rounded-xl border border-border bg-surface text-muted-foreground transition-colors hover:text-foreground"
    >
      <Bell className="size-4" />
      {waiting > 0 && (
        <span className="absolute -right-1 -top-1 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white ring-2 ring-background">
          {waiting > 99 ? "99+" : waiting}
        </span>
      )}
    </Link>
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
        <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md border border-border bg-elevated px-1.5 py-0.5 font-sans text-[10px] font-semibold text-muted-foreground">Ctrl K</kbd>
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
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-faint">{r.kind === "user" ? <User className="size-3.5" /> : t("Workspace")}</span>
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
