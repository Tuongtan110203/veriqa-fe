"use client";
import { confirmAction, confirmDisconnect } from "@/lib/confirm";
import * as React from "react";
import { SlackCard } from "./slack-card";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import {
  Check,
  Copy,
  Eye,
  Info,
  EyeOff,
  ExternalLink,
  KeyRound,
  Loader2,
  Lock,
  Monitor,
  Moon,
  Plus,
  Sun,
  Trash2,
} from "lucide-react";
import { PageContainer } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Checkbox, Switch } from "@/components/ui/controls";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AssistantFeedback } from "@/components/settings/assistant-feedback";
import { BillingPanel } from "@/components/settings/billing-panel";
import { Avatar, ListSkeleton } from "@/components/shared/primitives";
import { SettingsCard, SettingsPage, SettingsRow } from "./settings-section";
import { SECTION_GROUPS, sectionOf, type SettingsPlanGate, type SettingsSectionItem } from "./sections";
import { ResizableSplit } from "@/components/shared/resizable-split";
import { ZoomableAvatar } from "@/components/shared/image-viewer";
import type { AssignableRole } from "@/lib/api/types";
import { profileApi } from "@/lib/api/profile.api";
import { type Invitation, invitationsApi, membersApi, type WorkspaceMember, workspacesApi } from "@/lib/api/workspaces.api";
import { type ApiTokenItem, type ApiTokenScope, apiTokensApi } from "@/lib/api/api-tokens.api";
import { type ApiWorkspaceGithubStatus, workspaceGithubApi } from "@/lib/api/executions.api";
import { type ApiWorkspaceNotionStatus, notionApi } from "@/lib/api/requirements.api";
import { PaginationBar } from "@/components/shared/pagination";
import { inboxApi, type NotificationEvent, type Preferences } from "@/lib/api/inbox.api";
import { errorMessage, isApiError } from "@/lib/api/client";
import { PLAN_LABEL, ROLE_LABEL, atLeast, useAuthed, useSession } from "@/lib/session";
import { BRANDS } from "@/components/shared/brand-marks";
import { useTestProject } from "@/lib/test-cases/use-test-project";
import { cn } from "@/lib/utils";
import { type Density, formatDate, type Locale, t, usePreferences } from "@/lib/i18n";
import { McpServerSettings } from "./mcp-server";
import { PlanBadge } from "@/components/shared/plan-badge";
import { RolesPanel } from "./roles-panel";
import { ProjectCiPanel } from "./project-ci-panel";
import { CustomStatusesPanel } from "./custom-statuses-panel";
import { ProjectEnvironmentsPanel } from "./project-environments-panel";
import { IssueIntegrationsPanel } from "./issue-integrations-panel";
import { IssueTrackerCards } from "./issue-tracker-cards";
import { TimeZonePicker } from "@/components/shared/time-zone-picker";
import { logoSrc } from "@/lib/api/workspaces.api";
import { squareImage, WorkspaceLogo } from "@/components/shared/workspace-logo";
import type { WorkspaceSummary } from "@/lib/api/workspaces.api";
import { PlanLockedButton, usePlanAllows } from "@/components/shared/plan-lock";

const PLAN_ORDER: Record<string, number> = { free: 0, team: 1, business: 2, enterprise: 3 };
const GATE_NAME: Record<SettingsPlanGate, string> = { team: "Team", business: "Business" };
/** What a locked tab would give the workspace — shown on its upgrade screen. */
const GATE_PITCH: Record<string, { title: string; points: string[] }> = {
  ci: {
    title: "Run your Playwright suite from Veriqa",
    points: ["Connect GitHub Actions to a project", "Trigger workflows and watch runs live", "Results flow back into Test Executions"],
  },
  issues: {
    title: "Send bugs to Jira or Linear",
    points: ["Create an issue from any failed test", "Keep the link between bug and test", "Status syncs back to Veriqa"],
  },
  mcp: {
    title: "Let AI agents work with your tests",
    points: ["Claude, Cursor and other MCP clients", "Read cases and runs, trigger CI, file bugs", "Every call is logged and permission-checked"],
  },
};
/** Sections made of tables and plan cards. */
const WIDE_SECTIONS = new Set(["roles", "mcp", "billing"]);
const isLocked = (gate: SettingsPlanGate | undefined, plan: string | undefined) => !!gate && (PLAN_ORDER[plan ?? "free"] ?? 0) < PLAN_ORDER[gate];

/** The upgrade screen of a tab the workspace's plan doesn't include. */
function LockedSection({
  section,
  plan,
  onUpgrade,
}: {
  section: SettingsSectionItem;
  plan: string;
  onUpgrade: () => void;
}) {
  const gate = section.minPlan!;
  const pitch = GATE_PITCH[section.id];
  const Icon = section.icon;
  return (
    <section className="relative overflow-hidden rounded-xl border border-border bg-surface">
      <div className="relative flex flex-col items-center px-6 py-12 text-center">
        <div className="relative">
          <div className="grid size-14 place-items-center rounded-2xl border border-border bg-surface text-primary shadow-sm">
            <Icon className="size-6" strokeWidth={1.75} />
          </div>
          <span className="absolute -bottom-1.5 -right-1.5 grid size-6 place-items-center rounded-full border-2 border-surface bg-foreground text-background">
            <Lock className="size-3" strokeWidth={2.5} />
          </span>
        </div>
        <PlanBadge plan={gate} size="md" className="mt-5" />
        <h2 className="mt-2 text-lg font-semibold tracking-tight">{t(pitch?.title ?? section.label)}</h2>
        <p className="mt-1 max-w-md text-sm text-muted-foreground">
          {t("{feature} is included from the {plan} plan. Your workspace is on {current}.", {
            feature: t(section.label),
            plan: t(GATE_NAME[gate]),
            current: t(PLAN_LABEL[plan] ?? plan),
          })}
        </p>
        {pitch && (
          <ul className="mt-6 grid w-full max-w-md gap-2 text-left">
            {pitch.points.map((pt) => (
              <li key={pt} className="flex items-center gap-2.5 rounded-lg border border-border bg-elevated/40 px-3 py-2 text-sm">
                <span className="grid size-5 shrink-0 place-items-center rounded-full bg-pass/15 text-pass">
                  <Check className="size-3" strokeWidth={3} />
                </span>
                {t(pt)}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-6 flex items-center gap-2">
          <Button onClick={onUpgrade}>{t("See plans")}</Button>
        </div>
      </div>
    </section>
  );
}

export function SettingsView() {
  const { workspace } = useSession();
  const { project } = useTestProject();
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [tab, setTabState] = React.useState(params.get("tab") ?? "general");
  const navRef = React.useRef<HTMLElement>(null);
  // on phones the sections are one scrolling row: bring the open one into view
  React.useEffect(() => {
    const nav = navRef.current;
    const active = nav?.querySelector<HTMLElement>("[aria-current=page]");
    if (nav && active && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2;
  }, [tab]);

  // Keep the tab in the URL: changing language or time zone re-mounts the page and must land on the same tab.
  const setTab = (id: string) => {
    setTabState(id);
    router.replace(`${pathname}?tab=${id}`, { scroll: false });
  };
  React.useEffect(() => {
    const q = params.get("tab");
    if (q) setTabState(q);
  }, [params]);

  const section = sectionOf(tab);
  const locked = isLocked(section.minPlan, workspace?.plan);

  return (
    <PageContainer>
      <ResizableSplit
        storageKey="settings"
        breakpoint="md"
        gap={32}
        quietDivider
        panes={[
          { defaultWidth: 208, minWidth: 180, maxWidth: 320 },
          { minWidth: 320 },
        ]}
      >
        <nav ref={navRef} aria-label={t("Settings")} className="relative flex gap-1 overflow-x-auto pb-4 [scrollbar-width:none] md:sticky md:top-5 md:flex-col md:gap-5 md:self-start md:overflow-visible md:pb-0">
          <p className="hidden px-2.5 text-lg font-semibold leading-7 tracking-[-0.015em] md:-mb-2 md:block">{t("Settings")}</p>
          {SECTION_GROUPS.map((g) => (
            <div key={g.label} className="flex shrink-0 gap-1 md:flex-col md:gap-px">
              <p className="hidden truncate px-2.5 pb-1 text-2xs font-medium text-faint md:block">
                {t(g.label)}
                {g.label === "Project" && project && <span> · {project.name}</span>}
              </p>
              {g.items.map((s) => {
                const itemLocked = isLocked(s.minPlan, workspace?.plan);
                const active = section.id === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    aria-current={active ? "page" : undefined}
                    title={itemLocked ? t("Requires {plan} plan", { plan: t(GATE_NAME[s.minPlan!]) }) : undefined}
                    onClick={() => setTab(s.id)}
                    className={cn(
                      "group flex h-8 min-w-0 shrink-0 items-center gap-2.5 rounded-md px-2.5 text-[0.8125rem] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50",
                      active
                        ? "bg-foreground/[0.07] font-medium text-foreground"
                        : itemLocked
                          ? "text-faint hover:bg-foreground/[0.04] hover:text-muted-foreground"
                          : "text-muted-foreground hover:bg-foreground/[0.04] hover:text-foreground",
                    )}
                  >
                    <s.icon className={cn("size-4 shrink-0", active ? "text-primary dark:text-ring" : "text-faint group-hover:text-muted-foreground")} strokeWidth={1.75} />
                    <span className="min-w-0 flex-1 truncate text-left">{t(s.label)}</span>
                    {itemLocked && <Lock className="size-3.5 shrink-0 text-faint" aria-hidden />}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
        {/* forms stay readable on wide screens; plans, roles and tools are tables and may use more */}
        <div className={cn("min-w-0 space-y-4 animate-in fade-in-0", WIDE_SECTIONS.has(section.id) && !locked ? "max-w-[76rem]" : "max-w-[60rem]")} key={section.id}>
          {locked ? (
            <SettingsPage id={section.id}>
              <LockedSection section={section} plan={workspace?.plan ?? "free"} onUpgrade={() => setTab("billing")} />
            </SettingsPage>
          ) : (
            <>
              {section.id === "general" && <SettingsPage id="general"><General /></SettingsPage>}
              {section.id === "workspace" && <SettingsPage id="workspace"><Workspace /><AssistantFeedback /></SettingsPage>}
              {section.id === "profile" && <SettingsPage id="profile"><Profile /></SettingsPage>}
              {section.id === "ci" && <ProjectCiPanel />}
              {section.id === "environments" && <ProjectEnvironmentsPanel />}
              {section.id === "issues" && <IssueIntegrationsPanel />}
              {section.id === "statuses" && <CustomStatusesPanel />}
              {section.id === "api" && <SettingsPage id="api"><Api /></SettingsPage>}
              {section.id === "mcp" && <McpServerSettings />}
              {section.id === "notifications" && <SettingsPage id="notifications"><Notifications /></SettingsPage>}
              {section.id === "roles" && <RolesPanel />}
              {section.id === "billing" && <SettingsPage id="billing"><BillingPanel /></SettingsPage>}
            </>
          )}
        </div>
      </ResizableSplit>
    </PageContainer>
  );
}

/** A small picture of the app in one theme; its colours are the theme's own tokens. */
function ThemePreview({ theme }: { theme: "light" | "dark" }) {
  return (
    <span aria-hidden className={cn(theme, "flex min-w-0 flex-1 bg-background")}>
      <span className="flex w-1/4 flex-col gap-1.5 border-r border-border bg-sidebar p-1.5">
        <span className="h-1.5 w-3/4 rounded-xs bg-primary" />
        <span className="h-1 rounded-xs bg-border-strong" />
        <span className="h-1 w-2/3 rounded-xs bg-border-strong" />
      </span>
      <span className="flex flex-1 flex-col gap-1.5 p-2">
        <span className="h-1.5 w-1/2 rounded-xs bg-muted-foreground/60" />
        <span className="flex-1 rounded-sm border border-border bg-surface" />
      </span>
    </span>
  );
}

function General() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);
  return (
    <>
      <SettingsCard title={t("Appearance")} description={t("Light is the default theme. Your choice is saved on this device and on your account.")}>
        <div role="radiogroup" aria-label={t("Theme")} className="grid max-w-2xl grid-cols-3 gap-3">
          {[
            { id: "light", label: t("Light"), icon: Sun },
            { id: "dark", label: t("Dark"), icon: Moon },
            { id: "system", label: t("System"), icon: Monitor },
          ].map((th) => {
            const active = mounted && theme === th.id;
            return (
              <button
                key={th.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => {
                  setTheme(th.id);
                  // Also remember it on the account.
                  profileApi.update({ theme: th.id as "dark" | "light" | "system" }).catch(() => undefined);
                }}
                className={cn(
                  "group overflow-hidden rounded-lg border text-left outline-none transition focus-visible:ring-[3px] focus-visible:ring-ring/25",
                  active ? "border-primary ring-1 ring-primary" : "border-border hover:border-border-strong",
                )}
              >
                <span className="flex h-20 border-b border-border">
                  {th.id !== "dark" && <ThemePreview theme="light" />}
                  {th.id !== "light" && <ThemePreview theme="dark" />}
                </span>
                <span className="flex h-9 items-center gap-2 px-3 text-[0.8125rem] font-medium">
                  <th.icon className="size-3.5 text-muted-foreground" /> <span className="truncate">{th.label}</span>
                  {active && <Check className="ml-auto size-4 shrink-0 text-primary dark:text-ring" />}
                </span>
              </button>
            );
          })}
        </div>
      </SettingsCard>
      <RegionalSettings />
    </>
  );
}

function useAsyncSave() {
  const [saving, setSaving] = React.useState(false);
  const run = async (fn: () => Promise<void>) => {
    setSaving(true);
    try {
      await fn();
    } finally {
      setSaving(false);
    }
  };
  return { saving, run };
}

function Workspace() {
  const { user, workspace, refresh, setWorkspaceId, workspaces } = useAuthed();
  const role = workspace?.role;
  const isAdmin = atLeast(role, "admin");
  const isOwner = role === "owner";
  const [name, setName] = React.useState(workspace?.name ?? "");
  const [err, setErr] = React.useState<{ name?: string }>({});
  const [members, setMembers] = React.useState<WorkspaceMember[] | null>(null);
  const [invites, setInvites] = React.useState<Invitation[]>([]);
  const [loadErr, setLoadErr] = React.useState("");
  const [invite, setInvite] = React.useState("");
  const [inviteRole, setInviteRole] = React.useState<AssignableRole>("member");
  const [inviteErr, setInviteErr] = React.useState("");
  const [inviting, setInviting] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [confirm, setConfirm] = React.useState("");
  const [deleting, setDeleting] = React.useState(false);
  const [lastLink, setLastLink] = React.useState<{ email: string; url: string } | null>(null);
  const save = useAsyncSave();

  const load = React.useCallback(async () => {
    if (!workspace) return;
    setLoadErr("");
    try {
      const [m, inv] = await Promise.all([
        membersApi.list(workspace.id),
        atLeast(workspace.role, "admin") ? invitationsApi.list(workspace.id) : Promise.resolve([]),
      ]);
      setMembers(m);
      setInvites(inv);
    } catch (e) {
      setLoadErr(errorMessage(e));
    }
  }, [workspace]);

  React.useEffect(() => {
    setName(workspace?.name ?? "");
    setMembers(null);
    void load();
  }, [workspace, load]);

  if (!workspace) {
    return <SettingsCard title={t("Workspace")}><p className="text-sm text-muted-foreground">{t("You don't belong to a workspace yet. Create one from the workspace switcher in the sidebar.")}</p></SettingsCard>;
  }

  /** Roles I may hand out: strictly below mine (owner → admin/member/viewer, admin → member/viewer). */
  const assignable: AssignableRole[] = (["admin", "member", "viewer"] as const).filter((r) => role && atLeast(role, r) && role !== r);
  const canManage = (m: WorkspaceMember) => m.userId !== user.id && role != null && atLeast(role, "admin") && RANK_OF(role) > RANK_OF(m.role);

  const rename = () =>
    save.run(async () => {
      if (name.trim().length < 2) {
        setErr({ name: t("Name must be at least 2 characters.") });
        return;
      }
      setErr({});
      try {
        await workspacesApi.update(workspace.id, { name: name.trim() });
        await refresh();
        toast.success(t("Workspace renamed"));
      } catch (e) {
        if (isApiError(e, "VALIDATION_FAILED")) setErr({ name: e.fields.name ?? e.message });
        else toast.error(errorMessage(e));
      }
    });

  const copyLink = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success(t("Invite link copied"));
    } catch {
      toast.error(t("Couldn't copy — select the link and copy it by hand"));
    }
  };

  const sendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = invite.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setInviteErr(t("Enter a valid email address."));
    if (members?.some((m) => m.email.toLowerCase() === email)) return setInviteErr(t("This person is already a member."));
    setInviteErr("");
    setInviting(true);
    try {
      const created = await invitationsApi.create(workspace.id, email, inviteRole);
      setLastLink({ email, url: created.inviteUrl });
      toast.success(t("Invitation sent to {email}", { email }), { description: t("They'll join as {role}.", { role: ROLE_LABEL[inviteRole] }) });
      setInvite("");
      void load();
    } catch (err) {
      setInviteErr(isApiError(err, "VALIDATION_FAILED") ? (err.fields.email ?? err.message) : errorMessage(err));
    } finally {
      setInviting(false);
    }
  };

  const changeRole = async (m: WorkspaceMember, r: AssignableRole) => {
    try {
      await membersApi.changeRole(workspace.id, m.userId, r);
      setMembers((xs) => xs?.map((x) => (x.userId === m.userId ? { ...x, role: r } : x)) ?? null);
      toast.success(t("{name} is now {role}", { name: m.name, role: t(ROLE_LABEL[r]!) }));
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const removeMember = async (m: WorkspaceMember) => {
    if (!(await confirmAction({ title: t("Remove {name} from {workspace}?", { name: m.name, workspace: workspace.name }), description: t("They lose access to every project in it."), confirmLabel: t("Remove"), tone: "danger" }))) return;
    try {
      await membersApi.remove(workspace.id, m.userId);
      setMembers((xs) => xs?.filter((x) => x.userId !== m.userId) ?? null);
      toast.success(t("{name} was removed from {workspace}", { name: m.name, workspace: workspace.name }));
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const leave = async () => {
    if (!(await confirmAction({ title: t("Leave {workspace}?", { workspace: workspace.name }), description: t("You lose access until someone invites you again."), confirmLabel: t("Leave"), tone: "danger" }))) return;
    try {
      await membersApi.remove(workspace.id, user.id);
      const fresh = await refresh();
      const nextWs = fresh?.workspaces[0];
      if (nextWs) setWorkspaceId(nextWs.id);
      toast.success(t("You left {workspace}", { workspace: workspace.name }));
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const resend = async (inv: Invitation) => {
    try {
      const created = await invitationsApi.create(workspace.id, inv.email, inv.role);
      setLastLink({ email: inv.email, url: created.inviteUrl });
      toast.success(t("Invitation sent to {email}", { email: inv.email }));
      void load();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const revoke = async (inv: Invitation) => {
    if (!(await confirmAction({ title: t("Revoke the invitation to {email}?", { email: inv.email }), description: t("The link they received stops working."), confirmLabel: t("Revoke"), tone: "danger" }))) return;
    try {
      await invitationsApi.revoke(workspace.id, inv.id);
      setInvites((xs) => xs.filter((x) => x.id !== inv.id));
      toast.success(t("Invitation to {email} revoked", { email: inv.email }));
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const destroy = async () => {
    setDeleting(true);
    try {
      await workspacesApi.remove(workspace.id);
      setDeleteOpen(false);
      const fresh = await refresh();
      const nextWs = fresh?.workspaces[0];
      if (nextWs) setWorkspaceId(nextWs.id);
      toast.success(t("{workspace} was deleted", { workspace: workspace.name }));
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <SettingsCard
        flush
        title={t("General")}
        description={isAdmin ? undefined : t("Only admins and the owner can change workspace settings.")}
        footer={
          isAdmin && (
            <Button disabled={save.saving || name.trim() === workspace.name} onClick={rename}>
              {save.saving && <Loader2 className="animate-spin" />} {t("Save changes")}
            </Button>
          )
        }
      >
        <div className="divide-y divide-border">
          <SettingsRow label={t("Logo")} hint={t("Square image, shown in the sidebar and workspace switcher")}>
            <LogoPicker workspace={workspace} canEdit={isAdmin} onChanged={() => void refresh()} />
          </SettingsRow>
          <SettingsRow label={t("Workspace name")} htmlFor="ws-settings-name">
            <Input id="ws-settings-name" value={name} disabled={!isAdmin} onChange={(e) => { setName(e.target.value); setErr({}); }} aria-invalid={!!err.name} className="max-w-sm" />
            {err.name && <p className="mt-1 text-xs text-fail">{err.name}</p>}
          </SettingsRow>
          <SettingsRow label={t("Workspace slug")} hint={t("Set when the workspace is created")}>
            <div className="flex max-w-sm items-center rounded-lg border border-input bg-elevated/50">
              <input value={workspace.slug} readOnly aria-label={t("Workspace slug")} className="h-9 min-w-0 flex-1 bg-transparent px-3 font-mono text-xs text-muted-foreground outline-none" />
            </div>
          </SettingsRow>
          <SettingsRow label={t("Plan")}>
            <PlanBadge plan={workspace.plan} size="md" lock={false} />
          </SettingsRow>
        </div>
      </SettingsCard>

      <SettingsCard flush title={t("Members")} description={members ? t(members.length === 1 ? "{n} member · you are {role}" : "{n} members · you are {role}", { n: members.length, role: t(ROLE_LABEL[workspace.role]!) }) : t("Loading…")}>
        {isAdmin && (
          <form className="flex flex-wrap gap-2 border-b border-border px-5 py-4" onSubmit={sendInvite} noValidate>
            <div className="min-w-[12.5rem] flex-1">
              <Input value={invite} onChange={(e) => { setInvite(e.target.value); setInviteErr(""); }} placeholder="name@company.com" aria-invalid={!!inviteErr} aria-label={t("Email to invite")} />
              {inviteErr && <p role="alert" className="mt-1 text-xs text-fail">{inviteErr}</p>}
            </div>
            <Select value={inviteRole} onValueChange={(v) => setInviteRole(v as AssignableRole)}>
              <SelectTrigger className="w-36" aria-label={t("Role")}><SelectValue /></SelectTrigger>
              <SelectContent>
                {assignable.map((r) => <SelectItem key={r} value={r}>{t(ROLE_LABEL[r]!)}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button type="submit" disabled={inviting}>{inviting ? <Loader2 className="animate-spin" /> : <Plus />} {t("Invite")}</Button>
          </form>
        )}
        {isAdmin && lastLink && (
          <div className="border-b border-border bg-elevated/50 px-5 py-4">
            <p className="text-xs text-muted-foreground">
              {t("Email sent to {email}. If it doesn't arrive (school and company mail often lands in Junk/Quarantine), send them this link another way:", { email: lastLink.email })}
            </p>
            <div className="mt-2 flex gap-2">
              <Input readOnly value={lastLink.url} onFocus={(e) => e.currentTarget.select()} className="font-mono text-xs" aria-label={t("Invite link")} />
              <Button size="sm" variant="secondary" onClick={() => void copyLink(lastLink.url)}>{t("Copy link")}</Button>
              <Button size="sm" variant="ghost" onClick={() => setLastLink(null)}>{t("Hide")}</Button>
            </div>
            <p className="mt-1.5 text-2xs text-faint">{t("Only {email} can use it. The link is shown once — invite again to get a new one.", { email: lastLink.email })}</p>
          </div>
        )}
        {loadErr ? (
          <div className="flex items-center justify-between gap-3 px-5 py-4 text-sm text-fail">
            {loadErr} <Button size="sm" variant="secondary" onClick={() => void load()}>{t("Retry")}</Button>
          </div>
        ) : !members ? (
          <ListSkeleton rows={4} />
        ) : (
          <div className="divide-y divide-border">
            {members.map((m) => (
              <div key={m.userId} className="flex items-center gap-3 px-5 py-2.5">
                <ZoomableAvatar src={m.avatarUrl} name={m.name} caption={m.email}>
                  <Avatar name={m.name} src={m.avatarUrl} color={m.color} size={30} className="ring-0" />
                </ZoomableAvatar>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[0.8125rem] font-medium">{m.name} {m.userId === user.id && <span className="text-xs font-normal text-faint">{t("(you)")}</span>}</div>
                  <div className="truncate text-xs text-muted-foreground">{m.email}{m.title ? ` · ${m.title}` : ""}</div>
                </div>
                {canManage(m) ? (
                  <>
                    <Select value={m.role} onValueChange={(v) => void changeRole(m, v as AssignableRole)}>
                      <SelectTrigger className="h-8 w-32 text-xs" aria-label={t("Role")}><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {assignable.map((r) => <SelectItem key={r} value={r}>{t(ROLE_LABEL[r]!)}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <Button size="icon-xs" variant="ghost" aria-label={t("Remove {name}", { name: m.name })} onClick={() => void removeMember(m)}><Trash2 /></Button>
                  </>
                ) : (
                  <span className="pr-1 text-xs text-muted-foreground">{t(ROLE_LABEL[m.role]!)}</span>
                )}
              </div>
            ))}
          </div>
        )}

        {isAdmin && invites.length > 0 && (
          <div className="border-t border-border">
            <div className="bg-elevated/50 px-5 py-2 text-xs font-medium text-muted-foreground">{t("Pending invitations")}</div>
            <div className="divide-y divide-border border-t border-border">
              {invites.map((inv) => (
                <div key={inv.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-2.5">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[0.8125rem] font-medium">{inv.email}</div>
                    <div className="text-xs text-muted-foreground">
                      {t(ROLE_LABEL[inv.role]!)} · {inv.invitedBy ? t("invited by {name}", { name: inv.invitedBy.name }) : t("invited")} · {t("expires {date}", { date: formatDate(inv.expiresAt) })}
                    </div>
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => void resend(inv)} title={t("Send the email again and get a new link to copy")}>{t("Resend / new link")}</Button>
                  <Button size="sm" variant="ghost" onClick={() => void revoke(inv)}>{t("Revoke")}</Button>
                </div>
              ))}
            </div>
          </div>
        )}
      </SettingsCard>

      {!isOwner && (
        <DangerCard
          title={t("Leave workspace")}
          text={t("You'll lose access to {workspace} until someone invites you again.", { workspace: workspace.name })}
          action={<Button variant="secondary" onClick={() => void leave()} disabled={workspaces.length <= 1}>{t("Leave {workspace}", { workspace: workspace.name })}</Button>}
        />
      )}

      {isOwner && (
        <DangerCard
          danger
          title={t("Delete workspace")}
          text={t("Permanently removes all projects, test cases, scripts and execution history.")}
          action={<Button variant="destructive" onClick={() => setDeleteOpen(true)}><Trash2 /> {t("Delete workspace")}</Button>}
        />
      )}
      <Dialog open={deleteOpen} onOpenChange={(v) => { setDeleteOpen(v); setConfirm(""); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("Delete {workspace}?", { workspace: workspace.name })}</DialogTitle>
            <DialogDescription>{t("This cannot be undone. Type the workspace name to confirm.")}</DialogDescription>
          </DialogHeader>
          <div className="p-5">
            <Input value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder={workspace.name} />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDeleteOpen(false)}>{t("Cancel")}</Button>
            <Button variant="destructive" disabled={confirm !== workspace.name || deleting} onClick={() => void destroy()}>
              {deleting && <Loader2 className="animate-spin" />} {t("Delete permanently")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function DangerCard({ title, text, action, danger }: { title: string; text: string; action: React.ReactNode; danger?: boolean }) {
  return (
    <section className={cn("flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-xl border bg-surface px-5 py-4", danger ? "border-fail/30" : "border-border")}>
      <div className="min-w-0 flex-1 basis-64">
        <h2 className={cn("text-sm font-semibold leading-5", danger && "text-fail")}>{title}</h2>
        <p className="mt-0.5 text-xs leading-5 text-muted-foreground">{text}</p>
      </div>
      {action}
    </section>
  );
}

const RANK_OF = (r: string) => ({ viewer: 0, member: 1, admin: 2, owner: 3 })[r] ?? 0;

/** Reads an image file, centre-crops it square and scales it to 512 px → a data URL the API accepts (≤ 200,000 chars). */
async function toAvatarDataUrl(file: File): Promise<string> {
  if (!/^image\/(png|jpeg|webp|gif|bmp)$/.test(file.type)) throw new Error("Choose a PNG, JPEG or WebP image.");
  if (file.size > 10 * 1024 * 1024) throw new Error("That image is larger than 10 MB.");
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("That file isn't a readable image."));
      el.src = url;
    });
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    // 512 px keeps the photo sharp when opened large; detailed photos step down until they fit the API limit.
    // Never upscale a small source.
    for (const size of [512, 384, 256].filter((s, i) => i === 0 || s <= side)) {
      const SIZE = Math.min(size, side);
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = SIZE;
      const ctx = canvas.getContext("2d")!;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, SIZE, SIZE);
      // WebP keeps it small; browsers without WebP encoding fall back to PNG, so try JPEG next.
      for (const [type, q] of [["image/webp", 0.85], ["image/jpeg", 0.85], ["image/jpeg", 0.6]] as const) {
        const out = canvas.toDataURL(type, q);
        if (out.startsWith(`data:${type}`) && out.length <= 200_000) return out;
      }
    }
    throw new Error("Couldn't make that image small enough. Try another one.");
  } finally {
    URL.revokeObjectURL(url);
  }
}

function AvatarPicker() {
  const { user, refresh } = useAuthed();
  const input = React.useRef<HTMLInputElement>(null);
  const [busy, setBusy] = React.useState(false);

  const save = async (avatarUrl: string | null, done: string) => {
    setBusy(true);
    try {
      await profileApi.update({ avatarUrl });
      await refresh();
      toast.success(done);
    } catch (e) {
      toast.error(t("Couldn't update your avatar"), { description: isApiError(e, "VALIDATION_FAILED") ? (e.fields.avatarUrl ?? e.message) : errorMessage(e) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex items-center gap-3">
      <ZoomableAvatar src={user.avatarUrl} name={user.name} caption={t("Your profile photo")}>
        <Avatar name={user.name} src={user.avatarUrl} color={user.color} size={40} className="ring-0" />
      </ZoomableAvatar>
      <input
        ref={input}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="sr-only"
        aria-label={t("Upload avatar")}
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = ""; // allow choosing the same file again
          if (!file) return;
          try {
            await save(await toAvatarDataUrl(file), t("Avatar updated"));
          } catch (err) {
            toast.error(errorMessage(err));
          }
        }}
      />
      <Button size="sm" variant="secondary" disabled={busy} onClick={() => input.current?.click()}>
        {busy && <Loader2 className="animate-spin" />} {user.avatarUrl ? t("Change") : t("Upload")}
      </Button>
      {user.avatarUrl && (
        <Button size="sm" variant="ghost" disabled={busy} onClick={() => void save(null, t("Avatar removed"))}>
          {t("Remove")}
        </Button>
      )}
    </div>
  );
}

function Profile() {
  const { user, workspace, refresh } = useAuthed();
  const [name, setName] = React.useState(user.name);
  const [cur, setCur] = React.useState("");
  const [pw, setPw] = React.useState("");
  const [pw2, setPw2] = React.useState("");
  const [show, setShow] = React.useState(false);
  const [err, setErr] = React.useState<Record<string, string>>({});
  const profileSave = useAsyncSave();
  const pwSave = useAsyncSave();
  const strength = [pw.length >= 8, /[a-z]/.test(pw) && /[A-Z]/.test(pw), /\d/.test(pw), /[^A-Za-z0-9]/.test(pw)].filter(Boolean).length;

  const saveProfile = () =>
    profileSave.run(async () => {
      if (name.trim().length < 2) {
        setErr({ name: t("Name must be at least 2 characters.") });
        return;
      }
      setErr({});
      try {
        await profileApi.update({ name: name.trim() });
        await refresh();
        toast.success(t("Profile saved"));
      } catch (e) {
        if (isApiError(e, "VALIDATION_FAILED")) setErr({ name: e.fields.name ?? e.message });
        else toast.error(errorMessage(e));
      }
    });

  const savePassword = () =>
    pwSave.run(async () => {
      const e: Record<string, string> = {};
      if (user.hasPassword && !cur) e.cur = t("Enter your current password.");
      if (pw.length < 8) e.pw = t("Password must be at least 8 characters.");
      else if (strength < 3) e.pw = t("Use 8+ characters with upper & lower case, numbers or symbols.");
      if (pw !== pw2) e.pw2 = t("Passwords don't match.");
      setErr(e);
      if (Object.keys(e).length) return;
      try {
        await profileApi.changePassword(pw, user.hasPassword ? cur : undefined);
        setCur(""); setPw(""); setPw2("");
        toast.success(t("Password changed"), { description: t("Other devices have been signed out.") });
      } catch (ex) {
        if (isApiError(ex, "CURRENT_PASSWORD_INVALID")) setErr({ cur: ex.message });
        else if (isApiError(ex, "VALIDATION_FAILED")) setErr({ pw: ex.fields.newPassword ?? ex.message, cur: ex.fields.currentPassword ?? "" });
        else toast.error(errorMessage(ex));
      }
    });

  return (
    <>
      <SettingsCard
        flush
        title={t("Personal details")}
        footer={
          <Button disabled={profileSave.saving || name.trim() === user.name} onClick={saveProfile}>
            {profileSave.saving && <Loader2 className="animate-spin" />} {t("Save changes")}
          </Button>
        }
      >
        <div className="divide-y divide-border">
          <SettingsRow label={t("Avatar")} hint={t("PNG, JPEG or WebP. Resized to 256 px.")}>
            <AvatarPicker />
          </SettingsRow>
          <SettingsRow label={t("Full name")} htmlFor="profile-name">
            <Input id="profile-name" value={name} onChange={(e) => { setName(e.target.value); setErr({}); }} aria-invalid={!!err.name} className="max-w-sm" />
            {err.name && <p className="mt-1 text-xs text-fail">{err.name}</p>}
          </SettingsRow>
          <SettingsRow label={t("Email")} hint={user.emailVerifiedAt ? t("Verified") : t("Not verified yet")} htmlFor="profile-email">
            <Input id="profile-email" value={user.email} disabled className="max-w-sm" />
          </SettingsRow>
          {workspace && (
            <SettingsRow label={t("Role")} hint={t("In {workspace}", { workspace: workspace.name })}>
              <span className="text-sm">{t(ROLE_LABEL[workspace.role]!)}</span>
            </SettingsRow>
          )}
        </div>
      </SettingsCard>
      <SettingsCard
        title={t("Password")}
        description={t("Changing it keeps this device signed in and signs out all others.")}
        footer={
          <Button disabled={pwSave.saving} onClick={savePassword}>
            {pwSave.saving && <Loader2 className="animate-spin" />} {t("Update password")}
          </Button>
        }
      >
        <div className="grid max-w-sm gap-3">
          {user.hasPassword && (
            <div className="grid gap-1.5">
              <Label>{t("Current password")}</Label>
              <Input type="password" value={cur} onChange={(e) => setCur(e.target.value)} aria-invalid={!!err.cur} autoComplete="current-password" />
              {err.cur && <p className="text-xs text-fail">{err.cur}</p>}
            </div>
          )}
          <div className="grid gap-1.5">
            <Label>{t("New password")}</Label>
            <div className="relative">
              <Input type={show ? "text" : "password"} value={pw} onChange={(e) => setPw(e.target.value)} aria-invalid={!!err.pw} autoComplete="new-password" />
              <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-2 top-1/2 -translate-y-1/2 text-faint hover:text-foreground" aria-label={t("Toggle visibility")}>
                {show ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
              </button>
            </div>
            <div className="flex gap-1">
              {[0, 1, 2, 3].map((i) => (
                <span key={i} className={cn("h-1 flex-1 rounded-full", i < strength ? (strength < 2 ? "bg-chart-fail" : strength < 4 ? "bg-chart-warn" : "bg-chart-pass") : "bg-border")} />
              ))}
            </div>
            {err.pw && <p className="text-xs text-fail">{err.pw}</p>}
          </div>
          <div className="grid gap-1.5">
            <Label>{t("Confirm new password")}</Label>
            <Input type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} aria-invalid={!!err.pw2} autoComplete="new-password" />
            {err.pw2 && <p className="text-xs text-fail">{err.pw2}</p>}
          </div>
        </div>
      </SettingsCard>
    </>
  );
}

function Api() {
  const { workspace } = useAuthed();
  // GitHub, Notion and Slack connections are part of the Team plan; disconnecting works on any plan
  const integrationsAllowed = usePlanAllows("team");
  const canManage = workspace ? atLeast(workspace.role, "admin") : false;
  const [keys, setKeys] = React.useState<ApiTokenItem[]>([]);
  const [page, setPage] = React.useState(1);
  const [total, setTotal] = React.useState(0);
  const PAGE_SIZE = 10;
  const [loading, setLoading] = React.useState(true);
  const [open, setOpen] = React.useState(false);
  const [keyName, setKeyName] = React.useState("");
  const [scopes, setScopes] = React.useState<ApiTokenScope[]>(["results:write"]);
  const [created, setCreated] = React.useState<string | null>(null);
  const [nameErr, setNameErr] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [ghStatus, setGhStatus] = React.useState<ApiWorkspaceGithubStatus | null>(null);
  const [ghDialogOpen, setGhDialogOpen] = React.useState(false);
  const [ghToken, setGhToken] = React.useState("");
  const [ghBusy, setGhBusy] = React.useState(false);

  const [notionStatus, setNotionStatus] = React.useState<ApiWorkspaceNotionStatus | null>(null);
  const [notionDialogOpen, setNotionDialogOpen] = React.useState(false);
  const [notionToken, setNotionToken] = React.useState("");
  const [notionBusy, setNotionBusy] = React.useState(false);

  const load = React.useCallback(async () => {
    if (!workspace) return;
    setLoading(true);
    try {
      const [res, gh, notion] = await Promise.all([
        // viewers may not list keys; the integrations below still show their state
        atLeast(workspace.role, "member") ? apiTokensApi.list(workspace.id, { page, pageSize: PAGE_SIZE }) : { data: [], meta: { total: 0 } },
        workspaceGithubApi.get(workspace.id).catch(() => null),
        notionApi.get(workspace.id).catch(() => null),
      ]);
      setKeys(res.data);
      setTotal(res.meta.total);
      setGhStatus(gh);
      setNotionStatus(notion);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [workspace, page]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const handleGithubConnectClick = async () => {
    if (!workspace) return;
    if (ghStatus?.oauthEnabled) {
      setGhBusy(true);
      try {
        const { url } = await workspaceGithubApi.oauthStart(workspace.id, "/settings?tab=api");
        window.location.href = url;
        return;
      } catch (e) {
        toast.error(errorMessage(e));
      } finally {
        setGhBusy(false);
      }
    }
    setGhDialogOpen(true);
  };

  const handleGithubTokenSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspace || !ghToken.trim()) return;
    setGhBusy(true);
    try {
      const next = await workspaceGithubApi.connectToken(workspace.id, ghToken.trim());
      setGhStatus(next);
      setGhToken("");
      setGhDialogOpen(false);
      toast.success(t("GitHub account connected"));
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setGhBusy(false);
    }
  };

  const handleGithubDisconnect = async () => {
    if (!workspace) return;
    if (!(await confirmDisconnect("GitHub"))) return;
    setGhBusy(true);
    try {
      await workspaceGithubApi.disconnect(workspace.id);
      setGhStatus((s) => (s ? { ...s, connected: false, connection: null } : null));
      toast.success(t("GitHub account disconnected"));
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setGhBusy(false);
    }
  };

  const handleNotionConnectClick = async () => {
    if (!workspace) return;
    if (notionStatus?.oauthEnabled) {
      setNotionBusy(true);
      try {
        const { url } = await notionApi.oauthStart(workspace.id, "/settings?tab=api");
        window.location.href = url;
        return;
      } catch (e) {
        toast.error(errorMessage(e));
      } finally {
        setNotionBusy(false);
      }
    }
    setNotionDialogOpen(true);
  };

  const handleNotionTokenSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspace || !notionToken.trim()) return;
    setNotionBusy(true);
    try {
      const next = await notionApi.connectToken(workspace.id, notionToken.trim());
      setNotionStatus(next);
      setNotionToken("");
      setNotionDialogOpen(false);
      toast.success(t("Notion workspace connected"));
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setNotionBusy(false);
    }
  };

  const handleNotionDisconnect = async () => {
    if (!workspace) return;
    if (!(await confirmDisconnect("Notion"))) return;
    setNotionBusy(true);
    try {
      await notionApi.disconnect(workspace.id);
      setNotionStatus((s) => (s ? { ...s, connected: false, connection: null } : null));
      toast.success(t("Notion disconnected"));
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setNotionBusy(false);
    }
  };

  const handleCreate = async () => {
    if (!workspace) return;
    if (keyName.trim().length < 1) { setNameErr(t("Give the key a descriptive name.")); return; }
    if (!scopes.length) { setNameErr(t("Select at least one scope.")); return; }
    setBusy(true);
    try {
      const res = await apiTokensApi.create(workspace.id, { name: keyName.trim(), scopes });
      setCreated(res.token);
      setPage(1);
      setKeys((xs) => [res.apiToken, ...xs].slice(0, PAGE_SIZE));
      setTotal((n) => n + 1);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const handleRevoke = async (k: ApiTokenItem) => {
    if (!workspace) return;
    if (!(await confirmAction({ title: t("Revoke {name}?", { name: k.name }), description: t("Anything that uses this key stops working at once."), confirmLabel: t("Revoke"), tone: "danger" }))) return;
    try {
      await apiTokensApi.revoke(workspace.id, k.id);
      setKeys((xs) => xs.filter((x) => x.id !== k.id));
      setTotal((n) => Math.max(0, n - 1));
      toast.success(t("Revoked “{0}”", { 0: String(k.name) }));
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const { project: activeProject } = useTestProject();

  return (
    <>
      <SettingsCard title={t("Project ID")} description={t("Use your active Project ID when configuring Playwright CI reporter, webhooks, or API scripts.")}>
        {activeProject ? (
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <div className="flex min-w-0 items-center gap-2">
              <span className="rounded bg-elevated px-1.5 py-0.5 font-mono text-2xs font-semibold text-muted-foreground">{activeProject.key}</span>
              <span className="truncate font-medium">{activeProject.name}</span>
            </div>
            <div className="flex min-w-0 max-w-full items-center gap-2">
              <code
                title={activeProject.id}
                className="min-w-0 truncate rounded-md bg-elevated/70 px-2.5 py-1 font-mono text-xs text-muted-foreground"
              >
                {activeProject.id.length > 20
                  ? `${activeProject.id.slice(0, 8)}...${activeProject.id.slice(-12)}`
                  : activeProject.id}
              </code>
              <Button
                type="button"
                size="xs"
                variant="outline"
                onClick={() => {
                  void navigator.clipboard.writeText(activeProject.id);
                  toast.success(t("Copied project ID"));
                }}
              >
                <Copy className="size-3.5" /> {t("Copy")}
              </Button>
            </div>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">{t("Select a project to view its Project ID.")}</p>
        )}
      </SettingsCard>

      <SettingsCard
        flush
        title={t("API keys")}
        description={t("Use keys to upload test results from CI (results:write) or to connect AI assistants over MCP (mcp:*).")}
        actions={canManage && <Button size="sm" onClick={() => setOpen(true)}><Plus /> {t("Create key")}</Button>}
      >
        <div className="divide-y divide-border">
          {loading ? (
            <ListSkeleton rows={2} />
          ) : keys.map((k) => (
            <div key={k.id} className="flex flex-wrap items-center gap-3.5 px-5 py-3.5">
              <KeyRound className="size-4 shrink-0 text-faint" />
              <div className="min-w-0 flex-1">
                <div className="text-[0.8125rem] font-medium">
                  {k.name}
                  {k.projectKey && <span className="ml-2 rounded bg-elevated px-1.5 py-px font-mono text-2xs text-muted-foreground">{k.projectKey}</span>}
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span className="font-mono">{k.prefix}••••••••••••</span>
                  <span className="text-faint">·</span> {t("Created {0}", { 0: formatDate(k.createdAt) })}
                  <span className="text-faint">·</span> {k.lastUsedAt ? t("Last used {0}", { 0: formatDate(k.lastUsedAt) }) : t("Never used")}
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1">{k.scopes.map((s) => <span key={s} className="rounded-sm bg-elevated px-1.5 py-0.5 font-mono text-2xs leading-4 text-muted-foreground">{s}</span>)}</div>
              </div>
              {canManage && (
                <Button size="xs" variant="ghost" className="text-fail hover:text-fail" onClick={() => void handleRevoke(k)}>{t("Revoke")}</Button>
              )}
            </div>
          ))}
          {!loading && keys.length === 0 && (
            <p className="px-5 py-7 text-center text-[0.8125rem] text-muted-foreground">{workspace && !atLeast(workspace.role, "member") ? t("Viewers can't see API keys.") : t("No API keys yet.")}</p>
          )}
          <PaginationBar page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} />
        </div>
      </SettingsCard>

      <SettingsCard title={t("Integrations")} description={t("Connect the tools your team already uses. Jira and Linear are set up per project.")} flush>
        <div className="divide-y divide-border">
          <div className="flex items-center gap-3.5 px-5 py-3.5">
            <BRANDS.github.Mark className="size-6 shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-sm font-medium">
                GitHub Actions
                {ghStatus?.connected && ghStatus.connection && (
                  <span className="inline-flex items-center gap-1 text-2xs font-normal text-pass">
                    <span className="size-1.5 rounded-full bg-pass" />@{ghStatus.connection.githubLogin}
                  </span>
                )}
              </div>
              <div className="text-xs text-muted-foreground">
                {ghStatus?.connected && ghStatus.connection
                  ? t("Connected · Token ••••{0}", { 0: String(ghStatus.connection.tokenLast4) })
                  : t("Trigger runs on PRs, auto-fill repos & workflows")}
              </div>
            </div>
            {canManage && !ghStatus?.connected && !integrationsAllowed ? (
              <PlanLockedButton plan="team" size="xs" variant="secondary">
                {t("Connect")}
              </PlanLockedButton>
            ) : canManage && (
              <Button
                size="xs"
                variant={ghStatus?.connected ? "ghost" : "secondary"}
                disabled={ghBusy}
                onClick={() => (ghStatus?.connected ? void handleGithubDisconnect() : void handleGithubConnectClick())}
              >
                {ghStatus?.connected ? t("Disconnect") : t("Connect")}
              </Button>
            )}
          </div>
          <div className="flex items-center gap-3.5 px-5 py-3.5">
            <BRANDS.notion.Mark className="size-6 shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-sm font-medium">
                Notion
                {notionStatus?.connected && notionStatus.connection && (
                  <span className="inline-flex items-center gap-1 text-2xs font-normal text-pass">
                    <span className="size-1.5 rounded-full bg-pass" />{notionStatus.connection.notionWorkspaceName}
                  </span>
                )}
              </div>
              <div className="text-xs text-muted-foreground">
                {notionStatus?.connected && notionStatus.connection
                  ? t("Connected · Token ••••{0}", { 0: String(notionStatus.connection.tokenLast4) })
                  : t("Import requirement pages & databases, keep them in sync")}
              </div>
            </div>
            {canManage && !notionStatus?.connected && !integrationsAllowed ? (
              <PlanLockedButton plan="team" size="xs" variant="secondary">
                {t("Connect")}
              </PlanLockedButton>
            ) : canManage && (
              <Button
                size="xs"
                variant={notionStatus?.connected ? "ghost" : "secondary"}
                disabled={notionBusy}
                onClick={() => (notionStatus?.connected ? void handleNotionDisconnect() : void handleNotionConnectClick())}
              >
                {notionStatus?.connected ? t("Disconnect") : t("Connect")}
              </Button>
            )}
          </div>
          {workspace && <SlackCard workspaceId={workspace.id} canManage={canManage} />}
          <IssueTrackerCards canManage={canManage} />
        </div>
      </SettingsCard>

      <Dialog open={ghDialogOpen} onOpenChange={setGhDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("Connect directly to GitHub")}</DialogTitle>
            <DialogDescription>
              {t("Authorize GitHub once for this workspace to auto-fill Owners, Repositories, Workflows, and Branches.")}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleGithubTokenSave}>
            <div className="space-y-4 p-5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">{t("Authorize on GitHub and paste your token (repo + workflow scopes):")}</span>
              <a
                href="https://github.com/settings/tokens/new?scopes=repo,workflow&description=Veriqa+CI"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
              >
                {t("Open GitHub to authorize")} <ExternalLink className="size-3" />
              </a>
            </div>
            <div className="grid gap-1.5">
              <Label>{t("GitHub Personal Access Token")}</Label>
              <Input
                type="password"
                value={ghToken}
                onChange={(e) => setGhToken(e.target.value)}
                placeholder="ghp_... or github_pat_..."
                required
                autoFocus
              />
            </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setGhDialogOpen(false)}>{t("Cancel")}</Button>
              <Button type="submit" disabled={ghBusy || !ghToken.trim()}>
                {ghBusy ? t("Connecting…") : t("Connect GitHub")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={notionDialogOpen} onOpenChange={setNotionDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("Connect Notion workspace")}</DialogTitle>
            <DialogDescription>
              {t("Paste an Internal Integration Token so members can browse and import shared Notion spec pages.")}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleNotionTokenSave}>
            <div className="space-y-4 p-5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">{t("Create an internal integration & share your spec pages:")}</span>
              <a
                href="https://www.notion.so/profile/integrations"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
              >
                {t("Open Notion integrations")} <ExternalLink className="size-3" />
              </a>
            </div>
            <div className="grid gap-1.5">
              <Label>{t("Notion Integration Token")}</Label>
              <Input
                type="password"
                value={notionToken}
                onChange={(e) => setNotionToken(e.target.value)}
                placeholder="ntn_... or secret_..."
                required
                autoFocus
              />
            </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setNotionDialogOpen(false)}>{t("Cancel")}</Button>
              <Button type="submit" disabled={notionBusy || !notionToken.trim()}>
                {notionBusy ? t("Connecting…") : t("Connect Notion")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) { setCreated(null); setKeyName(""); setNameErr(""); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{created ? t("Copy your API key") : t("Create API key")}</DialogTitle>
            <DialogDescription>{created ? t("This is the only time the full key is shown.") : t("Keys are scoped to this workspace.")}</DialogDescription>
          </DialogHeader>
          {created ? (
            <div className="p-5">
              <div className="flex items-center gap-2 rounded-md border border-border bg-code p-2.5">
                <code className="flex-1 truncate font-mono text-xs">{created}</code>
                <Button size="icon-xs" variant="ghost" aria-label={t("Copy API key")} onClick={() => { navigator.clipboard?.writeText(created); toast.success(t("Key copied")); }}><Copy /></Button>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">{t("Store this key in your CI secrets (e.g. VERIQA_API_TOKEN).")}</p>
            </div>
          ) : (
            <div className="grid gap-4 p-5">
              <div className="grid gap-1.5">
                <Label>{t("Name")}</Label>
                <Input value={keyName} onChange={(e) => { setKeyName(e.target.value); setNameErr(""); }} placeholder={t("e.g. GitLab nightly pipeline")} aria-invalid={!!nameErr} autoFocus />
                {nameErr && <p className="text-xs text-fail">{nameErr}</p>}
              </div>
              <div className="grid gap-1.5">
                <Label>{t("Scopes")}</Label>
                {(["results:write", "runs:write", "cases:read", "mcp:read", "mcp:run", "mcp:write"] as const).map((s) => (
                  <label key={s} className="flex items-center gap-2 text-sm">
                    <Checkbox checked={scopes.includes(s)} onCheckedChange={(v) => setScopes((xs) => (v ? [...xs, s] : xs.filter((x) => x !== s)))} />
                    <span className="font-mono text-xs">{s}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
          <DialogFooter>
            {created ? (
              <Button onClick={() => setOpen(false)}>{t("Done")}</Button>
            ) : (
              <>
                <Button variant="ghost" onClick={() => setOpen(false)}>{t("Cancel")}</Button>
                <Button disabled={busy} onClick={() => void handleCreate()}>
                  {busy ? t("Creating…") : t("Create key")}
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

const NOTIFY: Record<NotificationEvent, { label: string; hint: string; adminOnly?: boolean }> = {
  run_failed: { label: "A test run failed", hint: "Manual and CI runs, website checks and visual changes to review" },
  assigned: { label: "Something is assigned to you", hint: "Tests, bugs and failures" },
  test_activity: { label: "News about your test runs", hint: "Comments on tests you run or runs you started" },
  bug_activity: { label: "News about your bugs", hint: "Comments, bugs ready to verify, resolved and reopened" },
  ai_finished: { label: "The AI finished its work", hint: "Test generation, scripts, analysis, pull requests and explorations" },
  workspace: { label: "Workspace changes", hint: "Projects, documents, members and your role" },
  billing: { label: "Plan and AI usage", hint: "Your plan or trial ends soon or has ended, AI turns running out", adminOnly: true },
};

/** Saved as soon as a switch is pressed; per person and per workspace. */
function Notifications() {
  const { workspace } = useSession();
  const [prefs, setPrefs] = React.useState<Preferences | null>(null);
  const id = workspace?.id;

  React.useEffect(() => {
    setPrefs(null);
    if (!id) return;
    let stale = false;
    inboxApi
      .preferences(id)
      .then((p) => !stale && setPrefs(p))
      .catch((e) => !stale && toast.error(errorMessage(e)));
    return () => {
      stale = true;
    };
  }, [id]);

  const change = async (event: NotificationEvent, channel: "app" | "email", on: boolean) => {
    if (!id || !prefs) return;
    const before = prefs;
    const events = prefs.events.map((e) => (e.event === event ? { ...e, [channel]: on } : e));
    setPrefs({ ...prefs, events });
    try {
      await inboxApi.savePreferences(id, events.filter((e) => e.event === event));
    } catch (e) {
      setPrefs(before);
      toast.error(errorMessage(e));
    }
  };

  return (
    <SettingsCard flush title={t("Events")} description={t("Changes are saved at once. Slack messages for the whole team are set up under API & integrations.")}>
      {!prefs ? (
        <ListSkeleton rows={6} />
      ) : (
        <>
          {!prefs.emailDelivers && (
            <p className="flex items-center gap-2 border-b border-border bg-elevated/50 px-5 py-2.5 text-xs text-muted-foreground">
              <Info className="size-3.5 shrink-0 text-warn" /> {t("This server has no mail set up yet, so emails do not arrive.")}
            </p>
          )}
          <table className="w-full table-fixed text-sm">
            <thead>
              <tr className="border-b border-border bg-elevated/50 text-xs text-muted-foreground">
                <th className="h-9 px-5 text-left font-medium">{t("Event")}</th>
                <th className="h-9 w-20 text-center font-medium">{t("In-app")}</th>
                <th className="h-9 w-24 pr-4 text-center font-medium">Email</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {prefs.events.filter((e) => NOTIFY[e.event] && (!NOTIFY[e.event].adminOnly || (workspace && atLeast(workspace.role, "admin")))).map((e) => (
                <tr key={e.event} className="transition-colors hover:bg-hover/50">
                  <td className="px-5 py-3">
                    <div className="text-[0.8125rem] font-medium leading-5">{t(NOTIFY[e.event].label)}</div>
                    <div className="text-xs leading-5 text-muted-foreground">{t(NOTIFY[e.event].hint)}</div>
                  </td>
                  {(["app", "email"] as const).map((c) => (
                    <td key={c} className={cn("text-center align-middle", c === "email" && "pr-4")}>
                      <Switch checked={e[c]} onCheckedChange={(v) => void change(e.event, c, v)} aria-label={`${t(NOTIFY[e.event].label)} — ${c === "app" ? t("In-app") : "Email"}`} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </SettingsCard>
  );
}

/** Upload (cropped to 256 px) / remove the workspace logo — admins only. */
function LogoPicker({ workspace, canEdit, onChanged }: { workspace: WorkspaceSummary; canEdit: boolean; onChanged: () => void }) {
  const input = React.useRef<HTMLInputElement>(null);
  const [busy, setBusy] = React.useState(false);
  const pick = async (file: File | undefined) => {
    if (!file) return;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) {
      toast.error(t("Use a PNG, JPEG or WebP image"));
      return;
    }
    setBusy(true);
    try {
      await workspacesApi.uploadLogo(workspace.id, await squareImage(file));
      onChanged();
      toast.success(t("Logo updated"));
    } catch (e) {
      toast.error(isApiError(e, "UNSUPPORTED_IMAGE") ? t("Use a PNG, JPEG or WebP image") : errorMessage(e));
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };
  const remove = async () => {
    if (!(await confirmAction({ title: t("Remove the workspace logo?"), confirmLabel: t("Remove"), tone: "danger" }))) return;
    setBusy(true);
    try {
      await workspacesApi.removeLogo(workspace.id);
      onChanged();
      toast.success(t("Logo removed"));
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex items-center gap-3">
      <ZoomableAvatar src={logoSrc(workspace.logoUrl)} name={workspace.name} caption={workspace.name} className="rounded-xl">
        <WorkspaceLogo ws={workspace} size={40} />
      </ZoomableAvatar>
      {canEdit ? (
        <>
          <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => void pick(e.target.files?.[0])} />
          <Button size="sm" variant="secondary" disabled={busy} onClick={() => input.current?.click()}>
            {busy && <Loader2 className="animate-spin" />} {workspace.logoUrl ? t("Change") : t("Upload logo")}
          </Button>
          {workspace.logoUrl && (
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => void remove()}>
              {t("Remove")}
            </Button>
          )}
          <span className="text-2xs text-faint">{t("PNG, JPEG or WebP · cropped to a square")}</span>
        </>
      ) : (
        <span className="text-xs text-faint">{t("Only admins can change the logo.")}</span>
      )}
    </div>
  );
}

/** Language, time zone (saved on the account, applied at once) and table density (this device). */
function RegionalSettings() {
  const { user, refresh } = useAuthed();
  const { locale, setLocale, density, setDensity } = usePreferences();
  const [saving, setSaving] = React.useState(false);
  const setZone = async (v: string) => {
    setSaving(true);
    try {
      await profileApi.update({ timezone: v === "auto" ? null : v });
      await refresh();
      toast.success(t("Time zone saved"));
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };
  return (
    <SettingsCard flush title={t("Regional & display")} description={t("Language and time zone are saved on your account; table density on this device.")}>
      <div className="divide-y divide-border">
        <SettingsRow label={t("Language")} hint={t("Interface language")}>
          <Select value={locale} onValueChange={(v) => setLocale(v as Locale)}>
            <SelectTrigger className="w-60"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="en">English</SelectItem>
              <SelectItem value="vi">Tiếng Việt</SelectItem>
            </SelectContent>
          </Select>
        </SettingsRow>
        <SettingsRow label={t("Time zone")} hint={t("Dates and times in the app and in exported reports")}>
          <TimeZonePicker automatic className="max-w-md" value={user.timezone} disabled={saving} onChange={(v) => void setZone(v ?? "auto")} />
        </SettingsRow>
        <SettingsRow label={t("Table density")} hint={t("Compact fits more rows on screen; Comfortable is easier to read")}>
          <Tabs value={density} onValueChange={(v) => setDensity(v as Density)}>
            <TabsList variant="segmented">
              <TabsTrigger value="compact">{t("Compact")}</TabsTrigger>
              <TabsTrigger value="comfortable">{t("Comfortable")}</TabsTrigger>
            </TabsList>
          </Tabs>
        </SettingsRow>
      </div>
    </SettingsCard>
  );
}
