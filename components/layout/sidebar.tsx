"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronsUpDown,
  LayoutGrid,
  Lock,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/shared/logo";
import { Tooltip } from "@/components/ui/tooltip";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Loader2 } from "lucide-react";
import { workspacesApi } from "@/lib/api/workspaces.api";
import { errorMessage, isApiError } from "@/lib/api/client";
import { PLAN_LABEL, useAuthed } from "@/lib/session";
import { isPlanAtLeast, navGroups, type NavItem } from "./nav";
import type { Plan } from "@/lib/api/types";
import * as React from "react";
import { type ApiProject, projectAvatarSrc } from "@/lib/api/projects.api";
import { useTestProject } from "@/lib/test-cases/use-test-project";
import { useInbox } from "@/lib/inbox";
import { t } from "@/lib/i18n";

export function CreateWorkspaceDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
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
      <DialogContent className="max-w-[27.5rem]">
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

/** A project's picture, or its key on its colour. */
export function ProjectMark({ project, className }: { project: ApiProject | null; className?: string }) {
  if (project?.avatarUrl)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={projectAvatarSrc(project.avatarUrl)!} alt="" className={cn("shrink-0 rounded-md object-cover", className)} />;
  return (
    <span
      aria-hidden
      className={cn("flex shrink-0 items-center justify-center rounded-md text-[0.625rem] font-semibold text-white", className)}
      style={{ background: project?.color ?? "var(--primary)" }}
    >
      {(project?.key ?? "PR").slice(0, 3)}
    </span>
  );
}

/** One row of the sidebar: the pages above and Settings / Documentation below look the same. */
const rowClass = (active: boolean, collapsed: boolean) =>
  cn(
    "group relative flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-xs font-medium transition-colors",
    active ? "bg-foreground/[0.07] text-foreground" : "text-muted-foreground hover:bg-foreground/[0.04] hover:text-foreground",
    collapsed && "justify-center px-0",
  );
const iconClass = (active: boolean) => cn("size-4 shrink-0 transition-colors", active ? "text-primary dark:text-ring" : "text-faint group-hover:text-muted-foreground");

function NavLink({ item, collapsed, plan, onNavigate }: { item: NavItem; collapsed: boolean; plan?: Plan; onNavigate?: () => void }) {
  const pathname = usePathname();
  const active = pathname === item.href || pathname.startsWith(item.href + "/");
  const Icon = item.icon;
  const { inbox } = useInbox();
  const count = item.counter ? (inbox?.badges[item.counter.of] ?? 0) : 0;
  const badge = count > 0 ? { text: count > 99 ? "99+" : String(count), hint: t(item.counter!.hint, { n: count }) } : null;
  const locked = !isPlanAtLeast(plan, item.minPlan);

  if (locked) {
    const needs = t("Requires {plan} plan", { plan: t(PLAN_LABEL[item.minPlan!] ?? item.minPlan!) });
    return (
      <Tooltip content={collapsed ? `${t(item.label)} · ${needs}` : needs} side="right">
        <div
          aria-disabled="true"
          className={cn("flex h-8 cursor-not-allowed select-none items-center gap-2.5 rounded-md px-2 text-xs font-medium text-faint", collapsed && "justify-center px-0")}
        >
          <Icon className="size-4 shrink-0 opacity-70" />
          {!collapsed && <span className="min-w-0 flex-1 truncate opacity-80">{t(item.label)}</span>}
          {!collapsed && <Lock className="size-3.5 shrink-0" aria-label={needs} />}
        </div>
      </Tooltip>
    );
  }
  const link = (
    <Link href={item.href} onClick={onNavigate} aria-current={active ? "page" : undefined} className={rowClass(active, collapsed)}>
      <Icon className={iconClass(active)} />
      {!collapsed && <span className="min-w-0 flex-1 truncate">{t(item.label)}</span>}
      {!collapsed && badge && (
        // one look for every section, so a number always reads as "this many are waiting"
        <span title={badge.hint} className="tabular inline-flex h-[1.125rem] min-w-[1.125rem] shrink-0 items-center justify-center rounded-tag bg-fail/10 px-1 text-[0.6875rem] font-semibold leading-none text-fail">
          <span aria-hidden>{badge.text}</span>
          <span className="sr-only">{badge.hint}</span>
        </span>
      )}
      {collapsed && badge && <span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-fail ring-2 ring-sidebar" />}
    </Link>
  );
  return collapsed ? (
    <Tooltip content={badge ? `${t(item.label)} · ${badge.hint}` : t(item.label)} side="right">
      {link}
    </Tooltip>
  ) : (
    link
  );
}

/** The project you work in, and a searchable list to change it. */
function ProjectSwitcher({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = React.useState(false);
  const { workspace } = useAuthed();
  const { projects, project: active, select } = useTestProject();

  // stay on the same section of the other project (settings and docs do not belong to a project)
  const openProject = (id: string) => {
    setOpen(false);
    select(id);
    onNavigate?.();
    const section = navGroups.flatMap((g) => g.items).find((i) => pathname === i.href || pathname.startsWith(i.href + "/"));
    if (section) router.push(`${section.href}?project=${id}`);
  };
  const go = (href: string) => {
    setOpen(false);
    onNavigate?.();
    router.push(href);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={t("Switch project")}
          title={active ? `${active.key} · ${active.name}` : t("No projects")}
          className={cn(
            "group/project flex w-full items-center gap-2.5 rounded-lg border border-border bg-surface px-2 py-1.5 text-left shadow-xs transition-colors hover:border-border-strong data-[state=open]:border-border-strong",
            collapsed && "justify-center border-transparent bg-transparent px-0 shadow-none hover:border-transparent hover:bg-foreground/[0.04]",
          )}
        >
          <ProjectMark project={active} className="size-7" />
          {!collapsed && (
            <>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-semibold leading-[1.125rem]">{active ? active.name : t("No projects")}</span>
                {workspace && <span className="block truncate text-[0.6875rem] leading-[0.875rem] text-faint">{workspace.name}</span>}
              </span>
              <ChevronsUpDown className="size-3.5 shrink-0 text-faint transition-colors group-hover/project:text-foreground" />
            </>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" side={collapsed ? "right" : "bottom"} className="w-[16.5rem] overflow-hidden p-0">
        <Command loop>
          {projects.length > 5 && <CommandInput placeholder={t("Find a project…")} className="h-10 text-xs" />}
          <CommandList className="max-h-[20rem]">
            <CommandEmpty className="py-6 text-center text-xs text-muted-foreground">{t("No project with this name.")}</CommandEmpty>
            <CommandGroup heading={workspace?.name ?? t("Projects")}>
              {projects.map((p) => (
                <CommandItem key={p.id} value={`${p.name} ${p.key} ${p.id}`} onSelect={() => openProject(p.id)}>
                  <ProjectMark project={p} className="size-5 rounded-sm text-[0.5rem]" />
                  <span className="min-w-0 flex-1 truncate font-medium">{p.name}</span>
                  {p.id === active?.id ? <Check className="!size-3.5 !text-primary dark:!text-ring" /> : <span className="text-2xs text-faint">{p.key}</span>}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
          <div className="border-t border-border p-1">
            <button type="button" onClick={() => go("/projects")} className="flex h-8 w-full items-center gap-2.5 rounded-md px-2.5 text-xs text-muted-foreground transition-colors hover:bg-hover hover:text-foreground">
              <LayoutGrid className="size-4" /> {t("All projects")}
            </button>
          </div>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

const CLOSED_GROUPS_KEY = "veriqa:nav-closed-groups";

/** Sidebar groups the person folded (remembered on this device). */
function useClosedNavGroups(): [string[], (label: string) => void] {
  const [closed, setClosed] = React.useState<string[]>([]);
  React.useEffect(() => {
    try {
      setClosed(JSON.parse(localStorage.getItem(CLOSED_GROUPS_KEY) ?? "[]") as string[]);
    } catch {
      setClosed([]);
    }
  }, []);
  const toggle = (label: string) =>
    setClosed((prev) => {
      const next = prev.includes(label) ? prev.filter((l) => l !== label) : [...prev, label];
      localStorage.setItem(CLOSED_GROUPS_KEY, JSON.stringify(next));
      return next;
    });
  return [closed, toggle];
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
  const pathname = usePathname();
  const { workspace: ws } = useAuthed();
  const [closedGroups, toggleGroup] = useClosedNavGroups();

  const bottomLink = (href: string, label: string, Icon: typeof Settings) => {
    const active = pathname.startsWith(href);
    const el = (
      <Link href={href} className={rowClass(active, collapsed)} onClick={onNavigate} aria-current={active ? "page" : undefined}>
        <Icon className={iconClass(active)} />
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
      <div className={cn("flex h-[3.25rem] shrink-0 items-center justify-between pl-4 pr-3", collapsed && "h-auto flex-col justify-center gap-1.5 px-2 pb-1.5 pt-3")}>
        <Link href="/dashboard" onClick={onNavigate} className={cn("rounded-md", collapsed && "flex justify-center")}>
          <Logo collapsed={collapsed} />
        </Link>
        {onToggle && (
          <Tooltip content={collapsed ? t("Expand sidebar") : t("Collapse sidebar")} shortcut="[" side={collapsed ? "right" : "bottom"}>
            <button
              onClick={onToggle}
              aria-label={collapsed ? t("Expand sidebar") : t("Collapse sidebar")}
              className={cn("grid size-7 place-items-center rounded-md text-faint transition-colors hover:bg-foreground/[0.05] hover:text-foreground", collapsed && "h-8 w-full")}
            >
              {collapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
            </button>
          </Tooltip>
        )}
      </div>

      <div className={cn("px-3 pb-3", collapsed && "px-2")}>
        <ProjectSwitcher collapsed={collapsed} onNavigate={onNavigate} />
      </div>

      <nav
        aria-label={t("Navigation")}
        className={cn(
          "min-h-0 flex-1 space-y-3.5 overflow-y-auto px-3 pb-5 [mask-image:linear-gradient(to_bottom,black_calc(100%-20px),transparent)]",
          collapsed && "space-y-2 px-2 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden",
        )}
      >
        {navGroups.map((g, gi) => {
          // a closed group still shows the page you are on
          const closed = !collapsed && closedGroups.includes(g.label);
          const items = closed ? g.items.filter((i) => pathname === i.href || pathname.startsWith(i.href + "/")) : g.items;
          return (
            <div key={g.label}>
              {collapsed ? (
                gi > 0 && <div className="mx-auto mb-2 h-px w-6 bg-border" />
              ) : g.items.length > 1 ? (
                <button
                  type="button"
                  onClick={() => toggleGroup(g.label)}
                  aria-expanded={!closed}
                  className="group/label mb-0.5 flex h-6 w-full items-center gap-1 rounded-md px-2 text-left text-2xs font-medium text-faint transition-colors hover:text-foreground"
                >
                  {t(g.label)}
                  <ChevronDown className={cn("size-3 opacity-0 transition group-hover/label:opacity-100 group-focus-visible/label:opacity-100", closed && "-rotate-90 opacity-100")} />
                </button>
              ) : null}
              <div className="space-y-px">
                {items.map((item) => (
                  <NavLink key={item.href} item={item} collapsed={collapsed} plan={ws?.plan} onNavigate={onNavigate} />
                ))}
              </div>
            </div>
          );
        })}
      </nav>

      <div className={cn("space-y-px border-t border-border px-3 py-2.5", collapsed && "px-2")}>
        {bottomLink("/settings", "Settings", Settings)}
        {bottomLink("/docs", "Documentation", BookOpen)}
      </div>
    </div>
  );
}
