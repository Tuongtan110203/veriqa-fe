"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { ApiTestPlan } from "@/lib/api/projects.api";
import { confirmAction } from "@/lib/confirm";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { readinessBadge } from "./readiness";

export type PlanStatus = ApiTestPlan["status"];

export const PLAN_STATUS: Record<PlanStatus, { label: string; cls: string }> = {
  active: { label: "Active", cls: "bg-primary/10 text-primary" },
  completed: { label: "Completed", cls: "bg-pass/15 text-pass" },
  archived: { label: "Archived", cls: "bg-elevated text-muted-foreground" },
};
export const PLAN_STATUS_KEYS = Object.keys(PLAN_STATUS) as PlanStatus[];

/** Asks before a plan that is not ready is completed; a ready plan (or any other status) needs no question. */
export async function confirmPlanStatus(plan: ApiTestPlan, next: PlanStatus): Promise<boolean> {
  if (next !== "completed" || plan.status === "completed" || plan.stats.readiness === "ready") return true;
  return confirmAction({
    title: t("Complete “{0}” anyway?", { 0: plan.name }),
    description: t("It is not ready yet: {0}.", { 0: readinessBadge(plan.stats).reason }),
    confirmLabel: t("Mark as completed"),
    tone: "default",
  });
}

/** The status badge of a test plan; people who may edit the plan change the status by clicking it. */
export function PlanStatusMenu({
  plan,
  canEdit,
  busy,
  onChange,
}: {
  plan: ApiTestPlan;
  canEdit: boolean;
  busy?: boolean;
  onChange: (status: PlanStatus) => void;
}) {
  const current = PLAN_STATUS[plan.status];
  const badge = "inline-flex items-center gap-1 whitespace-nowrap rounded-tag px-1.5 text-2xs font-medium";
  if (!canEdit) return <span className={cn(badge, "py-0.5", current.cls)}>{t(current.label)}</span>;
  return (
    // the row around it opens and closes on click; the menu must not
    <span className="inline-flex" onClick={(e) => e.stopPropagation()}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            disabled={busy}
            title={t("Change status")}
            aria-label={t("Status of {0}: {1}. Change it", { 0: plan.name, 1: t(current.label) })}
            className={cn(badge, "h-6 cursor-pointer transition-shadow hover:ring-1 hover:ring-current/40 data-[state=open]:ring-1 data-[state=open]:ring-current/40 disabled:opacity-60", current.cls)}
          >
            {t(current.label)} <ChevronDown className="size-3" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuRadioGroup value={plan.status} onValueChange={(v) => onChange(v as PlanStatus)}>
            {PLAN_STATUS_KEYS.map((s) => (
              <DropdownMenuRadioItem key={s} value={s}>
                {t(PLAN_STATUS[s].label)}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </span>
  );
}
