"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { authApi } from "@/lib/api/auth.api";
import { type InvitationPreview, invitationsApi } from "@/lib/api/workspaces.api";
import { errorMessage, isApiError } from "@/lib/api/client";
import { ROLE_LABEL, useSession } from "@/lib/session";
import { toast } from "sonner";
import { Clock, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/controls";
import { AuthHeader, AuthShell, SignupSteps } from "./auth-shell";
import { Divider, Field, PasswordInput, PasswordStrength, SsoButtons, TextInput, emailOk, passwordScore } from "./fields";
import { TURNSTILE_ENABLED, TurnstileWidget } from "./turnstile-widget";
import { t } from "@/lib/i18n";

type Errors = Partial<Record<"name" | "email" | "password" | "confirm" | "terms", string>>;

export function RegisterView() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next");
  // Opened from an invitation link (/register?invite=TOKEN): join that workspace, no workspace of their own.
  const inviteToken = params.get("invite");
  const { refresh, setWorkspaceId } = useSession();
  const [invite, setInvite] = React.useState<{ state: "checking" } | { state: "ok"; inv: InvitationPreview } | { state: "invalid"; message: string } | null>(
    inviteToken ? { state: "checking" } : null,
  );
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState(params.get("email") ?? "");

  React.useEffect(() => {
    if (!inviteToken) return;
    let live = true;
    invitationsApi
      .check(inviteToken)
      .then((inv) => {
        if (!live) return;
        setInvite({ state: "ok", inv });
        setEmail(inv.email);
      })
      .catch((e) => live && setInvite({ state: "invalid", message: isApiError(e, "VALIDATION_FAILED") ? t("This invitation link is invalid.") : errorMessage(e) }));
    return () => {
      live = false;
    };
  }, [inviteToken]);
  const invited = invite?.state === "ok" ? invite.inv : null;
  const [password, setPassword] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [terms, setTerms] = React.useState(false);
  const [errors, setErrors] = React.useState<Errors>({});
  const [loading, setLoading] = React.useState(false);
  const [turnstileToken, setTurnstileToken] = React.useState<string | null>(null);
  const [turnstileReset, setTurnstileReset] = React.useState(0);

  const clear = (k: keyof Errors) => errors[k] && setErrors((x) => ({ ...x, [k]: undefined }));

  const focusFirst = (e: Errors) => {
    const k = Object.keys(e)[0];
    if (k) document.getElementById(k)?.focus();
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const e: Errors = {};
    if (name.trim().length < 2) e.name = t("Enter your full name.");
    if (!emailOk(email)) e.email = t("Enter a valid work email.");
    if (password.length < 8) e.password = t("Password must be at least 8 characters.");
    else if (passwordScore(password) < 3) e.password = t("Make the password stronger: meet at least 3 of the rules below.");
    if (!confirm) e.confirm = t("Re-enter your password.");
    else if (confirm !== password) e.confirm = t("Passwords don't match.");
    if (!terms) e.terms = t("Please accept the Terms and Privacy Policy to continue.");
    setErrors(e);
    if (Object.keys(e).length) {
      focusFirst(e);
      return;
    }
    setLoading(true);
    try {
      const res = await authApi.register(
        invited && inviteToken
          ? {
              name: name.trim(),
              email: invited.email,
              password,
              invitationToken: inviteToken,
              ...(turnstileToken ? { turnstileToken } : {}),
            }
          : {
              name: name.trim(),
              email: email.trim(),
              password,
              ...(turnstileToken ? { turnstileToken } : {}),
            }, // workspace is named after verification (/onboarding)
      );
      if (!res.verificationRequired) {
        // Invited sign-up: already verified, signed in and a member of the inviting workspace.
        await refresh();
        setWorkspaceId(res.workspaceId);
        toast.success(t("Welcome to {name}", { name: invited?.workspaceName ?? "Veriqa" }), { description: invited ? t("You joined as {role}.", { role: t(ROLE_LABEL[invited.role]!) }) : undefined });
        router.push("/projects");
        return;
      }
      toast.success(t("Account created"), { description: t("We sent a 6-digit code to {email}.", { email: res.email }) });
      const q = new URLSearchParams({ email: res.email, sent: "1" });
      if (next) q.set("next", next);
      router.push(`/verify-email?${q}`);
    } catch (err) {
      if (TURNSTILE_ENABLED) setTurnstileReset((k) => k + 1);
      let fe: Errors = {};
      if (isApiError(err, "EMAIL_TAKEN")) fe = { email: err.message };
      else if (isApiError(err, "VALIDATION_FAILED")) fe = err.fields;
      else if (isApiError(err, "CAPTCHA_REQUIRED") || isApiError(err, "CAPTCHA_FAILED")) {
        toast.error(err.message);
        return;
      }
      else if (isApiError(err, "INVITATION_INVALID") || isApiError(err, "INVITATION_EMAIL_MISMATCH")) {
        setInvite({ state: "invalid", message: err.message });
        return;
      }
      if (Object.keys(fe).length) {
        setErrors(fe);
        focusFirst(fe);
      } else toast.error(t("Couldn't create your account"), { description: errorMessage(err) });
    } finally {
      setLoading(false);
    }
  };

  const loginHref = `/login?${new URLSearchParams({ ...(email ? { email } : {}), ...(next ? { next } : inviteToken ? { next: `/invite?token=${inviteToken}` } : {}) })}`;

  if (invite?.state === "checking") {
    return (
      <AuthShell>
        <div className="flex items-center justify-center py-16 text-muted-foreground" aria-live="polite">
          <Loader2 className="mr-2 size-4 animate-spin" /> {t("Checking your invitation…")}
        </div>
      </AuthShell>
    );
  }
  if (invite?.state === "invalid") {
    return (
      <AuthShell>
        <div className="text-center">
          <div className="mx-auto mb-5 flex size-14 items-center justify-center rounded-full bg-flaky/12 text-flaky"><Clock className="size-7" /></div>
          <h1 className="text-[1.625rem] font-semibold tracking-[-0.02em]">{t("Invitation unavailable")}</h1>
          <p className="mt-2 text-[0.9375rem] text-muted-foreground">{invite.message}</p>
          <p className="mt-1 text-[0.8125rem] text-faint">{t("Ask a workspace admin to send you a new invitation, or create your own workspace.")}</p>
          <Button asChild size="lg" className="mt-7 h-11 w-full text-[0.9375rem]"><Link href="/register">{t("Create your own account")}</Link></Button>
          <Link href="/login" className="mt-4 inline-block text-sm text-muted-foreground hover:text-foreground">{t("Back to sign in")}</Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell wide>
      {invited ? (
        <>
          <AuthHeader
            title={t("Join {name}", { name: invited.workspaceName })}
            description={<>{t("{name} invited you as", { name: invited.invitedBy ?? t("A teammate") })} <span className="font-medium text-foreground">{t(ROLE_LABEL[invited.role]!)}</span>. {t("Create your account to join. Already have one?")} <Link href={loginHref} className="font-medium text-primary hover:underline">{t("Sign in")}</Link></>}
          />
          <SsoButtons verb="Sign up" invite={inviteToken ?? undefined} />
          <Divider>{t("or with email")}</Divider>
        </>
      ) : (
        <>
          <SignupSteps current={0} />
          <AuthHeader
            title={t("Create your account")}
            description={<>{t("Free for up to 3 members. You'll name your workspace after verifying your email. Already have an account?")} <Link href={loginHref} className="font-medium text-primary hover:underline">{t("Sign in")}</Link></>}
          />
          <SsoButtons verb="Sign up" next={next ?? undefined} />
          <Divider>{t("or with email")}</Divider>
        </>
      )}

      <form onSubmit={submit} noValidate className="grid gap-4">
        <Field id="name" label={t("Full name")} error={errors.name}>
          <TextInput id="name" autoComplete="name" placeholder="Nguyễn Minh Anh" value={name} invalid={!!errors.name} onChange={(e) => { setName(e.target.value); clear("name"); }} autoFocus />
        </Field>
        <Field
          id="email"
          label={t("Work email")}
          error={errors.email}
          hint={errors.email ? undefined : invited ? t("The invitation was sent to this address.") : t("Use your company email to invite teammates automatically.")}
        >
          <TextInput
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            value={email}
            readOnly={!!invited}
            disabled={!!invited}
            invalid={!!errors.email}
            onChange={(e) => { setEmail(e.target.value); clear("email"); }}
            onBlur={() => email && !emailOk(email) && setErrors((x) => ({ ...x, email: t("Enter a valid work email.") }))}
          />
        </Field>
        {errors.email?.includes("already exists") && (
          <Link href={loginHref} className="-mt-2 text-[0.8125rem] font-medium text-primary hover:underline">{t("Go to sign in")} →</Link>
        )}
        <Field id="password" label={t("Password")} error={errors.password}>
          <PasswordInput id="password" autoComplete="new-password" value={password} invalid={!!errors.password} onChange={(e) => { setPassword(e.target.value); clear("password"); }} />
        </Field>
        <PasswordStrength value={password} />
        <Field id="confirm" label={t("Confirm password")} error={errors.confirm}>
          <PasswordInput
            id="confirm"
            autoComplete="new-password"
            value={confirm}
            invalid={!!errors.confirm}
            onChange={(e) => { setConfirm(e.target.value); clear("confirm"); }}
            onBlur={() => confirm && confirm !== password && setErrors((x) => ({ ...x, confirm: t("Passwords don't match.") }))}
          />
        </Field>
        <div className="grid gap-1.5">
          <label className="flex cursor-pointer items-start gap-2.5 text-sm text-muted-foreground">
            <Checkbox id="terms" aria-label={t("I agree to the Terms and Privacy Policy")} className="mt-0.5" checked={terms} aria-invalid={!!errors.terms || undefined} aria-describedby={errors.terms ? "terms-err" : undefined} onCheckedChange={(v) => { setTerms(!!v); clear("terms"); }} />
            <span>
              {t("I agree to the")}{" "}
              {/* New tab keeps the half-filled form. */}
              <Link href="/terms" target="_blank" rel="noopener" className="font-medium text-primary hover:underline">{t("Terms")}</Link> {t("and")}{" "}
              <Link href="/privacy" target="_blank" rel="noopener" className="font-medium text-primary hover:underline">{t("Privacy Policy")}</Link>.
            </span>
          </label>
          {errors.terms && <p id="terms-err" role="alert" className="pl-6 text-[0.8125rem] text-fail">{errors.terms}</p>}
        </div>
        <TurnstileWidget onToken={setTurnstileToken} resetKey={turnstileReset} />
        <Button type="submit" size="lg" className="mt-1 h-11 w-full text-[0.9375rem]" disabled={loading || (TURNSTILE_ENABLED && !turnstileToken)}>
          {loading && <Loader2 className="animate-spin" />} {loading ? (invited ? t("Joining…") : t("Creating account…")) : invited ? t("Create account & join {name}", { name: invited.workspaceName }) : t("Create account")}
        </Button>
      </form>
    </AuthShell>
  );
}
