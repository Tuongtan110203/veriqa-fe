"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bot, Building2, ChevronRight, CreditCard, FolderKanban, HeartPulse, LayoutDashboard, Loader2, LogOut, ScrollText, ShieldCheck, Users } from "lucide-react";
import { Avatar } from "@/components/admin/ui";
import { LogoMark } from "@/components/shared/logo";
import { type AdminUser, adminApi } from "@/lib/api/admin.api";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const GROUPS = [
  { label: "Insights", items: [{ href: "/admin", label: "Overview", icon: LayoutDashboard }, { href: "/admin/ai", label: "AI usage", icon: Bot }, { href: "/admin/billing", label: "Payments", icon: CreditCard }] },
  { label: "Customers", items: [{ href: "/admin/users", label: "Users", icon: Users }, { href: "/admin/workspaces", label: "Workspaces", icon: Building2 }, { href: "/admin/projects", label: "Projects", icon: FolderKanban }] },
  { label: "Platform", items: [{ href: "/admin/activity", label: "Activity log", icon: ScrollText }, { href: "/admin/health", label: "System health", icon: HeartPulse }] },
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
        <aside className="relative flex w-[264px] shrink-0 flex-col overflow-hidden bg-[#141133] text-indigo-100/75">
          {/* glow */}
          <div aria-hidden className="pointer-events-none absolute -left-24 -top-24 size-72 rounded-full bg-violet-600/30 blur-3xl" />
          <div aria-hidden className="pointer-events-none absolute -bottom-32 -right-24 size-72 rounded-full bg-indigo-500/20 blur-3xl" />

          <div className="relative flex items-center gap-3 px-5 pb-4 pt-5">
            <LogoMark className="size-9 drop-shadow-[0_6px_18px_rgba(139,92,246,0.45)]" />
            <div className="leading-tight">
              <p className="text-[15px] font-semibold text-white">Veriqa</p>
              <p className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-violet-200">
                <ShieldCheck className="size-3" /> {t("Admin console")}
              </p>
            </div>
          </div>

          <nav className="relative flex-1 overflow-y-auto px-3 py-2" aria-label={t("Admin")}>
            {GROUPS.map((g) => (
              <div key={g.label} className="mb-4">
                <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-indigo-200/45">{t(g.label)}</p>
                <ul className="grid gap-0.5">
                  {g.items.map(({ href, label, icon: Icon }) => {
                    const active = current?.href === href;
                    return (
                      <li key={href}>
                        <Link
                          href={href}
                          aria-current={active ? "page" : undefined}
                          className={cn(
                            "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all",
                            active ? "bg-gradient-to-r from-white/[0.14] to-white/[0.04] font-semibold text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.06)]" : "hover:bg-white/[0.06] hover:text-white",
                          )}
                        >
                          {active && <span className="absolute -left-3 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-gradient-to-b from-violet-300 to-indigo-400" />}
                          <span className={cn("grid size-7 place-items-center rounded-lg transition-colors", active ? "bg-gradient-to-br from-indigo-500 to-violet-500 text-white shadow-[0_4px_14px_rgb(139_92_246/0.45)]" : "bg-white/[0.06] text-indigo-200/80 group-hover:text-white")}>
                            <Icon className="size-4" />
                          </span>
                          {t(label)}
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
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-[radial-gradient(60%_100%_at_30%_0%,rgb(99_102_241/0.10),transparent),radial-gradient(40%_80%_at_90%_0%,rgb(168_85_247/0.08),transparent)]" />
          <header className="relative z-10 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-border/60 bg-background/70 px-6 backdrop-blur-xl lg:px-10">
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
            <div className="flex items-center gap-3">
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
