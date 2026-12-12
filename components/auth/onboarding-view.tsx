"use client";
import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Building2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { errorMessage, isApiError } from "@/lib/api/client";
import { workspacesApi } from "@/lib/api/workspaces.api";
import { useSession } from "@/lib/session";
import { AuthHeader, AuthShell, SignupSteps } from "./auth-shell";
import { Field, TextInput } from "./fields";
import { safeNext } from "./login-view";
import { t } from "@/lib/i18n";

const FREE_MAIL = ["gmail", "yahoo", "outlook", "hotmail", "icloud", "live", "proton", "protonmail", "aol", "gmx", "yandex", "zoho"];

/** "linh@auroralabs.io" → "Auroralabs"; free mail → "Linh's workspace". */
function suggestName(email: string, name: string) {
  const domain = email.split("@")[1]?.split(".")[0] ?? "";
  if (domain && !FREE_MAIL.includes(domain.toLowerCase())) return domain.charAt(0).toUpperCase() + domain.slice(1);
  const first = name.trim().split(/\s+/).pop() ?? "";
  return first ? `${first}'s workspace` : "";
}

/** Last sign-up step: a verified user without a workspace names their first one. */
export function OnboardingView() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const { status, user, workspaces, refresh, setWorkspaceId, signOut } = useSession();
  const [name, setName] = React.useState("");
  const [touched, setTouched] = React.useState(false);
  const [error, setError] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  // Signed out → sign in first; already in a workspace → nothing to do here.
  React.useEffect(() => {
    if (status === "anonymous") router.replace(`/login?next=${encodeURIComponent("/onboarding")}`);
    else if (status === "authenticated" && workspaces.length && !saving) router.replace(next);
  }, [status, workspaces.length, router, next, saving]);

  React.useEffect(() => {
    if (user && !touched) setName(suggestName(user.email, user.name));
  }, [user, touched]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const n = name.trim();
    if (n.length < 2) return setError(t("Give your workspace a name (2+ characters)."));
    if (n.length > 60) return setError(t("Keep the name under 60 characters."));
    setSaving(true);
    try {
      const ws = await workspacesApi.create(n);
      await refresh();
      setWorkspaceId(ws.id);
      toast.success(t("Welcome to {name}", { name: ws.name }), { description: t("Create your first project to start organising tests.") });
      router.replace(next);
    } catch (err) {
      setSaving(false);
      if (isApiError(err, "VALIDATION_FAILED")) setError(err.fields.name ?? err.message);
      else toast.error(t("Couldn't create the workspace"), { description: errorMessage(err) });
    }
  };

  if (status !== "authenticated" || !user || (workspaces.length && !saving)) {
    return (
      <AuthShell>
        <div className="flex items-center justify-center py-16 text-muted-foreground" aria-live="polite">
          <Loader2 className="mr-2 size-4 animate-spin" /> Loading…
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      <SignupSteps current={2} />
      <AuthHeader
        icon={<Building2 />}
        title={t("Name your workspace")}
        description={<>{t("A workspace holds your team's projects and tests. You can rename it later in Settings.")}</>}
      />
      <form onSubmit={submit} noValidate className="grid gap-4">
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
        <Button type="submit" size="lg" className="mt-1 h-11 w-full text-[15px]" disabled={saving}>
          {saving && <Loader2 className="animate-spin" />} {saving ? t("Creating workspace…") : t("Create workspace")}
        </Button>
      </form>
      <p className="mt-5 text-center text-[13px] text-muted-foreground">
        Joining a team instead? Ask an admin to invite <span className="font-medium text-foreground">{user.email}</span>.{" "}
        <button className="font-medium text-primary hover:underline" onClick={() => void signOut().then(() => router.replace("/login"))}>
          Sign out
        </button>
      </p>
    </AuthShell>
  );
}
