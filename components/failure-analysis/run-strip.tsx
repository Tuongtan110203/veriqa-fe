import { BadgeCheck, ShieldAlert } from "lucide-react";
import type { FlakyOutcome, FlakyTestItem } from "@/lib/api/failure-analysis.api";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** Height tells the result as well as colour: a pass is low, a failure is high. */
const BAR: Record<FlakyOutcome, string> = {
  passed: "h-2 bg-[var(--chart-pass)]",
  flaky: "h-3 bg-chart-warn",
  failed: "h-4 bg-[var(--chart-fail)]",
};

/** The last runs of a test, oldest on the left. `recent` arrives newest first. */
export function RunStrip({ recent, className }: { recent: FlakyOutcome[]; className?: string }) {
  const count = (o: FlakyOutcome) => recent.filter((r) => r === o).length;
  const label = t("Last {n} runs: {passed} passed, {failed} failed, {flaky} passed only after a retry", {
    n: recent.length,
    passed: count("passed"),
    failed: count("failed"),
    flaky: count("flaky"),
  });
  if (!recent.length) return <span className="text-2xs text-faint">{t("No runs yet")}</span>;
  return (
    <span role="img" aria-label={label} title={label} className={cn("inline-flex h-4 items-end gap-[3px]", className)}>
      {[...recent].reverse().map((o, i) => (
        <span key={i} className={cn("w-1 rounded-[1px]", BAR[o])} />
      ))}
    </span>
  );
}

/** Where a test stands: in quarantine, or stable again and waiting to be let out. */
export function FlakyFlag({ test }: { test: Pick<FlakyTestItem, "quarantinedAt" | "readyToRelease"> }) {
  if (!test.quarantinedAt) return null;
  const Icon = test.readyToRelease ? BadgeCheck : ShieldAlert;
  return (
    <span className={cn("inline-flex h-5 items-center gap-1 whitespace-nowrap rounded-tag px-2 text-2xs font-medium", test.readyToRelease ? "bg-pass/10 text-pass" : "bg-flaky/10 text-flaky")}>
      <Icon className="size-3" aria-hidden /> {test.readyToRelease ? t("Ready to release") : t("Quarantined")}
    </span>
  );
}
