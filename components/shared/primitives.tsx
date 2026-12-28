"use client";
import * as React from "react";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { rem } from "@/lib/root-scale";
import { Tooltip } from "@/components/ui/tooltip";
import { t } from "@/lib/i18n";

/* ───────── Page header ───────── */
export function PageHeader({
  title,
  description,
  actions,
  className,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  // The buttons stay on the right while title and description keep a comfortable width; otherwise they move below both.
  return (
    <header className={cn("pb-5", className)}>
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
        <div className="min-w-0 flex-1 basis-full sm:basis-[25rem]">
          <h1 className="text-[1.375rem] font-semibold leading-8 tracking-[-0.02em]">{title}</h1>
          {description && <p className="mt-0.5 max-w-4xl text-xs leading-5 text-muted-foreground">{description}</p>}
        </div>
        {actions && <div className="flex max-w-full flex-wrap items-center gap-2 max-sm:w-full max-sm:[&_[data-slot=button]:not([data-size^=icon])]:grow">{actions}</div>}
      </div>
    </header>
  );
}

/* ───────── Panel (section container) ───────── */
export function Panel({
  title,
  description,
  actions,
  children,
  className,
  bodyClassName,
  icon,
}: {
  title?: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  icon?: React.ReactNode;
}) {
  return (
    <section className={cn("flex min-w-0 flex-col rounded-xl border border-border bg-surface", className)}>
      {(title || actions) && (
        <header className="flex min-h-12 items-center justify-between gap-3 border-b border-border px-4 py-2.5 max-sm:flex-wrap">
          <div className="flex min-w-0 items-center gap-2">
            {icon}
            <div className="min-w-0">
              <h2 className="truncate text-sm font-semibold leading-5">{title}</h2>
              {description && <p className="truncate text-2xs leading-4 text-muted-foreground">{description}</p>}
            </div>
          </div>
          {actions && <div className="flex shrink-0 items-center gap-1.5">{actions}</div>}
        </header>
      )}
      <div className={cn("min-w-0 flex-1", bodyClassName)}>{children}</div>
    </section>
  );
}

/* ───────── Avatar ───────── */
export function Avatar({
  name,
  size = 22,
  className,
  src,
  color,
}: {
  name: string;
  size?: number;
  className?: string;
  /** Uploaded photo (URL or data URL); falls back to initials. */
  src?: string | null;
  /** The colour the person chose; without one it follows from the name. */
  color?: string | null;
}) {
  const isBot = !color && !name.replace("?", "").trim();
  const bg = color ?? (isBot ? undefined : colorOf(name));
  const initials = name.split(/[\s·]+/).map((p) => p[0]).join("").slice(0, 2).toUpperCase();
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- data URLs / external avatars, nothing to optimise
      <img
        src={src}
        alt={name}
        width={size}
        height={size}
        className={cn("inline-block shrink-0 rounded-full object-cover ring-2 ring-surface", className)}
        style={{ width: rem(size), height: rem(size) }}
      />
    );
  }
  return (
    <span
      className={cn(
        "inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold text-white ring-2 ring-surface",
        isBot && "bg-elevated text-muted-foreground ring-surface",
        className
      )}
      style={{ width: rem(size), height: rem(size), fontSize: rem(Math.max(9, size * 0.4)), background: bg ?? undefined }}
      aria-label={name}
    >
      {initials}
    </span>
  );
}

const AVATAR_COLORS = ["#4a63c9", "#2f7fb8", "#b0547c", "#2b8a66", "#a8741a", "#b85a3a"];
const colorOf = (name: string) => AVATAR_COLORS[[...name].reduce((sum, c) => sum + c.charCodeAt(0), 0) % AVATAR_COLORS.length]!;

export function AvatarStack({ names, max = 3 }: { names: string[]; max?: number }) {
  const shown = names.slice(0, max);
  return (
    <div className="flex -space-x-1.5" role="img" aria-label={names.join(", ")}>
      {shown.map((n) => (
        <Tooltip key={n} content={n}>
          <span>
            <Avatar name={n} size={20} />
          </span>
        </Tooltip>
      ))}
      {names.length > max && (
        <Tooltip content={names.slice(max).join(", ")}>
          <span className="inline-flex size-5 items-center justify-center rounded-full bg-elevated text-[0.625rem] font-medium text-muted-foreground ring-2 ring-surface">
            +{names.length - max}
          </span>
        </Tooltip>
      )}
    </div>
  );
}

/* ───────── Search input ───────── */
export function SearchInput({
  value,
  onChange,
  placeholder = "Search…",
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={cn("relative", className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-9 w-full rounded-lg border border-input bg-surface pl-8.5 pr-8 text-sm shadow-xs outline-none transition placeholder:text-faint hover:border-border-strong focus:border-ring focus:ring-[3px] focus:ring-ring/15"
      />
      {value && (
        <button
          onClick={() => onChange("")}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-faint hover:bg-hover hover:text-foreground"
          aria-label={t("Clear search")}
        >
          <X className="size-3.5" />
        </button>
      )}
    </div>
  );
}

/* ───────── Empty state ───────── */
export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-14 text-center", className)}>
      <div className="relative mb-3.5 flex size-11 items-center justify-center rounded-xl border border-border bg-surface text-muted-foreground shadow-xs [&_svg]:size-5 [&_svg]:stroke-[1.75]">
        {icon}
      </div>
      <h3 className="text-sm font-semibold">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-xs leading-5 text-muted-foreground">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/* ───────── Rows while a list loads ───────── */
export function ListSkeleton({ rows = 5, className }: { rows?: number; className?: string }) {
  return (
    <div role="status" aria-label={t("Loading…")} className={cn("divide-y divide-border", className)}>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 px-4 py-4">
          <span className="skeleton h-4 rounded-md" style={{ width: `${46 - (i % 3) * 8}%` }} />
          <span className="skeleton ml-auto h-4 w-20 rounded-md" />
          <span className="skeleton hidden h-4 w-28 rounded-md sm:block" />
        </div>
      ))}
    </div>
  );
}

/* ───────── Sparkline ───────── */
export function Sparkline({
  data,
  width = 72,
  height = 22,
  color = "var(--foreground)",
}: {
  data: number[];
  width?: number;
  height?: number;
  color?: string;
}) {
  const min = Math.min(...data);
  const max = Math.max(...data);
  const pts = data.map((v, i) => {
    const x = (i / (data.length - 1)) * (width - 2) + 1;
    const y = height - 2 - ((v - min) / (max - min || 1)) * (height - 4);
    return [x, y] as const;
  });
  const d = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const last = pts[pts.length - 1];
  return (
    <svg width={width} height={height} className="overflow-visible" aria-hidden>
      <path d={d} fill="none" stroke={color} strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={last[0]} cy={last[1]} r={2} fill={color} />
    </svg>
  );
}

/* ───────── Meter (segmented pass/fail bar) ───────── */
export function ResultMeter({
  passed,
  failed,
  skipped,
  flaky = 0,
  blocked = 0,
  quarantined = 0,
  className,
}: {
  passed: number;
  failed: number;
  skipped: number;
  flaky?: number;
  /** manual runs */
  blocked?: number;
  /** ran in quarantine: shown, but in none of the other numbers */
  quarantined?: number;
  className?: string;
}) {
  const total = passed + failed + skipped + flaky + blocked + quarantined || 1;
  const seg = [
    { v: passed, c: "bg-[var(--chart-pass)]", l: t("Passed") },
    { v: flaky, c: "bg-[var(--chart-warn)]", l: t("Flaky") },
    { v: failed, c: "bg-[var(--chart-fail)]", l: t("Failed") },
    { v: blocked, c: "bg-[var(--chart-block)]", l: t("Blocked") },
    { v: skipped, c: "bg-[var(--chart-skip)]", l: t("Skipped") },
    { v: quarantined, c: "bg-ai/40", l: t("Quarantined") },
  ].filter((s) => s.v > 0);
  return (
    <div className={cn("flex h-1.5 w-full gap-[2px] overflow-hidden rounded-full", className)}>
      {seg.map((s) => (
        <span key={s.l} className={cn("h-full first:rounded-l-full last:rounded-r-full", s.c)} style={{ width: `${(s.v / total) * 100}%` }} title={`${s.l}: ${s.v}`} />
      ))}
      {seg.length === 0 && <span className="h-full w-full bg-elevated" />}
    </div>
  );
}

/* ───────── Sorting ───────── */
export type SortDir = "asc" | "desc";
export function useSort<T>(rows: T[], initial: { key: keyof T; dir: SortDir }) {
  const [sort, setSort] = React.useState(initial);
  const sorted = React.useMemo(() => {
    const copy = [...rows];
    copy.sort((a, b) => {
      const av = a[sort.key] as unknown;
      const bv = b[sort.key] as unknown;
      let r = 0;
      const rank: Record<string, number> = { Critical: 0, High: 1, Medium: 2, Low: 3 };
      if (typeof av === "string" && typeof bv === "string" && av in rank && bv in rank) r = rank[av] - rank[bv];
      else if (typeof av === "number" && typeof bv === "number") r = av - bv;
      else r = String(av).localeCompare(String(bv), undefined, { numeric: true });
      return sort.dir === "asc" ? r : -r;
    });
    return copy;
  }, [rows, sort]);
  const toggle = (key: keyof T) =>
    setSort((s) => (s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: "asc" }));
  return { sorted, sort, toggle };
}

export function SortHeader<T>({
  label,
  k,
  sort,
  onSort,
  className,
}: {
  label: string;
  k: keyof T;
  sort: { key: keyof T; dir: SortDir };
  onSort: (k: keyof T) => void;
  className?: string;
}) {
  const active = sort.key === k;
  return (
    <th className={cn("h-9 whitespace-nowrap bg-elevated/60 px-3 text-left align-middle font-medium", className)}>
      <button
        onClick={() => onSort(k)}
        className={cn("group inline-flex items-center gap-1 text-2xs font-medium transition-colors hover:text-foreground", active ? "text-foreground" : "text-muted-foreground")}
      >
        {label}
        <svg viewBox="0 0 8 12" className="h-2.5 w-2" aria-hidden>
          <path d="M4 1L7 4.5H1z" className={cn(active && sort.dir === "asc" ? "fill-foreground" : "fill-faint/50")} />
          <path d="M4 11L1 7.5h6z" className={cn(active && sort.dir === "desc" ? "fill-foreground" : "fill-faint/50")} />
        </svg>
      </button>
    </th>
  );
}

export function Th({ children, className }: { children?: React.ReactNode; className?: string }) {
  return <th className={cn("h-9 whitespace-nowrap bg-elevated/60 px-3 text-left align-middle text-2xs font-medium text-muted-foreground", className)}>{children}</th>;
}

/* ───────── Simulated loading ───────── */
export function useMockLoading(ms = 650) {
  const [loading, setLoading] = React.useState(true);
  React.useEffect(() => {
    const t = setTimeout(() => setLoading(false), ms);
    return () => clearTimeout(t);
  }, [ms]);
  return loading;
}

/* ───────── Mono ID chip ───────── */
export function IdChip({ children, className }: { children: React.ReactNode; className?: string }) {
  return <span className={cn("whitespace-nowrap font-mono text-xs text-faint", className)}>{children}</span>;
}

/* ───────── Key-value row ───────── */
export function Meta({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-1.5 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="min-w-0 truncate text-right">{children}</span>
    </div>
  );
}
