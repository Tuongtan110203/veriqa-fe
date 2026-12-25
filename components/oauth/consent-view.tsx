"use client";
import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, PlugZap } from "lucide-react";
import { AuthHeader, AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { errorMessage, isApiError } from "@/lib/api/client";
import { type OAuthConsentInfo, oauthConsentApi } from "@/lib/api/mcp.api";
import { t } from "@/lib/i18n";
import { useSession } from "@/lib/session";

const ACCESS = [
  { value: "mcp:read", label: "Read only: projects, test cases, runs and failures" },
  { value: "mcp:run", label: "Read and run: also start test runs and failure analysis" },
  { value: "mcp:write", label: "Read, run and write: also create draft test cases" },
];

/** OAuth consent: an MCP client asks to act for the signed-in person in one workspace. */
export function ConsentView() {
  const router = useRouter();
  const params = useSearchParams();
  const { status } = useSession();
  const clientId = params.get("client_id") ?? "";
  const redirectUri = params.get("redirect_uri") ?? "";
  const codeChallenge = params.get("code_challenge") ?? "";
  const [info, setInfo] = React.useState<OAuthConsentInfo | null>(null);
  const [error, setError] = React.useState("");
  const [workspaceId, setWorkspaceId] = React.useState("");
  const [scope, setScope] = React.useState(params.get("scope") ?? "mcp:read");
  const [busy, setBusy] = React.useState<"yes" | "no" | null>(null);

  React.useEffect(() => {
    if (status === "anonymous") router.replace(`/login?next=${encodeURIComponent(`/oauth/authorize?${params.toString()}`)}`);
  }, [status, router, params]);

  React.useEffect(() => {
    if (status !== "authenticated") return;
    oauthConsentApi
      .info(clientId, redirectUri)
      .then((i) => {
        setInfo(i);
        setWorkspaceId(i.workspaces.find((w) => w.mcpEnabled)?.id ?? "");
      })
      .catch((e) => setError(isApiError(e, "VALIDATION_FAILED") ? t("This connection link is not complete. Go back to the application and connect again.") : errorMessage(e)));
  }, [status, clientId, redirectUri]);

  const decide = async (approve: boolean) => {
    setBusy(approve ? "yes" : "no");
    setError("");
    try {
      const { redirectTo } = await oauthConsentApi.decide({
        clientId,
        redirectUri,
        codeChallenge,
        state: params.get("state") ?? undefined,
        approve,
        workspaceId: approve ? workspaceId : undefined,
        scope,
      });
      window.location.assign(redirectTo);
    } catch (e) {
      setError(errorMessage(e));
      setBusy(null);
    }
  };

  const usable = info?.workspaces.filter((w) => w.mcpEnabled) ?? [];

  return (
    <AuthShell>
      <AuthHeader
        icon={<PlugZap />}
        title={t("Connect an application")}
        description={info ? t("{0} wants to work with your Veriqa data. It will return to {1}.", { 0: info.clientName, 1: info.returnsTo }) : undefined}
      />
      {error && <p role="alert" className="mb-4 rounded-md border border-fail/30 bg-fail/5 p-3 text-sm text-fail">{error}</p>}
      {!info ? (
        !error && <Loader2 className="animate-spin text-muted-foreground" aria-label={t("Loading…")} />
      ) : usable.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("You need to be an admin of a workspace with the MCP server turned on (Settings → MCP Server).")}</p>
      ) : (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="consent-ws">{t("Workspace")}</Label>
            <Select value={workspaceId} onValueChange={setWorkspaceId}>
              <SelectTrigger id="consent-ws" className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>{usable.map((w) => <SelectItem key={w.id} value={w.id}>{w.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="consent-scope">{t("Access")}</Label>
            <Select value={scope} onValueChange={setScope}>
              <SelectTrigger id="consent-scope" className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>{ACCESS.map((a) => <SelectItem key={a.value} value={a.value}>{t(a.label)}</SelectItem>)}</SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">{t("The workspace's MCP setting still limits what it can do. Revoke it any time under Settings → API keys.")}</p>
          </div>
          <div className="flex gap-2 pt-2">
            <Button variant="secondary" className="flex-1" disabled={!!busy} onClick={() => void decide(false)}>
              {busy === "no" && <Loader2 className="animate-spin" />}{t("Cancel")}
            </Button>
            <Button className="flex-1" disabled={!!busy || !workspaceId || !codeChallenge} onClick={() => void decide(true)}>
              {busy === "yes" && <Loader2 className="animate-spin" />}{t("Allow")}
            </Button>
          </div>
        </div>
      )}
    </AuthShell>
  );
}
