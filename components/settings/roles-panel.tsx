"use client";
import * as React from "react";
import { Check, Crown, Eye, Info, PencilLine, ShieldCheck } from "lucide-react";
import { Switch } from "@/components/ui/controls";
import { SettingsSection } from "@/components/settings/settings-section";
import { useSession } from "@/lib/session";
import { PERMISSIONS, ROLES, type Role } from "@/lib/access-matrix";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const RANK: Record<Role, number> = { viewer: 0, member: 1, admin: 2, owner: 3 };

const ROLE_META: Record<Role, { icon: typeof Eye; summary: string; detail: string }> = {
  viewer: { icon: Eye, summary: "Read only", detail: "PMs and stakeholders. Free on every plan." },
  member: { icon: PencilLine, summary: "Does the testing", detail: "Edits tests, runs and bugs, uses AI. Counts as an editor." },
  admin: { icon: ShieldCheck, summary: "Runs the workspace", detail: "People, integrations, API tokens and billing." },
  owner: { icon: Crown, summary: "Full control", detail: "Everything an admin can do, plus deleting the workspace." },
};

const total = PERMISSIONS.reduce((n, g) => n + g.rows.length, 0);
const allowedCount = (role: Role) => PERMISSIONS.reduce((n, g) => n + g.rows.filter((r) => RANK[role] >= RANK[r.min]).length, 0);

/** Settings → Roles: who can do what. Pick a role to see its column and what it unlocks over the one below. */
export function RolesPanel() {
  const { workspace } = useSession();
  const myRole = (workspace?.role ?? "viewer") as Role;
  const [selected, setSelected] = React.useState<Role>(myRole);
  const [onlyAllowed, setOnlyAllowed] = React.useState(false);

  const groups = PERMISSIONS.map((g) => ({
    ...g,
    rows: g.rows.filter((r) => !onlyAllowed || RANK[selected] >= RANK[r.min]),
  })).filter((g) => g.rows.length > 0);

  return (
    <div className="space-y-5">
      <SettingsSection
        title={t("Roles")}
        description={t("Every member has one role in the workspace. Pick a role to see what it can do.")}
      >
        <div role="radiogroup" aria-label={t("Role")} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {ROLES.map((r) => {
            const meta = ROLE_META[r];
            const Icon = meta.icon;
            const on = r === selected;
            const n = allowedCount(r);
            return (
              <button
                key={r}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setSelected(r)}
                className={cn(
                  "group relative flex flex-col gap-3 rounded-xl border p-4 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/40",
                  on ? "border-primary bg-primary-soft/60 shadow-sm" : "border-border bg-surface hover:border-primary/40 hover:bg-hover",
                )}
              >
                <div className="flex items-center justify-between">
                  <span className={cn("grid size-9 place-items-center rounded-lg", on ? "bg-primary text-primary-foreground" : "bg-elevated text-muted-foreground")}>
                    <Icon className="size-5" />
                  </span>
                  {r === myRole && <span className="rounded-full bg-pass/15 px-2 py-0.5 text-2xs font-semibold text-pass">{t("You")}</span>}
                </div>
                <div>
                  <div className="text-sm font-semibold capitalize">{t(r)}</div>
                  <div className="text-xs font-medium text-muted-foreground">{t(meta.summary)}</div>
                </div>
                <p className="flex-1 text-xs leading-5 text-muted-foreground">{t(meta.detail)}</p>
                <div>
                  <div className="mb-1 flex justify-between text-2xs text-faint">
                    <span>{t("Can do")}</span>
                    <span className="tabular">{n} / {total}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-elevated">
                    <div className={cn("h-full rounded-full", on ? "bg-primary" : "bg-muted-foreground/40")} style={{ width: `${(n / total) * 100}%` }} />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </SettingsSection>

      <SettingsSection
        title={t("Permissions")}
        description={
          <>
            {t("Showing what")} <strong className="font-semibold capitalize text-foreground">{t(selected)}</strong> {t("can do. Higher roles can do everything lower roles can.")}
          </>
        }
        actions={
          <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
            <Switch checked={onlyAllowed} onCheckedChange={setOnlyAllowed} />
            {t("Only what this role can do")}
          </label>
        }
        className="space-y-0 p-0"
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-border bg-elevated/50 text-xs text-muted-foreground">
                <th className="px-5 py-2.5 text-left font-medium">{t("Action")}</th>
                {ROLES.map((r) => (
                  <th key={r} className={cn("w-24 px-2 py-2.5 text-center font-medium capitalize", r === selected && "bg-primary-soft/70 text-primary")}>
                    {t(r)}
                  </th>
                ))}
              </tr>
            </thead>
            {groups.map((g) => {
              const can = g.rows.filter((r) => RANK[selected] >= RANK[r.min]).length;
              return (
                <tbody key={g.title}>
                  <tr className="border-b border-border/70 bg-elevated/30">
                    <td colSpan={5} className="px-5 py-2">
                      <div className="flex items-center justify-between">
                        <span className="text-2xs font-semibold uppercase tracking-wider text-faint">{t(g.title)}</span>
                        <span className="tabular text-2xs text-faint">{can}/{g.rows.length}</span>
                      </div>
                    </td>
                  </tr>
                  {g.rows.map((row) => (
                    <tr key={row.label} className="border-b border-border/50 last:border-0 hover:bg-hover/60">
                      <td className="px-5 py-2.5">
                        <div>{t(row.label)}</div>
                        {row.note && (
                          <div className="mt-0.5 flex items-start gap-1 text-xs text-faint">
                            <Info className="mt-0.5 size-3 shrink-0" />
                            {t(row.note)}
                          </div>
                        )}
                      </td>
                      {ROLES.map((r) => {
                        const ok = RANK[r] >= RANK[row.min];
                        return (
                          <td key={r} className={cn("px-2 py-2.5 text-center", r === selected && "bg-primary-soft/40")}>
                            {ok ? (
                              <span className="mx-auto grid size-5 place-items-center rounded-full bg-pass/15 text-pass" role="img" aria-label={t("Allowed")}>
                                <Check className="size-3" strokeWidth={3} />
                              </span>
                            ) : (
                              <span className="mx-auto block size-1.5 rounded-full bg-border" role="img" aria-label={t("Not allowed")} />
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              );
            })}
          </table>
        </div>
        <p className="border-t border-border px-5 py-3 text-xs text-faint">
          {t("People outside the workspace see nothing, not even that it exists. On the Business plan an admin can give a member or viewer a different role in one project, or hide it.")}
        </p>
      </SettingsSection>
    </div>
  );
}
