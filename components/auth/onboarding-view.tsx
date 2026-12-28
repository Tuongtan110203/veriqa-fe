"use client";
import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Building2, Check, Loader2, Plus, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { errorMessage, isApiError } from "@/lib/api/client";
import type { AssignableRole } from "@/lib/api/types";
import { invitationsApi, workspacesApi } from "@/lib/api/workspaces.api";
import { ROLE_LABEL, useSession } from "@/lib/session";
import { AuthHeader, AuthShell, SignupSteps } from "./auth-shell";
import { Field, TextInput, emailOk } from "./fields";
import { safeNext } from "./login-view";
import { t } from "@/lib/i18n";

const FREE_MAIL = ["gmail", "yahoo", "outlook", "hotmail", "icloud", "live", "proton", "protonmail", "aol", "gmx", "yandex", "zoho"];
const MAX_INVITE_ROWS = 10;

type InviteRow = {
  id: number;
  email: string;
  role: AssignableRole;
  status: "idle" | "sent" | "error";
  error?: string;
};

/** "linh@auroralabs.io" → "Auroralabs"; free mail → "Linh's workspace". */
function suggestName(email: string, name: string) {
  const domain = email.split("@")[1]?.split(".")[0] ?? "";
  if (domain && !FREE_MAIL.includes(domain.toLowerCase())) return domain.charAt(0).toUpperCase() + domain.slice(1);
  const first = name.trim().split(/\s+/).pop() ?? "";
  return first ? `${first}'s workspace` : "";
}

/** Last sign-up steps: name your first workspace, then optionally invite teammates (or skip). */
export function OnboardingView() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const { status, user, workspaces, refresh, setWorkspaceId, signOut } = useSession();
  const [name, setName] = React.useState("");
  const [touched, setTouched] = React.useState(false);
  const [error, setError] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [createdWorkspace, setCreatedWorkspace] = React.useState<{ id: string; name: string } | null>(null);

  const nextRowId = React.useRef(2);
  const [rows, setRows] = React.useState<InviteRow[]>([
    { id: 1, email: "", role: "member", status: "idle" },
  ]);
  const [inviteFormError, setInviteFormError] = React.useState("");
  const [inviting, setInviting] = React.useState(false);

  // Signed out → sign in first; already in a workspace (and not mid-onboarding) → nothing to do here.
  React.useEffect(() => {
    if (status === "anonymous") router.replace(`/login?next=${encodeURIComponent("/onboarding")}`);
    else if (status === "authenticated" && workspaces.length && !saving && !createdWorkspace) router.replace(next);
  }, [status, workspaces.length, router, next, saving, createdWorkspace]);

  React.useEffect(() => {
    if (user && !touched) setName(suggestName(user.email, user.name));
  }, [user, touched]);

  const submitWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    const n = name.trim();
    if (n.length < 2) return setError(t("Give your workspace a name (2+ characters)."));
    if (n.length > 60) return setError(t("Keep the name under 60 characters."));
    setSaving(true);
    try {
      const ws = await workspacesApi.create(n);
      setCreatedWorkspace({ id: ws.id, name: ws.name });
      await refresh();
      setWorkspaceId(ws.id);
      toast.success(t("Welcome to {name}", { name: ws.name }), {
        description: t("Invite teammates or skip to get started."),
      });
    } catch (err) {
      if (isApiError(err, "VALIDATION_FAILED")) setError(err.fields.name ?? err.message);
      else toast.error(t("Couldn't create the workspace"), { description: errorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const updateRow = (id: number, patch: Partial<InviteRow>) => {
    setInviteFormError("");
    setRows((xs) => xs.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const addRow = () => {
    if (rows.length >= MAX_INVITE_ROWS) return;
    const id = nextRowId.current++;
    setRows((xs) => [...xs, { id, email: "", role: "member", status: "idle" }]);
  };

  const removeRow = (id: number) => {
    setInviteFormError("");
    setRows((xs) => (xs.length > 1 ? xs.filter((r) => r.id !== id) : xs));
  };

  const finish = () => {
    router.replace(next);
  };

  const sentCount = rows.filter((r) => r.status === "sent").length;

  const submitInvites = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createdWorkspace) return;
    setInviteFormError("");

    const pending = rows.filter((r) => r.status !== "sent" && r.email.trim());
    if (!pending.length) {
      if (sentCount > 0) {
        finish();
        return;
      }
      setInviteFormError(t("Enter at least one email address, or click Skip for now."));
      return;
    }

    const seen = new Set(rows.filter((r) => r.status === "sent").map((r) => r.email.trim().toLowerCase()));
    let hasInvalid = false;
    const nextRows = rows.map((r) => {
      if (r.status === "sent") return r;
      const trimmed = r.email.trim().toLowerCase();
      if (!trimmed) return { ...r, error: undefined, status: "idle" as const };
      if (!emailOk(trimmed)) {
        hasInvalid = true;
        return { ...r, error: t("Enter a valid email address."), status: "error" as const };
      }
      if (seen.has(trimmed)) {
        hasInvalid = true;
        return { ...r, error: t("Duplicate email address."), status: "error" as const };
      }
      seen.add(trimmed);
      return { ...r, error: undefined, status: "idle" as const };
    });
    setRows(nextRows);
    if (hasInvalid) return;

    setInviting(true);
    let ok = 0;
    let fail = 0;
    const results = new Map<number, { status: "sent" | "error"; error?: string }>();
    for (const row of pending) {
      try {
        await invitationsApi.create(createdWorkspace.id, row.email.trim().toLowerCase(), row.role);
        ok += 1;
        results.set(row.id, { status: "sent" });
      } catch (err) {
        fail += 1;
        results.set(row.id, { status: "error", error: errorMessage(err) });
      }
    }
    setInviting(false);
    setRows((xs) => xs.map((r) => (results.has(r.id) ? { ...r, ...results.get(r.id)! } : r)));

    if (fail === 0) {
      toast.success(t("Sent {n} invitation(s)", { n: ok }));
      finish();
    } else {
      setInviteFormError(t("{ok} sent, {fail} failed. Fix or remove the failed rows to continue.", { ok, fail }));
    }
  };

  if (status !== "authenticated" || !user || (workspaces.length && !saving && !createdWorkspace)) {
    return (
      <AuthShell wide>
        <div className="flex items-center justify-center py-16 text-muted-foreground" aria-live="polite">
          <Loader2 className="mr-2 size-4 animate-spin" /> {t("Loading…")}
        </div>
      </AuthShell>
    );
  }

  if (createdWorkspace) {
    return (
      <AuthShell wide>
        <SignupSteps current={3} />
        <AuthHeader
          icon={<Users />}
          title={t("Invite your team")}
          description={t("Invite teammates to {name}. You can always add or manage members later in Settings.", { name: createdWorkspace.name })}
        />
        <form onSubmit={submitInvites} noValidate className="grid gap-3">
          {rows.map((row, idx) => (
            <div key={row.id} className="grid gap-1">
              <div className="grid grid-cols-[1fr_7.375rem_auto] items-center gap-2">
                <TextInput
                  id={`invite-email-${row.id}`}
                  type="email"
                  autoFocus={idx === 0}
                  disabled={inviting || row.status === "sent"}
                  placeholder="teammate@company.com"
                  aria-label={t("Email address")}
                  value={row.email}
                  invalid={row.status === "error"}
                  onChange={(e) => updateRow(row.id, { email: e.target.value, status: "idle", error: undefined })}
                />
                <Select
                  value={row.role}
                  disabled={inviting || row.status === "sent"}
                  onValueChange={(v) => updateRow(row.id, { role: v as AssignableRole, status: "idle", error: undefined })}
                >
                  <SelectTrigger aria-label={t("Role")} className="h-11">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(["member", "admin", "viewer"] as AssignableRole[]).map((r) => (
                      <SelectItem key={r} value={r}>
                        {t(ROLE_LABEL[r]!)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {row.status === "sent" ? (
                  <span className="flex size-9 items-center justify-center rounded-lg bg-pass/12 text-pass" role="img" aria-label={t("Sent")}>
                    <Check className="size-4" />
                  </span>
                ) : rows.length > 1 ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    disabled={inviting}
                    aria-label={t("Remove invitation row")}
                    onClick={() => removeRow(row.id)}
                  >
                    <X className="size-4" />
                  </Button>
                ) : (
                  <span className="size-9" aria-hidden />
                )}
              </div>
              {row.error && <p role="alert" className="text-xs text-fail">{row.error}</p>}
            </div>
          ))}

          {rows.length < MAX_INVITE_ROWS && (
            <Button type="button" variant="ghost" size="sm" className="w-fit text-muted-foreground" disabled={inviting} onClick={addRow}>
              <Plus className="size-3.5" /> {t("Add another")}
            </Button>
          )}

          <p className="text-xs text-faint">
            {t("Free plan includes up to 3 editors (including you) and unlimited viewers.")}
          </p>

          {inviteFormError && <p role="alert" className="text-[0.8125rem] text-fail">{inviteFormError}</p>}

          <div className="mt-2 grid gap-2">
            <Button type="submit" size="lg" className="h-11 w-full text-[0.9375rem]" disabled={inviting}>
              {inviting && <Loader2 className="animate-spin" />}
              {inviting ? t("Sending invitations…") : t("Send invitations")}
            </Button>
            <Button type="button" variant="ghost" size="lg" className="h-10 w-full text-sm text-muted-foreground" disabled={inviting} onClick={finish}>
              {sentCount > 0 ? t("Continue to Veriqa") : t("Skip for now")}
            </Button>
          </div>
        </form>
      </AuthShell>
    );
  }

  return (
    <AuthShell wide>
      <SignupSteps current={2} />
      <AuthHeader
        icon={<Building2 />}
        title={t("Name your workspace")}
        description={<>{t("A workspace holds your team's projects and tests. You can rename it later in Settings.")}</>}
      />
      <form onSubmit={submitWorkspace} noValidate className="grid gap-4">
        <Field id="workspace" label={t("Workspace name")} error={error} hint={error ? undefined : t("Usually your company or team name.")}>
          <TextInput
            id="workspace"
            autoComplete="organization"
            placeholder="Aurora Labs"
            value={name}
            maxLength={60}
            invalid={!!error}
            onChange={(e) => { setTouched(true); setName(e.target.value); setError(""); }}
            autoFocus
          />
        </Field>
        <Button type="submit" size="lg" className="mt-1 h-11 w-full text-[0.9375rem]" disabled={saving}>
          {saving && <Loader2 className="animate-spin" />} {saving ? t("Creating workspace…") : t("Create workspace")}
        </Button>
      </form>
      <p className="mt-5 text-center text-[0.8125rem] text-muted-foreground">
        {t("Joining a team instead? Ask an admin to invite")} <span className="font-medium text-foreground">{user.email}</span>.{" "}
        <button className="font-medium text-primary hover:underline" onClick={() => void signOut().then(() => router.replace("/login"))}>
          {t("Sign out")}
        </button>
      </p>
    </AuthShell>
  );
}
