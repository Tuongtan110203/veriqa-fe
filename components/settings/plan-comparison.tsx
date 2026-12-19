"use client";
import * as React from "react";
import { Check, Minus } from "lucide-react";
import { PLAN_FEATURES, PLAN_IDS, PLAN_LIMITS, type PlanId } from "@/lib/access-matrix";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const NAME: Record<PlanId, string> = { free: "Free", team: "Team", business: "Business", enterprise: "Enterprise" };

/** Side-by-side limits and features of every plan; the workspace's current plan is highlighted. */
export function PlanComparison({ current }: { current: string }) {
  const head = (p: PlanId) =>
    cn("w-[17%] px-2 py-3 text-center text-sm font-semibold", p === current ? "bg-primary-soft/70 text-primary" : "text-foreground");
  const cell = (p: PlanId) => cn("px-2 py-2.5 text-center", p === current && "bg-primary-soft/40");

  return (
    <section className="rounded-xl border border-border bg-surface">
      <div className="border-b border-border px-5 py-4">
        <h2 className="text-sm font-semibold">{t("Compare plans")}</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {t("What each plan includes. Roles decide who may do something; the plan decides how much and which features exist.")}
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-border">
              <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground" />
              {PLAN_IDS.map((p) => (
                <th key={p} className={head(p)}>
                  {t(NAME[p])}
                  {p === current && <div className="mt-0.5 text-2xs font-medium">{t("Current plan")}</div>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr className="bg-elevated/40">
              <td colSpan={5} className="px-5 py-2 text-2xs font-semibold uppercase tracking-wider text-faint">{t("Limits")}</td>
            </tr>
            {PLAN_LIMITS.map((row) => (
              <tr key={row.label} className="border-b border-border/50">
                <td className="px-5 py-2.5 text-muted-foreground">{t(row.label)}</td>
                {PLAN_IDS.map((p) => (
                  <td key={p} className={cn(cell(p), "tabular font-medium")}>{t(row.values[p])}</td>
                ))}
              </tr>
            ))}
            <tr className="bg-elevated/40">
              <td colSpan={5} className="px-5 py-2 text-2xs font-semibold uppercase tracking-wider text-faint">{t("Features")}</td>
            </tr>
            {PLAN_FEATURES.map((f) => (
              <tr key={f.label} className="border-b border-border/50 last:border-0">
                <td className="px-5 py-2.5">{t(f.label)}</td>
                {PLAN_IDS.map((p) => (
                  <td key={p} className={cell(p)}>
                    {f.plans.includes(p) ? (
                      <span className="mx-auto grid size-5 place-items-center rounded-full bg-pass/15 text-pass" role="img" aria-label={t("Included")}>
                        <Check className="size-3" strokeWidth={3} />
                      </span>
                    ) : (
                      <Minus className="mx-auto size-4 text-faint" role="img" aria-label={t("Not included")} />
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="border-t border-border px-5 py-3 text-xs text-faint">
        {t("An AI turn is one generation or analysis; an assistant question counts 0.2 and an AI Explorer run 10. Viewers never count toward the editor limit.")}
      </p>
    </section>
  );
}
