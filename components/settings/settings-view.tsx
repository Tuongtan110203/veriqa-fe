"use client";
import { confirmAction, confirmDisconnect } from "@/lib/confirm";
import * as React from "react";
import { SlackCard } from "./slack-card";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import {
  Bell,
  Building2,
  Check,
  ChevronsUpDown,
  Copy,
  CreditCard,
  Eye,
  EyeOff,
  ExternalLink,
  KeyRound,
  Plug,
  Loader2,
  Lock,
  Monitor,
  Moon,
  Plus,
  SlidersHorizontal,
  Sun,
  Trash2,
  User,
  GitBranch as Github,
  GitMerge as Gitlab,
  Sparkles,
  BookOpenText,
  GitBranch,
  Globe,
  Link2,
  Tags,
  ShieldCheck,
} from "lucide-react";
import { PageContainer } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Checkbox, Progress, Switch } from "@/components/ui/controls";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AssistantFeedback } from "@/components/settings/assistant-feedback";
import { BillingPanel } from "@/components/settings/billing-panel";
import { Avatar, PageHeader } from "@/components/shared/primitives";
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
import { PLAN_LABEL, ROLE_LABEL, atLeast, initials, useAuthed, useSession } from "@/lib/session";
import { useWorkspaceProjects } from "@/lib/projects/use-workspace-projects";
import { useTestProject } from "@/lib/test-cases/use-test-project";
import { cn } from "@/lib/utils";
import { browserTimeZone, type Density, formatDate, type Locale, t, usePreferences } from "@/lib/i18n";
import { McpServerSettings } from "./mcp-server";
import { PlanBadge } from "@/components/shared/plan-badge";
import { RolesPanel } from "./roles-panel";
import { ProjectCiPanel } from "./project-ci-panel";
import { CustomStatusesPanel } from "./custom-statuses-panel";
import { ProjectEnvironmentsPanel } from "./project-environments-panel";
import { IssueIntegrationsPanel } from "./issue-integrations-panel";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { logoSrc } from "@/lib/api/workspaces.api";
import { squareImage, WorkspaceLogo } from "@/components/shared/workspace-logo";
import type { WorkspaceSummary } from "@/lib/api/workspaces.api";
import { PlanLockedButton, usePlanAllows } from "@/components/shared/plan-lock";

type PlanGate = "team" | "business";
const PLAN_ORDER: Record<string, number> = { free: 0, team: 1, business: 2, enterprise: 3 };
const GATE_NAME: Record<PlanGate, string> = { team: "Team", business: "Business" };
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
const isLocked = (gate: PlanGate | undefined, plan: string | undefined) => !!gate && (PLAN_ORDER[plan ?? "free"] ?? 0) < PLAN_ORDER[gate];

const SECTIONS: { id: string; label: string; icon: typeof SlidersHorizontal; minPlan?: PlanGate }[] = [
  { id: "general", label: "General", icon: SlidersHorizontal },
  { id: "workspace", label: "Workspace", icon: Building2 },
  { id: "profile", label: "Profile", icon: User },
  { id: "ci", label: "Continuous integration", icon: GitBranch, minPlan: "team" },
  { id: "environments", label: "Environments", icon: Globe },
  { id: "issues", label: "Jira & Linear", icon: Link2, minPlan: "team" },
  { id: "statuses", label: "Custom statuses", icon: Tags },
  { id: "api", label: "API & integrations", icon: KeyRound },
  { id: "mcp", label: "MCP Server", icon: Plug, minPlan: "team" },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "roles", label: "Roles", icon: ShieldCheck },
  { id: "billing", label: "Plan & billing", icon: CreditCard },
];

/** The upgrade screen of a tab the workspace's plan doesn't include. */
function LockedSection({
  section,
  plan,
  onUpgrade,
}: {
  section: { id: string; label: string; icon: typeof SlidersHorizontal; minPlan?: PlanGate };
  plan: string;
  onUpgrade: () => void;
}) {
  const gate = section.minPlan!;
  const pitch = GATE_PITCH[section.id];
  const Icon = section.icon;
  return (
    <section className="relative overflow-hidden rounded-xl border border-border bg-surface">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-primary-soft/80 to-transparent" />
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

function Section({ title, description, children, footer }: { title: string; description?: string; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-border bg-surface">
      <div className="border-b border-border px-5 py-4">
        <h2 className="text-sm font-semibold">{title}</h2>
        {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
      </div>
      <div className="p-5">{children}</div>
      {footer && <div className="flex items-center justify-end gap-2 rounded-b-lg border-t border-border bg-elevated/30 px-5 py-3">{footer}</div>}
    </section>
  );
}

function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-2 py-3 first:pt-0 last:pb-0 sm:grid-cols-[220px_1fr] sm:items-center sm:gap-6">
      <div>
        <div className="text-sm font-medium">{label}</div>
        {hint && <div className="text-xs text-muted-foreground">{hint}</div>}
      </div>
      <div>{children}</div>
    </div>
  );
}


export function SettingsView() {
  const { workspace } = useSession();
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [tab, setTabState] = React.useState(params.get("tab") ?? "general");
  // Keep the tab in the URL: changing language or time zone re-mounts the page and must land on the same tab.
  const setTab = (id: string) => {
    setTabState(id);
    router.replace(`${pathname}?tab=${id}`, { scroll: false });
  };
  React.useEffect(() => {
    const q = params.get("tab");
    if (q) setTabState(q);
  }, [params]);

  return (
    <PageContainer>
      <PageHeader title={t("Settings")} description={t("Manage your workspace, profile, integrations and subscription.")} />
      <ResizableSplit
        storageKey="settings"
        breakpoint="md"
        gap={20}
        panes={[
          { defaultWidth: 200, minWidth: 160, maxWidth: 360 },
          { minWidth: 320 },
        ]}
      >
        <nav className="flex gap-1 overflow-x-auto pb-2 md:flex-col md:pb-0">
          {SECTIONS.map((s) => {
            const locked = isLocked(s.minPlan, workspace?.plan);
            return (
              <button
                key={s.id}
                title={locked ? t("Requires {plan} plan", { plan: t(GATE_NAME[s.minPlan!]) }) : undefined}
                onClick={() => setTab(s.id)}
                className={cn(
                  "group flex h-8 min-w-0 shrink-0 items-center gap-2 rounded-md px-2.5 text-sm transition",
                  tab === s.id
                    ? "bg-hover text-foreground"
                    : locked
                      ? "text-faint hover:bg-hover/60 hover:text-muted-foreground"
                      : "text-muted-foreground hover:bg-hover/60 hover:text-foreground",
                )}
              >
                <s.icon className="size-4 shrink-0" strokeWidth={1.75} />
                <span className="min-w-0 flex-1 truncate text-left">{t(s.label)}</span>
                {locked && <PlanBadge plan={s.minPlan!} />}
              </button>
            );
          })}
        </nav>
        <div className="min-w-0 space-y-5 animate-in fade-in-0" key={tab}>
          {(() => {
            const sec = SECTIONS.find((s) => s.id === tab);
            return sec && isLocked(sec.minPlan, workspace?.plan) ? sec : null;
          })() ? (
            <LockedSection
              section={SECTIONS.find((s) => s.id === tab)!}
              plan={workspace?.plan ?? "free"}
              onUpgrade={() => setTab("billing")}
            />
          ) : (
            <>
              {tab === "general" && <General />}
              {tab === "workspace" && <><Workspace /><AssistantFeedback /></>}
              {tab === "profile" && <Profile />}
              {tab === "ci" && <ProjectCiPanel />}
              {tab === "environments" && <ProjectEnvironmentsPanel />}
              {tab === "issues" && <IssueIntegrationsPanel />}
              {tab === "statuses" && <CustomStatusesPanel />}
              {tab === "api" && <Api />}
              {tab === "mcp" && <McpServerSettings />}
              {tab === "notifications" && <Notifications />}
              {tab === "roles" && <RolesPanel />}
              {tab === "billing" && <Billing />}
            </>
          )}
        </div>
      </ResizableSplit>
    </PageContainer>
  );
}

function General() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);
  return (
    <>
      <Section title={t("Appearance")} description={t("Light is the default theme. Your choice is saved on this device and on your account.")}>
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { id: "dark", label: t("Dark"), icon: Moon },
            { id: "light", label: t("Light"), icon: Sun },
            { id: "system", label: t("System"), icon: Monitor },
          ].map((th) => (
            <button
              key={th.id}
              onClick={() => {
                setTheme(th.id);
                // Also remember it on the account.
                profileApi.update({ theme: th.id as "dark" | "light" | "system" }).catch(() => undefined);
              }}
              className={cn("overflow-hidden rounded-lg border text-left transition", mounted && theme === th.id ? "border-foreground/60 ring-1 ring-foreground/30" : "border-border hover:border-border-strong")}>
              <div className={cn("flex h-20 gap-1.5 p-2", th.id === "light" ? "bg-[#f5f6f8]" : th.id === "dark" ? "bg-[#121419]" : "bg-gradient-to-r from-[#f5f6f8] from-50% to-[#121419] to-50%")}>
                <div className={cn("w-1/4 rounded-md", th.id === "light" ? "bg-white" : "bg-[#181b21]")} />
                <div className="flex flex-1 flex-col gap-1.5">
                  <div className={cn("h-2 w-2/3 rounded-sm", th.id === "light" ? "bg-[#e6e8ec]" : "bg-[#272b33]")} />
                  <div className={cn("flex-1 rounded-md", th.id === "light" ? "bg-white" : "bg-[#181b21]")} />
                </div>
              </div>
              <div className="flex items-center gap-2 border-t border-border px-3 py-2 text-sm">
                <th.icon className="size-3.5 text-muted-foreground" /> {t(th.label)}
                {mounted && theme === th.id && <Check className="ml-auto size-3.5" />}
              </div>
            </button>
          ))}
        </div>
      </Section>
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
    return <Section title={t("Workspace")}><p className="text-sm text-muted-foreground">{t("You don't belong to a workspace yet. Create one from the workspace switcher in the sidebar.")}</p></Section>;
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
      <Section
        title={t("Workspace")}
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
          <Row label={t("Logo")} hint={t("Square image, shown in the sidebar and workspace switcher")}>
            <LogoPicker workspace={workspace} canEdit={isAdmin} onChanged={() => void refresh()} />
          </Row>
          <Row label={t("Workspace name")}>
            <Input value={name} disabled={!isAdmin} onChange={(e) => { setName(e.target.value); setErr({}); }} aria-invalid={!!err.name} className="max-w-sm" />
            {err.name && <p className="mt-1 text-xs text-fail">{err.name}</p>}
          </Row>
          <Row label={t("Workspace URL")} hint={t("Set when the workspace is created")}>
            <div className="flex max-w-sm items-center rounded-md border border-input bg-elevated/40">
              <span className="pl-2.5 font-mono text-xs text-faint">app.veriqa.ai/</span>
              <input value={workspace.slug} readOnly className="h-8 min-w-0 flex-1 bg-transparent pr-2.5 font-mono text-xs text-muted-foreground outline-none" />
            </div>
          </Row>
          <Row label={t("Plan")}>
            <span className="text-sm">{t(PLAN_LABEL[workspace.plan]!)}</span>
          </Row>
        </div>
      </Section>

      <Section title={t("Members")} description={members ? t(members.length === 1 ? "{n} member · you are {role}" : "{n} members · you are {role}", { n: members.length, role: t(ROLE_LABEL[workspace.role]!) }) : t("Loading…")}>
        {isAdmin && (
          <form className="mb-4 flex flex-wrap gap-2" onSubmit={sendInvite} noValidate>
            <div className="min-w-[200px] flex-1">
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
          <div className="mb-4 rounded-lg border border-border bg-elevated/40 p-3">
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
          <div className="flex items-center justify-between rounded-md border border-fail/30 bg-fail/10 px-3 py-2 text-sm text-fail">
            {loadErr} <Button size="sm" variant="secondary" onClick={() => void load()}>{t("Retry")}</Button>
          </div>
        ) : !members ? (
          <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> {t("Loading members…")}</div>
        ) : (
          <div className="divide-y divide-border rounded-md border border-border">
            {members.map((m) => (
              <div key={m.userId} className="flex items-center gap-3 px-3 py-2.5">
                <ZoomableAvatar src={m.avatarUrl} name={m.name} caption={m.email}>
                  <Avatar name={m.name} src={m.avatarUrl} color={m.color} size={28} className="ring-0" />
                </ZoomableAvatar>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium">{m.name} {m.userId === user.id && <span className="text-xs font-normal text-faint">{t("(you)")}</span>}</div>
                  <div className="truncate text-xs text-muted-foreground">{m.email}{m.title ? ` · ${m.title}` : ""}</div>
                </div>
                {canManage(m) ? (
                  <>
                    <Select value={m.role} onValueChange={(v) => void changeRole(m, v as AssignableRole)}>
                      <SelectTrigger className="h-7 w-32 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {assignable.map((r) => <SelectItem key={r} value={r}>{t(ROLE_LABEL[r]!)}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <Button size="icon-xs" variant="ghost" aria-label={t("Remove {name}", { name: m.name })} onClick={() => void removeMember(m)}><Trash2 /></Button>
                  </>
                ) : (
                  <span className="w-32 text-right text-xs text-muted-foreground">{t(ROLE_LABEL[m.role]!)}</span>
                )}
              </div>
            ))}
          </div>
        )}

        {isAdmin && invites.length > 0 && (
          <div className="mt-5">
            <div className="mb-2 text-xs font-medium text-faint">{t("Pending invitations")}</div>
            <div className="divide-y divide-border rounded-md border border-border">
              {invites.map((inv) => (
                <div key={inv.id} className="flex items-center gap-3 px-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm">{inv.email}</div>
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
      </Section>

      {!isOwner && (
        <section className="rounded-lg border border-border">
          <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center">
            <div className="flex-1">
              <h2 className="text-sm font-semibold">{t("Leave workspace")}</h2>
              <p className="text-xs text-muted-foreground">{t("You'll lose access to {workspace} until someone invites you again.", { workspace: workspace.name })}</p>
            </div>
            <Button variant="secondary" onClick={() => void leave()} disabled={workspaces.length <= 1}>{t("Leave {workspace}", { workspace: workspace.name })}</Button>
          </div>
        </section>
      )}

      {isOwner && (
        <section className="rounded-lg border border-fail/30">
          <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center">
            <div className="flex-1">
              <h2 className="text-sm font-semibold text-fail">{t("Delete workspace")}</h2>
              <p className="text-xs text-muted-foreground">{t("Permanently removes all projects, test cases, scripts and execution history.")}</p>
            </div>
            <Button variant="destructive" onClick={() => setDeleteOpen(true)}><Trash2 /> {t("Delete workspace")}</Button>
          </div>
        </section>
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
        <Avatar name={user.name} src={user.avatarUrl} color={user.color} size={44} className="ring-0" />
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
        <Button size="sm" variant="ghost" disabled={busy} onClick={() => void save(null, "Avatar removed")}>
          Remove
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
      <Section
        title={t("Profile")}
        footer={
          <Button disabled={profileSave.saving || name.trim() === user.name} onClick={saveProfile}>
            {profileSave.saving && <Loader2 className="animate-spin" />} {t("Save changes")}
          </Button>
        }
      >
        <div className="divide-y divide-border">
          <Row label={t("Avatar")} hint={t("PNG, JPEG or WebP. Resized to 256 px.")}>
            <AvatarPicker />
          </Row>
          <Row label={t("Full name")}>
            <Input value={name} onChange={(e) => { setName(e.target.value); setErr({}); }} aria-invalid={!!err.name} className="max-w-sm" />
            {err.name && <p className="mt-1 text-xs text-fail">{err.name}</p>}
          </Row>
          <Row label={t("Email")} hint={user.emailVerifiedAt ? t("Verified") : t("Not verified yet")}>
            <Input value={user.email} disabled className="max-w-sm" />
          </Row>
          {workspace && (
            <Row label={t("Role")} hint={t("In {workspace}", { workspace: workspace.name })}>
              <span className="text-sm">{t(ROLE_LABEL[workspace.role]!)}</span>
            </Row>
          )}
        </div>
      </Section>
      <Section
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
                <span key={i} className={cn("h-1 flex-1 rounded-full", i < strength ? (strength < 2 ? "bg-fail" : strength < 4 ? "bg-flaky" : "bg-pass") : "bg-elevated")} />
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
      </Section>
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
        apiTokensApi.list(workspace.id, { page, pageSize: PAGE_SIZE }),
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
    if (keyName.trim().length < 1) { setNameErr("Give the key a descriptive name."); return; }
    if (!scopes.length) { setNameErr("Select at least one scope."); return; }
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
      <Section title={t("Project ID")} description={t("Use your active Project ID when configuring Playwright CI reporter, webhooks, or API scripts.")}>
        {activeProject ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border px-4 py-3 text-sm">
            <div className="flex min-w-0 items-center gap-2">
              <span className="rounded bg-elevated px-1.5 py-0.5 font-mono text-2xs font-semibold text-muted-foreground">{activeProject.key}</span>
              <span className="truncate font-medium">{activeProject.name}</span>
            </div>
            <div className="flex items-center gap-2">
              <code
                title={activeProject.id}
                className="rounded-md bg-elevated/70 px-2.5 py-1 font-mono text-xs text-muted-foreground"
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
      </Section>

      <Section title={t("API keys")} description="Use keys to upload Playwright test results from CI (results:write) or to connect AI assistants over MCP (mcp:*).">
        {canManage && (
          <div className="mb-3 flex justify-end">
            <Button size="sm" onClick={() => setOpen(true)}><Plus /> Create key</Button>
          </div>
        )}
        <div className="divide-y divide-border rounded-md border border-border">
          {loading ? (
            <p className="px-3 py-8 text-center text-sm text-muted-foreground">Loading API keys…</p>
          ) : keys.map((k) => (
            <div key={k.id} className="flex flex-wrap items-center gap-3 px-3 py-3">
              <KeyRound className="size-4 text-muted-foreground" />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium">
                  {k.name}
                  {k.projectKey && <span className="ml-2 rounded bg-elevated px-1.5 py-px font-mono text-2xs text-muted-foreground">{k.projectKey}</span>}
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span className="font-mono">{k.prefix}••••••••••••</span>
                  <span className="text-faint">·</span> Created {formatDate(k.createdAt)}
                  <span className="text-faint">·</span> Last used {k.lastUsedAt ? formatDate(k.lastUsedAt) : "Never"}
                </div>
                <div className="mt-1 flex gap-1">{k.scopes.map((s) => <span key={s} className="rounded-md bg-elevated px-1.5 py-px font-mono text-2xs text-muted-foreground">{s}</span>)}</div>
              </div>
              {canManage && (
                <Button size="xs" variant="ghost" className="text-fail hover:text-fail" onClick={() => void handleRevoke(k)}>Revoke</Button>
              )}
            </div>
          ))}
          {!loading && keys.length === 0 && <p className="px-3 py-8 text-center text-sm text-muted-foreground">No API keys yet.</p>}
          <PaginationBar page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} />
        </div>
      </Section>

      <Section title={t("Integrations")}>
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="flex items-center gap-3 rounded-md border border-border p-3">
            <span className="flex size-9 items-center justify-center rounded-md border border-border bg-elevated"><Github className="size-4" /></span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-sm font-medium">
                GitHub Actions
                {ghStatus?.connected && ghStatus.connection && (
                  <span className="inline-flex items-center gap-1 text-2xs font-normal text-pass">
                    <span className="size-1.5 rounded-full bg-pass" />@{ghStatus.connection.githubLogin}
                  </span>
                )}
              </div>
              <div className="truncate text-xs text-muted-foreground">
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
          <div className="flex items-center gap-3 rounded-md border border-border p-3">
            <span className="flex size-9 items-center justify-center rounded-md border border-border bg-elevated"><BookOpenText className="size-4" /></span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-sm font-medium">
                Notion
                {notionStatus?.connected && notionStatus.connection && (
                  <span className="inline-flex items-center gap-1 text-2xs font-normal text-pass">
                    <span className="size-1.5 rounded-full bg-pass" />{notionStatus.connection.notionWorkspaceName}
                  </span>
                )}
              </div>
              <div className="truncate text-xs text-muted-foreground">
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
          <div className="flex items-center gap-3 rounded-md border border-border p-3">
            <span className="flex size-9 items-center justify-center rounded-md border border-border bg-elevated"><Gitlab className="size-4" /></span>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium">GitLab CI</div>
              <div className="truncate text-xs text-muted-foreground">{t("Pipelines and merge request comments")}</div>
            </div>
            <span className="text-xs text-faint">{t("Coming soon")}</span>
          </div>
        </div>
      </Section>

      <Dialog open={ghDialogOpen} onOpenChange={setGhDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("Connect directly to GitHub")}</DialogTitle>
            <DialogDescription>
              {t("Authorize GitHub once for this workspace to auto-fill Owners, Repositories, Workflows, and Branches.")}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleGithubTokenSave} className="space-y-4 p-5">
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
            <DialogFooter className="p-0">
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
          <form onSubmit={handleNotionTokenSave} className="space-y-4 p-5">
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
            <DialogFooter className="p-0">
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
                <Button size="icon-xs" variant="ghost" aria-label={t("Copy API key")} onClick={() => { navigator.clipboard?.writeText(created); toast.success("Key copied"); }}><Copy /></Button>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">Store this key in your CI secrets (e.g. VERIQA_API_TOKEN).</p>
            </div>
          ) : (
            <div className="grid gap-4 p-5">
              <div className="grid gap-1.5">
                <Label>Name</Label>
                <Input value={keyName} onChange={(e) => { setKeyName(e.target.value); setNameErr(""); }} placeholder={t("e.g. GitLab nightly pipeline")} aria-invalid={!!nameErr} autoFocus />
                {nameErr && <p className="text-xs text-fail">{nameErr}</p>}
              </div>
              <div className="grid gap-1.5">
                <Label>Scopes</Label>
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
              <Button onClick={() => setOpen(false)}>Done</Button>
            ) : (
              <>
                <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
                <Button disabled={busy} onClick={() => void handleCreate()}>
                  {busy ? "Creating…" : t("Create key")}
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

const NOTIFY: Record<NotificationEvent, { label: string; hint: string }> = {
  run_failed: { label: "A test run failed", hint: "Manual and CI runs" },
  assigned: { label: "Something is assigned to you", hint: "Tests and bugs" },
  bug_activity: { label: "News about your bugs", hint: "Comments and bugs ready to verify" },
  ai_finished: { label: "The AI finished its work", hint: "Test generation, scripts, analysis and explorations" },
  workspace: { label: "Workspace changes", hint: "Projects, documents, members and your role" },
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
    <Section title={t("Notification preferences")} description={t("What you are told about in this workspace. Changes are saved at once. Slack messages for the whole team are set up under API & integrations.")}>
      {!prefs ? (
        <p className="text-sm text-muted-foreground">{t("Loading…")}</p>
      ) : (
        <>
          {!prefs.emailDelivers && <p className="mb-3 rounded-md border border-flaky/30 bg-flaky/10 px-3 py-2 text-xs">{t("This server has no mail set up yet, so emails do not arrive.")}</p>}
          <table className="w-full text-sm">
            <thead>
              <tr className="text-2xs text-faint">
                <th className="pb-2 text-left font-medium">{t("Event")}</th>
                <th className="w-20 pb-2 text-center font-medium">{t("In-app")}</th>
                <th className="w-20 pb-2 text-center font-medium">Email</th>
              </tr>
            </thead>
            <tbody>
              {prefs.events.map((e) => (
                <tr key={e.event} className="border-t border-border">
                  <td className="py-3">
                    <div className="font-medium">{t(NOTIFY[e.event].label)}</div>
                    <div className="text-xs text-muted-foreground">{t(NOTIFY[e.event].hint)}</div>
                  </td>
                  {(["app", "email"] as const).map((c) => (
                    <td key={c} className="text-center">
                      <Switch checked={e[c]} onCheckedChange={(v) => void change(e.event, c, v)} aria-label={`${t(NOTIFY[e.event].label)} — ${c === "app" ? t("In-app") : "Email"}`} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </Section>
  );
}

function Billing() {
  return <BillingPanel />;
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
        <WorkspaceLogo ws={workspace} size={44} />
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

/** "(GMT+07:00) Asia/Ho Chi Minh" for a zone, with its current offset. */
function zoneLabel(zone: string) {
  try {
    const off = new Intl.DateTimeFormat("en", { timeZone: zone, timeZoneName: "longOffset" }).formatToParts(new Date()).find((p) => p.type === "timeZoneName")?.value ?? "GMT";
    return `(${off === "GMT" ? "GMT+00:00" : off}) ${zone.replace(/_/g, " ")}`;
  } catch {
    return zone;
  }
}
function allZones(): string[] {
  try {
    return (Intl as unknown as { supportedValuesOf: (k: string) => string[] }).supportedValuesOf("timeZone");
  } catch {
    return ["UTC", "Asia/Ho_Chi_Minh", "Asia/Singapore", "Asia/Tokyo", "Europe/London", "America/New_York", "America/Los_Angeles"];
  }
}

/** Language, time zone (saved on the account, applied at once) and table density (this device). */
function RegionalSettings() {
  const { user, refresh } = useAuthed();
  const { locale, setLocale, density, setDensity } = usePreferences();
  const [saving, setSaving] = React.useState(false);
  const zones = React.useMemo(() => {
    const list = allZones();
    if (user.timezone && !list.includes(user.timezone)) list.push(user.timezone);
    return list.map((z) => ({ z, label: zoneLabel(z) })).sort((a, b) => a.label.localeCompare(b.label));
  }, [user.timezone]);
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
    <Section title={t("Regional & display")} description={t("Language and time zone are saved on your account; table density on this device.")}>
      <div className="divide-y divide-border">
        <Row label={t("Language")} hint={t("Interface language")}>
          <Select value={locale} onValueChange={(v) => setLocale(v as Locale)}>
            <SelectTrigger className="w-60"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="en">English</SelectItem>
              <SelectItem value="vi">Tiếng Việt</SelectItem>
            </SelectContent>
          </Select>
        </Row>
        <Row label={t("Time zone")} hint={t("Dates and times in the app and in exported reports")}>
          <TimeZonePicker value={user.timezone} zones={zones} disabled={saving} onChange={(v) => void setZone(v ?? "auto")} />
        </Row>
        <Row label={t("Table density")} hint={t("Compact fits more rows on screen; Comfortable is easier to read")}>
          <Tabs value={density} onValueChange={(v) => setDensity(v as Density)}>
            <TabsList variant="segmented">
              <TabsTrigger value="compact">{t("Compact")}</TabsTrigger>
              <TabsTrigger value="comfortable">{t("Comfortable")}</TabsTrigger>
            </TabsList>
          </Tabs>
        </Row>
      </div>
    </Section>
  );
}

/** Searchable time-zone picker: one line per zone, wide enough for long names. */
function TimeZonePicker({
  value,
  zones,
  disabled,
  onChange,
}: {
  value: string | null;
  zones: { z: string; label: string }[];
  disabled?: boolean;
  /** null = automatic (the browser's zone) */
  onChange: (zone: string | null) => void;
}) {
  const [open, setOpen] = React.useState(false);
  const auto = t("Automatic — {zone}", { zone: zoneLabel(browserTimeZone()) });
  const current = value ? zoneLabel(value) : auto;
  const pick = (z: string | null) => {
    setOpen(false);
    if (z !== value) onChange(z);
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={disabled}
          role="combobox"
          aria-expanded={open}
          aria-label={t("Time zone")}
          className="flex h-10 w-full max-w-md items-center gap-2 rounded-lg border border-input bg-surface px-3 text-left text-sm shadow-xs transition hover:border-border-strong disabled:opacity-60"
        >
          <span className="min-w-0 flex-1 truncate" title={current}>{current}</span>
          <ChevronsUpDown className="size-4 shrink-0 text-faint" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[min(440px,calc(100vw-32px))] p-0">
        <Command>
          <CommandInput placeholder={t("Search a city or offset, e.g. Ho Chi Minh, +07:00")} />
          <CommandList className="max-h-72">
            <CommandEmpty>{t("No time zone matches.")}</CommandEmpty>
            <CommandGroup>
              <CommandItem value={t("auto {0}", { 0: String(auto) })} onSelect={() => pick(null)} className="whitespace-nowrap">
                <span className="min-w-0 flex-1 truncate">{auto}</span>
                {!value && <Check className="size-4 shrink-0" />}
              </CommandItem>
              {zones.map(({ z, label }) => (
                <CommandItem key={z} value={label} onSelect={() => pick(z)} className="whitespace-nowrap">
                  <span className="min-w-0 flex-1 truncate">{label}</span>
                  {value === z && <Check className="size-4 shrink-0" />}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
