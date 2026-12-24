"use client";
/**
 * Interface language, time zone and table density.
 *
 * `t("English text", vars?)` returns the Vietnamese text from `vi.ts` when the locale is "vi", else the
 * English source (also for strings not translated yet, so screens can be translated one by one).
 * Placeholders: t("Run #{n} started", { n: 4 }).
 *
 * The preferences live in module state so plain functions (toasts, formatters) can use them too;
 * <PreferencesProvider> re-mounts the app when the language or zone changes.
 */
import * as React from "react";
import { vi } from "./vi";

export type Locale = "en" | "vi";
export type Density = "comfortable" | "compact";

const LOCALE_KEY = "veriqa.locale";
const DENSITY_KEY = "veriqa.density";

let current: { locale: Locale; timeZone: string | undefined } = { locale: "en", timeZone: undefined };

export function getLocale(): Locale {
  return current.locale;
}
/** The explicit zone of the account, or undefined = the browser's. */
export function getTimeZone(): string | undefined {
  return current.timeZone;
}
export function browserTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}
/** The zone dates are shown in. */
export function effectiveTimeZone() {
  return current.timeZone ?? browserTimeZone();
}

export function t(en: string, vars?: Record<string, string | number>): string {
  const text = current.locale === "vi" ? (vi[en] ?? en) : en;
  return vars ? text.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : text;
}

const intlLocale = () => (current.locale === "vi" ? "vi-VN" : "en-GB");

/** "28 Nov 2026, 22:51" / "28 thg 11, 2026, 22:51" in the user's zone. */
export function formatDateTime(iso: string | null | undefined) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString(intlLocale(), {
    timeZone: current.timeZone,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
export function formatDate(iso: string | null | undefined) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString(intlLocale(), { timeZone: current.timeZone, day: "numeric", month: "short", year: "numeric" });
}

/** A calendar day key "2026-12-18" → "18 Dec" / "18 thg 12" (no zone shift: the key is already a day). */
export function formatDayShort(day: string) {
  const d = new Date(`${day}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return day;
  return d.toLocaleDateString(intlLocale(), { timeZone: "UTC", day: "numeric", month: "short" });
}

/** "Just now", "5m ago" … then a date — in the interface language. */
export function timeAgo(iso: string | null | undefined, now = Date.now()) {
  if (!iso) return "—";
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 45) return t("Just now");
  const m = Math.round(s / 60);
  if (m < 60) return t("{n}m ago", { n: m });
  const h = Math.round(m / 60);
  if (h < 24) return t("{n}h ago", { n: h });
  const d = Math.round(h / 24);
  if (d < 7) return t("{n}d ago", { n: d });
  if (d < 35) return t("{n}w ago", { n: Math.round(d / 7) });
  return formatDate(iso);
}

/* ---------- provider ---------- */

type Prefs = {
  locale: Locale;
  setLocale: (l: Locale) => void;
  timeZone: string | undefined;
  density: Density;
  setDensity: (d: Density) => void;
};
const Ctx = React.createContext<Prefs | null>(null);

export function usePreferences() {
  const v = React.useContext(Ctx);
  if (!v) throw new Error("usePreferences outside PreferencesProvider");
  return v;
}

const read = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const write = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* storage blocked */
  }
};

/**
 * `account` = the signed-in user's saved locale / zone (null when signed out). The account wins over the
 * device; signed out, the last choice on this device (or the browser language) is used.
 */
export function PreferencesProvider({
  account,
  onLocaleChange,
  children,
}: {
  account: { locale: Locale; timezone: string | null } | null;
  /** Persist the choice on the account (signed in). */
  onLocaleChange?: (l: Locale) => void;
  children: React.ReactNode;
}) {
  const [device, setDevice] = React.useState<Locale | null>(null);
  const [density, setDensityState] = React.useState<Density>("comfortable");

  // Device defaults, after mount (server render is always English).
  React.useEffect(() => {
    const saved = read(LOCALE_KEY);
    setDevice(saved === "vi" || saved === "en" ? saved : navigator.language?.toLowerCase().startsWith("vi") ? "vi" : "en");
    setDensityState(read(DENSITY_KEY) === "compact" ? "compact" : "comfortable");
  }, []);

  // A choice just made wins until the account has saved it.
  const [pending, setPending] = React.useState<Locale | null>(null);
  React.useEffect(() => {
    if (pending && account?.locale === pending) setPending(null);
  }, [pending, account?.locale]);

  const locale: Locale = pending ?? account?.locale ?? device ?? "en";
  const timeZone = account?.timezone ?? undefined;
  current = { locale, timeZone };

  React.useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  React.useEffect(() => {
    document.documentElement.dataset.density = density;
  }, [density]);

  const setLocale = React.useCallback(
    (l: Locale) => {
      write(LOCALE_KEY, l);
      setDevice(l);
      if (account) setPending(l);
      onLocaleChange?.(l);
    },
    [onLocaleChange, account],
  );
  const setDensity = React.useCallback((d: Density) => {
    write(DENSITY_KEY, d);
    setDensityState(d);
  }, []);

  const value = React.useMemo(() => ({ locale, setLocale, timeZone, density, setDensity }), [locale, setLocale, timeZone, density, setDensity]);
  // Re-mount on language / zone change so every t() and formatter re-runs.
  return (
    <Ctx.Provider value={value}>
      <React.Fragment key={`${locale}|${timeZone ?? ""}`}>{children}</React.Fragment>
    </Ctx.Provider>
  );
}
