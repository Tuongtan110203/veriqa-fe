import { ShieldAlert, ShieldCheck } from "lucide-react";
import type { ApiTestPlan } from "@/lib/api/projects.api";
import { t } from "@/lib/i18n";

/**
 * The Go / No-Go badge of a test plan and why (the API decides: blocked when more than 2 tests
 * failed or a blocker bug of the plan is open, at risk when something failed or nothing ran yet).
 */
export function readinessBadge(stats: ApiTestPlan["stats"]) {
  const why: string[] = [];
  if (stats.failed > 0) why.push(stats.failed === 1 ? t("1 failed test") : t("{0} failed tests", { 0: stats.failed }));
  if (stats.blockerBugs > 0) why.push(stats.blockerBugs === 1 ? t("1 blocker bug") : t("{0} blocker bugs", { 0: stats.blockerBugs }));
  if (stats.readiness === "ready")
    return { label: t("Go · Ready"), cls: "bg-pass/15 text-pass", Icon: ShieldCheck, reason: t("Every executed test passed") };
  if (stats.readiness === "blocked")
    return { label: t("No-Go · Blocked"), cls: "bg-fail/15 text-fail", Icon: ShieldAlert, reason: why.join(" · ") };
  return {
    label: t("At risk"),
    cls: "bg-flaky/15 text-flaky",
    Icon: ShieldAlert,
    reason: stats.runCount === 0 ? t("No runs attached yet") : why.join(" · ") || t("No executed results yet"),
  };
}
