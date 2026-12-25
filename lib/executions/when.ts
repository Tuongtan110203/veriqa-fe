/** Words for "at 01:00, Monday to Friday" and for how long until then. */
import type { When } from "@/lib/api/test-schedules.api";
import { effectiveTimeZone, getLocale, t } from "@/lib/i18n";

export const EVERY_DAY = [1, 2, 3, 4, 5, 6, 7];
export const WEEKDAYS = [1, 2, 3, 4, 5];

/** "Mon" / "T2"; 1 = Monday. */
export function dayName(day: number, style: "short" | "long" = "short") {
  // 1 January 2024 was a Monday
  return new Date(Date.UTC(2024, 0, day)).toLocaleDateString(getLocale() === "vi" ? "vi-VN" : "en-GB", { weekday: style, timeZone: "UTC" });
}

export const sameDays = (a: number[], b: number[]) => a.length === b.length && b.every((d) => a.includes(d));

/** "Every day at 01:00", "Weekdays at 08:00 (Europe/Berlin)": the zone only when it is not the reader's own. */
export function describeWhen({ atTime, days, timezone }: When) {
  const which = sameDays(days, EVERY_DAY)
    ? t("Every day")
    : sameDays(days, WEEKDAYS)
      ? t("Weekdays")
      : [...days].sort().map((d) => dayName(d)).join(", ");
  const text = t("{days} at {time}", { days: which, time: atTime });
  return timezone === effectiveTimeZone() ? text : `${text} (${timezone.replace(/_/g, " ")})`;
}

/** "in 5h", "in 12m" */
export function timeUntil(iso: string, now = Date.now()) {
  const minutes = Math.max(0, Math.round((Date.parse(iso) - now) / 60_000));
  if (minutes < 1) return t("in a moment");
  if (minutes < 60) return t("in {n}m", { n: minutes });
  const hours = Math.round(minutes / 60);
  return hours < 48 ? t("in {n}h", { n: hours }) : t("in {n} days", { n: Math.round(hours / 24) });
}
