/* BE module: profile — `/me` (the signed-in user, their workspaces, profile settings, password). */
import { api } from "./client";
import type { UserIdentity } from "./types";
import type { WorkspaceSummary } from "./workspaces.api";

export interface Profile extends UserIdentity {
  avatarUrl: string | null;
  color: string | null;
  locale: "en" | "vi";
  theme: "system" | "light" | "dark";
  /** IANA zone; null = the browser's */
  timezone: string | null;
  emailVerifiedAt: string | null;
  hasPassword: boolean;
  createdAt: string;
}

export interface Me {
  user: Profile;
  workspaces: WorkspaceSummary[];
  /** an admin of Veriqa is viewing the product as this user */
  impersonation: { admin: { name: string; email: string } } | null;
}

export type ProfilePatch = Partial<Pick<Profile, "name" | "avatarUrl" | "color" | "locale" | "theme" | "timezone">>;

export interface DeletionPlan {
  /** workspaces you own that others are in: deleting is refused until that changes */
  blockedBy: { id: string; name: string; others: number }[];
  /** workspaces only you are in: deleted with the account */
  removes: { id: string; name: string }[];
}

export const profileApi = {
  export: () => api<Record<string, unknown>>("/me/export"),
  deletionPlan: () => api<DeletionPlan>("/me/deletion"),
  /** Errors: CURRENT_PASSWORD_INVALID · ACCOUNT_OWNS_SHARED_WORKSPACE */
  remove: (password: string) => api<void>("/me", { method: "DELETE", body: { password } }),
  me: () => api<Me>("/me"),
  update: (patch: ProfilePatch) => api<Profile>("/me", { method: "PATCH", body: patch }),
  changePassword: (newPassword: string, currentPassword?: string) =>
    api<unknown>("/me/password", { method: "PUT", body: { newPassword, currentPassword } }),
};
