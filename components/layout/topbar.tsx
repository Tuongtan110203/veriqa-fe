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
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar } from "@/components/shared/primitives";
import { notifications as seed } from "@/lib/mock-data";
import { useAuthed } from "@/lib/session";
import { titleFor, allNav } from "./nav";
import { useUI } from "./ui-store";

function Breadcrumbs() {
  const pathname = usePathname();
  const parts = pathname.split("/").filter(Boolean);
  const section = titleFor(pathname);
  const base = allNav.find((n) => pathname.startsWith(n.href))?.href ?? (pathname.startsWith("/settings") ? "/settings" : "/dashboard");
  const { workspace } = useAuthed();
  return (
    <nav className="flex min-w-0 items-center gap-1 text-sm" aria-label="Breadcrumb">
      <Link href="/dashboard" className="hidden text-muted-foreground transition hover:text-foreground sm:inline">
        {workspace?.name ?? "Veriqa"}
      </Link>
      <ChevronRight className="hidden size-3.5 text-faint sm:inline" />
      <Link href={base} className={cn("truncate transition hover:text-foreground", parts.length > 1 ? "text-muted-foreground" : "font-medium text-foreground")}>
        {section}
      </Link>
      {parts.length > 1 && (
        <>
          <ChevronRight className="size-3.5 text-faint" />
          <span className="truncate font-mono text-xs font-medium">{decodeURIComponent(parts[parts.length - 1])}</span>
        </>
      )}
    </nav>
  );
}

function Notifications() {
  const router = useRouter();
  const [items, setItems] = React.useState(seed);
  const [tab, setTab] = React.useState<"all" | "unread">("all");
  const unread = items.filter((i) => i.unread).length;
  const list = tab === "all" ? items : items.filter((i) => i.unread);
  const icon = (k: string) =>
    ({
      fail: <XCircle className="size-4 text-fail" />,
      pass: <CheckCircle2 className="size-4 text-pass" />,
      ai: <Sparkles className="size-4 text-ai" />,
      mention: <AtSign className="size-4 text-run" />,
      info: <Info className="size-4 text-muted-foreground" />,
    })[k];
  return (
    <Popover>
      <Tooltip content="Notifications">
        <PopoverTrigger asChild>
          <Button variant="ghost" size="icon-sm" className="relative" aria-label="Notifications">
            <Bell className="size-4" />
            {unread > 0 && (
              <span className="absolute right-1 top-1 flex size-3.5 items-center justify-center rounded-full bg-fail font-mono text-[9px] font-semibold text-white ring-2 ring-background">
                {unread}
              </span>
            )}
          </Button>
        </PopoverTrigger>
      </Tooltip>
      <PopoverContent className="w-[380px] p-0">
        <div className="flex items-center justify-between border-b border-border px-3 py-2">
          <div className="flex items-center gap-1">
            {(["all", "unread"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={cn("rounded-sm px-2 py-1 text-xs font-medium capitalize transition", tab === t ? "bg-hover text-foreground" : "text-muted-foreground hover:text-foreground")}
              >
                {t} {t === "unread" && unread > 0 && <span className="ml-0.5 text-faint">{unread}</span>}
              </button>
            ))}
          </div>
          <button
            onClick={() => {
              setItems((xs) => xs.map((x) => ({ ...x, unread: false })));
              toast.success("All notifications marked as read");
            }}
            className="inline-flex items-center gap-1 text-xs text-muted-foreground transition hover:text-foreground disabled:opacity-40"
            disabled={!unread}
          >
            <CheckCheck className="size-3.5" /> Mark all read
          </button>
        </div>
        <div className="max-h-[380px] overflow-y-auto">
          {list.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <CheckCheck className="mx-auto mb-2 size-5 text-faint" />
              <div className="text-sm font-medium">You&apos;re all caught up</div>
              <div className="text-xs text-muted-foreground">New alerts about runs and AI analyses appear here.</div>
            </div>
          ) : (
            list.map((n) => (
              <button
                key={n.id}
                onClick={() => {
                  setItems((xs) => xs.map((x) => (x.id === n.id ? { ...x, unread: false } : x)));
                  router.push(n.href);
                }}
                className="flex w-full gap-3 border-b border-border px-3 py-3 text-left transition last:border-0 hover:bg-hover"
              >
                <span className="mt-0.5">{icon(n.kind)}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className={cn("truncate text-sm", n.unread ? "font-medium" : "text-muted-foreground")}>{n.title}</span>
                    {n.unread && <span className="size-1.5 shrink-0 rounded-full bg-ai" />}
                  </span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">{n.body}</span>
                  <span className="mt-1 block text-2xs text-faint">{n.time}</span>
                </span>
              </button>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function ThemeSwitcher() {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);
  const Icon = !mounted ? Moon : resolvedTheme === "dark" ? Moon : Sun;
  return (
    <DropdownMenu>
      <Tooltip content="Theme">
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label="Switch theme">
            <Icon className="size-4" />
          </Button>
        </DropdownMenuTrigger>
      </Tooltip>
      <DropdownMenuContent align="end" className="w-40">
        <DropdownMenuRadioGroup value={theme} onValueChange={setTheme}>
          <DropdownMenuRadioItem value="dark">
            <Moon className="size-3.5 text-muted-foreground" /> Dark
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="light">
            <Sun className="size-3.5 text-muted-foreground" /> Light
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="system">
            <Monitor className="size-3.5 text-muted-foreground" /> System
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function Topbar({ onMenu }: { onMenu: () => void }) {
  const { setCommandOpen, openAssistant } = useUI();
  const { user } = useAuthed();
  const router = useRouter();
  return (
    <header className="sticky top-0 z-30 flex h-12 shrink-0 items-center gap-2 border-b border-border bg-background/85 px-3 backdrop-blur-md sm:px-5">
      <Button variant="ghost" size="icon-sm" className="lg:hidden" onClick={onMenu} aria-label="Open navigation">
        <Menu className="size-4" />
      </Button>
      <div className="min-w-0 flex-1">
        <Breadcrumbs />
      </div>

      <button
        onClick={() => setCommandOpen(true)}
        className="hidden h-8 w-[280px] items-center gap-2 rounded-md border border-border bg-surface px-2.5 text-sm text-faint transition hover:border-border-strong hover:text-muted-foreground md:flex"
      >
        <Search className="size-3.5" />
        <span className="flex-1 text-left">Search tests, runs, projects…</span>
        <Kbd>⌘K</Kbd>
      </button>
      <Button variant="ghost" size="icon-sm" className="md:hidden" onClick={() => setCommandOpen(true)} aria-label="Search">
        <Search className="size-4" />
      </Button>

      <Tooltip content="AI Assistant" shortcut="⌘J">
        <Button variant="secondary" size="sm" className="gap-1.5 border-ai-border text-ai hover:bg-ai-soft" onClick={() => openAssistant()}>
          <Sparkles className="size-3.5" />
          <span className="hidden sm:inline">Ask AI</span>
        </Button>
      </Tooltip>

      <Notifications />
      <ThemeSwitcher />

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="ml-1 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label="Account menu">
            <Avatar name={user.name} src={user.avatarUrl} color={user.color} size={26} className="ring-0" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <div className="px-2 py-1.5">
            <div className="text-sm font-medium">{user.name}</div>
            <div className="text-xs text-muted-foreground">{user.email}</div>
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => router.push("/settings?tab=profile")}>
            <User /> Profile
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => router.push("/settings")}>
            <Settings /> Settings
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => router.push("/logout")}>
            <LogOut /> Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
