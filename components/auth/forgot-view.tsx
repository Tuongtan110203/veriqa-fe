"use client";
import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, KeyRound, Loader2, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { authApi } from "@/lib/api/auth.api";
import { errorMessage, isApiError } from "@/lib/api/client";
import { AuthHeader, AuthShell } from "./auth-shell";
import { Field, TextInput, emailOk, useCooldown } from "./fields";
import { TURNSTILE_ENABLED, TurnstileWidget } from "./turnstile-widget";
import { t } from "@/lib/i18n";

const mask = (e: string) => {
  const [u, d] = e.split("@");
  return `${u.slice(0, 2)}${"•".repeat(Math.max(1, u.length - 2))}@${d}`;
};

export function ForgotView() {
  const [email, setEmail] = React.useState(useSearchParams().get("email") ?? "");
  const [error, setError] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [sent, setSent] = React.useState(false);
  const [turnstileToken, setTurnstileToken] = React.useState<string | null>(null);
  const [turnstileReset, setTurnstileReset] = React.useState(0);
  const cooldown = useCooldown(30);

  const [resending, setResending] = React.useState(false);

  const send = async () => {
    const r = await authApi.forgotPassword(email.trim(), turnstileToken ?? undefined);
    cooldown.start(r.resendAfter);
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!emailOk(email)) {
      setError(t("Enter the email you use to sign in."));
      return;
    }
    setLoading(true);
    try {
      await send();
      setSent(true);
      if (TURNSTILE_ENABLED) setTurnstileReset((k) => k + 1);
    } catch (e) {
      if (TURNSTILE_ENABLED) setTurnstileReset((k) => k + 1);
      if (isApiError(e, "RESEND_COOLDOWN")) {
        cooldown.start(Number(e.details.retryAfter) || 30);
        setSent(true);
      } else if (isApiError(e, "CAPTCHA_REQUIRED") || isApiError(e, "CAPTCHA_FAILED")) {
        setError(e.message);
      } else setError(isApiError(e, "VALIDATION_FAILED") ? (e.fields.email ?? e.message) : errorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    setResending(true);
    try {
      await send();
      toast.success(t("Reset link sent again"));
    } catch (e) {
      if (isApiError(e, "RESEND_COOLDOWN")) cooldown.start(Number(e.details.retryAfter) || 30);
      toast.error(errorMessage(e));
    } finally {
      setResending(false);
      if (TURNSTILE_ENABLED) setTurnstileReset((k) => k + 1);
    }
  };

  return (
    <AuthShell>
      <Link href="/login" className="mb-8 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground">
        <ArrowLeft className="size-4" /> {t("Back to sign in")}
      </Link>
      {sent ? (
        <>
          <AuthHeader
            icon={<MailCheck />}
            title={t("Check your inbox")}
            description={<>{t("If an account exists for")} <span className="font-medium text-foreground">{mask(email)}</span>, {t("we've sent a link to reset your password. The link expires in 30 minutes.")}</>}
          />
          <div className="grid gap-3">
            <TurnstileWidget onToken={setTurnstileToken} resetKey={turnstileReset} />
            <Button
              variant="secondary"
              size="lg"
              className="h-11 w-full"
              disabled={cooldown.left > 0 || resending || (TURNSTILE_ENABLED && !turnstileToken)}
              onClick={resend}
            >
              {cooldown.left > 0 ? <span className="tabular">{t("Resend in {n}s", { n: cooldown.left })}</span> : resending ? t("Sending…") : t("Resend link")}
            </Button>
            <button className="mt-1 text-sm text-muted-foreground hover:text-foreground" onClick={() => setSent(false)}>{t("Use a different email")}</button>
          </div>
        </>
      ) : (
        <>
          <AuthHeader icon={<KeyRound />} title={t("Forgot your password?")} description={t("Enter your work email and we'll send you a link to reset it.")} />
          <form onSubmit={submit} noValidate className="grid gap-4">
            <Field id="email" label={t("Work email")} error={error}>
              <TextInput
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@company.com"
                value={email}
                invalid={!!error}
                onChange={(e) => { setEmail(e.target.value); setError(""); }}
                autoFocus
              />
            </Field>
            <TurnstileWidget onToken={setTurnstileToken} resetKey={turnstileReset} />
            <Button type="submit" size="lg" className="h-11 w-full text-[0.9375rem]" disabled={loading || (TURNSTILE_ENABLED && !turnstileToken)}>
              {loading && <Loader2 className="animate-spin" />} {loading ? t("Sending…") : t("Send reset link")}
            </Button>
          </form>
          <p className="mt-6 text-center text-sm text-muted-foreground">
            {t("Signed up with Google or Microsoft?")} <Link href="/login" className="font-medium text-primary hover:underline">{t("Use that button instead")}</Link>
          </p>
        </>
      )}
    </AuthShell>
  );
}
