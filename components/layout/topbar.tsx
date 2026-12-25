"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import * as React from "react";
import { toast } from "sonner";
import {
  Bell,
  CheckCheck,
  ChevronRight,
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

function Breadcrumbs() {
  const pathname = usePathname();
  const parts = pathname.split("/").filter(Boolean);
  const section = titleFor(pathname);
  const base = allNav.find((n) => pathname.startsWith(n.href))?.href ?? (pathname.startsWith("/settings") ? "/settings" : "/dashboard");
  const { workspace } = useAuthed();
  return (
    <nav className="flex min-w-0 items-center gap-1 text-sm" aria-label={t("Breadcrumb")}>
      <Link href="/dashboard" className="hidden max-w-44 truncate text-muted-foreground transition hover:text-foreground xl:block">
        {workspace?.name ?? "Veriqa"}
      </Link>
      <ChevronRight className="hidden size-3.5 shrink-0 text-faint xl:block" />
      <Link href={base} className={cn("truncate transition hover:text-foreground", parts.length > 1 ? "text-muted-foreground max-sm:hidden" : "font-medium text-foreground")}>
        {t(section)}
      </Link>
      {parts.length > 1 && (() => {
        const last = decodeURIComponent(parts[parts.length - 1]);
        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(last);
        const label = isUuid
          ? pathname.startsWith("/executions")
            ? t("Run detail")
            : pathname.startsWith("/bugs")
              ? t("Bug detail")
              : t("Detail")
          : last === "checkout"
            ? t("Payment")
            : last;
        return (
          <>
            <ChevronRight className="size-3.5 shrink-0 text-faint max-sm:hidden" />
            <span className={cn("truncate text-xs font-medium", !isUuid && last !== "checkout" && "font-mono")}>{label}</span>
          </>
        );
      })()}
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
              <span className="absolute right-2 top-2 size-2 rounded-full bg-fail ring-2 ring-surface" aria-hidden />
            )}
          </Button>
        </PopoverTrigger>
      </Tooltip>
      <PopoverContent className="w-[380px] overflow-hidden p-0">
        <div className="flex items-center justify-between border-b border-border px-3 py-2">
          <div className="flex items-center gap-1">
            {(["all", "unread"] as const).map((k) => (
              <button
                key={k}
                onClick={() => setTab(k)}
                className={cn("rounded-sm px-2 py-1 text-xs font-medium transition", tab === k ? "bg-hover text-foreground" : "text-muted-foreground hover:text-foreground")}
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
        <div className="max-h-[380px] overflow-y-auto">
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
                className="flex w-full gap-3 border-b border-border px-3 py-3 text-left transition last:border-0 hover:bg-hover"
              >
                <span className="mt-0.5">{icon(n.kind)}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className={cn("truncate text-sm", n.readAt ? "text-muted-foreground" : "font-medium")}>{t(n.title)}</span>
                    {!n.readAt && <span className="size-1.5 shrink-0 rounded-full bg-ai" />}
                  </span>
                  <span className="mt-0.5 line-clamp-2 block text-xs text-muted-foreground">{n.body}</span>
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
          <Avatar name={user.name} src={user.avatarUrl} color={user.color} size={32} className="ring-0" />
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
  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b border-border bg-background/80 px-3 backdrop-blur-md sm:px-6">
      <Button variant="ghost" size="icon-sm" className="lg:hidden" onClick={onMenu} aria-label={t("Open navigation")}>
        <Menu className="size-4" />
      </Button>
      <div className="min-w-0 flex-1">
        <Breadcrumbs />
      </div>

      <button
        onClick={() => setCommandOpen(true)}
        className="hidden h-9 w-[320px] items-center gap-2.5 rounded-lg border border-border bg-surface px-3 text-sm text-faint shadow-xs transition hover:border-border-strong hover:text-muted-foreground md:flex lg:w-[380px]"
      >
        <Search className="size-4 shrink-0" />
        <span className="flex-1 truncate whitespace-nowrap text-left">{t("Search tests, runs, projects…")}</span>
        <Kbd className="shrink-0">⌘K</Kbd>
      </button>
      <Button variant="ghost" size="icon-sm" className="md:hidden" onClick={() => setCommandOpen(true)} aria-label={t("Search")}>
        <Search className="size-4" />
      </Button>

      <Tooltip content={t("AI Assistant")} shortcut="⌘J">
        <Button variant="ghost" size="sm" className="gap-1.5 bg-ai-soft text-ai hover:bg-ai-soft hover:text-ai hover:brightness-95" onClick={() => openAssistant()}>
          <Sparkles className="size-3.5" />
          <span className="hidden sm:inline">{t("Ask AI")}</span>
        </Button>
      </Tooltip>

      <Notifications />
      <ThemeSwitcher />
      <AccountMenu />
    </header>
  );
}
