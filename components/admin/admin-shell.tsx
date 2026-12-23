"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Activity, Bot, Building2, CreditCard, FolderKanban, HeartPulse, LayoutDashboard, Loader2, LogOut, ScrollText, ShieldCheck, Users } from "lucide-react";
import { type AdminUser, adminApi } from "@/lib/api/admin.api";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/workspaces", label: "Workspaces", icon: Building2 },
  { href: "/admin/projects", label: "Projects", icon: FolderKanban },
  { href: "/admin/ai", label: "AI usage", icon: Bot },
  { href: "/admin/billing", label: "Payments", icon: CreditCard },
  { href: "/admin/activity", label: "Activity log", icon: ScrollText },
  { href: "/admin/health", label: "System health", icon: HeartPulse },
];

const AdminCtx = React.createContext<AdminUser | null>(null);
/** The signed-in admin (inside the admin shell). */
export const useAdmin = () => React.useContext(AdminCtx);

/**
 * The admin site's own frame: a dark console sidebar, unlike the product. Everyone not signed in as a
 * platform admin is sent to /admin/login.
 */
export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [admin, setAdmin] = React.useState<AdminUser | null>(null);
  const [checked, setChecked] = React.useState(false);
  const isLogin = pathname === "/admin/login";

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

  React.useEffect(() => {
    document.title = "Veriqa Admin";
  }, [pathname]);

  if (isLogin) return <>{children}</>;
  if (!checked || !admin)
    return (
      <div className="grid h-dvh place-items-center bg-[#0b0f17]">
        <Loader2 className="size-5 animate-spin text-slate-400" />
      </div>
    );

  const logout = async () => {
    await adminApi.logout().catch(() => undefined);
    router.replace("/admin/login");
  };

  return (
    <AdminCtx.Provider value={admin}>
      <div className="flex h-dvh overflow-hidden bg-background">
        <aside className="flex w-60 shrink-0 flex-col bg-[#0b0f17] text-slate-300">
          <div className="flex items-center gap-2 px-4 py-4">
            <span className="grid size-8 place-items-center rounded-lg bg-emerald-500/15 text-emerald-400">
              <ShieldCheck className="size-4.5" />
            </span>
            <div className="leading-tight">
              <p className="text-sm font-semibold text-white">Veriqa</p>
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-emerald-400">{t("Admin console")}</p>
            </div>
          </div>
          <nav className="grid gap-0.5 px-2 py-2" aria-label={t("Admin")}>
            {NAV.map(({ href, label, icon: Icon }) => {
              const active = href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(href + "/");
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn("flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors", active ? "bg-white/10 font-medium text-white" : "hover:bg-white/5 hover:text-white")}
                >
                  <Icon className="size-4 shrink-0" /> {t(label)}
                </Link>
              );
            })}
          </nav>
          <div className="mt-auto border-t border-white/10 p-3">
            <p className="truncate text-xs text-slate-400">{t("Signed in as")}</p>
            <p className="truncate text-sm font-medium text-white">{admin.email}</p>
            <button onClick={() => void logout()} className="mt-2 inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-slate-300 hover:bg-white/10 hover:text-white">
              <LogOut className="size-3.5" /> {t("Sign out")}
            </button>
          </div>
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex h-10 shrink-0 items-center gap-2 border-b border-border bg-surface px-6 text-xs text-muted-foreground">
            <Activity className="size-3.5 text-emerald-500" /> {t("Changes here affect real customers. Every action is logged.")}
          </div>
          <main id="main" className="min-h-0 flex-1 overflow-y-auto">
            {children}
          </main>
        </div>
      </div>
    </AdminCtx.Provider>
  );
}
