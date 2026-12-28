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
import { Badge } from "@/components/ui/badge";
import { SettingsPage } from "./settings-section";
import { useSession } from "@/lib/session";
import { PERMISSIONS, ROLES, type Role } from "@/lib/access-matrix";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const RANK: Record<Role, number> = { viewer: 0, member: 1, admin: 2, owner: 3 };

const ROLE_META: Record<Role, { icon: typeof Eye; summary: string; detail: string}> = {
  viewer: { icon: Eye, summary: "Read only", detail: "PMs and stakeholders. Free on every plan." },
  member: { icon: PencilLine, summary: "Does the testing", detail: "Edits tests, runs and bugs, uses AI. Counts as an editor." },
  admin: { icon: ShieldCheck, summary: "Runs the workspace", detail: "People, integrations, API tokens and billing." },
  owner: { icon: Crown, summary: "Full control", detail: "Everything an admin can do, plus deleting the workspace." },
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
    <SettingsPage id="roles">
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
                "flex flex-col rounded-xl border bg-surface p-4 text-left outline-none transition focus-visible:ring-[3px] focus-visible:ring-ring/25",
                on ? "border-primary ring-1 ring-primary" : "border-border hover:border-border-strong",
              )}
            >
              <span className="flex w-full items-center gap-2">
                <Icon className={cn("size-4 shrink-0", on ? "text-primary dark:text-ring" : "text-muted-foreground")} strokeWidth={1.75} />
                <span className="text-sm font-semibold capitalize">{t(r)}</span>
                {r === myRole && <Badge variant="run" className="ml-auto">{t("Your role")}</Badge>}
              </span>
              <span className="mt-2 text-[0.8125rem] font-medium">{t(meta.summary)}</span>
              <span className="mt-0.5 flex-1 text-xs leading-5 text-muted-foreground">{t(meta.detail)}</span>
              <span className="mt-3 flex w-full items-center gap-2.5 text-xs text-muted-foreground" title={t("Can do")}>
                <span className="h-1 flex-1 overflow-hidden rounded-full bg-border">
                  <span className={cn("block h-full rounded-full", on ? "bg-primary" : "bg-muted-foreground/50")} style={{ width: `${(n / total) * 100}%` }} />
                </span>
                <span className="tabular">{n}/{total}</span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Permissions */}
      <section className="overflow-hidden rounded-xl border border-border bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3">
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
          <table className="w-full min-w-[45rem] border-collapse text-sm">
            <thead className="sticky top-0 z-10">
              <tr className="border-b border-border bg-elevated/50 text-xs text-muted-foreground">
                <th className="h-9 px-5 text-left font-medium">{t("Action")}</th>
                {ROLES.map((r) => (
                  <th key={r} className={cn("h-9 w-24 px-2 text-center font-medium capitalize", r === selected && "bg-primary-soft text-primary dark:text-ring")}>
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
                  <tr className="border-b border-border">
                    <td className="px-5 pb-2 pt-4">
                      <div className="flex items-center gap-2">
                        <GIcon className="size-4 text-faint" strokeWidth={1.75} />
                        <span className="text-[0.8125rem] font-semibold text-foreground">{t(g.title)}</span>
                        <span className="tabular text-2xs text-faint">{can}/{g.rows.length}</span>
                      </div>
                    </td>
                    {ROLES.map((r) => (
                      <td key={r} className={cn(r === selected && "bg-primary-soft/40")} />
                    ))}
                  </tr>
                  {g.rows.map((row) => (
                    <tr key={row.label} className="border-b border-border/70 transition-colors hover:bg-hover/50">
                      <td className="py-2 pl-11 pr-5">
                        <div className="text-[0.8125rem] leading-5">{t(row.label)}</div>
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
                          <td key={r} className={cn("px-2 py-2 text-center", r === selected && "bg-primary-soft/40")}>
                            {ok ? (
                              <Check className="mx-auto size-4 text-pass" strokeWidth={2.25} role="img" aria-label={t("Allowed")} />
                            ) : (
                              <span className="mx-auto block h-px w-2.5 bg-border-strong" role="img" aria-label={t("Not allowed")} />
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

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-5 py-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Check className="size-3.5 text-pass" strokeWidth={2.25} />
            {t("Allowed")}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="block h-px w-2.5 bg-border-strong" />
            {t("Not allowed")}
          </span>
          <span className="flex items-center gap-1.5">
            <Info className="size-3" />
            {t("Condition applies")}
          </span>
          <span className="ml-auto">{t("Outsiders see nothing. On Business, an admin can set a different role per project.")}</span>
        </div>
      </section>
    </SettingsPage>
  );
}
