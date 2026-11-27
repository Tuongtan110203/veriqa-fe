"use client";
import * as React from "react";
import { useSearchParams } from "next/navigation";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import {
  Bell,
  Building2,
  Check,
  Copy,
  CreditCard,
  Eye,
  EyeOff,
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
  MessageSquare,
  Ticket,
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
import { ZoomableAvatar } from "@/components/shared/image-viewer";
import { meApi, workspacesApi, type AssignableRole, type Invitation, type WorkspaceMember } from "@/lib/api/endpoints";
import { errorMessage, isApiError } from "@/lib/api/client";
import { PLAN_LABEL, ROLE_LABEL, atLeast, initials, useAuthed } from "@/lib/session";
import { cn } from "@/lib/utils";
import { McpServerSettings } from "./mcp-server";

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
    <section className="rounded-lg border border-border bg-surface">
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
          toast.success("Settings saved");
        }, 700);
      }}
    >
      {saving && <Loader2 className="animate-spin" />} Save changes
    </Button>
  );
}

export function SettingsView() {
  const params = useSearchParams();
  const [tab, setTab] = React.useState(params.get("tab") ?? "general");
  React.useEffect(() => {
    const t = params.get("tab");
    if (t) setTab(t);
  }, [params]);

  return (
    <PageContainer>
      <PageHeader title="Settings" description="Manage your workspace, profile, integrations and subscription." />
      <div className="grid gap-6 md:grid-cols-[200px_1fr]">
        <nav className="flex gap-1 overflow-x-auto md:flex-col">
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              onClick={() => setTab(s.id)}
              className={cn("flex h-8 shrink-0 items-center gap-2 rounded-md px-2.5 text-sm transition", tab === s.id ? "bg-hover text-foreground" : "text-muted-foreground hover:bg-hover/60 hover:text-foreground")}
            >
              <s.icon className="size-4" strokeWidth={1.75} />
              {s.label}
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
      </div>
    </PageContainer>
  );
}

function General() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);
  const [lang, setLang] = React.useState("en");
  const [tz, setTz] = React.useState("Asia/Ho_Chi_Minh");
  const [density, setDensity] = React.useState("comfortable");
  return (
    <>
      <Section title="Appearance" description="Dark is the default theme. Your choice is saved on this device and on your account.">
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { id: "dark", label: "Dark", icon: Moon },
            { id: "light", label: "Light", icon: Sun },
            { id: "system", label: "System", icon: Monitor },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => {
                setTheme(t.id);
                // Also remember it on the account.
                meApi.update({ theme: t.id as "dark" | "light" | "system" }).catch(() => undefined);
              }}
              className={cn("overflow-hidden rounded-lg border text-left transition", mounted && theme === t.id ? "border-foreground/60 ring-1 ring-foreground/30" : "border-border hover:border-border-strong")}>
              <div className={cn("flex h-20 gap-1.5 p-2", t.id === "light" ? "bg-[#f4f4f3]" : t.id === "dark" ? "bg-[#0a0b0d]" : "bg-gradient-to-r from-[#f4f4f3] from-50% to-[#0a0b0d] to-50%")}>
                <div className={cn("w-1/4 rounded-[3px]", t.id === "light" ? "bg-white" : "bg-[#17181b]")} />
                <div className="flex flex-1 flex-col gap-1.5">
                  <div className={cn("h-2 w-2/3 rounded-sm", t.id === "light" ? "bg-[#dcdcd8]" : "bg-[#2a2b30]")} />
                  <div className={cn("flex-1 rounded-[3px]", t.id === "light" ? "bg-white" : "bg-[#17181b]")} />
                </div>
              </div>
              <div className="flex items-center gap-2 border-t border-border px-3 py-2 text-sm">
                <t.icon className="size-3.5 text-muted-foreground" /> {t.label}
                {mounted && theme === t.id && <Check className="ml-auto size-3.5" />}
              </div>
            </button>
          ))}
        </div>
      </Section>
      <Section title="Regional & display" footer={<SaveButton onSave={() => {}} />}>
        <div className="divide-y divide-border">
          <Row label="Language" hint="Interface language">
            <Select value={lang} onValueChange={setLang}>
              <SelectTrigger className="w-60"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="en">English</SelectItem>
                <SelectItem value="vi">Tiếng Việt</SelectItem>
                <SelectItem value="ja">日本語</SelectItem>
              </SelectContent>
            </Select>
          </Row>
          <Row label="Time zone">
            <Select value={tz} onValueChange={setTz}>
              <SelectTrigger className="w-60"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Asia/Ho_Chi_Minh">(GMT+7) Ho Chi Minh City</SelectItem>
                <SelectItem value="Asia/Singapore">(GMT+8) Singapore</SelectItem>
                <SelectItem value="Asia/Tokyo">(GMT+9) Tokyo</SelectItem>
                <SelectItem value="Europe/London">(GMT+0) London</SelectItem>
                <SelectItem value="America/Los_Angeles">(GMT−8) San Francisco</SelectItem>
              </SelectContent>
            </Select>
          </Row>
          <Row label="Table density">
            <Tabs value={density} onValueChange={setDensity}>
              <TabsList variant="segmented">
                <TabsTrigger value="compact">Compact</TabsTrigger>
                <TabsTrigger value="comfortable">Comfortable</TabsTrigger>
              </TabsList>
            </Tabs>
          </Row>
          <Row label="Keyboard shortcuts" hint="⌘K search · ⌘J assistant · [ sidebar">
            <Switch defaultChecked />
          </Row>
        </div>
      </Section>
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
  const save = useAsyncSave();

  const load = React.useCallback(async () => {
    if (!workspace) return;
    setLoadErr("");
    try {
      const [m, inv] = await Promise.all([
        workspacesApi.members(workspace.id),
        atLeast(workspace.role, "admin") ? workspacesApi.invitations(workspace.id) : Promise.resolve([]),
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
    return <Section title="Workspace"><p className="text-sm text-muted-foreground">You don&apos;t belong to a workspace yet. Create one from the workspace switcher in the sidebar.</p></Section>;
  }

  /** Roles I may hand out: strictly below mine (owner → admin/member/viewer, admin → member/viewer). */
  const assignable: AssignableRole[] = (["admin", "member", "viewer"] as const).filter((r) => role && atLeast(role, r) && role !== r);
  const canManage = (m: WorkspaceMember) => m.userId !== user.id && role != null && atLeast(role, "admin") && RANK_OF(role) > RANK_OF(m.role);

  const rename = () =>
    save.run(async () => {
      if (name.trim().length < 2) {
        setErr({ name: "Name must be at least 2 characters." });
        return;
      }
      setErr({});
      try {
        await workspacesApi.update(workspace.id, { name: name.trim() });
        await refresh();
        toast.success("Workspace renamed");
      } catch (e) {
        if (isApiError(e, "VALIDATION_FAILED")) setErr({ name: e.fields.name ?? e.message });
        else toast.error(errorMessage(e));
      }
    });

  const sendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = invite.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setInviteErr("Enter a valid email address.");
    if (members?.some((m) => m.email.toLowerCase() === email)) return setInviteErr("This person is already a member.");
    setInviteErr("");
    setInviting(true);
    try {
      await workspacesApi.invite(workspace.id, email, inviteRole);
      toast.success(`Invitation sent to ${email}`, { description: `They'll join as ${ROLE_LABEL[inviteRole]}.` });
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
      await workspacesApi.changeRole(workspace.id, m.userId, r);
      setMembers((xs) => xs?.map((x) => (x.userId === m.userId ? { ...x, role: r } : x)) ?? null);
      toast.success(`${m.name} is now ${ROLE_LABEL[r]}`);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const removeMember = async (m: WorkspaceMember) => {
    try {
      await workspacesApi.removeMember(workspace.id, m.userId);
      setMembers((xs) => xs?.filter((x) => x.userId !== m.userId) ?? null);
      toast.success(`${m.name} was removed from ${workspace.name}`);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const leave = async () => {
    try {
      await workspacesApi.removeMember(workspace.id, user.id);
      const fresh = await refresh();
      const nextWs = fresh?.workspaces[0];
      if (nextWs) setWorkspaceId(nextWs.id);
      toast.success(`You left ${workspace.name}`);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const revoke = async (inv: Invitation) => {
    try {
      await workspacesApi.revokeInvitation(workspace.id, inv.id);
      setInvites((xs) => xs.filter((x) => x.id !== inv.id));
      toast.success(`Invitation to ${inv.email} revoked`);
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
      toast.success(`${workspace.name} was deleted`);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <Section
        title="Workspace"
        description={isAdmin ? undefined : "Only admins and the owner can change workspace settings."}
        footer={
          isAdmin && (
            <Button disabled={save.saving || name.trim() === workspace.name} onClick={rename}>
              {save.saving && <Loader2 className="animate-spin" />} Save changes
            </Button>
          )
        }
      >
        <div className="divide-y divide-border">
          <Row label="Logo">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-md text-sm font-bold text-white" style={{ background: workspace.color }}>{initials(workspace.name)}</span>
              <span className="text-xs text-faint">Logo upload arrives in a later phase.</span>
            </div>
          </Row>
          <Row label="Workspace name">
            <Input value={name} disabled={!isAdmin} onChange={(e) => { setName(e.target.value); setErr({}); }} aria-invalid={!!err.name} className="max-w-sm" />
            {err.name && <p className="mt-1 text-xs text-fail">{err.name}</p>}
          </Row>
          <Row label="Workspace URL" hint="Set when the workspace is created">
            <div className="flex max-w-sm items-center rounded-md border border-input bg-elevated/40">
              <span className="pl-2.5 font-mono text-xs text-faint">app.veriqa.ai/</span>
              <input value={workspace.slug} readOnly className="h-8 min-w-0 flex-1 bg-transparent pr-2.5 font-mono text-xs text-muted-foreground outline-none" />
            </div>
          </Row>
          <Row label="Plan">
            <span className="text-sm">{PLAN_LABEL[workspace.plan]}</span>
          </Row>
        </div>
      </Section>

      <Section title="Members" description={members ? `${members.length} member${members.length === 1 ? "" : "s"} · you are ${ROLE_LABEL[workspace.role]}` : "Loading…"}>
        {isAdmin && (
          <form className="mb-4 flex flex-wrap gap-2" onSubmit={sendInvite} noValidate>
            <div className="min-w-[200px] flex-1">
              <Input value={invite} onChange={(e) => { setInvite(e.target.value); setInviteErr(""); }} placeholder="name@company.com" aria-invalid={!!inviteErr} aria-label="Email to invite" />
              {inviteErr && <p role="alert" className="mt-1 text-xs text-fail">{inviteErr}</p>}
            </div>
            <Select value={inviteRole} onValueChange={(v) => setInviteRole(v as AssignableRole)}>
              <SelectTrigger className="w-28" aria-label="Role"><SelectValue /></SelectTrigger>
              <SelectContent>
                {assignable.map((r) => <SelectItem key={r} value={r}>{ROLE_LABEL[r]}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button type="submit" disabled={inviting}>{inviting ? <Loader2 className="animate-spin" /> : <Plus />} Invite</Button>
          </form>
        )}
        {loadErr ? (
          <div className="flex items-center justify-between rounded-md border border-fail/30 bg-fail/10 px-3 py-2 text-sm text-fail">
            {loadErr} <Button size="sm" variant="secondary" onClick={() => void load()}>Retry</Button>
          </div>
        ) : !members ? (
          <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Loading members…</div>
        ) : (
          <div className="divide-y divide-border rounded-md border border-border">
            {members.map((m) => (
              <div key={m.userId} className="flex items-center gap-3 px-3 py-2.5">
                <ZoomableAvatar src={m.avatarUrl} name={m.name} caption={m.email}>
                  <Avatar name={m.name} src={m.avatarUrl} color={m.color} size={28} className="ring-0" />
                </ZoomableAvatar>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium">{m.name} {m.userId === user.id && <span className="text-xs font-normal text-faint">(you)</span>}</div>
                  <div className="truncate text-xs text-muted-foreground">{m.email}{m.title ? ` · ${m.title}` : ""}</div>
                </div>
                {canManage(m) ? (
                  <>
                    <Select value={m.role} onValueChange={(v) => void changeRole(m, v as AssignableRole)}>
                      <SelectTrigger className="h-7 w-28 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {assignable.map((r) => <SelectItem key={r} value={r}>{ROLE_LABEL[r]}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <Button size="icon-xs" variant="ghost" aria-label={`Remove ${m.name}`} onClick={() => void removeMember(m)}><Trash2 /></Button>
                  </>
                ) : (
                  <span className="w-28 text-right text-xs text-muted-foreground">{ROLE_LABEL[m.role]}</span>
                )}
              </div>
            ))}
          </div>
        )}

        {isAdmin && invites.length > 0 && (
          <div className="mt-5">
            <div className="mb-2 text-xs font-medium uppercase tracking-wide text-faint">Pending invitations</div>
            <div className="divide-y divide-border rounded-md border border-border">
              {invites.map((inv) => (
                <div key={inv.id} className="flex items-center gap-3 px-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm">{inv.email}</div>
                    <div className="text-xs text-muted-foreground">
                      {ROLE_LABEL[inv.role]} · invited{inv.invitedBy ? ` by ${inv.invitedBy.name}` : ""} · expires {new Date(inv.expiresAt).toLocaleDateString()}
                    </div>
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => void revoke(inv)}>Revoke</Button>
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
              <h2 className="text-sm font-semibold">Leave workspace</h2>
              <p className="text-xs text-muted-foreground">You&apos;ll lose access to {workspace.name} until someone invites you again.</p>
            </div>
            <Button variant="secondary" onClick={() => void leave()} disabled={workspaces.length <= 1}>Leave {workspace.name}</Button>
          </div>
        </section>
      )}

      {isOwner && (
        <section className="rounded-lg border border-fail/30">
          <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center">
            <div className="flex-1">
              <h2 className="text-sm font-semibold text-fail">Delete workspace</h2>
              <p className="text-xs text-muted-foreground">Permanently removes all projects, test cases, scripts and execution history.</p>
            </div>
            <Button variant="destructive" onClick={() => setDeleteOpen(true)}><Trash2 /> Delete workspace</Button>
          </div>
        </section>
      )}
      <Dialog open={deleteOpen} onOpenChange={(v) => { setDeleteOpen(v); setConfirm(""); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete {workspace.name}?</DialogTitle>
            <DialogDescription>This cannot be undone. Type the workspace name to confirm.</DialogDescription>
          </DialogHeader>
          <div className="p-5">
            <Input value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder={workspace.name} />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDeleteOpen(false)}>Cancel</Button>
            <Button variant="destructive" disabled={confirm !== workspace.name || deleting} onClick={() => void destroy()}>
              {deleting && <Loader2 className="animate-spin" />} Delete permanently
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
      await meApi.update({ avatarUrl });
      await refresh();
      toast.success(done);
    } catch (e) {
      toast.error("Couldn't update your avatar", { description: isApiError(e, "VALIDATION_FAILED") ? (e.fields.avatarUrl ?? e.message) : errorMessage(e) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex items-center gap-3">
      <ZoomableAvatar src={user.avatarUrl} name={user.name} caption="Your profile photo">
        <Avatar name={user.name} src={user.avatarUrl} color={user.color} size={44} className="ring-0" />
      </ZoomableAvatar>
      <input
        ref={input}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="sr-only"
        aria-label="Upload avatar"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = ""; // allow choosing the same file again
          if (!file) return;
          try {
            await save(await toAvatarDataUrl(file), "Avatar updated");
          } catch (err) {
            toast.error(errorMessage(err));
          }
        }}
      />
      <Button size="sm" variant="secondary" disabled={busy} onClick={() => input.current?.click()}>
        {busy && <Loader2 className="animate-spin" />} {user.avatarUrl ? "Change" : "Upload"}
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
        setErr({ name: "Name must be at least 2 characters." });
        return;
      }
      setErr({});
      try {
        await meApi.update({ name: name.trim() });
        await refresh();
        toast.success("Profile saved");
      } catch (e) {
        if (isApiError(e, "VALIDATION_FAILED")) setErr({ name: e.fields.name ?? e.message });
        else toast.error(errorMessage(e));
      }
    });

  const savePassword = () =>
    pwSave.run(async () => {
      const e: Record<string, string> = {};
      if (user.hasPassword && !cur) e.cur = "Enter your current password.";
      if (pw.length < 8) e.pw = "Password must be at least 8 characters.";
      else if (strength < 3) e.pw = "Use 8+ characters with upper & lower case, numbers or symbols.";
      if (pw !== pw2) e.pw2 = "Passwords don't match.";
      setErr(e);
      if (Object.keys(e).length) return;
      try {
        await meApi.changePassword(pw, user.hasPassword ? cur : undefined);
        setCur(""); setPw(""); setPw2("");
        toast.success("Password changed", { description: "Other devices have been signed out." });
      } catch (ex) {
        if (isApiError(ex, "CURRENT_PASSWORD_INVALID")) setErr({ cur: ex.message });
        else if (isApiError(ex, "VALIDATION_FAILED")) setErr({ pw: ex.fields.newPassword ?? ex.message, cur: ex.fields.currentPassword ?? "" });
        else toast.error(errorMessage(ex));
      }
    });

  return (
    <>
      <Section
        title="Profile"
        footer={
          <Button disabled={profileSave.saving || name.trim() === user.name} onClick={saveProfile}>
            {profileSave.saving && <Loader2 className="animate-spin" />} Save changes
          </Button>
        }
      >
        <div className="divide-y divide-border">
          <Row label="Avatar" hint="PNG, JPEG or WebP. Resized to 256 px.">
            <AvatarPicker />
          </Row>
          <Row label="Full name">
            <Input value={name} onChange={(e) => { setName(e.target.value); setErr({}); }} aria-invalid={!!err.name} className="max-w-sm" />
            {err.name && <p className="mt-1 text-xs text-fail">{err.name}</p>}
          </Row>
          <Row label="Email" hint={user.emailVerifiedAt ? "Verified" : "Not verified yet"}>
            <Input value={user.email} disabled className="max-w-sm" />
          </Row>
          {workspace && (
            <Row label="Role" hint={`In ${workspace.name}`}>
              <span className="text-sm">{ROLE_LABEL[workspace.role]}</span>
            </Row>
          )}
        </div>
      </Section>
      <Section
        title="Password"
        description="Changing it keeps this device signed in and signs out all others."
        footer={
          <Button disabled={pwSave.saving} onClick={savePassword}>
            {pwSave.saving && <Loader2 className="animate-spin" />} Update password
          </Button>
        }
      >
        <div className="grid max-w-sm gap-3">
          {user.hasPassword && (
            <div className="grid gap-1.5">
              <Label>Current password</Label>
              <Input type="password" value={cur} onChange={(e) => setCur(e.target.value)} aria-invalid={!!err.cur} autoComplete="current-password" />
              {err.cur && <p className="text-xs text-fail">{err.cur}</p>}
            </div>
          )}
          <div className="grid gap-1.5">
            <Label>New password</Label>
            <div className="relative">
              <Input type={show ? "text" : "password"} value={pw} onChange={(e) => setPw(e.target.value)} aria-invalid={!!err.pw} autoComplete="new-password" />
              <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-2 top-1/2 -translate-y-1/2 text-faint hover:text-foreground" aria-label="Toggle visibility">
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
            <Label>Confirm new password</Label>
            <Input type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} aria-invalid={!!err.pw2} autoComplete="new-password" />
            {err.pw2 && <p className="text-xs text-fail">{err.pw2}</p>}
          </div>
        </div>
      </Section>
    </>
  );
}

function Api() {
  const [keys, setKeys] = React.useState([
    { id: "k1", name: "GitHub Actions – vinapay-e2e", prefix: "tp_test_8f2a", created: "Oct 12, 2026", last: "11 min ago", scopes: ["runs:write", "results:write"] },
    { id: "k2", name: "Jira sync", prefix: "tp_test_c41d", created: "Sep 03, 2026", last: "2 days ago", scopes: ["cases:read"] },
  ]);
  const [open, setOpen] = React.useState(false);
  const [keyName, setKeyName] = React.useState("");
  const [scopes, setScopes] = React.useState<string[]>(["runs:write"]);
  const [created, setCreated] = React.useState<string | null>(null);
  const [nameErr, setNameErr] = React.useState("");
  const [provider, setProvider] = React.useState("managed");
  const [integrations, setIntegrations] = React.useState<Record<string, boolean>>({ github: true, gitlab: false, jira: true, slack: true, notion: false });

  return (
    <>
      <Section title="API keys" description="Use keys to trigger runs and upload results from CI. Visual only — keys are mock values.">
        <div className="mb-3 flex justify-end">
          <Button size="sm" onClick={() => setOpen(true)}><Plus /> Create key</Button>
        </div>
        <div className="divide-y divide-border rounded-md border border-border">
          {keys.map((k) => (
            <div key={k.id} className="flex flex-wrap items-center gap-3 px-3 py-3">
              <KeyRound className="size-4 text-muted-foreground" />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium">{k.name}</div>
                <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span className="font-mono">{k.prefix}••••••••••••</span>
                  <span className="text-faint">·</span> Created {k.created}
                  <span className="text-faint">·</span> Last used {k.last}
                </div>
                <div className="mt-1 flex gap-1">{k.scopes.map((s) => <span key={s} className="rounded-[3px] bg-elevated px-1.5 py-px font-mono text-2xs text-muted-foreground">{s}</span>)}</div>
              </div>
              <Button size="xs" variant="ghost" className="text-fail hover:text-fail" onClick={() => { setKeys((xs) => xs.filter((x) => x.id !== k.id)); toast(`Revoked “${k.name}”`); }}>Revoke</Button>
            </div>
          ))}
          {keys.length === 0 && <p className="px-3 py-8 text-center text-sm text-muted-foreground">No API keys yet.</p>}
        </div>
      </Section>

      <Section title="AI model configuration" description="Choose how Veriqa runs AI generation and analysis." footer={<SaveButton onSave={() => {}} />}>
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            { id: "managed", t: "Veriqa managed", d: "Best quality, data never used for training. Included in your plan." },
            { id: "byok", t: "Bring your own key", d: "Route requests through your own model provider account." },
          ].map((p) => (
            <button key={p.id} onClick={() => setProvider(p.id)} className={cn("rounded-md border p-3 text-left transition", provider === p.id ? "border-foreground/60 bg-elevated" : "border-border hover:border-border-strong")}>
              <div className="flex items-center gap-2 text-sm font-medium">
                <span className={cn("flex size-3.5 items-center justify-center rounded-full border", provider === p.id ? "border-foreground" : "border-border-strong")}>
                  {provider === p.id && <span className="size-1.5 rounded-full bg-foreground" />}
                </span>
                {p.t}
              </div>
              <p className="mt-1 pl-5.5 text-xs text-muted-foreground">{p.d}</p>
            </button>
          ))}
        </div>
        {provider === "byok" && (
          <div className="mt-4 grid max-w-md gap-3 animate-in fade-in-0">
            <div className="grid gap-1.5">
              <Label>Provider endpoint</Label>
              <Input placeholder="https://api.your-provider.com/v1" className="font-mono text-xs" />
            </div>
            <div className="grid gap-1.5">
              <Label>API key</Label>
              <Input type="password" placeholder="Paste key (stored encrypted)" autoComplete="off" />
            </div>
          </div>
        )}
        <div className="mt-4 divide-y divide-border border-t border-border pt-3">
          <Row label="Redact PII in prompts" hint="Masks emails, phone numbers and IDs"><Switch defaultChecked /></Row>
          <Row label="Auto-analyze failed runs"><Switch defaultChecked /></Row>
        </div>
      </Section>

      <Section title="Integrations">
        <div className="grid gap-2 sm:grid-cols-2">
          {[
            { id: "github", n: "GitHub Actions", d: "Trigger runs on PRs, post status checks", I: Github },
            { id: "gitlab", n: "GitLab CI", d: "Pipelines and merge request comments", I: Gitlab },
            { id: "jira", n: "Jira", d: "Create issues from failures, sync test cases", I: Ticket },
            { id: "slack", n: "Slack", d: "Run summaries and AI alerts to channels", I: MessageSquare },
            { id: "notion", n: "Notion (MCP)", d: "Import requirement pages & databases, keep them in sync", I: BookOpenText },
          ].map((x) => (
            <div key={x.id} className="flex items-center gap-3 rounded-md border border-border p-3">
              <span className="flex size-9 items-center justify-center rounded-md border border-border bg-elevated"><x.I className="size-4" /></span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-sm font-medium">
                  {x.n}
                  {integrations[x.id] && <span className="inline-flex items-center gap-1 text-2xs font-normal text-pass"><span className="size-1.5 rounded-full bg-pass" />Connected</span>}
                </div>
                <div className="truncate text-xs text-muted-foreground">{x.d}</div>
              </div>
              <Button
                size="xs"
                variant={integrations[x.id] ? "ghost" : "secondary"}
                onClick={() => { setIntegrations((s) => ({ ...s, [x.id]: !s[x.id] })); toast.success(`${x.n} ${integrations[x.id] ? "disconnected" : "connected"} (simulated)`); }}
              >
                {integrations[x.id] ? "Disconnect" : "Connect"}
              </Button>
            </div>
          ))}
        </div>
      </Section>

      <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) { setCreated(null); setKeyName(""); setNameErr(""); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{created ? "Copy your API key" : "Create API key"}</DialogTitle>
            <DialogDescription>{created ? "This is the only time the full key is shown." : "Keys inherit your workspace permissions."}</DialogDescription>
          </DialogHeader>
          {created ? (
            <div className="p-5">
              <div className="flex items-center gap-2 rounded-md border border-border bg-code p-2.5">
                <code className="flex-1 truncate font-mono text-xs">{created}</code>
                <Button size="icon-xs" variant="ghost" aria-label="Copy API key" onClick={() => { navigator.clipboard?.writeText(created); toast.success("Key copied"); }}><Copy /></Button>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">Mock key for UI review — it doesn&apos;t authenticate anything.</p>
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
                {["runs:write", "results:write", "cases:read", "cases:write"].map((s) => (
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
                <Button
                  onClick={() => {
                    if (keyName.trim().length < 3) { setNameErr("Give the key a descriptive name (3+ characters)."); return; }
                    if (!scopes.length) { setNameErr("Select at least one scope."); return; }
                    const prefix = "tp_test_" + Math.random().toString(16).slice(2, 6);
                    setKeys((xs) => [{ id: prefix, name: keyName.trim(), prefix, created: "Just now", last: "Never", scopes }, ...xs]);
                    setCreated(prefix + "_mock_" + Math.random().toString(36).slice(2, 14));
                  }}
                >
                  Create key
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
            <tr className="text-2xs uppercase tracking-wide text-faint">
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
    { id: "team", n: "Team", p: 29, d: "For small QA teams", f: ["10 projects", "2,000 AI generations / mo", "5,000 execution minutes", "Jira & Slack"] },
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
              <span className="rounded-[3px] bg-ai-soft px-1.5 py-px text-2xs font-medium text-ai">Annual</span>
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
                  {p.current && <span className="rounded-[3px] bg-foreground px-1.5 py-px text-2xs font-medium text-background">Current</span>}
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
