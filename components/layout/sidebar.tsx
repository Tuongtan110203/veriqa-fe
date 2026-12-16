"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  BookOpen,
  Check,
  ChevronsUpDown,
  Lock,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Settings,
  User,
  Keyboard,
  CreditCard,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/shared/logo";
import { Avatar } from "@/components/shared/primitives";
import { Tooltip } from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Loader2 } from "lucide-react";
import { workspacesApi } from "@/lib/api/workspaces.api";
import { errorMessage, isApiError } from "@/lib/api/client";
import { PLAN_LABEL, ROLE_LABEL, initials, useAuthed } from "@/lib/session";
import { isPlanAtLeast, navGroups, type NavItem } from "./nav";
import type { Plan } from "@/lib/api/types";
import { useUI } from "./ui-store";
import * as React from "react";
import { WorkspaceLogo } from "@/components/shared/workspace-logo";
import { projectAvatarSrc } from "@/lib/api/projects.api";
import { useTestProject } from "@/lib/test-cases/use-test-project";
import { useInbox } from "@/lib/inbox";
import { t } from "@/lib/i18n";

function CreateWorkspaceDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { refresh, setWorkspaceId } = useAuthed();
  const [name, setName] = React.useState("");
  const [error, setError] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  React.useEffect(() => {
    if (!open) { setName(""); setError(""); }
  }, [open]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) return setError(t("Give your workspace a name (2+ characters)."));
    setSaving(true);
    try {
      const ws = await workspacesApi.create(name.trim());
      await refresh();
      setWorkspaceId(ws.id);
      toast.success(t("Workspace “{name}” created", { name: ws.name }));
      onOpenChange(false);
    } catch (err) {
      setError(isApiError(err, "VALIDATION_FAILED") ? (err.fields.name ?? err.message) : errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[440px]">
        <form onSubmit={submit} noValidate>
          <DialogHeader>
            <DialogTitle>{t("Create workspace")}</DialogTitle>
            <DialogDescription>{t("A separate space for another team or client. You'll be its owner.")}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-1.5 p-5">
            <Label htmlFor="ws-name">{t("Workspace name")}</Label>
            <Input id="ws-name" autoFocus value={name} aria-invalid={!!error} onChange={(e) => { setName(e.target.value); setError(""); }} placeholder="VinaTech QA Guild" />
            {error && <p role="alert" className="text-xs text-fail">{error}</p>}
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>{t("Cancel")}</Button>
            <Button type="submit" disabled={saving}>{saving && <Loader2 className="animate-spin" />} {t("Create workspace")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function NavLink({ item, collapsed, plan, onNavigate }: { item: NavItem; collapsed: boolean; plan?: Plan; onNavigate?: () => void }) {
  const pathname = usePathname();
  const active = pathname === item.href || pathname.startsWith(item.href + "/");
  const Icon = item.icon;
  const { inbox } = useInbox();
  const count = item.counter ? (inbox?.badges[item.counter.of] ?? 0) : 0;
  const badge = count > 0 ? { text: count > 99 ? "99+" : String(count), tone: item.counter!.tone } : null;
  const locked = !isPlanAtLeast(plan, item.minPlan);

  if (locked) {
    const requiredLabel = t(PLAN_LABEL[item.minPlan!] ?? item.minPlan!);
    const lockedRow = (
      <div
        aria-disabled="true"
        className={cn(
          "group relative flex h-9 cursor-not-allowed select-none items-center gap-3 rounded-lg px-3 text-sm font-medium text-faint opacity-55",
          collapsed && "justify-center px-0",
        )}
      >
        <Icon className="size-[18px] shrink-0 text-faint" strokeWidth={1.75} />
        {!collapsed && <span className="truncate">{t(item.label)}</span>}
        {!collapsed && (
          <span className="ml-auto inline-flex shrink-0 items-center gap-1 rounded bg-elevated px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
            <Lock className="size-2.5" />
            {requiredLabel}
          </span>
        )}
      </div>
    );
    return (
      <Tooltip
        content={
          collapsed
            ? `${t(item.label)} · ${t("Requires {plan} plan", { plan: requiredLabel })}`
            : t("Requires {plan} plan", { plan: requiredLabel })
        }
        side="right"
      >
        {lockedRow}
      </Tooltip>
    );
  }
  const link = (
    <Link
      href={item.href}
      onClick={onNavigate}
      className={cn(
        "group relative flex h-9 items-center gap-3 rounded-lg px-3 text-sm transition-colors duration-150",
        active ? "bg-primary-soft font-semibold text-primary dark:text-foreground" : "font-medium text-muted-foreground hover:bg-hover hover:text-foreground",
        collapsed && "justify-center px-0"
      )}
    >
      <Icon className={cn("size-[18px] shrink-0", active ? "text-primary dark:text-ring" : "text-faint group-hover:text-muted-foreground")} strokeWidth={1.75} />
      {!collapsed && <span className="truncate">{t(item.label)}</span>}
      {!collapsed && badge && (
        <span
          className={cn(
            "ml-auto inline-flex h-5 min-w-5 items-center justify-center gap-1 rounded-full px-1.5 text-2xs font-semibold tabular",
            badge.tone === "fail" && "bg-fail/10 text-fail",
            badge.tone === "run" && "bg-run/10 text-run",
            badge.tone === "ai" && "bg-ai-soft text-ai"
          )}
        >
          {badge.tone === "run" && <span className="size-1.5 animate-pulse-dot rounded-full bg-run" />}
          {badge.text}
        </span>
      )}
      {collapsed && badge && (
        <span className={cn("absolute right-1.5 top-1.5 size-1.5 rounded-full", badge.tone === "fail" ? "bg-fail" : badge.tone === "run" ? "bg-run" : "bg-ai")} />
      )}
    </Link>
  );
  return collapsed ? (
    <Tooltip content={t(item.label)} side="right">
      {link}
    </Tooltip>
  ) : (
    link
  );
}

export function SidebarContent({
  collapsed = false,
  onToggle,
  onNavigate,
}: {
  collapsed?: boolean;
  onToggle?: () => void;
  onNavigate?: () => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { setDocsOpen } = useUI();
  const { user, workspaces, workspace: ws, setWorkspaceId } = useAuthed();
  const { projects, project: activeProject, select: selectProject } = useTestProject();
  const [createOpen, setCreateOpen] = React.useState(false);

  const bottomLink = (href: string, label: string, Icon: typeof Settings, onClick?: () => void) => {
    const active = pathname.startsWith(href);
    const cls = cn(
      "flex h-9 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors",
      active ? "bg-hover text-foreground" : "text-muted-foreground hover:bg-hover hover:text-foreground",
      collapsed && "justify-center px-0"
    );
    const el = onClick ? (
      <button className={cls} onClick={onClick}>
        <Icon className="size-[18px] text-faint" strokeWidth={1.75} />
        {!collapsed && t(label)}
      </button>
    ) : (
      <Link href={href} className={cls} onClick={onNavigate}>
        <Icon className="size-[18px] text-faint" strokeWidth={1.75} />
        {!collapsed && t(label)}
      </Link>
    );
    return collapsed ? (
      <Tooltip content={t(label)} side="right">
        {el}
      </Tooltip>
    ) : (
      el
    );
  };

  return (
    <div className="flex h-full flex-col">
      <div className={cn("flex h-16 shrink-0 items-center justify-between px-5", collapsed && "h-auto flex-col justify-center gap-2 px-2.5 pb-2 pt-3.5")}>
        <Link href="/dashboard" onClick={onNavigate} className={cn(collapsed && "flex justify-center")}>
          <Logo collapsed={collapsed} />
        </Link>
        {onToggle && !collapsed && (
          <Tooltip content={t("Collapse sidebar")} shortcut="[">
            <button onClick={onToggle} aria-label={t("Collapse sidebar")} className="rounded-lg p-1.5 text-faint transition hover:bg-hover hover:text-foreground">
              <PanelLeftClose className="size-4" />
            </button>
          </Tooltip>
        )}
        {onToggle && collapsed && (
          <Tooltip content={t("Expand sidebar")} shortcut="[" side="right">
            <button
              onClick={onToggle}
              aria-label={t("Expand sidebar")}
              className="flex h-9 w-full items-center justify-center rounded-lg text-faint transition hover:bg-hover hover:text-foreground"
            >
              <PanelLeftOpen className="size-4" />
            </button>
          </Tooltip>
        )}
      </div>

      <div className={cn("px-3 pb-3", collapsed && "px-2.5")}>
        <div
          className={cn(
            "flex w-full items-center gap-2.5 rounded-lg border border-border bg-elevated/40 px-2.5 py-2",
            collapsed && "justify-center px-0"
          )}
          title={activeProject ? `${activeProject.key} · ${activeProject.name}` : t("No projects")}
        >
          {activeProject?.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={projectAvatarSrc(activeProject.avatarUrl)!}
              alt={activeProject.name}
              className="size-6 shrink-0 rounded-md object-cover"
            />
          ) : (
            <span
              className="flex size-6 shrink-0 items-center justify-center rounded-md font-mono text-[10px] font-bold text-white"
              style={{ background: activeProject?.color ?? "#6366f1" }}
            >
              {(activeProject?.key ?? "PR").slice(0, 3)}
            </span>
          )}
          {!collapsed && (
            <>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-semibold leading-4">
                  {activeProject ? activeProject.name : t("No projects")}
                </span>
                {activeProject && (
                  <span className="block font-mono text-[10px] text-faint">{activeProject.key}</span>
                )}
              </span>
              <Link
                href="/projects"
                onClick={onNavigate}
                className="shrink-0 rounded px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground transition hover:bg-hover hover:text-foreground"
                title={t("All projects")}
              >
                {t("Switch")}
              </Link>
            </>
          )}
        </div>
      </div>

      <nav className={cn("min-h-0 flex-1 space-y-5 overflow-y-auto px-3 pb-6 [mask-image:linear-gradient(to_bottom,black_calc(100%-28px),transparent)]", collapsed && "px-2.5 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden")}>
        {navGroups.map((g) => (
          <div key={g.label}>
            {!collapsed ? (
              <div className="mb-1.5 px-3 text-2xs font-semibold text-faint">{t(g.label)}</div>
            ) : (
              <div className="mx-auto mb-2 h-px w-5 bg-border" />
            )}
            <div className="space-y-0.5">
              {g.items.map((item) => (
                <NavLink key={item.href} item={item} collapsed={collapsed} plan={ws?.plan} onNavigate={onNavigate} />
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className={cn("space-y-0.5 border-t border-border px-3 py-2", collapsed && "px-2.5")}>
        {bottomLink("/settings", "Settings", Settings)}
        {bottomLink("/docs", "Documentation", BookOpen)}
      </div>

      <div className={cn("space-y-0.5 border-t border-border p-2.5", collapsed && "px-2.5")}>
        {/* Workspace switcher */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              className={cn(
                "flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition hover:bg-hover",
                collapsed && "justify-center px-0"
              )}
            >
              <WorkspaceLogo ws={ws} size={28} />
              {!collapsed && (
                <>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold leading-5">{ws?.name ?? t("No workspace")}</span>
                    <span className="block text-2xs text-faint">{ws ? t("{plan} plan · {role}", { plan: t(PLAN_LABEL[ws.plan]!), role: t(ROLE_LABEL[ws.role]!) }) : t("Create one to start")}</span>
                  </span>
                  <ChevronsUpDown className="size-3.5 text-faint" />
                </>
              )}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="start" className="w-60">
            <DropdownMenuLabel>{t("Workspaces")}</DropdownMenuLabel>
            {workspaces.map((w, i) => (
              <DropdownMenuItem
                key={w.id}
                onSelect={() => {
                  setWorkspaceId(w.id);
                  toast.success(t("Switched to {name}", { name: w.name }));
                }}
              >
                <WorkspaceLogo ws={w} size={20} />
                <span className="flex-1 truncate">{w.name}</span>
                {ws?.id === w.id ? <Check className="!text-foreground" /> : i < 9 ? <DropdownMenuShortcut>⌘{i + 1}</DropdownMenuShortcut> : null}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => router.push("/settings?tab=workspace")}>
              <Settings /> {t("Workspace settings")}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setCreateOpen(true)}>
              <Plus /> {t("Create workspace")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <CreateWorkspaceDialog open={createOpen} onOpenChange={setCreateOpen} />

        {/* User profile */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className={cn("flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition hover:bg-hover", collapsed && "justify-center px-0")}>
              <Avatar name={user.name} src={user.avatarUrl} color={user.color} size={28} className="ring-0" />
              {!collapsed && (
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium leading-5">{user.name}</span>
                  <span className="block truncate text-2xs text-faint">{user.email}</span>
                </span>
              )}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="start" className="w-60">
            <div className="px-2 py-1.5">
              <div className="text-sm font-medium">{user.name}</div>
              <div className="text-xs text-muted-foreground">{user.email}</div>
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => router.push("/settings?tab=profile")}>
              <User /> {t("Profile")}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => router.push("/settings?tab=billing")}>
              <CreditCard /> {t("Billing")}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => toast(t("Keyboard shortcuts"), { description: t("⌘K search · ⌘J AI assistant · [ toggle sidebar") })}>
              <Keyboard /> {t("Shortcuts")} <DropdownMenuShortcut>?</DropdownMenuShortcut>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={() => router.push("/logout")}>
              <LogOut /> {t("Sign out")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
