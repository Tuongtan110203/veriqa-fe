"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTheme } from "next-themes";
import * as React from "react";
import { toast } from "sonner";
import {
  Bell,
  CheckCheck,
  CreditCard,
  Keyboard,
  Menu,
  Monitor,
  Moon,
  Search,
  Sparkles,
  Sun,
  XCircle,
  CheckCircle2,
  AtSign,
  Info,
  LogOut,
  User,
  Settings,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/input";
import { Tooltip } from "@/components/ui/tooltip";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar } from "@/components/shared/primitives";
import { errorMessage } from "@/lib/api/client";
import { useInbox } from "@/lib/inbox";
import { useAuthed } from "@/lib/session";
import { titleFor, allNav } from "./nav";
import { useUI } from "./ui-store";
import { RelativeTime } from "@/components/shared/relative-time";
import { t } from "@/lib/i18n";
import { useModKey } from "@/lib/platform";
import { useTestProject } from "@/lib/test-cases/use-test-project";
import { sectionOf } from "@/components/settings/sections";
import { ProjectMark } from "./sidebar";

/** The open Settings page; its id is only in the query string. */
function SettingsCrumb() {
  const params = useSearchParams();
  return <span className="truncate font-medium">{t(sectionOf(params.get("tab")).label)}</span>;
}

/** Where you are: project / section / the open item. Settings belong to the workspace, not to a project. */
function Breadcrumbs() {
  const pathname = usePathname();
  const { workspace } = useAuthed();
  const { project } = useTestProject();
  const parts = pathname.split("/").filter(Boolean);
  const inSettings = pathname.startsWith("/settings");
  const base = allNav.find((n) => pathname === n.href || pathname.startsWith(n.href + "/"))?.href ?? (inSettings ? "/settings" : "/dashboard");
  const last = parts.length > 1 ? decodeURIComponent(parts[parts.length - 1]) : null;
  const isUuid = !!last && /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(last);
  const detail = !last
    ? null
    : isUuid
      ? t(pathname.startsWith("/executions") ? "Run detail" : pathname.startsWith("/bugs") ? "Bug detail" : "Detail")
      : last === "checkout"
        ? t("Payment")
        : last;
  const slash = <span aria-hidden className="shrink-0 text-border-strong max-sm:hidden">/</span>;
  const root = inSettings || !project ? (workspace?.name ?? "Veriqa") : project.name;
  return (
    <nav className="flex min-w-0 items-center gap-2 text-xs" aria-label={t("Breadcrumb")}>
      <Link href="/dashboard" className="flex min-w-0 max-w-52 shrink items-center gap-2 text-muted-foreground transition-colors hover:text-foreground max-sm:hidden">
        {!inSettings && project && <ProjectMark project={project} className="size-[1.125rem] rounded-sm text-[0.4375rem]" />}
        <span className="truncate">{root}</span>
      </Link>
      {slash}
      <Link href={base} className={cn("truncate transition-colors hover:text-foreground", detail || pathname === "/settings" ? "text-muted-foreground max-sm:hidden" : "font-medium text-foreground")}>
        {t(titleFor(pathname))}
      </Link>
      {pathname === "/settings" && (
        <React.Suspense>
          {slash}
          <SettingsCrumb />
        </React.Suspense>
      )}
      {detail && (
        <>
          {slash}
          <span className={cn("truncate font-medium", !isUuid && last !== "checkout" && "font-mono")}>{detail}</span>
        </>
      )}
    </nav>
  );
}

export function Notifications() {
  const router = useRouter();
  const { inbox, markRead } = useInbox();
  const [open, setOpen] = React.useState(false);
  const [tab, setTab] = React.useState<"all" | "unread">("all");
  const items = inbox?.items ?? [];
  const unread = inbox?.unread ?? 0;
  const list = tab === "all" ? items : items.filter((i) => !i.readAt);
  const read = (ids?: string[]) => markRead(ids).catch((e) => toast.error(errorMessage(e)));
  const icon = (k: string) =>
    ({
      fail: <XCircle className="size-4 text-fail" />,
      pass: <CheckCircle2 className="size-4 text-pass" />,
      ai: <Sparkles className="size-4 text-ai" />,
      mention: <AtSign className="size-4 text-run" />,
      info: <Info className="size-4 text-muted-foreground" />,
    })[k];
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <Tooltip content={t("Notifications")}>
        <PopoverTrigger asChild>
          <Button variant="ghost" size="icon-sm" className="relative" aria-label={unread ? t("Notifications ({n} unread)", { n: unread }) : t("Notifications")}>
            <Bell className="size-4" />
            {unread > 0 && (
              <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-fail ring-2 ring-background" aria-hidden />
            )}
          </Button>
        </PopoverTrigger>
      </Tooltip>
      <PopoverContent className="w-[23.75rem] overflow-hidden p-0">
        <div className="flex h-11 items-center justify-between border-b border-border pl-3 pr-3.5">
          <div className="flex items-center gap-1">
            {(["all", "unread"] as const).map((k) => (
              <button
                key={k}
                onClick={() => setTab(k)}
                className={cn("h-7 rounded-md px-2 text-xs font-medium transition-colors", tab === k ? "bg-elevated text-foreground" : "text-muted-foreground hover:text-foreground")}
              >
                {k === "all" ? t("All") : t("Unread")} {k === "unread" && unread > 0 && <span className="ml-0.5 text-faint">{unread}</span>}
              </button>
            ))}
          </div>
          <button
            onClick={() => void read().then(() => toast.success(t("All notifications marked as read")))}
            className="inline-flex items-center gap-1 text-xs text-muted-foreground transition hover:text-foreground disabled:opacity-40"
            disabled={!unread}
          >
            <CheckCheck className="size-3.5" /> {t("Mark all read")}
          </button>
        </div>
        <div className="max-h-[23.75rem] overflow-y-auto">
          {list.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <CheckCheck className="mx-auto mb-2 size-5 text-faint" />
              <div className="text-sm font-medium">{t("You're all caught up")}</div>
              <div className="text-xs text-muted-foreground">{t("Updates on projects, test runs, bugs and reviews appear here.")}</div>
            </div>
          ) : (
            list.map((n) => (
              <button
                key={n.id}
                onClick={() => {
                  if (!n.readAt) void read([n.id]);
                  setOpen(false);
                  if (n.href) router.push(n.href);
                }}
                className="flex w-full gap-3 border-b border-border px-4 py-3 text-left transition-colors last:border-0 hover:bg-hover"
              >
                <span className="mt-0.5">{icon(n.kind)}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className={cn("truncate text-xs", n.readAt ? "text-muted-foreground" : "font-medium")}>{t(n.title)}</span>
                    {!n.readAt && <span className="size-1.5 shrink-0 rounded-full bg-ai" />}
                  </span>
                  <span className="mt-0.5 line-clamp-2 block text-2xs text-muted-foreground">{n.body}</span>
                  <RelativeTime value={n.createdAt} className="mt-1 block text-2xs text-faint" />
                </span>
              </button>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function ThemeSwitcher() {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);
  const Icon = !mounted ? Moon : resolvedTheme === "dark" ? Moon : Sun;
  return (
    <DropdownMenu>
      <Tooltip content={t("Theme")}>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label={t("Switch theme")}>
            <Icon className="size-4" />
          </Button>
        </DropdownMenuTrigger>
      </Tooltip>
      <DropdownMenuContent align="end" className="w-40">
        <DropdownMenuRadioGroup value={theme} onValueChange={setTheme}>
          <DropdownMenuRadioItem value="dark">
            <Moon className="size-3.5 text-muted-foreground" /> {t("Dark")}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="light">
            <Sun className="size-3.5 text-muted-foreground" /> {t("Light")}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="system">
            <Monitor className="size-3.5 text-muted-foreground" /> {t("System")}
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function AccountMenu() {
  const { user } = useAuthed();
  const router = useRouter();
  const { setShortcutsOpen } = useUI();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="ml-1 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label={t("Account menu")}>
          <Avatar name={user.name} src={user.avatarUrl} color={user.color} size={28} className="ring-0" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <div className="px-2 py-1.5">
          <div className="text-sm font-medium">{user.name}</div>
          <div className="text-xs text-muted-foreground">{user.email}</div>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => router.push("/settings?tab=profile")}>
          <User /> {t("Profile")}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => router.push("/settings")}>
          <Settings /> {t("Settings")}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => router.push("/settings?tab=billing")}>
          <CreditCard /> {t("Plan & billing")}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => setShortcutsOpen(true)}>
          <Keyboard /> {t("Shortcuts")} <DropdownMenuShortcut>?</DropdownMenuShortcut>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={() => router.push("/logout")}>
          <LogOut /> {t("Sign out")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function Topbar({ onMenu }: { onMenu: () => void }) {
  const { setCommandOpen, openAssistant } = useUI();
  const mod = useModKey();
  return (
    <header className="sticky top-0 z-30 flex h-[3.25rem] shrink-0 items-center gap-1.5 border-b border-border bg-background px-3 sm:px-6 lg:px-8">
      <Button variant="ghost" size="icon-sm" className="-ml-1 lg:hidden" onClick={onMenu} aria-label={t("Open navigation")}>
        <Menu className="size-4" />
      </Button>
      <div className="min-w-0 flex-1">
        <Breadcrumbs />
      </div>

      <button
        onClick={() => setCommandOpen(true)}
        className="mr-1 hidden h-8 w-72 items-center gap-2 rounded-lg border border-input bg-surface px-2.5 text-xs text-faint transition-colors hover:border-border-strong hover:text-muted-foreground lg:flex"
      >
        <Search className="size-3.5 shrink-0" />
        <span className="flex-1 truncate whitespace-nowrap text-left">{t("Search tests, runs, projects…")}</span>
        <Kbd className="shrink-0">{mod} K</Kbd>
      </button>
      <Button variant="ghost" size="icon-sm" className="lg:hidden" onClick={() => setCommandOpen(true)} aria-label={t("Search")}>
        <Search className="size-4" />
      </Button>

      <Tooltip content={t("AI Assistant")} shortcut={`${mod} J`}>
        <Button variant="secondary" size="sm" className="gap-1.5" onClick={() => openAssistant()}>
          <Sparkles className="size-3.5 text-primary dark:text-ring" />
          <span className="hidden sm:inline">{t("Ask AI")}</span>
        </Button>
      </Tooltip>

      <span aria-hidden className="mx-1 hidden h-4 w-px bg-border sm:block" />
      <Notifications />
      <ThemeSwitcher />
      <AccountMenu />
    </header>
  );
}
