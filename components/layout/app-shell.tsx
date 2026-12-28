"use client";
import * as React from "react";
import { PlanBadge } from "@/components/shared/plan-badge";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import { PLAN_LABEL, useSession } from "@/lib/session";
import type { Plan } from "@/lib/api/types";
import { InboxProvider } from "@/lib/inbox";
import { t } from "@/lib/i18n";
import { RealtimeProvider } from "@/lib/realtime";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { isPlanAtLeast, requiredPlanForPath, titleFor } from "./nav";
import { SidebarContent } from "./sidebar";
import { Topbar, Notifications, ThemeSwitcher, AccountMenu } from "./topbar";
import { CommandPalette } from "./command-palette";
import { AIAssistant } from "./ai-assistant";
import { DocsDialog } from "./docs-dialog";
import { ShortcutsDialog } from "./shortcuts-dialog";
import { SuspendedWorkspace } from "./suspended-workspace";
import { AnnouncementsBar } from "./announcements-bar";
import { Logo } from "@/components/shared/logo";
import Link from "next/link";

// Full-bleed pages without the app chrome. Landing, auth pages + public pages (terms, privacy, status) need no session.
const AUTH_ROUTES = ["/impersonate", "/", "/docs", "/oauth/authorize", "/login", "/register", "/verify-email", "/forgot-password", "/reset-password", "/logout", "/invite", "/onboarding", "/terms", "/privacy", "/status", "/contact", "/share"];

export function AppShell({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { status, workspaces, workspace } = useSession();

  // Small laptops and tablets (< 1280 px) start with the icon rail so the page keeps its width; each size remembers its own choice.
  React.useEffect(() => {
    const narrow = window.matchMedia("(max-width: 1279px)");
    const apply = () => {
      let saved: string | null = null;
      try {
        saved = localStorage.getItem(narrow.matches ? "veriqa:sidebar-collapsed-narrow" : "veriqa:sidebar-collapsed");
      } catch {
        // ignore
      }
      setCollapsed(saved === null ? narrow.matches : saved === "1");
    };
    apply();
    narrow.addEventListener("change", apply);
    return () => narrow.removeEventListener("change", apply);
  }, []);

  const toggleCollapsed = React.useCallback(() => {
    setCollapsed((c) => {
      const next = !c;
      try {
        const narrow = window.matchMedia("(max-width: 1279px)").matches;
        localStorage.setItem(narrow ? "veriqa:sidebar-collapsed-narrow" : "veriqa:sidebar-collapsed", next ? "1" : "0");
      } catch {
        // ignore
      }
      return next;
    });
  }, []);
  const isAuthRoute = AUTH_ROUTES.some((r) => (r === "/" ? pathname === "/" : pathname === r || pathname.startsWith(r + "/")));
  const needsWorkspace = status === "authenticated" && workspaces.length === 0;

  // Every app screen needs a session: send signed-out visitors to /login and come back afterwards.
  // Signed in but in no workspace (sign-up not finished, or removed from all) → name one first.
  React.useEffect(() => {
    if (isAuthRoute) return;
    const next = typeof window === "undefined" ? pathname : window.location.pathname + window.location.search;
    if (status === "anonymous") router.replace(`/login?next=${encodeURIComponent(next)}`);
    else if (needsWorkspace) router.replace(next === "/dashboard" ? "/onboarding" : `/onboarding?next=${encodeURIComponent(next)}`);
  }, [isAuthRoute, status, needsWorkspace, pathname, router]);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, [contenteditable]")) return;
      if (e.key === "[") toggleCollapsed();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggleCollapsed]);

  React.useEffect(() => setMobileOpen(false), [pathname]);

  React.useEffect(() => {
    const onLimit = (ev: Event) => {
      const message = (ev as CustomEvent<string>).detail;
      toast.warning(t("Plan limit reached"), {
        description: message,
        action: {
          label: t("Upgrade plan"),
          onClick: () => router.push("/settings?tab=billing"),
        },
      });
    };
    window.addEventListener("veriqa:plan-limit", onLimit);
    return () => window.removeEventListener("veriqa:plan-limit", onLimit);
  }, [router]);

  // Auth screens render full-bleed, without sidebar / top bar.
  if (isAuthRoute) return <>{children}</>;

  if (status !== "authenticated" || needsWorkspace) {
    return (
      <div className="flex h-dvh items-center justify-center text-muted-foreground" aria-live="polite">
        <Loader2 className="mr-2 size-4 animate-spin" /> {t("Loading your workspace…")}
      </div>
    );
  }

  const isHubRoute = pathname === "/projects";

  if (isHubRoute) {
    return (
      <RealtimeProvider>
      <InboxProvider>
      <div className="flex h-dvh flex-col overflow-hidden bg-background">
        <header className="sticky top-0 z-20 flex h-[3.25rem] shrink-0 items-center justify-between gap-3 border-b border-border bg-surface px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3 sm:gap-6">
            <Link href="/projects" className="flex shrink-0 items-center">
              <Logo />
            </Link>
            <nav className="flex min-w-0 items-center gap-1 overflow-x-auto text-xs">
              <Link
                href="/projects"
                className="shrink-0 whitespace-nowrap rounded-md bg-foreground/[0.07] px-2.5 py-1.5 font-medium text-foreground"
              >
                {t("Projects")}
              </Link>
              <Link
                href="/settings?tab=workspace"
                className="shrink-0 whitespace-nowrap rounded-md px-2.5 py-1.5 font-medium text-muted-foreground transition-colors hover:bg-foreground/[0.04] hover:text-foreground"
              >
                {t("Settings")}
              </Link>
              <Link
                href="/docs"
                className="shrink-0 whitespace-nowrap rounded-md px-2.5 py-1.5 font-medium text-muted-foreground transition-colors hover:bg-foreground/[0.04] hover:text-foreground"
              >
                {t("Documentation")}
              </Link>
            </nav>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <Notifications />
            <ThemeSwitcher />
            <AccountMenu />
          </div>
        </header>
        <AnnouncementsBar />
        <main id="main" tabIndex={-1} className="min-h-0 flex-1 overflow-y-auto focus:outline-none">
          <PlanGate pathname={pathname} plan={workspace?.plan} suspended={!!workspace?.suspendedAt}>
            {children}
          </PlanGate>
        </main>
        <CommandPalette />
        <AIAssistant />
        <ShortcutsDialog />
      </div>
      </InboxProvider>
      </RealtimeProvider>
    );
  }

  return (
    <RealtimeProvider>
    <InboxProvider>
    <a
      href="#main"
      className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground focus:shadow-pop"
    >
      {t("Skip to main content")}
    </a>
    <div className="relative flex h-dvh overflow-clip bg-sidebar">
      <aside
        className={cn(
          "hidden shrink-0 border-r border-border bg-sidebar transition-[width] duration-200 ease-out lg:block",
          collapsed ? "w-14" : "w-[15rem]"
        )}
      >
        <SidebarContent collapsed={collapsed} onToggle={toggleCollapsed} />
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" hideClose className="w-[17rem] bg-sidebar">
          <SheetTitle className="sr-only">{t("Navigation")}</SheetTitle>
          <SidebarContent onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-background">
        <Topbar onMenu={() => setMobileOpen(true)} />
        <AnnouncementsBar />
        <main id="main" tabIndex={-1} className="relative min-h-0 flex-1 overflow-y-auto overflow-x-hidden focus:outline-none">
          <PlanGate pathname={pathname} plan={workspace?.plan} suspended={!!workspace?.suspendedAt}>
            {children}
          </PlanGate>
        </main>
      </div>

      <CommandPalette />
      <AIAssistant />
      <DocsDialog />
      <ShortcutsDialog />
    </div>
    </InboxProvider>
    </RealtimeProvider>
  );
}

export function PageContainer({ children, className, wide: _wide }: { children: React.ReactNode; className?: string; wide?: boolean }) {
  return <div className={cn("mx-auto w-full max-w-[130rem] px-4 pb-8 pt-4 sm:px-6 sm:pt-5 lg:px-8", className)}>{children}</div>;
}

/** A suspended workspace, or a page the workspace's plan does not include: say so instead of the page. */
function PlanGate({
  pathname,
  plan,
  suspended,
  children,
}: {
  pathname: string;
  plan: Plan | undefined;
  suspended: boolean;
  children: React.ReactNode;
}) {
  if (suspended) return <SuspendedWorkspace />;
  const neededPlan = requiredPlanForPath(pathname);
  if (!neededPlan || isPlanAtLeast(plan, neededPlan)) return <>{children}</>;
  const planLabel = t(PLAN_LABEL[neededPlan] ?? neededPlan);
  return (
    <div className="flex h-full items-center justify-center p-6">
      <div className="relative w-full max-w-md overflow-hidden rounded-xl border border-border bg-surface px-8 py-9 text-center">
        <div className="relative">
          <div className="mx-auto grid size-11 place-items-center rounded-xl border border-border bg-surface text-muted-foreground shadow-xs">
            <Lock className="size-5" strokeWidth={1.75} />
          </div>
          <PlanBadge plan={neededPlan} size="md" className="mt-5" />
          <h1 className="mt-2 text-lg font-semibold tracking-tight">
            {t("{feature} is part of the {plan} plan", { feature: t(titleFor(pathname)), plan: planLabel })}
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {t("Upgrade your workspace plan to unlock this feature.")}
          </p>
          <Button asChild className="mt-6">
            <Link href="/settings?tab=billing">{t("See plans")}</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
