"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, Bot, Building2, Eye, Loader2, ScrollText, ShieldCheck, Users } from "lucide-react";
import { AuthHeader, LanguageSwitch } from "@/components/auth/auth-shell";
import { Field, PasswordInput, TextInput, emailOk } from "@/components/auth/fields";
import { Logo } from "@/components/shared/logo";
import { Button } from "@/components/ui/button";
import { adminApi } from "@/lib/api/admin.api";
import { errorMessage } from "@/lib/api/client";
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
      await adminApi.login(email.trim(), password);
      const to = params.get("next");
      router.replace(to && to.startsWith("/admin") ? to : "/admin");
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

export default function AdminLoginPage() {
  return (
    <React.Suspense fallback={null}>
      <AdminLogin />
    </React.Suspense>
  );
}
