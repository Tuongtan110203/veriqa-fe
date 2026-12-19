"use client";
import * as React from "react";
import {
  Bot,
  Building2,
  Check,
  ClipboardCheck,
  Crown,
  CreditCard,
  Eye,
  FileText,
  FolderKanban,
  Bug,
  Info,
  LayoutDashboard,
  ListChecks,
  PencilLine,
  Plug,
  ShieldCheck,
  Wand2,
} from "lucide-react";
import { Switch } from "@/components/ui/controls";
import { SearchInput } from "@/components/shared/primitives";
import { useSession } from "@/lib/session";
import { PERMISSIONS, ROLES, type Role } from "@/lib/access-matrix";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const RANK: Record<Role, number> = { viewer: 0, member: 1, admin: 2, owner: 3 };

const ROLE_META: Record<Role, { icon: typeof Eye; summary: string; detail: string; tone: string }> = {
  viewer: { icon: Eye, summary: "Read only", detail: "PMs and stakeholders. Free on every plan.", tone: "text-primary bg-primary-soft dark:text-ring" },
  member: { icon: PencilLine, summary: "Does the testing", detail: "Edits tests, runs and bugs, uses AI. Counts as an editor.", tone: "text-primary bg-primary-soft dark:text-ring" },
  admin: { icon: ShieldCheck, summary: "Runs the workspace", detail: "People, integrations, API tokens and billing.", tone: "text-primary bg-primary-soft dark:text-ring" },
  owner: { icon: Crown, summary: "Full control", detail: "Everything an admin can do, plus deleting the workspace.", tone: "text-primary bg-primary-soft dark:text-ring" },
};

const GROUP_ICON: Record<string, typeof Eye> = {
  Workspace: Building2,
  Billing: CreditCard,
  Projects: FolderKanban,
  "Test management": ListChecks,
  "Requirements & AI test generation": FileText,
  "Test execution": ClipboardCheck,
  Bugs: Bug,
  AI: Bot,
  Automation: Wand2,
  "Integrations & API": Plug,
  "Dashboard & personal": LayoutDashboard,
};

const total = PERMISSIONS.reduce((n, g) => n + g.rows.length, 0);
const allowedCount = (role: Role) => PERMISSIONS.reduce((n, g) => n + g.rows.filter((r) => RANK[role] >= RANK[r.min]).length, 0);

/** Settings → Roles: who can do what. Pick a role to see its column; search or narrow to what it can do. */
export function RolesPanel() {
  const { workspace } = useSession();
  const myRole = (workspace?.role ?? "viewer") as Role;
  const [selected, setSelected] = React.useState<Role>(myRole);
  const [onlyAllowed, setOnlyAllowed] = React.useState(false);
  const [query, setQuery] = React.useState("");

  const q = query.trim().toLowerCase();
  const groups = PERMISSIONS.map((g) => ({
    ...g,
    rows: g.rows.filter(
      (r) =>
        (!onlyAllowed || RANK[selected] >= RANK[r.min]) &&
        (!q || t(r.label).toLowerCase().includes(q) || t(g.title).toLowerCase().includes(q)),
    ),
  })).filter((g) => g.rows.length > 0);

  return (
    <div className="space-y-5">
      {/* Roles */}
      <section className="rounded-xl border border-border bg-surface">
        <div className="flex flex-wrap items-end justify-between gap-3 px-6 pt-6">
          <div>
            <h2 className="text-lg font-semibold tracking-tight">{t("Roles")}</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {t("Every member has one role in the workspace. Higher roles can do everything lower roles can.")}
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-border bg-elevated/50 py-1 pl-1 pr-3 text-xs">
            <span className={cn("grid size-6 place-items-center rounded-full", ROLE_META[myRole].tone)}>
              {React.createElement(ROLE_META[myRole].icon, { className: "size-3.5" })}
            </span>
            <span className="text-muted-foreground">{t("Your role")}</span>
            <span className="font-semibold capitalize">{t(myRole)}</span>
          </div>
        </div>

        <div role="radiogroup" aria-label={t("Role")} className="grid gap-3 p-6 sm:grid-cols-2 xl:grid-cols-4">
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
                  "relative flex flex-col rounded-2xl border p-5 text-left outline-none transition focus-visible:ring-2 focus-visible:ring-primary/40",
                  on ? "border-primary shadow-lg shadow-primary/10" : "border-border hover:border-primary/40 hover:bg-hover/50",
                )}
              >
                {r === myRole && (
                  <span className="absolute -top-2.5 right-4 rounded-full bg-foreground px-2 py-0.5 text-2xs font-semibold text-background">
                    {t("You")}
                  </span>
                )}
                <span className={cn("grid size-10 place-items-center rounded-xl", on ? "bg-primary text-primary-foreground" : meta.tone)}>
                  <Icon className="size-5" strokeWidth={1.75} />
                </span>
                <div className="mt-4 text-base font-semibold capitalize">{t(r)}</div>
                <div className="text-xs font-medium text-muted-foreground">{t(meta.summary)}</div>
                <p className="mt-2 flex-1 text-xs leading-5 text-muted-foreground">{t(meta.detail)}</p>
                <div className="mt-4 border-t border-border pt-3">
                  <div className="mb-1.5 flex items-baseline justify-between">
                    <span className="text-2xs text-faint">{t("Can do")}</span>
                    <span className="tabular text-xs font-semibold">
                      {n}
                      <span className="font-normal text-faint"> / {total}</span>
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-elevated">
                    <div className={cn("h-full rounded-full transition-all", on ? "bg-primary" : "bg-muted-foreground/35")} style={{ width: `${(n / total) * 100}%` }} />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Permissions */}
      <section className="rounded-xl border border-border bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-4">
          <div>
            <h2 className="text-sm font-semibold">{t("Permissions")}</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t("Showing what")} <strong className="font-semibold capitalize text-foreground">{t(selected)}</strong> {t("can do.")}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <SearchInput value={query} onChange={setQuery} placeholder={t("Search permissions…")} className="w-56" />
            <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
              <Switch checked={onlyAllowed} onCheckedChange={setOnlyAllowed} />
              {t("Only allowed")}
            </label>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-sm">
            <thead className="sticky top-0 z-10">
              <tr className="border-b border-border bg-surface text-xs text-muted-foreground">
                <th className="px-6 py-3 text-left font-medium">{t("Action")}</th>
                {ROLES.map((r) => (
                  <th key={r} className={cn("w-24 px-2 py-3 text-center font-medium capitalize", r === selected && "bg-primary-soft text-primary")}>
                    <button type="button" onClick={() => setSelected(r)} className="capitalize hover:text-foreground">
                      {t(r)}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            {groups.map((g) => {
              const GIcon = GROUP_ICON[g.title] ?? Info;
              const can = g.rows.filter((r) => RANK[selected] >= RANK[r.min]).length;
              return (
                <tbody key={g.title}>
                  <tr className="border-b border-border bg-elevated/40">
                    <td className="px-6 py-2.5">
                      <div className="flex items-center gap-2">
                        <GIcon className="size-3.5 text-faint" />
                        <span className="text-xs font-semibold text-foreground">{t(g.title)}</span>
                        <span className="tabular rounded-full bg-surface px-1.5 text-2xs text-faint">{can}/{g.rows.length}</span>
                      </div>
                    </td>
                    {ROLES.map((r) => (
                      <td key={r} className={cn(r === selected && "bg-primary-soft/60")} />
                    ))}
                  </tr>
                  {g.rows.map((row) => (
                    <tr key={row.label} className="border-b border-border/60 transition-colors hover:bg-hover/40">
                      <td className="px-6 py-3">
                        <div className="leading-5">{t(row.label)}</div>
                        {row.note && (
                          <div className="mt-1 flex items-start gap-1.5 text-xs text-faint">
                            <Info className="mt-0.5 size-3 shrink-0" />
                            {t(row.note)}
                          </div>
                        )}
                      </td>
                      {ROLES.map((r) => {
                        const ok = RANK[r] >= RANK[row.min];
                        return (
                          <td key={r} className={cn("px-2 py-3 text-center", r === selected && "bg-primary-soft/40")}>
                            {ok ? (
                              <span className="mx-auto grid size-5 place-items-center rounded-full bg-pass/15 text-pass" role="img" aria-label={t("Allowed")}>
                                <Check className="size-3" strokeWidth={3} />
                              </span>
                            ) : (
                              <span className="mx-auto block h-0.5 w-3 rounded-full bg-border" role="img" aria-label={t("Not allowed")} />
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
          {groups.length === 0 && <p className="px-6 py-10 text-center text-sm text-muted-foreground">{t("No permission matches your search.")}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border px-6 py-3 text-xs text-faint">
          <span className="flex items-center gap-1.5">
            <span className="grid size-4 place-items-center rounded-full bg-pass/15 text-pass"><Check className="size-2.5" strokeWidth={3} /></span>
            {t("Allowed")}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="block h-0.5 w-3 rounded-full bg-border" />
            {t("Not allowed")}
          </span>
          <span className="flex items-center gap-1.5">
            <Info className="size-3" />
            {t("Condition applies")}
          </span>
          <span className="ml-auto">{t("Outsiders see nothing. On Business, an admin can set a different role per project.")}</span>
        </div>
      </section>
    </div>
  );
}
