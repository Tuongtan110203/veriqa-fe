"use client";

import * as React from "react";
import Link from "next/link";
import { Area, AreaChart, ResponsiveContainer } from "recharts";
import { ChevronLeft, ChevronRight, Inbox, Loader2, Search } from "lucide-react";
import type { PageMeta } from "@/lib/api/admin.api";
import { errorMessage } from "@/lib/api/client";
import { t, timeAgo } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export const PLANS: [string, string][] = [
  ["free", "Free"],
  ["team", "Team"],
  ["business", "Business"],
  ["enterprise", "Enterprise"],
];

/* ───────── formatting ───────── */

export const fmtDate = (v: string | null | undefined) =>
  v ? new Date(v).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "—";
export const fmtDay = (v: string | null | undefined) => (v ? new Date(v).toLocaleDateString(undefined, { dateStyle: "medium" }) : "—");
export const fmtAgo = (v: string | null | undefined) => (v ? timeAgo(v) : "—");
export const fmtNum = (n: number | string | null | undefined) => (n === null || n === undefined ? "—" : Number(n).toLocaleString());
export const fmtUsd = (n: number | null | undefined) => (n === null || n === undefined ? "—" : `$${Number(n).toFixed(Number(n) < 1 ? 4 : 2)}`);
export const fmtVnd = (n: number | string | null | undefined) => (n === null || n === undefined ? "—" : `${Number(n).toLocaleString("vi-VN")} ₫`);
export const fmtSec = (s: number | null | undefined) =>
  s === null || s === undefined ? "—" : s < 60 ? `${s.toFixed(1)} s` : `${Math.floor(s / 60)} m ${Math.round(s % 60)} s`;

/* ───────── data hooks ───────── */

/**
 * A paginated, searchable, filterable list from the admin API. Typing in the search waits 250 ms; a page, a page
 * size or a filter loads at once. `loading` is true while a new page is on its way (the old rows stay shown).
 */
export function useAdminList<T>(load: (q: Record<string, string | number>) => Promise<{ data: T[]; meta: PageMeta }>, initial: Record<string, string> = {}, initialPageSize = 10) {
  const [filters, setFilters] = React.useState<Record<string, string>>({ q: "", ...initial });
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSizeState] = React.useState(initialPageSize);
  const [rows, setRows] = React.useState<T[] | null>(null);
  const [total, setTotal] = React.useState(0);
  const [more, setMore] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [version, setVersion] = React.useState(0);
  const loadRef = React.useRef(load);
  const lastQ = React.useRef(filters.q);
  React.useEffect(() => {
    loadRef.current = load;
  });

  React.useEffect(() => {
    let alive = true;
    const typed = lastQ.current !== filters.q;
    lastQ.current = filters.q;
    setLoading(true);
    const timer = window.setTimeout(
      () => {
        loadRef
          .current({ ...filters, page, pageSize })
          .then((r) => {
            if (!alive) return;
            setRows(r.data);
            setTotal(r.meta.total ?? 0);
            setMore(Boolean((r.meta as { more?: boolean }).more));
            setError("");
          })
          .catch((e: unknown) => {
            if (alive) setError(errorMessage(e));
          })
          .finally(() => alive && setLoading(false));
      },
      typed ? 250 : 0,
    );
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [filters, page, pageSize, version]);

  const set = (k: string, v: string) => {
    setFilters((f) => ({ ...f, [k]: v }));
    setPage(1);
  };
  const setPageSize = (n: number) => {
    setPageSizeState(n);
    setPage(1);
  };
  return { rows, total, more, loading, page, pageSize, setPage, setPageSize, filters, set, error, reload: () => setVersion((v) => v + 1) };
}

/** One object loaded from the API, with a way to reload or replace it after an action. */
export function useAdminItem<T>(load: () => Promise<T>, deps: React.DependencyList) {
  const [item, setItem] = React.useState<T | null>(null);
  const [error, setError] = React.useState("");
  const loadRef = React.useRef(load);
  React.useEffect(() => {
    loadRef.current = load;
  });
  const reload = React.useCallback(() => {
    loadRef
      .current()
      .then((x) => {
        setItem(x);
        setError("");
      })
      .catch((e: unknown) => setError(errorMessage(e)));
  }, []);
  React.useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return { item, setItem, error, reload };
}

/* ───────── page frame ───────── */

export function AdminPage({
  title,
  description,
  actions,
  back,
  eyebrow,
  children,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  back?: { href: string; label: string };
  eyebrow?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="w-full px-6 pb-12 pt-7 lg:px-8 2xl:px-12">
      {back && (
        <Link href={back.href} className="group mb-3 inline-flex items-center gap-1 text-[0.8125rem] font-medium text-muted-foreground transition-colors hover:text-primary">
          <ChevronLeft className="size-4 transition-transform group-hover:-translate-x-0.5" /> {back.label}
        </Link>
      )}
      <header className="anim-fade-up mb-7 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          {eyebrow && <p className="mb-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-primary dark:text-ring">{eyebrow}</p>}
          <h1 className="truncate text-[1.75rem] font-bold leading-9 tracking-[-0.025em]">{title}</h1>
          {description && <p className="mt-1.5 max-w-2xl text-[0.9375rem] leading-6 text-muted-foreground">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </header>
      {children}
    </div>
  );
}

/** The surface every section sits on: soft border, rounded, a faint indigo shadow. */
export function Card({ title, description, actions, children, className, bodyClassName }: { title?: React.ReactNode; description?: React.ReactNode; actions?: React.ReactNode; children: React.ReactNode; className?: string; bodyClassName?: string }) {
  return (
    <section className={cn("anim-fade-up overflow-hidden rounded-2xl border border-border/80 bg-surface shadow-[0_1px_2px_rgb(16_24_40/0.04),0_12px_32px_-18px_rgb(79_70_229/0.25)]", className)}>
      {(title || actions) && (
        <header className="flex flex-wrap items-center justify-between gap-3 px-5 pb-3 pt-4">
          <div className="min-w-0">
            <h2 className="text-[0.9375rem] font-semibold tracking-[-0.01em]">{title}</h2>
            {description && <p className="mt-0.5 text-[0.8125rem] text-muted-foreground">{description}</p>}
          </div>
          {actions}
        </header>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

/* ───────── numbers ───────── */

const ACCENTS = {
  indigo: { chip: "bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300", stroke: "#2b57d9" },
  violet: { chip: "bg-cyan-50 text-cyan-700 dark:bg-cyan-500/15 dark:text-cyan-300", stroke: "#0e8ea0" },
  emerald: { chip: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300", stroke: "#10b981" },
  amber: { chip: "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300", stroke: "#f59e0b" },
  sky: { chip: "bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300", stroke: "#0ea5e9" },
  rose: { chip: "bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300", stroke: "#f43f5e" },
};
export type Accent = keyof typeof ACCENTS;

/** A headline number: tinted icon chip, value, a line under it and, when given, a 30-day sparkline. */
export function KpiCard({ label, value, hint, icon: Icon, accent = "indigo", series, delay = 0 }: { label: string; value: React.ReactNode; hint?: React.ReactNode; icon: React.ComponentType<{ className?: string }>; accent?: Accent; series?: number[]; delay?: number }) {
  const a = ACCENTS[accent];
  return (
    <div
      className="anim-fade-up group relative overflow-hidden rounded-2xl border border-border/80 bg-surface p-5 shadow-[0_1px_2px_rgb(16_24_40/0.04),0_12px_32px_-18px_rgb(79_70_229/0.25)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_1px_2px_rgb(16_24_40/0.04),0_20px_40px_-18px_rgb(79_70_229/0.35)]"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-[0.8125rem] font-medium text-muted-foreground">{label}</p>
        <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", a.chip)}>
          <Icon className="size-4.5" />
        </span>
      </div>
      <p className="mt-1 text-[1.875rem] font-bold leading-9 tracking-[-0.03em] tabular">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
      {series && series.length > 1 && (
        <div className="pointer-events-none -mx-5 -mb-5 mt-3 h-14 opacity-90">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={series.map((v, i) => ({ i, v }))} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
              <Area type="monotone" dataKey="v" stroke={a.stroke} strokeWidth={2} fill={a.stroke} fillOpacity={0.08} isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

/** A small number in a row of them. */
export function Stat({ label, value, hint, tone }: { label: string; value: React.ReactNode; hint?: React.ReactNode; tone?: "warn" | "fail" | "pass" }) {
  return (
    <div className="rounded-2xl border border-border/80 bg-surface px-4 py-3.5">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className={cn("mt-1 text-2xl font-bold tracking-[-0.02em] tabular", tone === "warn" && "text-warn", tone === "fail" && "text-fail", tone === "pass" && "text-pass")}>{value}</p>
      {hint && <p className="mt-0.5 text-xs text-faint">{hint}</p>}
    </div>
  );
}

/* ───────── presence ───────── */

const ONLINE_MS = 5 * 60_000;
export const isOnline = (lastSeenAt: string | null | undefined) => !!lastSeenAt && Date.now() - new Date(lastSeenAt).getTime() < ONLINE_MS;

/** "● Online" when seen in the last 5 minutes, else when they were last active. */
export function Presence({ lastSeenAt, lastSignInAt }: { lastSeenAt: string | null; lastSignInAt?: string | null }) {
  if (isOnline(lastSeenAt))
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[0.6875rem] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-500/20 dark:text-emerald-300">
        <span className="relative flex size-1.5">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-70" />
          <span className="relative inline-flex size-1.5 rounded-full bg-emerald-500" />
        </span>
        {t("Online")}
      </span>
    );
  return (
    <span>
      <span className="text-foreground">{lastSeenAt ? t("Active {when}", { when: fmtAgo(lastSeenAt) }) : "—"}</span>
      {lastSignInAt && <span className="block text-xs text-faint">{t("Signed in {when}", { when: fmtAgo(lastSignInAt) })}</span>}
    </span>
  );
}

/* ───────── labels ───────── */

const PILL = {
  green: "bg-emerald-500/10 text-emerald-700 ring-emerald-500/20 dark:text-emerald-300",
  red: "bg-rose-500/10 text-rose-700 ring-rose-500/20 dark:text-rose-300",
  amber: "bg-amber-500/10 text-amber-700 ring-amber-500/25 dark:text-amber-300",
  blue: "bg-blue-500/10 text-blue-700 ring-blue-500/20 dark:text-blue-300",
  gray: "bg-slate-500/10 text-slate-600 ring-slate-500/15 dark:text-slate-300",
  violet: "bg-blue-500/10 text-blue-700 ring-blue-500/20 dark:text-blue-300",
};
const DOT = { green: "bg-emerald-500", red: "bg-rose-500", amber: "bg-amber-500", blue: "bg-blue-500", gray: "bg-slate-400", violet: "bg-blue-500" };
export type PillColor = keyof typeof PILL;

export function Pill({ color = "gray", dot = true, children }: { color?: PillColor; dot?: boolean; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-[0.6875rem] font-semibold ring-1 ring-inset", PILL[color])}>
      {dot && <span className={cn("size-1.5 rounded-full", DOT[color])} />}
      {children}
    </span>
  );
}
export const planColor = (plan: string): PillColor => (plan === "free" ? "gray" : plan === "team" ? "blue" : "violet");
export const statusColor = (s: string): PillColor =>
  ["succeeded", "paid", "operational", "up", "done"].includes(s)
    ? "green"
    : ["failed", "down", "cancelled", "expired"].includes(s)
      ? "red"
      : ["running", "queued", "pending", "degraded"].includes(s)
        ? "amber"
        : "gray";

const AVATAR = ["bg-blue-600", "bg-sky-600", "bg-slate-500", "bg-emerald-600", "bg-amber-600", "bg-rose-500"];

/** Initials on a colour picked from the name: every person keeps the same colour. */
export function Avatar({ name, size = "md" }: { name: string; size?: "sm" | "md" | "lg" }) {
  const initials = name
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
  const hue = [...name].reduce((n, c) => n + c.charCodeAt(0), 0) % AVATAR.length;
  return (
    <span className={cn("grid shrink-0 place-items-center rounded-full font-semibold text-white ring-2 ring-surface", AVATAR[hue], size === "sm" && "size-7 text-[0.6875rem]", size === "md" && "size-9 text-xs", size === "lg" && "size-14 text-lg")}>
      {initials || "?"}
    </span>
  );
}

/* ───────── list controls ───────── */

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <label className="relative block w-full max-w-sm">
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-10 w-full rounded-xl border border-border bg-background/60 pl-9 pr-3 text-sm outline-none transition-[border-color,box-shadow] placeholder:text-faint focus:border-primary focus:shadow-[0_0_0_4px_rgb(79_70_229/0.12)]"
      />
    </label>
  );
}

export function FilterSelect({ value, onChange, options, label }: { value: string; onChange: (v: string) => void; options: [string, string][]; label: string }) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-10 cursor-pointer rounded-xl border border-border bg-background/60 px-3 text-sm font-medium outline-none transition-[border-color,box-shadow] hover:border-border-strong focus:border-primary focus:shadow-[0_0_0_4px_rgb(79_70_229/0.12)]"
    >
      {options.map(([v, l]) => (
        <option key={v} value={v}>
          {l}
        </option>
      ))}
    </select>
  );
}

/** Pick one of a few: a pill-shaped segmented control. */
export function Segmented<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: [T, string][]; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-xl border border-border bg-surface p-1 shadow-xs">
      {options.map(([v, l]) => (
        <button
          key={v}
          role="radio"
          aria-checked={value === v}
          onClick={() => onChange(v)}
          className={cn("rounded-lg px-3 py-1.5 text-[0.8125rem] font-medium transition-all", value === v ? "bg-primary text-white shadow-xs" : "text-muted-foreground hover:text-foreground")}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

export function Toolbar({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-wrap items-center gap-2.5 border-b border-border/70 px-5 py-3.5">{children}</div>;
}

export function Table({ head, children, empty, loading, error }: { head: React.ReactNode[]; children: React.ReactNode; empty: boolean; loading: boolean; error?: string }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[47.5rem] text-sm">
        {head.length > 0 && (
          <thead>
            <tr className="border-b border-border/70 text-left">
              {head.map((h, i) => (
                <th key={i} className="whitespace-nowrap px-5 py-2.5 text-[0.6875rem] font-semibold uppercase tracking-[0.08em] text-faint">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody className="divide-y divide-border/60 [&_tr]:transition-colors [&_tr:hover]:bg-primary/[0.03]">{children}</tbody>
      </table>
      {error ? (
        <p className="px-5 py-10 text-center text-sm text-fail">{error}</p>
      ) : loading ? (
        <div className="grid gap-2 px-5 py-4" aria-busy>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-10 animate-pulse rounded-lg bg-elevated/70" />
          ))}
        </div>
      ) : empty ? (
        <div className="flex flex-col items-center gap-2 px-5 py-12 text-center">
          <span className="grid size-11 place-items-center rounded-2xl bg-primary-soft text-primary dark:text-ring">
            <Inbox className="size-5" />
          </span>
          <p className="text-sm text-muted-foreground">{t("Nothing here.")}</p>
        </div>
      ) : null}
    </div>
  );
}

export const Td = ({ children, className }: { children?: React.ReactNode; className?: string }) => <td className={cn("whitespace-nowrap px-5 py-3 align-middle", className)}>{children}</td>;

export function RowLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="font-semibold text-foreground transition-colors hover:text-primary">
      {children}
    </Link>
  );
}

/** Avatar + name + email, linking to the person. */
export function PersonCell({ href, name, email, extra }: { href?: string; name: string; email: string; extra?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <Avatar name={name || email} />
      <div className="min-w-0">
        <div className="flex items-center gap-2">{href ? <RowLink href={href}>{name}</RowLink> : <span className="font-semibold">{name}</span>}{extra}</div>
        <p className="truncate text-xs text-muted-foreground">{email}</p>
      </div>
    </div>
  );
}

export function Pager({ page, pageSize, total, more, loading, onPage, onPageSize }: { page: number; pageSize: number; total: number; /** more lines than `total` (the API stopped counting) */ more?: boolean; loading?: boolean; onPage: (p: number) => void; onPageSize?: (n: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const plus = more ? "+" : "";
  const from = total ? (page - 1) * pageSize + 1 : 0;
  return (
    <div className="flex items-center justify-between border-t border-border/70 px-5 py-3 text-[0.8125rem] text-muted-foreground">
      <div className="flex items-center gap-4">
        <span className="inline-flex items-center gap-2">
          {t("{from}–{to} of {n}", { from: fmtNum(from), to: fmtNum(more ? page * pageSize : Math.min(total, page * pageSize)), n: `${fmtNum(total)}${plus}` })}
          {loading && <Loader2 aria-label={t("Loading…")} className="size-3.5 animate-spin text-primary" />}
        </span>
        {onPageSize && (
          <label className="inline-flex items-center gap-2">
            <span className="hidden sm:inline">{t("Rows per page")}</span>
            <select
              aria-label={t("Rows per page")}
              value={pageSize}
              onChange={(e) => onPageSize(Number(e.target.value))}
              className="h-8 cursor-pointer rounded-lg border border-border bg-background/60 px-2 text-[0.8125rem] font-medium text-foreground outline-none focus:border-primary"
            >
              {[10, 25, 50, 100].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      <div className="flex items-center gap-1.5">
        <button aria-label={t("Previous page")} disabled={page <= 1} onClick={() => onPage(page - 1)} className="grid size-8 place-items-center rounded-lg border border-border transition-colors hover:bg-hover disabled:opacity-40">
          <ChevronLeft className="size-4" />
        </button>
        <span className="min-w-14 text-center font-medium tabular text-foreground">
          {page} / {fmtNum(pages)}
          {plus}
        </span>
        <button aria-label={t("Next page")} disabled={page >= pages && !more} onClick={() => onPage(page + 1)} className="grid size-8 place-items-center rounded-lg border border-border transition-colors hover:bg-hover disabled:opacity-40">
          <ChevronRight className="size-4" />
        </button>
      </div>
    </div>
  );
}

/** Label: value pairs of a detail card. */
export function Facts({ items, single }: { items: [string, React.ReactNode][]; single?: boolean }) {
  return (
    <dl className={cn("grid gap-x-8 px-5 pb-4", !single && "sm:grid-cols-2")}>
      {items.map(([k, v]) => (
        <div key={k} className="flex items-center justify-between gap-3 border-b border-dashed border-border/80 py-2.5 text-sm last:border-0 sm:[&:nth-last-child(2)]:border-0">
          <dt className="shrink-0 text-muted-foreground">{k}</dt>
          <dd className="min-w-0 truncate text-right font-medium">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Loading() {
  return (
    <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
      <Loader2 className="size-4 animate-spin text-primary" /> {t("Loading…")}
    </div>
  );
}
