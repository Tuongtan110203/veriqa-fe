"use client";
import * as React from "react";
import { toast } from "sonner";
import { isApiError } from "@/lib/api/client";
import { t } from "@/lib/i18n";
import { authApi } from "@/lib/api/auth.api";
import { type Me, type Profile, profileApi } from "@/lib/api/profile.api";
import type { WorkspaceSummary } from "@/lib/api/workspaces.api";

type Status = "loading" | "authenticated" | "anonymous";

type SessionState = {
  status: Status;
  user: Profile | null;
  workspaces: WorkspaceSummary[];
  /** The workspace the app is showing (persisted per browser). */
  workspace: WorkspaceSummary | null;
  setWorkspaceId: (id: string) => void;
  /** Re-reads /me (after sign-in, profile or workspace changes). Resolves to the fresh data, or null when signed out. */
  refresh: () => Promise<Me | null>;
  signOut: () => Promise<void>;
  /** an admin of Veriqa is viewing the product as this user */
  impersonation: Me["impersonation"];
};

const Ctx = React.createContext<SessionState | null>(null);
const WS_KEY = "veriqa.workspaceId";

function readStoredWs(): string | null {
  try {
    return localStorage.getItem(WS_KEY);
  } catch {
    return null;
  }
}
function storeWs(id: string | null) {
  try {
    if (id) localStorage.setItem(WS_KEY, id);
    else localStorage.removeItem(WS_KEY);
  } catch {
    /* storage blocked: the choice just isn't remembered */
  }
}

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = React.useState<Status>("loading");
  const [me, setMe] = React.useState<Me | null>(null);
  const [wsId, setWsId] = React.useState<string | null>(null);
  const wasAuthedRef = React.useRef(false);

  const notifySessionExpired = React.useCallback(() => {
    toast.warning(t("Session expired"), {
      id: "session-expired",
      description: t("Your session has expired or you were signed out. Please sign in again."),
    });
  }, []);

  const refresh = React.useCallback(async () => {
    try {
      const data = await profileApi.me();
      wasAuthedRef.current = true;
      setMe(data);
      setStatus("authenticated");
      setWsId((cur) => {
        const want = cur ?? readStoredWs();
        return data.workspaces.some((w) => w.id === want) ? want : (data.workspaces[0]?.id ?? null);
      });
      return data;
    } catch (e) {
      if (isApiError(e, "UNAUTHENTICATED") && wasAuthedRef.current) {
        wasAuthedRef.current = false;
        notifySessionExpired();
      }
      if (isApiError(e, "UNAUTHENTICATED")) {
        setMe(null);
        setStatus("anonymous");
        return null;
      }
      // Server unreachable etc.: treat as signed out so the user sees the login screen with its error handling.
      setMe(null);
      setStatus("anonymous");
      return null;
    }
  }, [notifySessionExpired]);

  React.useEffect(() => {
    void refresh();
  }, [refresh]);

  React.useEffect(() => {
    const onUnauthorized = () => {
      if (!wasAuthedRef.current) return;
      wasAuthedRef.current = false;
      setMe(null);
      setStatus("anonymous");
      notifySessionExpired();
    };
    window.addEventListener("veriqa:unauthorized", onUnauthorized);
    return () => window.removeEventListener("veriqa:unauthorized", onUnauthorized);
  }, [notifySessionExpired]);

  // a workspace was suspended while open: re-read /me so the app shows why
  React.useEffect(() => {
    const onSuspended = () => void refresh();
    window.addEventListener("veriqa:workspace-suspended", onSuspended);
    return () => window.removeEventListener("veriqa:workspace-suspended", onSuspended);
  }, [refresh]);

  const setWorkspaceId = React.useCallback((id: string) => {
    setWsId(id);
    storeWs(id);
  }, []);

  const signOut = React.useCallback(async () => {
    wasAuthedRef.current = false;
    try {
      await authApi.logout();
    } finally {
      setMe(null);
      setStatus("anonymous");
    }
  }, []);

  const workspaces = React.useMemo(() => me?.workspaces ?? [], [me]);
  const workspace = workspaces.find((w) => w.id === wsId) ?? workspaces[0] ?? null;

  const value: SessionState = {
    status,
    user: me?.user ?? null,
    workspaces,
    workspace,
    setWorkspaceId,
    refresh,
    signOut,
    impersonation: me?.impersonation ?? null,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession() {
  const v = React.useContext(Ctx);
  if (!v) throw new Error("useSession must be used inside SessionProvider");
  return v;
}

/** For screens that only render inside the signed-in app shell. */
export function useAuthed() {
  const s = useSession();
  if (!s.user) throw new Error("useAuthed used outside a signed-in screen");
  return { ...s, user: s.user };
}

export const ROLE_LABEL: Record<string, string> = { owner: "Owner", admin: "Admin", member: "Member", viewer: "Viewer" };
const RANK: Record<string, number> = { viewer: 0, member: 1, admin: 2, owner: 3 };
export const atLeast = (role: string | undefined, min: string) => (role ? RANK[role] >= RANK[min] : false);
export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
export const PLAN_LABEL: Record<string, string> = { free: "Free", team: "Team", business: "Business", enterprise: "Enterprise" };
