"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { CheckCircle2, Clock, Loader2, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { authApi } from "@/lib/api/auth.api";
import { errorMessage, isApiError } from "@/lib/api/client";
import { AuthHeader, AuthShell } from "./auth-shell";
import { Field, PasswordInput, PasswordStrength, passwordScore } from "./fields";
import { t } from "@/lib/i18n";

type LinkState = { kind: "checking" } | { kind: "valid"; email: string } | { kind: "invalid" } | { kind: "error"; message: string };

export function ResetView() {
  const router = useRouter();
  const token = useSearchParams().get("token");
  const [link, setLink] = React.useState<LinkState>({ kind: "checking" });
  const [password, setPassword] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [errors, setErrors] = React.useState<{ password?: string; confirm?: string }>({});
  const [loading, setLoading] = React.useState(false);
  const [done, setDone] = React.useState(false);

  React.useEffect(() => {
    if (!token) {
      setLink({ kind: "invalid" });
      return;
    }
    let live = true;
    authApi
      .checkResetToken(token)
      .then((r) => live && setLink({ kind: "valid", email: r.email }))
      .catch((e) => {
        if (!live) return;
        // RESET_TOKEN_INVALID, or a malformed token (VALIDATION_FAILED): both mean "this link doesn't work".
        if (isApiError(e, "RESET_TOKEN_INVALID") || isApiError(e, "VALIDATION_FAILED")) setLink({ kind: "invalid" });
        else setLink({ kind: "error", message: errorMessage(e) });
      });
    return () => {
      live = false;
    };
  }, [token]);

  if (link.kind === "checking") {
    return (
      <AuthShell>
        <div className="flex items-center justify-center py-16 text-muted-foreground" aria-live="polite">
          <Loader2 className="mr-2 size-4 animate-spin" /> {t("Checking your reset link…")}
        </div>
      </AuthShell>
    );
  }

  if (link.kind === "invalid" || link.kind === "error") {
    return (
      <AuthShell>
        <div className="text-center">
          <div className="mx-auto mb-5 flex size-14 items-center justify-center rounded-full bg-flaky/12 text-flaky"><Clock className="size-7" /></div>
          <h1 className="text-[1.625rem] font-semibold tracking-[-0.02em]">{link.kind === "invalid" ? t("This link has expired") : t("Couldn't check this link")}</h1>
          <p className="mt-2 text-[0.9375rem] text-muted-foreground">
            {link.kind === "invalid" ? t("Reset links are valid for 30 minutes and can be used once. Request a new one to continue.") : link.message}
          </p>
          <Button asChild size="lg" className="mt-7 h-11 w-full text-[0.9375rem]"><Link href="/forgot-password">{t("Request a new link")}</Link></Button>
          <Link href="/login" className="mt-4 inline-block text-sm text-muted-foreground hover:text-foreground">{t("Back to sign in")}</Link>
        </div>
      </AuthShell>
    );
  }

  if (done) {
    return (
      <AuthShell>
        <div className="text-center">
          <div className="mx-auto mb-5 flex size-14 items-center justify-center rounded-full bg-pass/12 text-pass"><CheckCircle2 className="size-7" /></div>
          <h1 className="text-[1.625rem] font-semibold tracking-[-0.02em]">{t("Password updated")}</h1>
          <p className="mt-2 text-[0.9375rem] text-muted-foreground">{t("For your security, you've been signed out of all devices.")}</p>
          <Button size="lg" className="mt-7 h-11 w-full text-[0.9375rem]" onClick={() => router.push("/login")}>{t("Sign in with new password")}</Button>
        </div>
      </AuthShell>
    );
  }

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const e: typeof errors = {};
    if (password.length < 8) e.password = t("Password must be at least 8 characters.");
    else if (passwordScore(password) < 3) e.password = t("Make the password stronger: meet at least 3 of the rules below.");
    if (!confirm) e.confirm = t("Re-enter the new password.");
    else if (confirm !== password) e.confirm = t("Passwords don't match.");
    setErrors(e);
    if (Object.keys(e).length) {
      document.getElementById(Object.keys(e)[0])?.focus();
      return;
    }
    setLoading(true);
    try {
      await authApi.resetPassword(token!, password);
      setDone(true);
      toast.success(t("Password changed"));
    } catch (err) {
      if (isApiError(err, "RESET_TOKEN_INVALID")) setLink({ kind: "invalid" });
      else if (isApiError(err, "VALIDATION_FAILED")) setErrors({ password: err.fields.password ?? err.message });
      else toast.error(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell>
      <AuthHeader icon={<LockKeyhole />} title={t("Set a new password")} description={<>{t("For")} <span className="font-medium text-foreground">{link.email}</span>. {t("Don't reuse a password from another site.")}</>} />
      <form onSubmit={submit} noValidate className="grid gap-4">
        <Field id="password" label={t("New password")} error={errors.password}>
          <PasswordInput id="password" autoComplete="new-password" value={password} invalid={!!errors.password} onChange={(e) => { setPassword(e.target.value); setErrors((x) => ({ ...x, password: undefined })); }} autoFocus />
        </Field>
        <PasswordStrength value={password} />
        <Field id="confirm" label={t("Confirm new password")} error={errors.confirm} hint={confirm && confirm === password ? t("Passwords match.") : undefined}>
          <PasswordInput
            id="confirm"
            autoComplete="new-password"
            value={confirm}
            invalid={!!errors.confirm}
            onChange={(e) => { setConfirm(e.target.value); setErrors((x) => ({ ...x, confirm: undefined })); }}
            onBlur={() => confirm && confirm !== password && setErrors((x) => ({ ...x, confirm: t("Passwords don't match.") }))}
          />
        </Field>
        <Button type="submit" size="lg" className="mt-1 h-11 w-full text-[0.9375rem]" disabled={loading}>
          {loading && <Loader2 className="animate-spin" />} {loading ? t("Updating…") : t("Update password")}
        </Button>
      </form>
    </AuthShell>
  );
}
