"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BellRing, Bot, GraduationCap, Headset, Building2, ChevronRight, CreditCard, FolderKanban, HeartPulse, LayoutDashboard, Loader2, LogOut, Megaphone, ScrollText, ServerCrash, ShieldCheck, TicketPercent, Users } from "lucide-react";
import { QuickFind, SupportBell, useSupportWaiting } from "@/components/admin/topbar-tools";
import { Avatar } from "@/components/admin/ui";
import { LogoMark } from "@/components/shared/logo";
import { type AdminUser, adminApi } from "@/lib/api/admin.api";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const GROUPS = [
  { label: "Insights", items: [{ href: "/admin", label: "Overview", icon: LayoutDashboard }, { href: "/admin/ai", label: "AI usage", icon: Bot }] },
  { label: "Customers", items: [{ href: "/admin/users", label: "Users", icon: Users }, { href: "/admin/workspaces", label: "Workspaces", icon: Building2 }, { href: "/admin/projects", label: "Projects", icon: FolderKanban }] },
  { label: "Revenue", items: [{ href: "/admin/billing", label: "Payments", icon: CreditCard }, { href: "/admin/coupons", label: "Discount codes", icon: TicketPercent }] },
  { label: "Support", items: [{ href: "/admin/support", label: "Support inbox", icon: Headset }, { href: "/admin/knowledge", label: "Knowledge base", icon: GraduationCap }, { href: "/admin/announcements", label: "Announcements", icon: Megaphone }] },
  { label: "Platform", items: [{ href: "/admin/alerts", label: "Alerts & digest", icon: BellRing }, { href: "/admin/errors", label: "System errors", icon: ServerCrash }, { href: "/admin/activity", label: "Activity log", icon: ScrollText }, { href: "/admin/health", label: "System health", icon: HeartPulse }] },
];
const ALL = GROUPS.flatMap((g) => g.items);

const AdminCtx = React.createContext<AdminUser | null>(null);
/** The signed-in admin (inside the admin shell). */
export const useAdmin = () => React.useContext(AdminCtx);

/** The admin console's frame: a deep indigo sidebar in groups, a glass top bar, a soft glow behind the content. */
export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [admin, setAdmin] = React.useState<AdminUser | null>(null);
  const [checked, setChecked] = React.useState(false);
  const isLogin = pathname === "/admin/login";
  const waiting = useSupportWaiting(!!admin && !isLogin);

  React.useEffect(() => {
    if (isLogin) return;
    adminApi
      .me()
      .then((r) => setAdmin(r.user))
      .catch(() => router.replace(`/admin/login?next=${encodeURIComponent(pathname)}`))
      .finally(() => setChecked(true));
  }, [isLogin, pathname, router]);

  React.useEffect(() => {
    const out = () => router.replace("/admin/login");
    window.addEventListener("veriqa-admin:unauthorized", out);
    return () => window.removeEventListener("veriqa-admin:unauthorized", out);
  }, [router]);

  if (isLogin) return <>{children}</>;
  if (!checked || !admin)
    return (
      <div className="grid h-dvh place-items-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <LogoMark className="size-10 animate-pulse" />
          <Loader2 className="size-4 animate-spin text-primary" />
        </div>
      </div>
    );

  const current = ALL.find((i) => (i.href === "/admin" ? pathname === "/admin" : pathname === i.href || pathname.startsWith(i.href + "/")));
  const deeper = current && pathname !== current.href;
  const logout = async () => {
    await adminApi.logout().catch(() => undefined);
    router.replace("/admin/login");
  };

  return (
    <AdminCtx.Provider value={admin}>
      <div className="flex h-dvh overflow-hidden bg-background">
        <aside className="relative flex w-[264px] shrink-0 flex-col overflow-hidden bg-[#1b1a3a] text-indigo-100/75">

          <div className="relative flex items-center gap-3 px-5 pb-3 pt-4">
            <LogoMark className="size-9" />
            <div className="leading-tight">
              <p className="text-[15px] font-semibold text-white">Veriqa</p>
              <p className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-violet-200">
                <ShieldCheck className="size-3" /> {t("Admin console")}
              </p>
            </div>
          </div>

          <nav className="relative flex-1 overflow-y-auto px-3 py-2" aria-label={t("Admin")}>
            {GROUPS.map((g) => (
              <div key={g.label} className="mb-3">
                <p className="mb-1 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-indigo-200/45">{t(g.label)}</p>
                <ul className="grid gap-0.5">
                  {g.items.map(({ href, label, icon: Icon }) => {
                    const active = current?.href === href;
                    return (
                      <li key={href}>
                        <Link
                          href={href}
                          aria-current={active ? "page" : undefined}
                          className={cn(
                            "group relative flex items-center gap-2.5 rounded-lg px-2.5 py-[7px] text-[13.5px] transition-all",
                            active ? "bg-white/[0.10] font-semibold text-white" : "hover:bg-white/[0.06] hover:text-white",
                          )}
                        >
                          {active && <span className="absolute -left-3 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-indigo-300" />}
                          <span className={cn("grid size-6 place-items-center rounded-md transition-colors", active ? "bg-primary text-white" : "text-indigo-200/75 group-hover:text-white")}>
                            <Icon className="size-[15px]" />
                          </span>
                          <span className="flex-1">{t(label)}</span>
                          {href === "/admin/support" && waiting > 0 && <span className="rounded-full bg-rose-500 px-1.5 text-[10px] font-bold leading-[18px] text-white">{waiting}</span>}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>

          <div className="relative m-3 rounded-2xl border border-white/10 bg-white/[0.06] p-3 backdrop-blur">
            <div className="flex items-center gap-3">
              <Avatar name={admin.name || admin.email} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-white">{admin.name}</p>
                <p className="truncate text-xs text-indigo-200/60">{admin.email}</p>
              </div>
              <button onClick={() => void logout()} aria-label={t("Sign out")} title={t("Sign out")} className="grid size-8 place-items-center rounded-lg text-indigo-200/70 transition-colors hover:bg-white/10 hover:text-white">
                <LogOut className="size-4" />
              </button>
            </div>
          </div>
        </aside>

        <div className="relative flex min-w-0 flex-1 flex-col">
          <header className="relative z-10 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-border/60 bg-background/70 px-6 backdrop-blur-xl lg:px-8 2xl:px-12">
            <nav aria-label={t("Breadcrumb")} className="flex min-w-0 items-center gap-1.5 text-sm">
              <span className="text-muted-foreground">{t("Admin")}</span>
              <ChevronRight className="size-3.5 text-faint" />
              {deeper ? (
                <>
                  <Link href={current!.href} className="text-muted-foreground hover:text-foreground">
                    {t(current!.label)}
                  </Link>
                  <ChevronRight className="size-3.5 text-faint" />
                  <span className="font-semibold">{t("Details")}</span>
                </>
              ) : (
                <span className="font-semibold">{current ? t(current.label) : ""}</span>
              )}
            </nav>
            <div className="hidden flex-1 justify-center px-4 md:flex">
              <QuickFind />
            </div>
            <div className="flex items-center gap-3">
              <SupportBell waiting={waiting} />
              <span className="hidden items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-700 sm:inline-flex dark:text-emerald-300">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-60" />
                  <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
                </span>
                {t("Production · every action is logged")}
              </span>
            </div>
          </header>
          <main id="main" className="relative min-h-0 flex-1 overflow-y-auto">
            {children}
          </main>
        </div>
      </div>
    </AdminCtx.Provider>
  );
}
