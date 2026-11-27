"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  BookOpen,
  Check,
  ChevronsUpDown,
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
import { workspacesApi } from "@/lib/api/endpoints";
import { errorMessage, isApiError } from "@/lib/api/client";
import { PLAN_LABEL, ROLE_LABEL, initials, useAuthed } from "@/lib/session";
import { navGroups, type NavItem } from "./nav";
import { useUI } from "./ui-store";
import * as React from "react";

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
    if (name.trim().length < 2) return setError("Give your workspace a name (2+ characters).");
    setSaving(true);
    try {
      const ws = await workspacesApi.create(name.trim());
      await refresh();
      setWorkspaceId(ws.id);
      toast.success(`Workspace “${ws.name}” created`);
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
            <DialogTitle>Create workspace</DialogTitle>
            <DialogDescription>A separate space for another team or client. You&apos;ll be its owner.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-1.5 p-5">
            <Label htmlFor="ws-name">Workspace name</Label>
            <Input id="ws-name" autoFocus value={name} aria-invalid={!!error} onChange={(e) => { setName(e.target.value); setError(""); }} placeholder="VinaTech QA Guild" />
            {error && <p role="alert" className="text-xs text-fail">{error}</p>}
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving && <Loader2 className="animate-spin" />} Create workspace</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function NavLink({ item, collapsed, onNavigate }: { item: NavItem; collapsed: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  const active = pathname === item.href || pathname.startsWith(item.href + "/");
  const Icon = item.icon;
  const link = (
    <Link
      href={item.href}
      onClick={onNavigate}
      className={cn(
        "group relative flex h-9 items-center gap-2.5 rounded-md px-2.5 text-sm transition-colors duration-150",
        active ? "bg-primary/12 font-medium text-foreground" : "text-muted-foreground hover:bg-hover hover:text-foreground",
        collapsed && "justify-center px-0"
      )}
    >
      {active && <span className="absolute -left-3 top-2 h-5 w-[3px] rounded-r bg-primary" />}
      <Icon className={cn("size-[18px] shrink-0", item.ai ? "text-ai" : active ? "text-primary" : "")} strokeWidth={1.75} />
      {!collapsed && <span className="truncate">{item.label}</span>}
      {!collapsed && item.badge && (
        <span
          className={cn(
            "ml-auto inline-flex h-[18px] min-w-[18px] items-center justify-center gap-1 rounded-[4px] px-1 font-mono text-[10px] font-medium",
            item.badge.tone === "fail" && "bg-fail/15 text-fail",
            item.badge.tone === "run" && "bg-run/15 text-run",
            item.badge.tone === "ai" && "bg-ai-soft text-ai"
          )}
        >
          {item.badge.tone === "run" && <span className="size-1.5 animate-pulse-dot rounded-full bg-run" />}
          {item.badge.text}
        </span>
      )}
      {collapsed && item.badge && (
        <span className={cn("absolute right-1.5 top-1.5 size-1.5 rounded-full", item.badge.tone === "fail" ? "bg-fail" : item.badge.tone === "run" ? "bg-run" : "bg-ai")} />
      )}
    </Link>
  );
  return collapsed ? (
    <Tooltip content={item.label} side="right">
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
  const [createOpen, setCreateOpen] = React.useState(false);

  const bottomLink = (href: string, label: string, Icon: typeof Settings, onClick?: () => void) => {
    const active = pathname.startsWith(href);
    const cls = cn(
      "flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-sm transition-colors",
      active ? "bg-hover text-foreground" : "text-muted-foreground hover:bg-hover/70 hover:text-foreground",
      collapsed && "justify-center px-0"
    );
    const el = onClick ? (
      <button className={cls} onClick={onClick}>
        <Icon className="size-4" strokeWidth={1.75} />
        {!collapsed && label}
      </button>
    ) : (
      <Link href={href} className={cls} onClick={onNavigate}>
        <Icon className="size-4" strokeWidth={1.75} />
        {!collapsed && label}
      </Link>
    );
    return collapsed ? (
      <Tooltip content={label} side="right">
        {el}
      </Tooltip>
    ) : (
      el
    );
  };

  return (
    <div className="flex h-full flex-col">
      <div className={cn("flex h-12 items-center justify-between px-4", collapsed && "justify-center px-0")}>
        <Link href="/dashboard" onClick={onNavigate}>
          <Logo collapsed={collapsed} />
        </Link>
        {onToggle && !collapsed && (
          <Tooltip content="Collapse sidebar" shortcut="[">
            <button onClick={onToggle} className="rounded-sm p-1 text-faint transition hover:bg-hover hover:text-foreground">
              <PanelLeftClose className="size-4" />
            </button>
          </Tooltip>
        )}
      </div>

      <nav className={cn("flex-1 space-y-5 overflow-y-auto px-3 pt-2", collapsed && "px-2")}>
        {navGroups.map((g) => (
          <div key={g.label}>
            {!collapsed ? (
              <div className="mb-1 px-2 text-2xs font-medium uppercase tracking-wider text-faint">{g.label}</div>
            ) : (
              <div className="mx-auto mb-2 h-px w-5 bg-border" />
            )}
            <div className="space-y-0.5">
              {g.items.map((item) => (
                <NavLink key={item.href} item={item} collapsed={collapsed} onNavigate={onNavigate} />
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className={cn("space-y-0.5 px-3 pb-2", collapsed && "px-2")}>
        {collapsed && onToggle && (
          <Tooltip content="Expand sidebar" side="right">
            <button onClick={onToggle} className="flex h-8 w-full items-center justify-center rounded-md text-muted-foreground hover:bg-hover hover:text-foreground">
              <PanelLeftOpen className="size-4" />
            </button>
          </Tooltip>
        )}
        {bottomLink("/settings", "Settings", Settings)}
        {bottomLink("/docs", "Documentation", BookOpen, () => setDocsOpen(true))}
      </div>

      <div className={cn("space-y-1 border-t border-border p-2")}>
        {/* Workspace switcher */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              className={cn(
                "flex w-full items-center gap-2 rounded-md p-1.5 text-left transition hover:bg-hover",
                collapsed && "justify-center"
              )}
            >
              <span className="flex size-6 shrink-0 items-center justify-center rounded-[5px] text-[10px] font-bold text-white" style={{ background: ws?.color ?? "var(--faint)" }}>
                {ws ? initials(ws.name) : "–"}
              </span>
              {!collapsed && (
                <>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium leading-4">{ws?.name ?? "No workspace"}</span>
                    <span className="block text-2xs text-faint">{ws ? `${PLAN_LABEL[ws.plan]} plan · ${ROLE_LABEL[ws.role]}` : "Create one to start"}</span>
                  </span>
                  <ChevronsUpDown className="size-3.5 text-faint" />
                </>
              )}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="start" className="w-60">
            <DropdownMenuLabel>Workspaces</DropdownMenuLabel>
            {workspaces.map((w, i) => (
              <DropdownMenuItem
                key={w.id}
                onSelect={() => {
                  setWorkspaceId(w.id);
                  toast.success(`Switched to ${w.name}`);
                }}
              >
                <span className="flex size-5 items-center justify-center rounded-[4px] text-[9px] font-bold text-white" style={{ background: w.color }}>
                  {initials(w.name)}
                </span>
                <span className="flex-1 truncate">{w.name}</span>
                {ws?.id === w.id ? <Check className="!text-foreground" /> : i < 9 ? <DropdownMenuShortcut>⌘{i + 1}</DropdownMenuShortcut> : null}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => router.push("/settings?tab=workspace")}>
              <Settings /> Workspace settings
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setCreateOpen(true)}>
              <Plus /> Create workspace
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <CreateWorkspaceDialog open={createOpen} onOpenChange={setCreateOpen} />

        {/* User profile */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className={cn("flex w-full items-center gap-2 rounded-md p-1.5 text-left transition hover:bg-hover", collapsed && "justify-center")}>
              <Avatar name={user.name} src={user.avatarUrl} color={user.color} size={24} className="ring-0" />
              {!collapsed && (
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm leading-4">{user.name}</span>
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
              <User /> Profile
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => router.push("/settings?tab=billing")}>
              <CreditCard /> Billing
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => toast("Keyboard shortcuts", { description: "⌘K search · ⌘J AI assistant · [ toggle sidebar" })}>
              <Keyboard /> Shortcuts <DropdownMenuShortcut>?</DropdownMenuShortcut>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={() => router.push("/logout")}>
              <LogOut /> Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
