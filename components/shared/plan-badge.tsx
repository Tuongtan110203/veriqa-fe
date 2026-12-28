import { Lock } from "lucide-react";
import { PLAN_LABEL } from "@/lib/session";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** The one "needs plan X" pill used everywhere (sidebar, settings, upgrade screens). */
export function PlanBadge({ plan, size = "sm", lock = true, className }: { plan: string; size?: "sm" | "md"; lock?: boolean; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-tag bg-primary-soft font-medium text-primary dark:text-ring",
        size === "sm" ? "h-[1.125rem] px-1.5 text-[0.6875rem]" : "h-6 px-2.5 text-2xs",
        className,
      )}
    >
      {lock && <Lock className={size === "sm" ? "size-2.5" : "size-3"} strokeWidth={2.5} />}
      {t(PLAN_LABEL[plan] ?? plan)}
    </span>
  );
}
