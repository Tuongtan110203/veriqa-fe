"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";
import { isPlanAtLeast } from "@/components/layout/nav";
import { PLAN_LABEL, useSession } from "@/lib/session";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { PlanBadge } from "./plan-badge";

/** Whether the current workspace's plan includes something that needs `min` (the API refuses it otherwise). */
export function usePlanAllows(min?: "team" | "business") {
  const { workspace } = useSession();
  return isPlanAtLeast(workspace?.plan, min);
}

/**
 * The button for something the workspace's plan does not include: same place and label, with the plan
 * pill; a click opens the plans instead of calling an API that would refuse it.
 */
export function PlanLockedButton({
  plan,
  children,
  className,
  ...props
}: Omit<React.ComponentProps<typeof Button>, "onClick" | "disabled"> & { plan: "team" | "business" }) {
  const router = useRouter();
  const label = t(PLAN_LABEL[plan] ?? plan);
  return (
    <Tooltip content={t("Requires {plan} plan", { plan: label })}>
      <Button
        type="button"
        {...props}
        // never the filled look: the muted label could not be read on it
        variant={props.variant === "ghost" ? "ghost" : "secondary"}
        className={cn("text-muted-foreground", className)}
        onClick={() => router.push("/settings?tab=billing")}
      >
        {children}
        <PlanBadge plan={plan} />
      </Button>
    </Tooltip>
  );
}
