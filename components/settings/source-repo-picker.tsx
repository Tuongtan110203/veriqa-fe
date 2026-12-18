"use client";

import * as React from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { type ApiGithubBranch, type ApiGithubRepo, workspaceGithubApi } from "@/lib/api/executions.api";
import { t } from "@/lib/i18n";
import { Input, Label } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export type SourceRepoValue = { owner: string; name: string; branch: string; token: string };

type Mode = "github" | "manual";

/**
 * The repository with the application code, chosen in one of two ways:
 * from the repositories of the workspace's GitHub account (once it is connected), or typed in by hand.
 */
export function SourceRepoPicker({
  workspaceId,
  value,
  onChange,
  savedTokenLast4,
  manualHint,
}: {
  workspaceId: string;
  value: SourceRepoValue;
  onChange: (next: SourceRepoValue) => void;
  savedTokenLast4?: string | null;
  /** Replaces the note under the manual fields (the default speaks of the tests repository token). */
  manualHint?: string;
}) {
  const [mode, setMode] = React.useState<Mode>("manual");
  const [loading, setLoading] = React.useState(true);
  const [connected, setConnected] = React.useState(false);
  const [repos, setRepos] = React.useState<ApiGithubRepo[]>([]);
  const [branches, setBranches] = React.useState<ApiGithubBranch[]>([]);
  const [branchesLoading, setBranchesLoading] = React.useState(false);

  // is GitHub connected for the workspace, and which repositories does it see?
  React.useEffect(() => {
    let active = true;
    setLoading(true);
    (async () => {
      try {
        const status = await workspaceGithubApi.get(workspaceId);
        if (!active) return;
        if (!status.connected) {
          setConnected(false);
          setMode("manual");
          return;
        }
        const list = await workspaceGithubApi.repos(workspaceId);
        if (!active) return;
        setRepos(list);
        setConnected(true);
        // a saved repository that is not in the list (another account's, say) stays editable by hand
        const known = !value.owner || list.some((r) => r.owner === value.owner && r.name === value.name);
        setMode(known ? "github" : "manual");
      } catch {
        if (!active) return;
        setConnected(false);
        setMode("manual");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
    // value is only read once, to decide the starting mode
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceId]);

  // branches of the chosen repository
  React.useEffect(() => {
    if (mode !== "github" || !value.owner || !value.name) {
      setBranches([]);
      return;
    }
    let active = true;
    setBranchesLoading(true);
    workspaceGithubApi
      .repoBranches(workspaceId, value.owner, value.name)
      .then((list) => active && setBranches(list))
      .catch(() => active && setBranches([]))
      .finally(() => active && setBranchesLoading(false));
    return () => {
      active = false;
    };
  }, [mode, workspaceId, value.owner, value.name]);

  const owners = React.useMemo(() => Array.from(new Set(repos.map((r) => r.owner))), [repos]);
  const ownerRepos = React.useMemo(() => repos.filter((r) => r.owner === value.owner), [repos, value.owner]);

  const pickOwner = (owner: string) => {
    const first = repos.find((r) => r.owner === owner);
    onChange({ ...value, owner, name: first?.name ?? "", branch: first?.defaultBranch ?? "main" });
  };
  const pickRepo = (name: string) => {
    const repo = repos.find((r) => r.owner === value.owner && r.name === name);
    onChange({ ...value, name, branch: repo?.defaultBranch ?? "main" });
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 py-2 text-xs text-muted-foreground">
        <Loader2 className="size-3.5 animate-spin" /> {t("Loading repositories from GitHub…")}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <Tabs value={mode} onValueChange={(v) => setMode(v as Mode)}>
        <TabsList variant="segmented" aria-label={t("How to choose the code repository")}>
          <TabsTrigger value="github" disabled={!connected}>{t("Choose from GitHub")}</TabsTrigger>
          <TabsTrigger value="manual">{t("Enter manually")}</TabsTrigger>
        </TabsList>
      </Tabs>

      {!connected && (
        <p className="text-xs leading-relaxed text-muted-foreground">
          {t("Connect your GitHub account to pick repositories from a list.")}{" "}
          <Link href="/settings?tab=api" className="font-medium text-primary hover:underline">
            {t("Connect GitHub")}
          </Link>
        </p>
      )}

      {mode === "github" ? (
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>{t("Code repository owner")}</Label>
              <Select value={value.owner} onValueChange={pickOwner}>
                <SelectTrigger aria-label={t("Code repository owner")}><SelectValue placeholder={t("Select owner")} /></SelectTrigger>
                <SelectContent>
                  {owners.map((o) => (
                    <SelectItem key={o} value={o}>{o}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>{t("Code repository name")}</Label>
              <Select value={value.name} onValueChange={pickRepo} disabled={!value.owner}>
                <SelectTrigger aria-label={t("Code repository name")}><SelectValue placeholder={t("Select repository")} /></SelectTrigger>
                <SelectContent>
                  {ownerRepos.map((r) => (
                    <SelectItem key={r.id} value={r.name}>
                      {r.name}{r.private ? ` · ${t("private")}` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="flex items-center gap-1.5">
              {t("Default branch")}
              {branchesLoading && <Loader2 className="size-3 animate-spin text-muted-foreground" />}
            </Label>
            {branches.length > 0 ? (
              <Select value={value.branch} onValueChange={(branch) => onChange({ ...value, branch })}>
                <SelectTrigger aria-label={t("Default branch")}><SelectValue placeholder={t("Select branch")} /></SelectTrigger>
                <SelectContent>
                  {branches.map((b) => (
                    <SelectItem key={b.name} value={b.name}>{b.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <Input value={value.branch} onChange={(e) => onChange({ ...value, branch: e.target.value })} placeholder="main" />
            )}
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            {t("Uses the same GitHub account as the tests repository, so it must be able to read this repository.")}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="src-owner">{t("Code repository owner")}</Label>
              <Input id="src-owner" value={value.owner} onChange={(e) => onChange({ ...value, owner: e.target.value })} placeholder="my-org" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="src-name">{t("Code repository name")}</Label>
              <Input id="src-name" value={value.name} onChange={(e) => onChange({ ...value, name: e.target.value })} placeholder="my-app" required />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="src-branch">{t("Default branch")}</Label>
              <Input id="src-branch" value={value.branch} onChange={(e) => onChange({ ...value, branch: e.target.value })} placeholder="main" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="src-token">{t("Token for this repository (optional)")}</Label>
              <Input
                id="src-token"
                type="password"
                value={value.token}
                onChange={(e) => onChange({ ...value, token: e.target.value })}
                placeholder={savedTokenLast4 ? `••••${savedTokenLast4}` : "ghp_..."}
              />
            </div>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            {manualHint ?? t("Without its own token, the token above is used, so it must be able to read this repository too. “Run tests” on a pull request runs your test repository's workflow on its default branch.")}
          </p>
        </div>
      )}
    </div>
  );
}
