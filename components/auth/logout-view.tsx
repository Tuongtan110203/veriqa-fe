"use client";
import * as React from "react";
import Link from "next/link";
import { Loader2, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSession } from "@/lib/session";
import { AuthShell } from "./auth-shell";
import { t } from "@/lib/i18n";

export function LogoutView() {
  const { user, signOut } = useSession();
  const [signingOut, setSigningOut] = React.useState(true);
  // Remember who was signed in, for the "Sign in again" link.
  const [email] = React.useState(user?.email ?? "");

  React.useEffect(() => {
    let live = true;
    signOut()
      .catch(() => {
        /* the cookie may already be gone; the user is signed out either way */
      })
      .finally(() => live && setSigningOut(false));
    return () => {
      live = false;
    };
  }, [signOut]);

  return (
    <AuthShell>
      <div className="text-center" aria-live="polite">
        <div className="mx-auto mb-5 flex size-14 items-center justify-center rounded-full bg-elevated text-muted-foreground">
          {signingOut ? <Loader2 className="size-7 animate-spin" /> : <LogOut className="size-7" />}
        </div>
        <h1 className="text-[1.625rem] font-semibold tracking-[-0.02em]">{signingOut ? t("Signing you out…") : t("You've been signed out")}</h1>
        <p className="mt-2 text-[0.9375rem] text-muted-foreground">
          {signingOut ? t("Ending your session securely.") : t("Thanks for using Veriqa. Your session on this device has ended.")}
        </p>
        {!signingOut && (
          <div className="mt-7 grid gap-3">
            <Button asChild size="lg" className="h-11 w-full text-[0.9375rem]">
              <Link href={email ? `/login?email=${encodeURIComponent(email)}` : "/login"}>{t("Sign in again")}</Link>
            </Button>
            <Button asChild variant="secondary" size="lg" className="h-11 w-full"><Link href="/login">{t("Use a different account")}</Link></Button>
          </div>
        )}
      </div>
    </AuthShell>
  );
}
