"use client";
import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSession } from "@/lib/session";
import { InboxProvider } from "@/lib/inbox";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { SidebarContent } from "./sidebar";
import { Topbar } from "./topbar";
import { CommandPalette } from "./command-palette";
import { AIAssistant } from "./ai-assistant";
import { DocsDialog } from "./docs-dialog";

// Full-bleed pages without the app chrome. Landing, auth pages + public pages (terms, privacy, status) need no session.
const AUTH_ROUTES = ["/", "/login", "/register", "/verify-email", "/forgot-password", "/reset-password", "/logout", "/invite", "/onboarding", "/terms", "/privacy", "/status", "/contact"];

export function AppShell({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { status, workspaces } = useSession();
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
      if (e.key === "[") setCollapsed((c) => !c);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  React.useEffect(() => setMobileOpen(false), [pathname]);

  // Auth screens render full-bleed, without sidebar / top bar.
  if (isAuthRoute) return <>{children}</>;

  if (status !== "authenticated" || needsWorkspace) {
    return (
      <div className="flex h-dvh items-center justify-center text-muted-foreground" aria-live="polite">
        <Loader2 className="mr-2 size-4 animate-spin" /> Loading your workspace…
      </div>
    );
  }

  return (
    <InboxProvider>
    <div className="relative flex h-dvh overflow-clip">
      <aside
        className={cn(
          "hidden shrink-0 border-r border-border bg-sidebar transition-[width] duration-200 ease-out lg:block",
          collapsed ? "w-[68px]" : "w-[256px]"
        )}
      >
        <SidebarContent collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" hideClose className="w-[272px] bg-sidebar">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SidebarContent onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onMenu={() => setMobileOpen(true)} />
        <main id="main" tabIndex={-1} className="relative min-h-0 flex-1 overflow-y-auto overflow-x-hidden focus:outline-none">
          {children}
        </main>
      </div>

      <CommandPalette />
      <AIAssistant />
      <DocsDialog />
    </div>
    </InboxProvider>
  );
}

export function PageContainer({ children, className, wide: _wide }: { children: React.ReactNode; className?: string; wide?: boolean }) {
  return <div className={cn("mx-auto w-full max-w-none px-4 py-6 sm:px-6 sm:py-8 lg:px-8 xl:px-10", className)}>{children}</div>;
}
