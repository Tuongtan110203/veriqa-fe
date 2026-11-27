"use client";
import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, KeyRound, Loader2, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { authApi } from "@/lib/api/endpoints";
import { errorMessage, isApiError } from "@/lib/api/client";
import { AuthHeader, AuthShell } from "./auth-shell";
import { Field, TextInput, emailOk, useCooldown } from "./fields";

const mask = (e: string) => {
  const [u, d] = e.split("@");
  return `${u.slice(0, 2)}${"•".repeat(Math.max(1, u.length - 2))}@${d}`;
};

export function ForgotView() {
  const [email, setEmail] = React.useState(useSearchParams().get("email") ?? "");
  const [error, setError] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [sent, setSent] = React.useState(false);
  const cooldown = useCooldown(30);

  const [resending, setResending] = React.useState(false);

  const send = async () => {
    const r = await authApi.forgotPassword(email.trim());
    cooldown.start(r.resendAfter);
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!emailOk(email)) {
      setError("Enter the email you use to sign in.");
      return;
    }
    setLoading(true);
    try {
      await send();
      setSent(true);
    } catch (e) {
      if (isApiError(e, "RESEND_COOLDOWN")) {
        cooldown.start(Number(e.details.retryAfter) || 30);
        setSent(true);
      } else setError(isApiError(e, "VALIDATION_FAILED") ? (e.fields.email ?? e.message) : errorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    setResending(true);
    try {
      await send();
      toast.success("Reset link sent again");
    } catch (e) {
      if (isApiError(e, "RESEND_COOLDOWN")) cooldown.start(Number(e.details.retryAfter) || 30);
      toast.error(errorMessage(e));
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthShell>
      <Link href="/login" className="mb-8 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground">
        <ArrowLeft className="size-4" /> Back to sign in
      </Link>
      {sent ? (
        <>
          <AuthHeader
            icon={<MailCheck />}
            title="Check your inbox"
            description={<>If an account exists for <span className="font-medium text-foreground">{mask(email)}</span>, we&apos;ve sent a link to reset your password. The link expires in 30 minutes.</>}
          />
          <div className="grid gap-3">
            <Button
              variant="secondary"
              size="lg"
              className="h-11 w-full"
              disabled={cooldown.left > 0 || resending}
              onClick={resend}
            >
              {cooldown.left > 0 ? <span className="tabular">Resend in {cooldown.left}s</span> : resending ? "Sending…" : "Resend link"}
            </Button>
            <button className="mt-1 text-sm text-muted-foreground hover:text-foreground" onClick={() => setSent(false)}>Use a different email</button>
          </div>
        </>
      ) : (
        <>
          <AuthHeader icon={<KeyRound />} title="Forgot your password?" description="Enter your work email and we'll send you a link to reset it." />
          <form onSubmit={submit} noValidate className="grid gap-4">
            <Field id="email" label="Work email" error={error}>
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
            <Button type="submit" size="lg" className="h-11 w-full text-[15px]" disabled={loading}>
              {loading && <Loader2 className="animate-spin" />} {loading ? "Sending…" : "Send reset link"}
            </Button>
          </form>
          <p className="mt-6 text-center text-sm text-muted-foreground">
            Signed up with Google or Microsoft? <Link href="/login" className="font-medium text-primary hover:underline">Use that button instead</Link>
          </p>
        </>
      )}
    </AuthShell>
  );
}
