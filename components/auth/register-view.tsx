"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { authApi, invitationsApi, type InvitationPreview } from "@/lib/api/endpoints";
import { errorMessage, isApiError } from "@/lib/api/client";
import { ROLE_LABEL, useSession } from "@/lib/session";
import { toast } from "sonner";
import { Clock, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/controls";
import { AuthHeader, AuthShell } from "./auth-shell";
import { Divider, Field, PasswordInput, PasswordStrength, SsoButtons, TextInput, emailOk, passwordScore } from "./fields";

type Errors = Partial<Record<"name" | "email" | "workspace" | "password" | "confirm" | "terms", string>>;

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
      .catch((e) => live && setInvite({ state: "invalid", message: isApiError(e, "VALIDATION_FAILED") ? "This invitation link is invalid." : errorMessage(e) }));
    return () => {
      live = false;
    };
  }, [inviteToken]);
  const invited = invite?.state === "ok" ? invite.inv : null;
  const [workspace, setWorkspace] = React.useState("");
  const [wsTouched, setWsTouched] = React.useState(false);
  const [password, setPassword] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [terms, setTerms] = React.useState(false);
  const [errors, setErrors] = React.useState<Errors>({});
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    if (wsTouched || inviteToken) return;
    const domain = email.split("@")[1]?.split(".")[0];
    if (domain && !["gmail", "yahoo", "outlook", "hotmail", "icloud"].includes(domain)) {
      setWorkspace(domain.charAt(0).toUpperCase() + domain.slice(1));
      setErrors((x) => (x.workspace ? { ...x, workspace: undefined } : x));
    }
  }, [email, wsTouched, inviteToken]);

  const clear = (k: keyof Errors) => errors[k] && setErrors((x) => ({ ...x, [k]: undefined }));

  const focusFirst = (e: Errors) => {
    const k = Object.keys(e)[0];
    if (k) document.getElementById(k)?.focus();
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const e: Errors = {};
    if (name.trim().length < 2) e.name = "Enter your full name.";
    if (!emailOk(email)) e.email = "Enter a valid work email.";
    if (!invited && workspace.trim().length < 2) e.workspace = "Give your workspace a name (2+ characters).";
    if (password.length < 8) e.password = "Password must be at least 8 characters.";
    else if (passwordScore(password) < 3) e.password = "Make the password stronger: meet at least 3 of the rules below.";
    if (!confirm) e.confirm = "Re-enter your password.";
    else if (confirm !== password) e.confirm = "Passwords don't match.";
    if (!terms) e.terms = "Please accept the Terms and Privacy Policy to continue.";
    setErrors(e);
    if (Object.keys(e).length) {
      focusFirst(e);
      return;
    }
    setLoading(true);
    try {
      const res = await authApi.register(
        invited && inviteToken
          ? { name: name.trim(), email: invited.email, password, invitationToken: inviteToken }
          : { name: name.trim(), email: email.trim(), workspace: workspace.trim(), password },
      );
      if (!res.verificationRequired) {
        // Invited sign-up: already verified, signed in and a member of the inviting workspace.
        await refresh();
        setWorkspaceId(res.workspaceId);
        toast.success(`Welcome to ${invited?.workspaceName ?? "Veriqa"}`, { description: invited ? `You joined as ${ROLE_LABEL[invited.role]}.` : undefined });
        router.push("/dashboard");
        return;
      }
      toast.success("Account created", { description: `We sent a 6-digit code to ${res.email}.` });
      const q = new URLSearchParams({ email: res.email, sent: "1" });
      if (next) q.set("next", next);
      router.push(`/verify-email?${q}`);
    } catch (err) {
      let fe: Errors = {};
      if (isApiError(err, "EMAIL_TAKEN")) fe = { email: err.message };
      else if (isApiError(err, "VALIDATION_FAILED")) fe = err.fields;
      else if (isApiError(err, "INVITATION_INVALID") || isApiError(err, "INVITATION_EMAIL_MISMATCH")) {
        setInvite({ state: "invalid", message: err.message });
        return;
      }
      if (Object.keys(fe).length) {
        setErrors(fe);
        focusFirst(fe);
      } else toast.error("Couldn't create your account", { description: errorMessage(err) });
    } finally {
      setLoading(false);
    }
  };

  const loginHref = `/login?${new URLSearchParams({ ...(email ? { email } : {}), ...(next ? { next } : inviteToken ? { next: `/invite?token=${inviteToken}` } : {}) })}`;

  if (invite?.state === "checking") {
    return (
      <AuthShell>
        <div className="flex items-center justify-center py-16 text-muted-foreground" aria-live="polite">
          <Loader2 className="mr-2 size-4 animate-spin" /> Checking your invitation…
        </div>
      </AuthShell>
    );
  }
  if (invite?.state === "invalid") {
    return (
      <AuthShell>
        <div className="text-center">
          <div className="mx-auto mb-5 flex size-14 items-center justify-center rounded-full bg-flaky/12 text-flaky"><Clock className="size-7" /></div>
          <h1 className="text-[26px] font-semibold tracking-[-0.02em]">Invitation unavailable</h1>
          <p className="mt-2 text-[15px] text-muted-foreground">{invite.message}</p>
          <p className="mt-1 text-[13px] text-faint">Ask a workspace admin to send you a new invitation, or create your own workspace.</p>
          <Button asChild size="lg" className="mt-7 h-11 w-full text-[15px]"><Link href="/register">Create your own workspace</Link></Button>
          <Link href="/login" className="mt-4 inline-block text-sm text-muted-foreground hover:text-foreground">Back to sign in</Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell wide>
      {invited ? (
        <AuthHeader
          title={`Join ${invited.workspaceName}`}
          description={<>{invited.invitedBy ?? "A teammate"} invited you as <span className="font-medium text-foreground">{ROLE_LABEL[invited.role]}</span>. Create your account to join. Already have one? <Link href={loginHref} className="font-medium text-primary hover:underline">Sign in</Link></>}
        />
      ) : (
        <>
          <AuthHeader
            title="Create your workspace"
            description={<>Free for up to 3 members. Already have an account? <Link href={loginHref} className="font-medium text-primary hover:underline">Sign in</Link></>}
          />
          <SsoButtons verb="Sign up" />
          <Divider>or with email</Divider>
        </>
      )}

      <form onSubmit={submit} noValidate className="grid gap-4">
        <div className={invited ? "grid gap-4" : "grid gap-4 sm:grid-cols-2"}>
          <Field id="name" label="Full name" error={errors.name}>
            <TextInput id="name" autoComplete="name" placeholder="Nguyễn Minh Anh" value={name} invalid={!!errors.name} onChange={(e) => { setName(e.target.value); clear("name"); }} autoFocus />
          </Field>
          {!invited && (
            <Field id="workspace" label="Workspace name" error={errors.workspace} hint="You can rename it later.">
              <TextInput id="workspace" autoComplete="organization" placeholder="Aurora Labs" value={workspace} invalid={!!errors.workspace} onChange={(e) => { setWsTouched(true); setWorkspace(e.target.value); clear("workspace"); }} />
            </Field>
          )}
        </div>
        <Field
          id="email"
          label="Work email"
          error={errors.email}
          hint={errors.email ? undefined : invited ? "The invitation was sent to this address." : "Use your company email to invite teammates automatically."}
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
            onBlur={() => email && !emailOk(email) && setErrors((x) => ({ ...x, email: "Enter a valid work email." }))}
          />
        </Field>
        {errors.email?.includes("already exists") && (
          <Link href={loginHref} className="-mt-2 text-[13px] font-medium text-primary hover:underline">Go to sign in →</Link>
        )}
        <Field id="password" label="Password" error={errors.password}>
          <PasswordInput id="password" autoComplete="new-password" value={password} invalid={!!errors.password} onChange={(e) => { setPassword(e.target.value); clear("password"); }} />
        </Field>
        <PasswordStrength value={password} />
        <Field id="confirm" label="Confirm password" error={errors.confirm}>
          <PasswordInput
            id="confirm"
            autoComplete="new-password"
            value={confirm}
            invalid={!!errors.confirm}
            onChange={(e) => { setConfirm(e.target.value); clear("confirm"); }}
            onBlur={() => confirm && confirm !== password && setErrors((x) => ({ ...x, confirm: "Passwords don't match." }))}
          />
        </Field>
        <div className="grid gap-1.5">
          <label className="flex cursor-pointer items-start gap-2.5 text-sm text-muted-foreground">
            <Checkbox id="terms" aria-label="I agree to the Terms and Privacy Policy" className="mt-0.5" checked={terms} aria-invalid={!!errors.terms || undefined} aria-describedby={errors.terms ? "terms-err" : undefined} onCheckedChange={(v) => { setTerms(!!v); clear("terms"); }} />
            <span>
              I agree to the{" "}
              <button type="button" className="font-medium text-primary hover:underline" onClick={() => toast("Terms of Service", { description: "Out of scope for the prototype." })}>Terms</button> and{" "}
              <button type="button" className="font-medium text-primary hover:underline" onClick={() => toast("Privacy Policy", { description: "Out of scope for the prototype." })}>Privacy Policy</button>.
            </span>
          </label>
          {errors.terms && <p id="terms-err" role="alert" className="pl-6 text-[13px] text-fail">{errors.terms}</p>}
        </div>
        <Button type="submit" size="lg" className="mt-1 h-11 w-full text-[15px]" disabled={loading}>
          {loading && <Loader2 className="animate-spin" />} {loading ? (invited ? "Joining…" : "Creating workspace…") : invited ? `Create account & join ${invited.workspaceName}` : "Create account"}
        </Button>
      </form>
    </AuthShell>
  );
}
