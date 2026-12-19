"use client";
import * as React from "react";
import { Check, Minus } from "lucide-react";
import { SettingsSection } from "@/components/settings/settings-section";
import { useSession } from "@/lib/session";
import { PERMISSIONS, PLAN_FEATURES, PLAN_IDS, PLAN_LIMITS, ROLES, type Role } from "@/lib/access-matrix";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const ROLE_RANK: Record<Role, number> = { viewer: 0, member: 1, admin: 2, owner: 3 };
const ROLE_NOTE: Record<Role, string> = {
  viewer: "Read only. Free on every plan.",
  member: "Edits tests, runs and bugs, and uses AI. Counts as an editor.",
  admin: "Manages people, integrations, API tokens and billing.",
  owner: "Everything an admin can do, plus deleting the workspace.",
};
const PLAN_LABEL: Record<string, string> = { free: "Free", team: "Team", business: "Business", enterprise: "Enterprise" };

/** Settings → Roles & plans: who can do what, and which plan unlocks what. */
export function AccessPanel() {
  const { workspace } = useSession();
  const myRole = (workspace?.role ?? "viewer") as Role;
  const myPlan = String(workspace?.plan ?? "free");

  return (
    <div className="space-y-5">
      <SettingsSection title={t("Roles & permissions")} description={t("What each workspace role can do. Your role is highlighted.")}>
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
          {ROLES.map((r) => (
            <div key={r} className={cn("rounded-lg border px-3 py-2", r === myRole ? "border-primary bg-primary/5" : "border-border")}>
              <div className="text-sm font-medium capitalize">{t(r)}{r === myRole && <span className="ml-1.5 text-2xs text-primary">{t("you")}</span>}</div>
              <p className="mt-0.5 text-xs text-muted-foreground">{t(ROLE_NOTE[r])}</p>
            </div>
          ))}
        </div>

        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-elevated/40 text-xs text-muted-foreground">
              <tr>
                <th className="px-3 py-2 font-medium">{t("Action")}</th>
                {ROLES.map((r) => (
                  <th key={r} className={cn("w-20 px-2 py-2 text-center font-medium capitalize", r === myRole && "text-primary")}>{t(r)}</th>
                ))}
              </tr>
            </thead>
            {PERMISSIONS.map((g) => (
              <tbody key={g.title} className="border-t border-border">
                <tr className="bg-elevated/20"><td colSpan={5} className="px-3 py-1.5 text-2xs font-semibold uppercase tracking-wide text-faint">{t(g.title)}</td></tr>
                {g.rows.map((row) => (
                  <tr key={row.label} className="border-t border-border/60">
                    <td className="px-3 py-2">
                      {t(row.label)}
                      {row.note && <div className="text-xs text-faint">{t(row.note)}</div>}
                    </td>
                    {ROLES.map((r) => {
                      const ok = ROLE_RANK[r] >= ROLE_RANK[row.min];
                      return (
                        <td key={r} className={cn("px-2 py-2 text-center", r === myRole && "bg-primary/5")}>
                          {ok ? <Check className="mx-auto size-4 text-pass" aria-label={t("Allowed")} /> : <Minus className="mx-auto size-4 text-faint" aria-label={t("Not allowed")} />}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>
        <p className="text-xs text-faint">{t("People outside the workspace see nothing (not even that it exists). On the Business plan an admin can give a member or viewer a different role in one project, or hide it.")}</p>
      </SettingsSection>

      <SettingsSection title={t("What each plan includes")} description={t("Limits and features per plan. Your current plan is highlighted.")}>
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-elevated/40 text-xs text-muted-foreground">
              <tr>
                <th className="px-3 py-2 font-medium">{t("Limit")}</th>
                {PLAN_IDS.map((p) => (
                  <th key={p} className={cn("px-2 py-2 text-center font-medium", p === myPlan && "text-primary")}>{t(PLAN_LABEL[p])}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PLAN_LIMITS.map((row) => (
                <tr key={row.label} className="border-t border-border/60">
                  <td className="px-3 py-2">{t(row.label)}</td>
                  {PLAN_IDS.map((p) => (
                    <td key={p} className={cn("px-2 py-2 text-center tabular", p === myPlan && "bg-primary/5")}>{t(row.values[p])}</td>
                  ))}
                </tr>
              ))}
              <tr className="border-t border-border bg-elevated/20"><td colSpan={5} className="px-3 py-1.5 text-2xs font-semibold uppercase tracking-wide text-faint">{t("Features")}</td></tr>
              {PLAN_FEATURES.map((f) => (
                <tr key={f.label} className="border-t border-border/60">
                  <td className="px-3 py-2">{t(f.label)}</td>
                  {PLAN_IDS.map((p) => (
                    <td key={p} className={cn("px-2 py-2 text-center", p === myPlan && "bg-primary/5")}>
                      {f.plans.includes(p) ? <Check className="mx-auto size-4 text-pass" aria-label={t("Included")} /> : <Minus className="mx-auto size-4 text-faint" aria-label={t("Not included")} />}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-faint">{t("An AI turn is one generation or analysis; an assistant question counts 0.2 and an AI Explorer run 10. Viewers never count toward the editor limit. Roles decide who may do something; the plan decides how much and which features exist.")}</p>
      </SettingsSection>
    </div>
  );
}
