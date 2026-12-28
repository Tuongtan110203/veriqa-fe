"use client";
import * as React from "react";
import { Check, Eye, EyeOff, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { Input, Label } from "@/components/ui/input";
import { authApi, ssoStartUrl, type SsoProvider, type SsoProviders } from "@/lib/api/auth.api";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";

export const emailOk = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());

/** Labeled field with error/hint wired to aria-describedby. */
export function Field({
  id,
  label,
  error,
  hint,
  right,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: React.ReactNode;
  right?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-1.5">
      <div className="flex items-center justify-between">
        <Label htmlFor={id} className="text-[0.8125rem]">{label}</Label>
        {right}
      </div>
      {children}
      {error ? (
        <p id={`${id}-err`} role="alert" className="flex items-center gap-1 text-[0.8125rem] text-fail">
          <X className="size-3.5 shrink-0" /> {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-[0.8125rem] text-faint">{hint}</p>
      ) : null}
    </div>
  );
}

export function TextInput(props: React.ComponentProps<typeof Input> & { invalid?: boolean }) {
  const { invalid, className, id, ...rest } = props;
  return (
    <Input
      id={id}
      aria-invalid={invalid || undefined}
      aria-describedby={invalid ? `${id}-err` : `${id}-hint`}
      className={cn("h-11 text-[0.9375rem]", className)}
      {...rest}
    />
  );
}

export function PasswordInput({ id, invalid, ...rest }: React.ComponentProps<typeof Input> & { invalid?: boolean }) {
  const [show, setShow] = React.useState(false);
  return (
    <div className="relative">
      <Input
        id={id}
        type={show ? "text" : "password"}
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? `${id}-err` : `${id}-hint`}
        className="h-11 pr-11 text-[0.9375rem]"
        {...rest}
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? t("Hide password") : t("Show password")}
        aria-pressed={show}
        className="absolute right-1.5 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-hover hover:text-foreground"
      >
        {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}

export const passwordRules = [
  { id: "len", label: "At least 8 characters", test: (p: string) => p.length >= 8 },
  { id: "case", label: "Upper & lower case letters", test: (p: string) => /[a-z]/.test(p) && /[A-Z]/.test(p) },
  { id: "num", label: "A number", test: (p: string) => /\d/.test(p) },
  { id: "sym", label: "A symbol", test: (p: string) => /[^A-Za-z0-9]/.test(p) },
];
export const passwordScore = (p: string) => passwordRules.filter((r) => r.test(p)).length;

export function PasswordStrength({ value }: { value: string }) {
  const score = passwordScore(value);
  const label = t(["Too weak", "Weak", "Fair", "Good", "Strong"][score]!);
  const color = score <= 1 ? "bg-chart-fail" : score === 2 ? "bg-chart-warn" : score === 3 ? "bg-primary" : "bg-chart-pass";
  return (
    <div className="space-y-2" aria-live="polite">
      <div className="flex items-center gap-2">
        <div className="flex flex-1 gap-1" aria-hidden>
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className={cn("h-1.5 flex-1 rounded-full transition-colors duration-200", i < score ? color : "bg-elevated")} />
          ))}
        </div>
        <span className="w-16 text-right text-xs text-muted-foreground">{value ? label : ""}</span>
      </div>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-1">
        {passwordRules.map((r) => {
          const ok = r.test(value);
          return (
            <li key={r.id} className={cn("flex items-center gap-1.5 text-[0.78125rem]", ok ? "text-pass" : "text-faint")}>
              {ok ? <Check className="size-3.5" /> : <span className="mx-[0.3125rem] size-1 rounded-full bg-current" />}
              {t(r.label)}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Google & Microsoft OAuth buttons wired to `/auth/:provider/start`. */
export function SsoButtons({
  verb = "Continue",
  next,
  invite,
  remember = true,
}: {
  verb?: string;
  next?: string;
  invite?: string;
  remember?: boolean;
}) {
  const [providers, setProviders] = React.useState<SsoProviders | null>(null);
  const [busy, setBusy] = React.useState<SsoProvider | null>(null);

  React.useEffect(() => {
    let live = true;
    authApi
      .providers()
      .then((res) => { if (live) setProviders(res); })
      .catch(() => {});
    return () => { live = false; };
  }, []);

  const go = (provider: SsoProvider, label: string) => {
    if (busy) return;
    if (provider === "microsoft") {
      toast.info(t("Microsoft sign-in is not available yet"), {
        description: t("Please continue with Google or email. This option will be added in a future update."),
      });
      return;
    }
    if (providers && !providers[provider]) {
      toast.info(t("{provider} sign-in is currently unavailable", { provider: label }), {
        description: t("Please sign in with your email and password."),
      });
      return;
    }
    setBusy(provider);
    window.location.assign(ssoStartUrl(provider, { next, invite, remember }));
  };

  return (
    <div className="grid gap-2.5">
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          disabled={busy !== null}
          aria-label={t("{verb} with {provider}", { verb: t(verb), provider: "Google" })}
          onClick={() => go("google", "Google")}
          className="flex h-11 items-center justify-center gap-2.5 rounded-xl border border-border bg-surface text-sm font-semibold shadow-xs transition-colors hover:border-border-strong hover:bg-hover disabled:opacity-60"
        >
          {busy === "google" ? (
            <Loader2 className="size-[1.125rem] animate-spin" />
          ) : (
            <svg viewBox="0 0 24 24" className="size-[1.125rem]" aria-hidden>
              <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.24 1.4-1.7 4.1-5.5 4.1-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.5 14.6 2.5 12 2.5 6.8 2.5 2.6 6.7 2.6 12s4.2 9.5 9.4 9.5c5.4 0 9-3.8 9-9.2 0-.6-.07-1.1-.16-1.6H12z" />
            </svg>
          )}
          Google
        </button>
        <button
          type="button"
          disabled={busy !== null}
          aria-label={t("{verb} with {provider}", { verb: t(verb), provider: "Microsoft" })}
          onClick={() => go("microsoft", "Microsoft")}
          className="flex h-11 items-center justify-center gap-2.5 rounded-xl border border-border bg-surface text-sm font-semibold shadow-xs transition-colors hover:border-border-strong hover:bg-hover disabled:opacity-60"
        >
          {busy === "microsoft" ? (
            <Loader2 className="size-[1.0625rem] animate-spin" />
          ) : (
            <svg viewBox="0 0 24 24" className="size-[1.0625rem]" aria-hidden>
              <rect x="2" y="2" width="9.5" height="9.5" fill="#F25022" />
              <rect x="12.5" y="2" width="9.5" height="9.5" fill="#7FBA00" />
              <rect x="2" y="12.5" width="9.5" height="9.5" fill="#00A4EF" />
              <rect x="12.5" y="12.5" width="9.5" height="9.5" fill="#FFB900" />
            </svg>
          )}
          Microsoft
        </button>
      </div>
    </div>
  );
}

export function Divider({ children }: { children: React.ReactNode }) {
  return (
    <div className="my-6 flex items-center gap-3 text-xs text-faint">
      <span className="h-px flex-1 bg-border" />
      {children}
      <span className="h-px flex-1 bg-border" />
    </div>
  );
}

/** 6-digit code input with paste, auto-advance and backspace navigation. */
export function OtpInput({ value, onChange, invalid, disabled }: { value: string; onChange: (v: string) => void; invalid?: boolean; disabled?: boolean }) {
  const refs = React.useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] ?? "");
  const setAt = (i: number, d: string) => {
    const arr = digits.slice();
    arr[i] = d;
    onChange(arr.join("").slice(0, 6));
  };
  return (
    <div className="flex justify-between gap-2" role="group" aria-label={t("6-digit verification code")}>
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => { refs.current[i] = el; }}
          value={d}
          disabled={disabled}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          aria-label={t("Digit {n}", { n: i + 1 })}
          aria-invalid={invalid || undefined}
          onChange={(e) => {
            const raw = e.target.value.replace(/\D/g, "");
            if (!raw) return setAt(i, "");
            // Fast typing can land a 2nd key in an already-filled box: spill extra digits forward.
            let chars = raw;
            let start = i;
            if (digits[i] && raw.length > 1) {
              chars = raw.replace(digits[i], "");
              start = i + 1;
            }
            const arr = digits.slice();
            for (let k = 0; k < chars.length && start + k < 6; k++) arr[start + k] = chars[k];
            onChange(arr.join("").slice(0, 6));
            refs.current[Math.min(start + chars.length, 5)]?.focus();
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace" && !digits[i] && i > 0) refs.current[i - 1]?.focus();
            if (e.key === "ArrowLeft" && i > 0) refs.current[i - 1]?.focus();
            if (e.key === "ArrowRight" && i < 5) refs.current[i + 1]?.focus();
          }}
          onPaste={(e) => {
            const text = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
            if (!text) return;
            e.preventDefault();
            onChange(text);
            refs.current[Math.min(text.length, 5)]?.focus();
          }}
          className={cn(
            "h-14 w-full min-w-0 rounded-lg border bg-surface text-center font-mono text-2xl font-semibold outline-none transition-colors focus:border-ring focus:ring-2 focus:ring-ring/25 disabled:opacity-50",
            invalid ? "border-fail" : d ? "border-border-strong" : "border-input"
          )}
        />
      ))}
    </div>
  );
}

export function useCooldown(seconds: number) {
  const [left, setLeft] = React.useState(0);
  React.useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  return { left, start: (s: number = seconds) => setLeft(s) };
}
