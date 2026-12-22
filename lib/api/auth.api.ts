/* BE module: auth — `/auth/*` (sign-up, email verification, sign-in/out, password reset). */
import { API_URL, api } from "./client";
import type { UserIdentity } from "./types";

export type SsoProvider = "google" | "microsoft";
export type SsoProviders = Record<SsoProvider, boolean>;

export function ssoStartUrl(
  provider: SsoProvider,
  opts?: { next?: string; invite?: string; remember?: boolean },
): string {
  const q = new URLSearchParams();
  if (opts?.next) q.set("next", opts.next);
  if (opts?.invite) q.set("invite", opts.invite);
  if (opts?.remember === false) q.set("remember", "false");
  const qs = q.toString();
  return `${API_URL}/auth/${provider}/start${qs ? `?${qs}` : ""}`;
}

export type RegisterResult =
  | { email: string; verificationRequired: true; resendAfter: number }
  | { verificationRequired: false; workspaceId: string; user: UserIdentity };

export const authApi = {
  /**
   * Normal sign-up returns verificationRequired: true (a code was emailed); the workspace is named after verifying.
   * With `invitationToken` (from /invite) the account joins that workspace, is verified and signed in (cookie set).
   */
  register: (body: {
    name: string;
    email: string;
    password: string;
    workspace?: string;
    invitationToken?: string;
    turnstileToken?: string;
  }) => api<RegisterResult>("/auth/register", { body }),
  verifyEmail: (email: string, code: string) => api<{ user: UserIdentity }>("/auth/verify-email", { body: { email, code } }),
  resendCode: (email: string) => api<{ sent: true; resendAfter: number }>("/auth/verify-email/resend", { body: { email } }),
  providers: () => api<SsoProviders>("/auth/providers"),
  login: (email: string, password: string, remember: boolean) =>
    api<{ user: UserIdentity }>("/auth/login", { body: { email, password, remember } }),
  logout: () => api<void>("/auth/logout", { method: "POST" }),
  forgotPassword: (email: string, turnstileToken?: string) =>
    api<{ sent: true; resendAfter: number }>("/auth/forgot-password", {
      body: turnstileToken ? { email, turnstileToken } : { email },
    }),
  checkResetToken: (token: string) => api<{ valid: true; email: string }>("/auth/reset-password/check", { body: { token } }),
  resetPassword: (token: string, password: string) => api<{ reset: true }>("/auth/reset-password", { body: { token, password } }),
};
