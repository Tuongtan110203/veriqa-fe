"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { Eye, Loader2, LogOut } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { api, errorMessage } from "@/lib/api/client";
import { t } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { toast } from "sonner";

/** The admin site (/admin, on its own domain) has a shell of its own; everything else is the product. */
export function ShellSwitch({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return <>{children}</>;
  return (
    <>
      <AppShell>{children}</AppShell>
      <ImpersonationBanner />
    </>
  );
}

/** While an admin of Veriqa views the product as someone, say so on every screen, with a way out. */
function ImpersonationBanner() {
  const { impersonation, user } = useSession();
  const [ending, setEnding] = React.useState(false);
  if (!impersonation || !user) return null;
  const end = async () => {
    setEnding(true);
    try {
      await api<void>("/auth/impersonation/end", { method: "POST" });
      window.location.href = "/login";
    } catch (e) {
      toast.error(errorMessage(e));
      setEnding(false);
    }
  };
  return (
    <div role="status" className="fixed bottom-4 left-1/2 z-[90] flex -translate-x-1/2 items-center gap-3 rounded-full border border-amber-400/60 bg-amber-300 px-4 py-2 text-sm font-medium text-amber-950 shadow-pop">
      <Eye className="size-4 shrink-0" />
      <span>
        {t("Viewing as {user}", { user: user.email })} · <span className="font-normal">{t("admin {admin}", { admin: impersonation.admin.email })}</span>
      </span>
      <button onClick={() => void end()} disabled={ending} className="inline-flex items-center gap-1 rounded-full bg-amber-950 px-3 py-1 text-xs font-semibold text-amber-50 hover:bg-amber-900 disabled:opacity-60">
        {ending ? <Loader2 className="size-3.5 animate-spin" /> : <LogOut className="size-3.5" />} {t("Stop viewing")}
      </button>
    </div>
  );
}
