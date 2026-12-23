"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { adminApi } from "@/lib/api/admin.api";
import { errorMessage } from "@/lib/api/client";
import { t } from "@/lib/i18n";

function AdminLogin() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await adminApi.login(email, password);
      const next = params.get("next");
      router.replace(next && next.startsWith("/admin") ? next : "/admin");
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-dvh place-items-center bg-[#0b0f17] p-6">
      <form onSubmit={(e) => void submit(e)} className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#111827] p-6 text-slate-200 shadow-2xl">
        <div className="mb-5 flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-lg bg-emerald-500/15 text-emerald-400">
            <ShieldCheck className="size-5" />
          </span>
          <div>
            <h1 className="text-base font-semibold text-white">{t("Veriqa admin console")}</h1>
            <p className="text-xs text-slate-400">{t("For the people who run Veriqa.")}</p>
          </div>
        </div>
        <label className="mb-3 block text-sm">
          <span className="mb-1 block text-slate-400">{t("Email")}</span>
          <input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} className="h-10 w-full rounded-lg border border-white/10 bg-black/30 px-3 text-white outline-none focus:border-emerald-500" />
        </label>
        <label className="mb-4 block text-sm">
          <span className="mb-1 block text-slate-400">{t("Password")}</span>
          <input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className="h-10 w-full rounded-lg border border-white/10 bg-black/30 px-3 text-white outline-none focus:border-emerald-500" />
        </label>
        {error && (
          <p role="alert" className="mb-3 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">
            {error}
          </p>
        )}
        <Button type="submit" disabled={busy} className="w-full bg-emerald-600 text-white shadow-none hover:bg-emerald-500">
          {busy && <Loader2 className="animate-spin" />} {t("Sign in")}
        </Button>
      </form>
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
