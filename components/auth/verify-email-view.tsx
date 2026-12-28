"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { ArrowRight, CheckCircle2, Loader2, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { authApi } from "@/lib/api/auth.api";
import { errorMessage, isApiError } from "@/lib/api/client";
import { useSession } from "@/lib/session";
import { AuthHeader, AuthShell, SignupSteps } from "./auth-shell";
import { Field, OtpInput, TextInput, emailOk, useCooldown } from "./fields";
import { safeNext } from "./login-view";
import { t } from "@/lib/i18n";

export function VerifyEmailView() {
  const router = useRouter();
  const params = useSearchParams();
  const { refresh } = useSession();
  const next = safeNext(params.get("next"));
  const [email, setEmail] = React.useState(params.get("email") ?? "");
  const [emailDraft, setEmailDraft] = React.useState("");
  const [code, setCode] = React.useState("");
  const [error, setError] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [resending, setResending] = React.useState(false);
  const [done, setDone] = React.useState(false);
  const cooldown = useCooldown(30);

  // A code was just sent by register / login: the BE refuses another one for 30 s.
  React.useEffect(() => {
    if (params.get("sent")) cooldown.start();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const verify = React.useCallback(
    async (c: string) => {
      if (c.length < 6) {
        setError(t("Enter all 6 digits."));
        return;
      }
      setLoading(true);
      setError("");
      try {
        await authApi.verifyEmail(email, c);
        const me = await refresh(); // verify-email signs the user in (sets the session cookie)
        if (me && !me.workspaces.length) {
          // New sign-up: the workspace is named in the next step.
          toast.success(t("Email verified"));
          router.replace(next === "/dashboard" ? "/onboarding" : `/onboarding?${new URLSearchParams({ next })}`);
          return;
        }
        setDone(true);
      } catch (e) {
        setError(isApiError(e, "VALIDATION_FAILED") ? (e.fields.code ?? e.fields.email ?? e.message) : errorMessage(e));
        setCode("");
      } finally {
        setLoading(false);
      }
    },
    [email, refresh, router, next],
  );

  const resend = async () => {
    setResending(true);
    try {
      const r = await authApi.resendCode(email);
      cooldown.start(r.resendAfter);
      setCode("");
      setError("");
      toast.success(t("New code sent"), { description: t("Check {email} (and your spam folder).", { email }) });
    } catch (e) {
      if (isApiError(e, "RESEND_COOLDOWN")) cooldown.start(Number(e.details.retryAfter) || 30);
      toast.error(errorMessage(e));
    } finally {
      setResending(false);
    }
  };

  if (done) {
    return (
      <AuthShell>
        <div className="text-center">
          <div className="mx-auto mb-5 flex size-14 items-center justify-center rounded-full bg-pass/12 text-pass">
            <CheckCircle2 className="size-7" />
          </div>
          <h1 className="text-[1.625rem] font-semibold tracking-[-0.02em]">{t("Email verified")}</h1>
          <p className="mt-2 text-[0.9375rem] text-muted-foreground">{t("Your workspace is ready. Let's set up your first project.")}</p>
          <Button size="lg" className="mt-7 h-11 w-full text-[0.9375rem]" onClick={() => router.push(next)}>
            {t("Continue to Veriqa")} <ArrowRight />
          </Button>
        </div>
      </AuthShell>
    );
  }

  // Opened without ?email= (e.g. typed URL): ask which account to verify.
  if (!email) {
    return (
      <AuthShell>
        <AuthHeader icon={<MailCheck />} title={t("Verify your email")} description={t("Enter the email you signed up with and we'll send you a new 6-digit code.")} />
        <form
          noValidate
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!emailOk(emailDraft)) return setError(t("Enter a valid email address."));
            setError("");
            setEmail(emailDraft.trim().toLowerCase());
          }}
        >
          <Field id="email" label={t("Work email")} error={error}>
            <TextInput id="email" type="email" autoComplete="email" value={emailDraft} invalid={!!error} onChange={(e) => { setEmailDraft(e.target.value); setError(""); }} autoFocus />
          </Field>
          <Button type="submit" size="lg" className="h-11 w-full text-[0.9375rem]">{t("Continue")}</Button>
        </form>
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      <SignupSteps current={1} />
      <AuthHeader
        icon={<MailCheck />}
        title={t("Check your email")}
        description={<>{t("We sent a 6-digit code to")} <span className="font-medium text-foreground">{email}</span>. {t("It expires in 10 minutes.")}</>}
      />
      <form
        onSubmit={(e) => { e.preventDefault(); void verify(code); }}
        className="grid gap-4"
        noValidate
      >
        <OtpInput
          value={code}
          invalid={!!error}
          disabled={loading}
          onChange={(v) => {
            setCode(v);
            setError("");
            if (v.length === 6) void verify(v);
          }}
        />
        {error && <p role="alert" className="text-[0.8125rem] text-fail">{error}</p>}
        <Button type="submit" size="lg" className="h-11 w-full text-[0.9375rem]" disabled={loading}>
          {loading && <Loader2 className="animate-spin" />} {loading ? t("Verifying…") : t("Verify email")}
        </Button>
      </form>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="text-muted-foreground">
          {t("Didn't get it?")}{" "}
          {cooldown.left > 0 ? (
            <span className="tabular text-faint">{t("Resend in {n}s", { n: cooldown.left })}</span>
          ) : (
            <button className="font-medium text-primary hover:underline disabled:opacity-50" disabled={resending} onClick={resend}>
              {resending ? t("Sending…") : t("Resend code")}
            </button>
          )}
        </span>
        <Link href="/register" className="font-medium text-primary hover:underline">{t("Change email")}</Link>
      </div>
    </AuthShell>
  );
}
