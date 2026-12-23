"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Loader2, Search } from "lucide-react";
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

/* ───────── list state: search + filters + page, fetched from the API ───────── */

export function useAdminList<T>(
  load: (q: Record<string, string | number>) => Promise<{ data: T[]; meta: PageMeta }>,
  initial: Record<string, string> = {},
) {
  const [filters, setFilters] = React.useState<Record<string, string>>({ q: "", ...initial });
  const [page, setPage] = React.useState(1);
  const pageSize = 25;
  const [rows, setRows] = React.useState<T[] | null>(null);
  const [total, setTotal] = React.useState(0);
  const [error, setError] = React.useState("");
  const [version, setVersion] = React.useState(0);
  const loadRef = React.useRef(load);
  React.useEffect(() => {
    loadRef.current = load;
  });

  React.useEffect(() => {
    let alive = true;
    const timer = window.setTimeout(() => {
      loadRef
        .current({ ...filters, page, pageSize })
        .then((r) => {
          if (!alive) return;
          setRows(r.data);
          setTotal(r.meta.total ?? 0);
          setError("");
        })
        .catch((e: unknown) => {
          if (alive) setError(errorMessage(e));
        });
    }, 250);
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [filters, page, version]);

  const set = (k: string, v: string) => {
    setFilters((f) => ({ ...f, [k]: v }));
    setPage(1);
  };
  return { rows, total, page, pageSize, setPage, filters, set, error, reload: () => setVersion((v) => v + 1) };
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

/* ───────── building blocks ───────── */

export function AdminPage({ title, description, actions, back, children }: { title: React.ReactNode; description?: React.ReactNode; actions?: React.ReactNode; back?: { href: string; label: string }; children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-7xl px-6 py-6">
      {back && (
        <Link href={back.href} className="mb-2 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
          <ChevronLeft className="size-3.5" /> {back.label}
        </Link>
      )}
      <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-xl font-semibold tracking-tight">{title}</h1>
          {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </header>
      {children}
    </div>
  );
}

export function Card({ title, actions, children, className }: { title?: React.ReactNode; actions?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("overflow-hidden rounded-xl border border-border bg-surface", className)}>
      {(title || actions) && (
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2.5">
          <h2 className="text-sm font-semibold">{title}</h2>
          {actions}
        </header>
      )}
      {children}
    </section>
  );
}

export function Stat({ label, value, hint, tone }: { label: string; value: React.ReactNode; hint?: React.ReactNode; tone?: "warn" | "fail" | "pass" }) {
  return (
    <div className="rounded-xl border border-border bg-surface px-4 py-3">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className={cn("mt-1 text-2xl font-semibold tabular", tone === "warn" && "text-warn", tone === "fail" && "text-fail", tone === "pass" && "text-pass")}>{value}</p>
      {hint && <p className="mt-0.5 text-xs text-faint">{hint}</p>}
    </div>
  );
}

const PILL = {
  green: "bg-pass/10 text-pass",
  red: "bg-fail/10 text-fail",
  amber: "bg-warn/10 text-warn",
  blue: "bg-primary-soft text-primary",
  gray: "bg-elevated text-muted-foreground",
  violet: "bg-ai-soft text-ai",
};
export type PillColor = keyof typeof PILL;
export function Pill({ color = "gray", children }: { color?: PillColor; children: React.ReactNode }) {
  return <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-2xs font-medium", PILL[color])}>{children}</span>;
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

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <label className="relative block w-full max-w-xs">
      <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-faint" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-9 w-full rounded-lg border border-border bg-surface pl-8 pr-3 text-sm outline-none placeholder:text-faint focus:border-primary"
      />
    </label>
  );
}

export function FilterSelect({ value, onChange, options, label }: { value: string; onChange: (v: string) => void; options: [string, string][]; label: string }) {
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className="h-9 rounded-lg border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary">
      {options.map(([v, l]) => (
        <option key={v} value={v}>
          {l}
        </option>
      ))}
    </select>
  );
}

export function Toolbar({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-2.5">{children}</div>;
}

export function Table({ head, children, empty, loading, error }: { head: React.ReactNode[]; children: React.ReactNode; empty: boolean; loading: boolean; error?: string }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] text-sm">
        <thead>
          <tr className="border-b border-border bg-elevated/40 text-left text-xs text-muted-foreground">
            {head.map((h, i) => (
              <th key={i} className="whitespace-nowrap px-4 py-2 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">{children}</tbody>
      </table>
      {error ? (
        <p className="px-4 py-8 text-center text-sm text-fail">{error}</p>
      ) : loading ? (
        <p className="flex items-center justify-center gap-2 px-4 py-8 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> {t("Loading…")}
        </p>
      ) : empty ? (
        <p className="px-4 py-8 text-center text-sm text-muted-foreground">{t("Nothing here.")}</p>
      ) : null}
    </div>
  );
}

export const Td = ({ children, className }: { children?: React.ReactNode; className?: string }) => (
  <td className={cn("whitespace-nowrap px-4 py-2.5 align-middle", className)}>{children}</td>
);

export function RowLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="font-medium hover:text-primary hover:underline">
      {children}
    </Link>
  );
}

export function Pager({ page, pageSize, total, onPage }: { page: number; pageSize: number; total: number; onPage: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <div className="flex items-center justify-between border-t border-border px-4 py-2 text-xs text-muted-foreground">
      <span>{t("{n} in all", { n: fmtNum(total) })}</span>
      <div className="flex items-center gap-1">
        <button aria-label={t("Previous page")} disabled={page <= 1} onClick={() => onPage(page - 1)} className="rounded-md p-1 hover:bg-hover disabled:opacity-40">
          <ChevronLeft className="size-4" />
        </button>
        <span className="tabular">
          {page} / {pages}
        </span>
        <button aria-label={t("Next page")} disabled={page >= pages} onClick={() => onPage(page + 1)} className="rounded-md p-1 hover:bg-hover disabled:opacity-40">
          <ChevronRight className="size-4" />
        </button>
      </div>
    </div>
  );
}

/** Label: value rows for a detail card. */
export function Facts({ items }: { items: [string, React.ReactNode][] }) {
  return (
    <dl className="grid gap-x-6 gap-y-2 p-4 text-sm sm:grid-cols-2">
      {items.map(([k, v]) => (
        <div key={k} className="flex justify-between gap-3 border-b border-border/60 pb-1.5">
          <dt className="shrink-0 text-muted-foreground">{k}</dt>
          <dd className="min-w-0 truncate text-right font-medium">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Loading() {
  return (
    <p className="flex items-center justify-center gap-2 py-20 text-sm text-muted-foreground">
      <Loader2 className="size-4 animate-spin" /> {t("Loading…")}
    </p>
  );
}
