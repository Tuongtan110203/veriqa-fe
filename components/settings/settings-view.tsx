"use client";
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
} from "lucide-react";
import { PageContainer } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Checkbox, Progress, Switch } from "@/components/ui/controls";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import { errorMessage, isApiError } from "@/lib/api/client";
import { PLAN_LABEL, ROLE_LABEL, atLeast, initials, useAuthed } from "@/lib/session";
import { cn } from "@/lib/utils";
import { browserTimeZone, type Density, formatDate, type Locale, t, usePreferences } from "@/lib/i18n";
import { McpServerSettings } from "./mcp-server";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { logoSrc } from "@/lib/api/workspaces.api";
import { squareImage, WorkspaceLogo } from "@/components/shared/workspace-logo";
import type { WorkspaceSummary } from "@/lib/api/workspaces.api";

const SECTIONS = [
  { id: "general", label: "General", icon: SlidersHorizontal },
  { id: "workspace", label: "Workspace", icon: Building2 },
  { id: "profile", label: "Profile", icon: User },
  { id: "api", label: "API & integrations", icon: KeyRound },
  { id: "mcp", label: "MCP Server", icon: Plug },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "billing", label: "Plan & billing", icon: CreditCard },
];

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

function SaveButton({ onSave, disabled }: { onSave: () => boolean | void; disabled?: boolean }) {
  const [saving, setSaving] = React.useState(false);
  return (
    <Button
      disabled={saving || disabled}
      onClick={() => {
        if (onSave() === false) return;
        setSaving(true);
        setTimeout(() => {
          setSaving(false);
          toast.success(t("Settings saved"));
        }, 700);
      }}
    >
      {saving && <Loader2 className="animate-spin" />} {t("Save changes")}
    </Button>
  );
}

export function SettingsView() {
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
        <nav className="flex gap-1 overflow-x-auto md:flex-col">
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              onClick={() => setTab(s.id)}
              className={cn("flex h-8 shrink-0 items-center gap-2 rounded-md px-2.5 text-sm transition", tab === s.id ? "bg-hover text-foreground" : "text-muted-foreground hover:bg-hover/60 hover:text-foreground")}
            >
              <s.icon className="size-4" strokeWidth={1.75} />
              {t(s.label)}
            </button>
          ))}
        </nav>
        <div className="min-w-0 space-y-5 animate-in fade-in-0" key={tab}>
          {tab === "general" && <General />}
          {tab === "workspace" && <Workspace />}
          {tab === "profile" && <Profile />}
          {tab === "api" && <Api />}
          {tab === "mcp" && <McpServerSettings />}
          {tab === "notifications" && <Notifications />}
          {tab === "billing" && <Billing />}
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
            { id: "dark", label: "Dark", icon: Moon },
            { id: "light", label: "Light", icon: Sun },
            { id: "system", label: "System", icon: Monitor },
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
    try {
      await membersApi.remove(workspace.id, m.userId);
      setMembers((xs) => xs?.filter((x) => x.userId !== m.userId) ?? null);
      toast.success(t("{name} was removed from {workspace}", { name: m.name, workspace: workspace.name }));
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const leave = async () => {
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
    try {
      await apiTokensApi.revoke(workspace.id, k.id);
      setKeys((xs) => xs.filter((x) => x.id !== k.id));
      setTotal((n) => Math.max(0, n - 1));
      toast.success(`Revoked “${k.name}”`);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  return (
    <>
      <Section title="API keys" description="Use keys to upload Playwright test results from CI (results:write) or to connect AI assistants over MCP (mcp:*).">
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

      <Section title="Integrations">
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
                  ? `Connected · Token ••••${ghStatus.connection.tokenLast4}`
                  : "Trigger runs on PRs, auto-fill repos & workflows"}
              </div>
            </div>
            {canManage && (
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
                  ? `Connected · Token ••••${notionStatus.connection.tokenLast4}`
                  : "Import requirement pages & databases, keep them in sync"}
              </div>
            </div>
            {canManage && (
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
            <DialogTitle>{created ? "Copy your API key" : "Create API key"}</DialogTitle>
            <DialogDescription>{created ? "This is the only time the full key is shown." : "Keys are scoped to this workspace."}</DialogDescription>
          </DialogHeader>
          {created ? (
            <div className="p-5">
              <div className="flex items-center gap-2 rounded-md border border-border bg-code p-2.5">
                <code className="flex-1 truncate font-mono text-xs">{created}</code>
                <Button size="icon-xs" variant="ghost" aria-label="Copy API key" onClick={() => { navigator.clipboard?.writeText(created); toast.success("Key copied"); }}><Copy /></Button>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">Store this key in your CI secrets (e.g. VERIQA_API_TOKEN).</p>
            </div>
          ) : (
            <div className="grid gap-4 p-5">
              <div className="grid gap-1.5">
                <Label>Name</Label>
                <Input value={keyName} onChange={(e) => { setKeyName(e.target.value); setNameErr(""); }} placeholder="e.g. GitLab nightly pipeline" aria-invalid={!!nameErr} autoFocus />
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
                  {busy ? "Creating…" : "Create key"}
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function Notifications() {
  const events = [
    { id: "fail", l: "Execution failed", d: "Any run with failed tests" },
    { id: "prod", l: "Production smoke failed", d: "Critical — bypasses quiet hours" },
    { id: "ai", l: "AI analysis ready", d: "Root cause and fixes available" },
    { id: "review", l: "Script review requested", d: "When you're added as reviewer" },
    { id: "mention", l: "Mentions & comments", d: "On test cases and analyses" },
    { id: "weekly", l: "Weekly quality report", d: "Monday 08:00" },
  ];
  const [m, setM] = React.useState<Record<string, boolean>>(() => {
    const o: Record<string, boolean> = {};
    events.forEach((e, i) => ["email", "slack", "app"].forEach((c, j) => (o[`${e.id}:${c}`] = (i + j) % 3 !== 2 || c === "app")));
    return o;
  });
  return (
    <Section title="Notification preferences" description="Choose where each event is delivered." footer={<SaveButton onSave={() => {}} />}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] text-sm">
          <thead>
            <tr className="text-2xs text-faint">
              <th className="pb-2 text-left font-medium">Event</th>
              {["Email", "Slack", "In-app"].map((c) => <th key={c} className="w-20 pb-2 text-center font-medium">{c}</th>)}
            </tr>
          </thead>
          <tbody>
            {events.map((e) => (
              <tr key={e.id} className="border-t border-border">
                <td className="py-3">
                  <div className="font-medium">{e.l}</div>
                  <div className="text-xs text-muted-foreground">{e.d}</div>
                </td>
                {["email", "slack", "app"].map((c) => (
                  <td key={c} className="text-center">
                    <Switch checked={m[`${e.id}:${c}`]} onCheckedChange={(v) => setM((s) => ({ ...s, [`${e.id}:${c}`]: v }))} aria-label={`${e.l} via ${c}`} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-4 divide-y divide-border border-t border-border pt-4">
        <Row label="Quiet hours" hint="Pause non-critical alerts">
          <div className="flex items-center gap-2">
            <Select defaultValue="22"><SelectTrigger className="w-24"><SelectValue /></SelectTrigger><SelectContent>{["20", "21", "22", "23"].map((h) => <SelectItem key={h} value={h}>{h}:00</SelectItem>)}</SelectContent></Select>
            <span className="text-xs text-muted-foreground">to</span>
            <Select defaultValue="7"><SelectTrigger className="w-24"><SelectValue /></SelectTrigger><SelectContent>{["6", "7", "8"].map((h) => <SelectItem key={h} value={h}>0{h}:00</SelectItem>)}</SelectContent></Select>
          </div>
        </Row>
      </div>
    </Section>
  );
}

function Billing() {
  const [cycle, setCycle] = React.useState("yearly");
  const [cur, setCur] = React.useState("usd");
  const fmt = (usd: number) => (cur === "usd" ? `$${usd}` : `${(usd * 25_400).toLocaleString("vi-VN")} ₫`);
  const plans = [
    { id: "starter", n: "Starter", p: 0, d: "For individuals exploring AI testing", f: ["1 project", "200 AI generations / mo", "500 execution minutes", "Community support"] },
    { id: "team", n: "Team", p: 29, d: "For small QA teams", f: ["10 projects", "2,000 AI generations / mo", "5,000 execution minutes", "Bug tracking & Slack"] },
    { id: "business", n: "Business", p: 79, d: "For scaling engineering orgs", f: ["Unlimited projects", "5,000 AI generations / mo", "20,000 execution minutes", "SSO, audit log, AI failure analysis"], current: true },
    { id: "enterprise", n: "Enterprise", p: -1, d: "Custom security & deployment", f: ["Vietnam data residency", "Private model deployment", "Dedicated success manager", "99.9% SLA"] },
  ];
  return (
    <>
      <Section title="Current plan">
        <div className="flex flex-col gap-5 lg:flex-row">
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <span className="text-lg font-semibold">Business</span>
              <span className="rounded-md bg-ai-soft px-1.5 py-px text-2xs font-medium text-ai">Annual</span>
            </div>
            <p className="mt-0.5 text-sm text-muted-foreground">{fmt(79)} per seat / month · renews Mar 1, 2027</p>
            <div className="mt-3 flex gap-2">
              <Button size="sm" variant="secondary" onClick={() => toast("Payment management is not implemented in this prototype")}><CreditCard /> Manage payment</Button>
              <Button size="sm" variant="ghost" onClick={() => toast("Invoices: INV-2026-11, INV-2026-10, INV-2026-09 (simulated)")}>View invoices</Button>
            </div>
          </div>
          <div className="grid flex-[1.4] gap-3 sm:grid-cols-3">
            {[
              { l: "AI generations", u: 3420, t: 5000, ai: true },
              { l: "Execution minutes", u: 14210, t: 20000 },
              { l: "Seats", u: 6, t: 10 },
            ].map((x) => (
              <div key={x.l} className="rounded-md border border-border p-3">
                <div className="flex items-center gap-1 text-xs text-muted-foreground">{x.ai && <Sparkles className="size-3 text-ai" />}{x.l}</div>
                <div className="tabular mt-1 text-sm font-medium">{x.u.toLocaleString()} <span className="text-faint">/ {x.t.toLocaleString()}</span></div>
                <Progress value={(x.u / x.t) * 100} className="mt-2 h-1" indicatorClassName={x.ai ? "bg-ai" : undefined} />
              </div>
            ))}
          </div>
        </div>
      </Section>

      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">Plans</h2>
          <div className="flex gap-2">
            <Tabs value={cur} onValueChange={setCur}>
              <TabsList variant="segmented"><TabsTrigger value="usd">USD</TabsTrigger><TabsTrigger value="vnd">VND</TabsTrigger></TabsList>
            </Tabs>
            <Tabs value={cycle} onValueChange={setCycle}>
              <TabsList variant="segmented"><TabsTrigger value="monthly">Monthly</TabsTrigger><TabsTrigger value="yearly">Yearly <span className="text-pass">−20%</span></TabsTrigger></TabsList>
            </Tabs>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {plans.map((p) => {
            const price = p.p <= 0 ? p.p : cycle === "yearly" ? p.p : Math.round(p.p * 1.25);
            return (
              <div key={p.id} className={cn("flex flex-col rounded-lg border bg-surface p-4", p.current ? "border-foreground/50" : "border-border")}>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">{p.n}</span>
                  {p.current && <span className="rounded-full bg-primary-soft px-2 py-px text-2xs font-semibold text-primary">Current</span>}
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">{p.d}</p>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="tabular text-2xl font-semibold tracking-tight">{price === -1 ? "Custom" : price === 0 ? "Free" : fmt(price)}</span>
                  {price > 0 && <span className="text-xs text-faint">/ seat / mo</span>}
                </div>
                <ul className="mt-4 flex-1 space-y-1.5">
                  {p.f.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-xs text-muted-foreground"><Check className="mt-px size-3.5 shrink-0 text-foreground" />{f}</li>
                  ))}
                </ul>
                <Button
                  size="sm"
                  className="mt-4"
                  variant={p.current ? "secondary" : p.id === "enterprise" ? "secondary" : "default"}
                  disabled={p.current}
                  onClick={() => toast(p.id === "enterprise" ? "Sales will contact you (simulated)" : `Switch to ${p.n}`, { description: "Payment processing is out of scope for this prototype." })}
                >
                  {p.current ? "Current plan" : p.id === "enterprise" ? "Contact sales" : p.p === 0 ? "Downgrade" : "Upgrade"}
                </Button>
              </div>
            );
          })}
        </div>
      </section>
    </>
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
              <CommandItem value={`auto ${auto}`} onSelect={() => pick(null)} className="whitespace-nowrap">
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
