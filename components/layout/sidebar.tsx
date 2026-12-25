"use client";
import Link from "next/link";
import { PlanBadge } from "@/components/shared/plan-badge";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronsUpDown,
  LayoutGrid,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/shared/logo";
import { Tooltip } from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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

/** A project's picture, or its key on its colour. */
function ProjectMark({ project, className }: { project: ApiProject | null; className?: string }) {
  if (project?.avatarUrl)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={projectAvatarSrc(project.avatarUrl)!} alt="" className={cn("shrink-0 rounded-md object-cover", className)} />;
  return (
    <span
      aria-hidden
      className={cn("flex shrink-0 items-center justify-center rounded-md font-mono text-[10px] font-bold text-white", className)}
      style={{ background: project?.color ?? "#6366f1" }}
    >
      {(project?.key ?? "PR").slice(0, 3)}
    </span>
  );
}

function NavLink({ item, collapsed, plan, onNavigate }: { item: NavItem; collapsed: boolean; plan?: Plan; onNavigate?: () => void }) {
  const pathname = usePathname();
  const active = pathname === item.href || pathname.startsWith(item.href + "/");
  const Icon = item.icon;
  const { inbox } = useInbox();
  const count = item.counter ? (inbox?.badges[item.counter.of] ?? 0) : 0;
  const badge = count > 0 ? { text: count > 99 ? "99+" : String(count), hint: t(item.counter!.hint, { n: count }) } : null;
  const locked = !isPlanAtLeast(plan, item.minPlan);

  if (locked) {
    const requiredLabel = t(PLAN_LABEL[item.minPlan!] ?? item.minPlan!);
    const lockedRow = (
      <div
        aria-disabled="true"
        className={cn(
          "group relative flex h-[30px] cursor-not-allowed select-none items-center gap-2.5 rounded-lg px-2.5 text-sm font-medium text-faint",
          collapsed && "justify-center px-0",
        )}
      >
        <Icon className="size-[18px] shrink-0 text-faint" strokeWidth={1.75} />
        {!collapsed && <span className="min-w-0 flex-1 truncate opacity-70">{t(item.label)}</span>}
        {!collapsed && <PlanBadge plan={item.minPlan!} />}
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
        "group relative flex h-[30px] items-center gap-2.5 rounded-lg px-2.5 text-sm transition-colors duration-150",
        active
          ? "bg-surface font-semibold text-foreground shadow-[0_1px_2px_rgb(24_24_27/0.06),0_0_0_1px_var(--border)] dark:bg-elevated"
          : "font-medium text-muted-foreground hover:bg-foreground/[0.045] hover:text-foreground",
        collapsed && "justify-center px-0"
      )}
    >
      <Icon className={cn("size-[18px] shrink-0", active ? "text-primary dark:text-ring" : "text-faint group-hover:text-muted-foreground")} strokeWidth={1.75} />
      {!collapsed && <span className="truncate">{t(item.label)}</span>}
      {!collapsed && badge && (
        // one look for every section, so a number always reads as "this many are waiting"
        <span
          title={badge.hint}
          className="ml-auto inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-fail/10 px-1.5 text-2xs font-semibold tabular text-fail"
        >
          <span aria-hidden>{badge.text}</span>
          <span className="sr-only">{badge.hint}</span>
        </span>
      )}
      {collapsed && badge && (
        <span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-fail" />
      )}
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
  const router = useRouter();
  const pathname = usePathname();
  const { workspace: ws } = useAuthed();
  const { projects, project: activeProject, select: selectProject } = useTestProject();
  const [closedGroups, toggleGroup] = useClosedNavGroups();

  // stay on the same section of the other project (settings and docs do not belong to a project)
  const openProject = (id: string) => {
    selectProject(id);
    onNavigate?.();
    const section = navGroups.flatMap((g) => g.items).find((i) => pathname === i.href || pathname.startsWith(i.href + "/"));
    if (section) router.push(`${section.href}?project=${id}`);
  };

  const bottomLink = (href: string, label: string, Icon: typeof Settings, onClick?: () => void) => {
    const active = pathname.startsWith(href);
    const cls = cn(
      "flex h-[30px] w-full items-center gap-2.5 rounded-lg px-2.5 text-sm font-medium transition-colors",
      active
        ? "bg-surface text-foreground shadow-[0_1px_2px_rgb(24_24_27/0.06),0_0_0_1px_var(--border)] dark:bg-elevated"
        : "text-muted-foreground hover:bg-foreground/[0.045] hover:text-foreground",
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
      <div className={cn("flex h-14 shrink-0 items-center justify-between px-5", collapsed && "h-auto flex-col justify-center gap-2 px-2.5 pb-2 pt-3.5")}>
        <Link href="/dashboard" onClick={onNavigate} className={cn(collapsed && "flex justify-center")}>
          <Logo collapsed={collapsed} />
        </Link>
        {onToggle && !collapsed && (
          <Tooltip content={t("Collapse sidebar")} shortcut="[">
            <button onClick={onToggle} aria-label={t("Collapse sidebar")} className="rounded-lg p-1.5 text-faint transition hover:bg-foreground/[0.045] hover:text-foreground">
              <PanelLeftClose className="size-4" />
            </button>
          </Tooltip>
        )}
        {onToggle && collapsed && (
          <Tooltip content={t("Expand sidebar")} shortcut="[" side="right">
            <button
              onClick={onToggle}
              aria-label={t("Expand sidebar")}
              className="flex h-9 w-full items-center justify-center rounded-lg text-faint transition hover:bg-foreground/[0.045] hover:text-foreground"
            >
              <PanelLeftOpen className="size-4" />
            </button>
          </Tooltip>
        )}
      </div>

      <div className={cn("px-3 pb-3", collapsed && "px-2.5")}>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={t("Switch project")}
              title={activeProject ? `${activeProject.key} · ${activeProject.name}` : t("No projects")}
              className={cn(
                "group/project flex w-full items-center gap-2.5 rounded-lg border border-border bg-surface px-2.5 py-2 text-left shadow-[0_1px_2px_rgb(24_24_27/0.04)] transition-colors hover:border-border-strong data-[state=open]:border-border-strong dark:bg-elevated/60",
                collapsed && "justify-center border-transparent bg-transparent px-0 shadow-none dark:bg-transparent",
              )}
            >
              <ProjectMark project={activeProject} className="size-7" />
              {!collapsed && (
                <>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold leading-[18px]">
                      {activeProject ? activeProject.name : t("No projects")}
                    </span>
                    {ws && <span className="block truncate text-2xs leading-4 text-faint">{ws.name}</span>}
                  </span>
                  <ChevronsUpDown className="size-3.5 shrink-0 text-faint transition-colors group-hover/project:text-foreground" />
                </>
              )}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" side={collapsed ? "right" : "bottom"} className="max-h-[60vh] w-[232px] overflow-y-auto">
            <DropdownMenuLabel>{t("Projects")}</DropdownMenuLabel>
            {projects.slice(0, 12).map((p) => (
              <DropdownMenuItem key={p.id} onSelect={() => openProject(p.id)}>
                <ProjectMark project={p} className="size-5 text-[8px]" />
                <span className="min-w-0 flex-1 truncate">{p.name}</span>
                {p.id === activeProject?.id && <Check className="size-3.5 text-primary dark:text-ring" />}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => { onNavigate?.(); router.push("/projects"); }}>
              <LayoutGrid /> {t("All projects")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <nav className={cn("min-h-0 flex-1 space-y-3 overflow-y-auto px-3 pb-6 [mask-image:linear-gradient(to_bottom,black_calc(100%-20px),transparent)]", collapsed && "px-2.5 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden")}>
        {navGroups.map((g) => {
          // a closed group still shows the page you are on
          const closed = !collapsed && closedGroups.includes(g.label);
          const items = closed ? g.items.filter((i) => pathname === i.href || pathname.startsWith(i.href + "/")) : g.items;
          return (
            <div key={g.label}>
              {!collapsed ? (
                <button
                  type="button"
                  onClick={() => toggleGroup(g.label)}
                  aria-expanded={!closed}
                  className="group/label mb-0.5 flex w-full items-center gap-1 rounded-md px-3 py-0.5 text-left text-2xs font-semibold text-faint transition-colors hover:text-muted-foreground"
                >
                  {t(g.label)}
                  <ChevronDown className={cn("size-3 opacity-0 transition group-hover/label:opacity-100", closed && "-rotate-90 opacity-100")} />
                </button>
              ) : (
                <div className="mx-auto mb-2 h-px w-5 bg-border" />
              )}
              <div className="space-y-px">
                {items.map((item) => (
                  <NavLink key={item.href} item={item} collapsed={collapsed} plan={ws?.plan} onNavigate={onNavigate} />
                ))}
              </div>
            </div>
          );
        })}
      </nav>

      <div className={cn("space-y-0.5 border-t border-border px-3 py-2", collapsed && "px-2.5")}>
        {bottomLink("/settings", "Settings", Settings)}
        {bottomLink("/docs", "Documentation", BookOpen)}
      </div>

    </div>
  );
}
