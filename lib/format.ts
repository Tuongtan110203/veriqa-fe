/** Small display formatters shared across screens. */

/** Localized "Just now", "5m ago" … (see lib/i18n). */
export { timeAgo } from "@/lib/i18n";

/**
 * Veriqa's pass rate, the same on every screen: passed over executed, where executed = passed + failed + flaky + blocked.
 * Skipped, retest and untested results were not executed and are left out. Null when nothing was executed.
 */
export function passRateOf(r: { passed: number; failed: number; flaky?: number | null; blocked?: number | null }, decimals = 1): number | null {
  const executed = r.passed + r.failed + (r.flaky ?? 0) + (r.blocked ?? 0);
  if (!executed) return null;
  const f = 10 ** decimals;
  return Math.round((r.passed / executed) * 100 * f) / f;
}
