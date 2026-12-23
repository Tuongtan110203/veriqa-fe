"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import QRCode from "qrcode";
import { AlertCircle, ArrowLeft, Bot, Building2, Check, Copy, Download, Eye, KeyRound, Loader2, QrCode, ScrollText, ShieldCheck, Smartphone, Users } from "lucide-react";
import { AuthHeader, LanguageSwitch } from "@/components/auth/auth-shell";
import { Field, OtpInput, PasswordInput, TextInput, emailOk } from "@/components/auth/fields";
import { Checkbox } from "@/components/ui/controls";
import { Logo } from "@/components/shared/logo";
import { Button } from "@/components/ui/button";
import { type MfaChallenge, adminApi } from "@/lib/api/admin.api";
import { errorMessage, isApiError } from "@/lib/api/client";
import { t } from "@/lib/i18n";

const FEATURES = [
  { icon: Users, title: "Users", text: "Find any account, lock it, sign it out or make it an admin." },
  { icon: Building2, title: "Workspaces & plans", text: "See every workspace, change its plan, suspend or restore it." },
  { icon: Bot, title: "AI usage", text: "Cost, speed and failures of every AI call, by model and feature." },
  { icon: Eye, title: "View as user", text: "Open Veriqa as a customer to see exactly what they see." },
  { icon: ScrollText, title: "Every action logged", text: "What customers did, and what each admin did here." },
];

/** The admin console's sign-in: the product's sign-in layout and colours, with its own panel. */
function AdminLogin() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [errors, setErrors] = React.useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [challenge, setChallenge] = React.useState<MfaChallenge | null>(null);
  const [recovery, setRecovery] = React.useState<string[] | null>(null);
  const enter = () => {
    const to = params.get("next");
    router.replace(to && to.startsWith("/admin") ? to : "/admin");
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (!emailOk(email)) next.email = t("Enter a valid email address.");
    if (!password) next.password = t("Enter your password.");
    setErrors(next);
    if (next.email || next.password) return;
    setLoading(true);
    setFormError("");
    try {
      setChallenge(await adminApi.login(email.trim(), password));
      setLoading(false);
    } catch (err) {
      setFormError(errorMessage(err));
      setLoading(false);
    }
  };

  return (
    <div className="grid h-dvh overflow-y-auto bg-background lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <main id="main" className="flex min-h-full flex-col">
        <div className="flex items-center justify-between px-6 py-5 sm:px-10">
          <span className="flex items-center gap-2.5">
            <Logo />
            <span className="rounded-full bg-primary-soft px-2 py-0.5 text-2xs font-semibold uppercase tracking-wider text-primary dark:text-ring">{t("Admin")}</span>
          </span>
          <LanguageSwitch />
        </div>
        <div className="flex flex-1 items-center justify-center px-6 pb-10 sm:px-10">
          <div className="w-full max-w-[400px]">
            {recovery ? (
              <RecoveryCodes codes={recovery} onContinue={enter} />
            ) : challenge ? (
              <MfaStep
                challenge={challenge}
                onBack={() => {
                  setChallenge(null);
                  setPassword("");
                }}
                onDone={(codes) => (codes?.length ? setRecovery(codes) : enter())}
              />
            ) : (
              <>
              <AuthHeader icon={<ShieldCheck />} title={t("Veriqa admin console")} description={t("For the people who run Veriqa. Sign in with your admin account.")} />
  
              {formError && (
                <div role="alert" className="mb-4 flex items-start gap-2.5 rounded-lg border border-fail/30 bg-fail/10 px-3.5 py-3 text-sm text-fail">
                  <AlertCircle className="mt-0.5 size-4 shrink-0" /> {formError}
                </div>
              )}
  
              <form onSubmit={(e) => void submit(e)} noValidate className="grid gap-4">
                <Field id="email" label={t("Email")} error={errors.email}>
                  <TextInput
                    id="email"
                    type="email"
                    autoComplete="username"
                    placeholder="admin@company.com"
                    value={email}
                    invalid={!!errors.email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errors.email) setErrors((x) => ({ ...x, email: undefined }));
                    }}
                    autoFocus
                  />
                </Field>
                <Field id="password" label={t("Password")} error={errors.password}>
                  <PasswordInput
                    id="password"
                    autoComplete="current-password"
                    value={password}
                    invalid={!!errors.password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errors.password) setErrors((x) => ({ ...x, password: undefined }));
                    }}
                  />
                </Field>
                <Button type="submit" size="lg" className="mt-1 h-11 w-full text-[15px]" disabled={loading}>
                  {loading && <Loader2 className="animate-spin" />} {loading ? t("Signing in…") : t("Sign in")}
                </Button>
              </form>
                </>
            )}
            <p className="mt-6 text-center text-xs leading-5 text-faint">{t("Only accounts given admin rights can sign in here. Every action is logged.")}</p>
          </div>
        </div>
        <footer className="px-6 pb-6 text-center text-xs text-faint">© 2026 Veriqa</footer>
      </main>

      <aside className="sticky top-3 m-3 ml-0 hidden h-[calc(100dvh-1.5rem)] flex-col justify-center self-start overflow-hidden rounded-3xl bg-gradient-to-br from-[#e2e1fb] via-[#efeefd] to-[#f5eafb] px-10 dark:from-[#1e1d38] dark:via-[#191a27] dark:to-[#241c33] lg:flex xl:px-16">
        <h2 className="anim-fade-up text-balance text-[28px] font-bold leading-[1.2] tracking-[-0.025em] xl:text-[34px]">
          <span className="bg-gradient-to-r from-[#4f46e5] to-[#9333ea] bg-clip-text text-transparent dark:from-[#a5b4fc] dark:to-[#d8b4fe]">{t("Everything on Veriqa")}</span>
          <br />
          {t("in one place")}
        </h2>
        <p className="anim-fade-up mt-3 max-w-md text-base leading-7 text-muted-foreground" style={{ animationDelay: "60ms" }}>
          {t("Watch how customers use Veriqa, keep costs in check and help them when something goes wrong.")}
        </p>
        <ul className="mt-8 grid max-w-md gap-3">
          {FEATURES.map(({ icon: Icon, title, text }, i) => (
            <li key={title} className="anim-fade-up flex items-start gap-3 rounded-2xl border border-white/60 bg-white/70 p-3.5 shadow-sm backdrop-blur dark:border-white/10 dark:bg-white/5" style={{ animationDelay: `${120 + i * 60}ms` }}>
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary dark:text-ring">
                <Icon className="size-4.5" />
              </span>
              <span>
                <span className="block text-sm font-semibold">{t(title)}</span>
                <span className="block text-[13px] leading-5 text-muted-foreground">{t(text)}</span>
              </span>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}

/** Step 2 of the admin sign-in: set up the authenticator (first time) or enter its code; then the recovery codes once. */
function MfaStep({ challenge, onDone, onBack }: { challenge: MfaChallenge; onDone: (codes: string[] | null) => void; onBack: () => void }) {
  const [code, setCode] = React.useState("");
  const [useRecovery, setUseRecovery] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const [qr, setQr] = React.useState("");
  const [copied, setCopied] = React.useState(false);
  const setup = challenge.mfa === "setup";

  React.useEffect(() => {
    if (challenge.mfa !== "setup") return;
    void QRCode.toDataURL(challenge.otpauthUrl, { width: 360, margin: 1, color: { dark: "#1e1b4b", light: "#ffffff" } }).then(setQr);
  }, [challenge]);

  const submit = async (value = code) => {
    if (busy) return;
    if (!useRecovery && value.length !== 6) return;
    setBusy(true);
    setError("");
    try {
      const r = await adminApi.verifyMfa(challenge.ticket, value.trim());
      onDone(r.recoveryCodes);
    } catch (e) {
      if (isApiError(e, "MFA_EXPIRED")) onBack();
      setError(errorMessage(e));
      setCode("");
      setBusy(false);
    }
  };

  return (
    <div className="anim-fade-up">
      <AuthHeader
        icon={setup ? <QrCode /> : <Smartphone />}
        title={setup ? t("Turn on two-step sign-in") : t("Enter your code")}
        description={setup ? t("Admins sign in with a password and a code from an authenticator app. Set it up once, it takes a minute.") : t("Open your authenticator app and enter the 6-digit code for Veriqa Admin.")}
      />
      {error && (
        <div role="alert" className="mb-4 flex items-start gap-2.5 rounded-lg border border-fail/30 bg-fail/10 px-3.5 py-3 text-sm text-fail">
          <AlertCircle className="mt-0.5 size-4 shrink-0" /> {error}
        </div>
      )}
      {challenge.mfa === "setup" && (
        <ol className="mb-6 grid gap-4 text-sm">
          <li className="flex gap-3">
            <Num n={1} />
            <span className="text-muted-foreground">{t("Install Google Authenticator, Microsoft Authenticator or 1Password on your phone.")}</span>
          </li>
          <li className="flex gap-3">
            <Num n={2} />
            <div className="min-w-0 flex-1">
              <p className="text-muted-foreground">{t("Scan this QR code with the app.")}</p>
              <div className="mt-3 flex items-center gap-4 rounded-2xl border border-border bg-gradient-to-br from-primary-soft/60 to-transparent p-3">
                <div className="grid size-36 shrink-0 place-items-center rounded-xl bg-white p-2 shadow-sm ring-1 ring-border">{qr ? <img src={qr} alt={t("QR code for the authenticator app")} className="size-full" /> : <Loader2 className="size-5 animate-spin text-primary" />}</div>
                <div className="min-w-0 text-xs">
                  <p className="text-muted-foreground">{t("Cannot scan? Enter this key:")}</p>
                  <p className="mt-1.5 break-all font-mono text-[13px] font-semibold tracking-wider">{challenge.secret.match(/.{1,4}/g)?.join(" ")}</p>
                  <button
                    type="button"
                    onClick={() => void navigator.clipboard.writeText(challenge.secret).then(() => { setCopied(true); window.setTimeout(() => setCopied(false), 1500); })}
                    className="mt-2 inline-flex items-center gap-1 font-medium text-primary hover:underline"
                  >
                    {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />} {copied ? t("Copied") : t("Copy key")}
                  </button>
                </div>
              </div>
            </div>
          </li>
          <li className="flex gap-3">
            <Num n={3} />
            <span className="text-muted-foreground">{t("Enter the 6-digit code the app shows.")}</span>
          </li>
        </ol>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
        className="grid gap-4"
      >
        {useRecovery ? (
          <Field id="recovery" label={t("Recovery code")}>
            <TextInput id="recovery" autoFocus autoComplete="one-time-code" placeholder="xxxx-xxxx-xxxx" value={code} onChange={(e) => setCode(e.target.value)} className="font-mono tracking-wider" />
          </Field>
        ) : (
          <OtpInput
            value={code}
            disabled={busy}
            invalid={!!error}
            onChange={(v) => {
              setCode(v);
              if (v.length === 6) void submit(v);
            }}
          />
        )}
        <Button type="submit" size="lg" className="h-11 w-full text-[15px]" disabled={busy || (!useRecovery && code.length !== 6) || (useRecovery && code.trim().length < 12)}>
          {busy && <Loader2 className="animate-spin" />} {setup ? t("Turn on and sign in") : t("Verify")}
        </Button>
      </form>
      <div className="mt-5 flex items-center justify-between text-[13px]">
        <button type="button" onClick={onBack} className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-3.5" /> {t("Back")}
        </button>
        {!setup && (
          <button
            type="button"
            onClick={() => {
              setUseRecovery((v) => !v);
              setCode("");
              setError("");
            }}
            className="font-medium text-primary hover:underline"
          >
            {useRecovery ? t("Use the app instead") : t("Lost your phone? Use a recovery code")}
          </button>
        )}
      </div>
    </div>
  );
}

function Num({ n }: { n: number }) {
  return <span className="grid size-6 shrink-0 place-items-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 text-xs font-semibold text-white">{n}</span>;
}

/** Shown once, right after setting up: the codes that open the account without the phone. */
function RecoveryCodes({ codes, onContinue }: { codes: string[]; onContinue: () => void }) {
  const [saved, setSaved] = React.useState(false);
  const [copied, setCopied] = React.useState(false);
  const text = codes.join("\n");
  const download = () => {
    const url = URL.createObjectURL(new Blob([`Veriqa Admin — recovery codes\nEach works once.\n\n${text}\n`], { type: "text/plain" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "veriqa-admin-recovery-codes.txt";
    a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <div className="anim-fade-up">
      <AuthHeader icon={<KeyRound />} title={t("Save your recovery codes")} description={t("If you lose your phone, each of these codes signs you in once. They are shown only now.")} />
      <div className="grid grid-cols-2 gap-2 rounded-2xl border border-border bg-elevated/50 p-4">
        {codes.map((c) => (
          <code key={c} className="rounded-lg bg-surface px-3 py-2 text-center font-mono text-[13px] font-semibold tracking-wider shadow-xs">
            {c}
          </code>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button type="button" variant="secondary" onClick={() => void navigator.clipboard.writeText(text).then(() => setCopied(true))}>
          {copied ? <Check /> : <Copy />} {copied ? t("Copied") : t("Copy all")}
        </Button>
        <Button type="button" variant="secondary" onClick={download}>
          <Download /> {t("Download .txt")}
        </Button>
      </div>
      <label className="mt-5 flex cursor-pointer items-center gap-2.5 text-sm">
        <Checkbox checked={saved} onCheckedChange={(v) => setSaved(!!v)} /> {t("I have saved these codes somewhere safe")}
      </label>
      <Button size="lg" className="mt-4 h-11 w-full text-[15px]" disabled={!saved} onClick={onContinue}>
        {t("Continue to the console")}
      </Button>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <React.Suspense fallback={null}>
      <AdminLogin />
    </React.Suspense>
  );
}
