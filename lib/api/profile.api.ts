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
}

export type ProfilePatch = Partial<Pick<Profile, "name" | "avatarUrl" | "color" | "locale" | "theme" | "timezone">>;

export const profileApi = {
  me: () => api<Me>("/me"),
  update: (patch: ProfilePatch) => api<Profile>("/me", { method: "PATCH", body: patch }),
  changePassword: (newPassword: string, currentPassword?: string) =>
    api<unknown>("/me/password", { method: "PUT", body: { newPassword, currentPassword } }),
};
