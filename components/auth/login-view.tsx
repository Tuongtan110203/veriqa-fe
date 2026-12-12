"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { AlertCircle, KeyRound, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/controls";
import { authApi } from "@/lib/api/auth.api";
import { errorMessage, isApiError } from "@/lib/api/client";
import { useSession } from "@/lib/session";
import { AuthHeader, AuthShell } from "./auth-shell";
import { Divider, Field, PasswordInput, SsoButtons, TextInput, emailOk } from "./fields";
import { t } from "@/lib/i18n";

/** Only same-app paths, never an absolute URL (open-redirect guard). */
export const safeNext = (v: string | null) => (v && v.startsWith("/") && !v.startsWith("//") ? v : "/dashboard");

export function LoginView() {
  const router = useRouter();
  const params = useSearchParams();
  const { refresh } = useSession();
  const next = safeNext(params.get("next"));
  const [email, setEmail] = React.useState(params.get("email") ?? "");
  const [password, setPassword] = React.useState("");
  const [remember, setRemember] = React.useState(true);
  const [errors, setErrors] = React.useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [sso, setSso] = React.useState(false);

  const validate = () => {
    const e: typeof errors = {};
    if (!email.trim()) e.email = t("Enter your work email.");
    else if (!emailOk(email)) e.email = t("That doesn't look like a valid email.");
    if (!password) e.password = t("Enter your password.");
    setErrors(e);
    return !Object.keys(e).length;
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setFormError("");
    if (!validate()) return;
    setLoading(true);
    try {
      const { user } = await authApi.login(email.trim(), password, remember);
      await refresh();
      toast.success(t("Welcome back, {name}", { name: user.name.split(" ")[0]! }), { description: remember ? t("You'll stay signed in on this device for 30 days.") : undefined });
      router.push(next);
    } catch (e) {
      if (isApiError(e, "EMAIL_NOT_VERIFIED")) {
        // The BE has just emailed a fresh code.
        toast(e.message);
        const q = new URLSearchParams({ email: email.trim().toLowerCase(), sent: "1" });
        if (next !== "/dashboard") q.set("next", next);
        router.push(`/verify-email?${q}`);
        return;
      }
      if (isApiError(e, "VALIDATION_FAILED")) setErrors(e.fields);
      else setFormError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  // Came from an invitation (/invite?token=…): sign-up should join that workspace, not create a new one.
  const inviteToken = next.startsWith("/invite?") ? new URLSearchParams(next.slice("/invite?".length)).get("token") : null;
  const registerHref = inviteToken
    ? `/register?invite=${encodeURIComponent(inviteToken)}`
    : next !== "/dashboard"
      ? `/register?next=${encodeURIComponent(next)}`
      : "/register";

  return (
    <AuthShell>
      <AuthHeader
        title={t("Sign in to Veriqa")}
        description={
          inviteToken ? (
            <>{t("Sign in to accept your invitation. New to Veriqa?")} <Link href={registerHref} className="font-medium text-primary hover:underline">{t("Create an account")}</Link></>
          ) : (
            <>{t("New here?")} <Link href={registerHref} className="font-medium text-primary hover:underline">{t("Create a free workspace")}</Link></>
          )
        }
      />

      <SsoButtons />
      <Divider>{t("or with email")}</Divider>

      {formError && (
        <div role="alert" className="mb-4 flex items-start gap-2.5 rounded-lg border border-fail/30 bg-fail/10 px-3.5 py-3 text-sm text-fail">
          <AlertCircle className="mt-0.5 size-4 shrink-0" /> {formError}
        </div>
      )}

      <form onSubmit={submit} noValidate className="grid gap-4">
        <Field id="email" label={t("Work email")} error={errors.email}>
          <TextInput
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            value={email}
            invalid={!!errors.email}
            onChange={(e) => { setEmail(e.target.value); if (errors.email) setErrors((x) => ({ ...x, email: undefined })); }}
            onBlur={() => email && !emailOk(email) && setErrors((x) => ({ ...x, email: t("That doesn't look like a valid email.") }))}
            autoFocus
          />
        </Field>
        <Field id="password" label={t("Password")} error={errors.password} right={<Link href={`/forgot-password${email ? `?email=${encodeURIComponent(email)}` : ""}`} className="text-[13px] font-medium text-primary hover:underline">{t("Forgot password?")}</Link>}>
          <PasswordInput
            id="password"
            autoComplete="current-password"
            value={password}
            invalid={!!errors.password}
            onChange={(e) => { setPassword(e.target.value); if (errors.password) setErrors((x) => ({ ...x, password: undefined })); }}
          />
        </Field>
        <label className="flex w-fit cursor-pointer items-center gap-2.5 text-sm text-muted-foreground">
          <Checkbox checked={remember} onCheckedChange={(v) => setRemember(!!v)} /> {t("Keep me signed in for 30 days")}
        </label>
        <Button type="submit" size="lg" className="mt-1 h-11 w-full text-[15px]" disabled={loading}>
          {loading && <Loader2 className="animate-spin" />} {loading ? t("Signing in…") : t("Sign in")}
        </Button>
      </form>

      <div className="mt-4">
        {sso ? (
          <form
            onSubmit={(e) => { e.preventDefault(); toast(t("Redirecting to your identity provider…"), { description: t("SAML/OIDC SSO is available on the Business plan.") }); }}
            className="flex gap-2"
          >
            <TextInput id="sso-domain" placeholder="company.com" aria-label={t("Company domain")} autoFocus />
            <Button type="submit" variant="secondary" className="h-11">{t("Continue")}</Button>
          </form>
        ) : (
          <Button variant="ghost" className="h-10 w-full" onClick={() => setSso(true)}><KeyRound /> {t("Sign in with SSO")}</Button>
        )}
      </div>

      <p className="mt-6 border-t border-border pt-5 text-center text-sm text-muted-foreground">
        {t("Don't have an account?")}{" "}
        <Link href={registerHref} className="font-medium text-primary hover:underline">
          {inviteToken ? t("Create one to join") : t("Sign up")}
        </Link>
      </p>
    </AuthShell>
  );
}
