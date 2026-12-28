"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Clock, Loader2, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { type InvitationPreview, invitationsApi } from "@/lib/api/workspaces.api";
import { errorMessage, isApiError } from "@/lib/api/client";
import { ROLE_LABEL, useSession } from "@/lib/session";
import { AuthHeader, AuthShell } from "./auth-shell";
import { t } from "@/lib/i18n";

type State = { kind: "checking" } | { kind: "ok"; inv: InvitationPreview } | { kind: "invalid"; message: string };

/** /invite?token=… — the link from the invitation email. */
export function InviteView() {
  const router = useRouter();
  const token = useSearchParams().get("token") ?? "";
  const { status, user, refresh, setWorkspaceId, signOut } = useSession();
  const [state, setState] = React.useState<State>({ kind: "checking" });
  const [accepting, setAccepting] = React.useState(false);

  React.useEffect(() => {
    if (!token) {
      setState({ kind: "invalid", message: t("This invitation link is incomplete. Open it again from the email.") });
      return;
    }
    let live = true;
    invitationsApi
      .check(token)
      .then((inv) => live && setState({ kind: "ok", inv }))
      .catch((e) => live && setState({ kind: "invalid", message: isApiError(e, "VALIDATION_FAILED") ? t("This invitation link is invalid.") : errorMessage(e) }));
    return () => {
      live = false;
    };
  }, [token]);

  const here = `/invite?token=${encodeURIComponent(token)}`;
  /** Sign-up that joins this workspace directly (no workspace of their own, no code step). */
  const registerHref = `/register?invite=${encodeURIComponent(token)}`;

  if (state.kind === "checking" || status === "loading") {
    return (
      <AuthShell>
        <div className="flex items-center justify-center py-16 text-muted-foreground" aria-live="polite">
          <Loader2 className="mr-2 size-4 animate-spin" /> {t("Checking your invitation…")}
        </div>
      </AuthShell>
    );
  }

  if (state.kind === "invalid") {
    return (
      <AuthShell>
        <div className="text-center">
          <div className="mx-auto mb-5 flex size-14 items-center justify-center rounded-full bg-flaky/12 text-flaky"><Clock className="size-7" /></div>
          <h1 className="text-[1.625rem] font-semibold tracking-[-0.02em]">{t("Invitation unavailable")}</h1>
          <p className="mt-2 text-[0.9375rem] text-muted-foreground">{state.message}</p>
          <p className="mt-1 text-[0.8125rem] text-faint">{t("Ask a workspace admin to send you a new invitation.")}</p>
          <Button asChild size="lg" className="mt-7 h-11 w-full text-[0.9375rem]"><Link href="/dashboard">{t("Go to Veriqa")}</Link></Button>
        </div>
      </AuthShell>
    );
  }

  const { inv } = state;
  const sameEmail = user?.email.toLowerCase() === inv.email.toLowerCase();

  const accept = async () => {
    setAccepting(true);
    try {
      const r = await invitationsApi.accept(token);
      await refresh();
      setWorkspaceId(r.workspaceId);
      toast.success(t("You joined {name}", { name: r.workspaceName }), { description: t("Role: {role}", { role: t(ROLE_LABEL[r.role]!) }) });
      router.push("/dashboard");
    } catch (e) {
      if (isApiError(e, "ALREADY_MEMBER")) {
        toast(e.message);
        router.push("/dashboard");
      } else toast.error(errorMessage(e));
    } finally {
      setAccepting(false);
    }
  };

  return (
    <AuthShell>
      <AuthHeader
        icon={<UserPlus />}
        title={t("Join {name}", { name: inv.workspaceName })}
        description={
          <>
            {t("{name} invited", { name: inv.invitedBy ?? t("A teammate") })} <span className="font-medium text-foreground">{inv.email}</span> {t("to join as")}{" "}
            <span className="font-medium text-foreground">{t(ROLE_LABEL[inv.role]!)}</span>.
          </>
        }
      />
      {status === "authenticated" && sameEmail ? (
        <Button size="lg" className="h-11 w-full text-[0.9375rem]" disabled={accepting} onClick={accept}>
          {accepting && <Loader2 className="animate-spin" />} {accepting ? t("Joining…") : t("Accept invitation")}
        </Button>
      ) : status === "authenticated" ? (
        <div className="grid gap-3">
          <p role="alert" className="rounded-lg border border-flaky/30 bg-flaky/10 px-3.5 py-3 text-sm">
            {t("You're signed in as")} <span className="font-medium">{user?.email}</span>, {t("but this invitation is for")} <span className="font-medium">{inv.email}</span>.
          </p>
          <Button
            size="lg"
            className="h-11 w-full text-[0.9375rem]"
            onClick={async () => {
              await signOut().catch(() => undefined);
              router.push(`/login?email=${encodeURIComponent(inv.email)}&next=${encodeURIComponent(here)}`);
            }}
          >
            {t("Sign in as {email}", { email: inv.email })}
          </Button>
          <Button
            variant="secondary"
            size="lg"
            className="h-11 w-full"
            onClick={async () => {
              await signOut().catch(() => undefined);
              router.push(registerHref);
            }}
          >
            {t("Create a new account for {email}", { email: inv.email })}
          </Button>
        </div>
      ) : (
        <div className="grid gap-3">
          <Button asChild size="lg" className="h-11 w-full text-[0.9375rem]">
            <Link href={`/login?email=${encodeURIComponent(inv.email)}&next=${encodeURIComponent(here)}`}>{t("Sign in to accept")}</Link>
          </Button>
          <Button asChild variant="secondary" size="lg" className="h-11 w-full">
            <Link href={registerHref}>{t("New to Veriqa? Create an account")}</Link>
          </Button>
        </div>
      )}
    </AuthShell>
  );
}
