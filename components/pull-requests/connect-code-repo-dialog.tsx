"use client";
/**
 * Connects the repository whose pull requests PR Impact reads, without leaving the page.
 * Two ways in, as in Settings: pick it from the workspace's GitHub account, or type it in.
 * First connection: the same repository serves as the tests repository until a separate one is set under
 * Continuous integration. Later: only the code repository changes, the tests repository stays as it is.
 */
import * as React from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { SourceRepoPicker, type SourceRepoValue } from "@/components/settings/source-repo-picker";
import { errorMessage } from "@/lib/api/client";
import { type ApiCiConnection, ciConnectionApi } from "@/lib/api/executions.api";
import { t } from "@/lib/i18n";

export function ConnectCodeRepoDialog({
  projectId,
  workspaceId,
  open,
  onOpenChange,
  onSaved,
}: {
  projectId: string;
  workspaceId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}) {
  const [loading, setLoading] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [conn, setConn] = React.useState<ApiCiConnection | null>(null);
  const [value, setValue] = React.useState<SourceRepoValue>({ owner: "", name: "", branch: "main", token: "" });

  // what is connected now, so the form starts from it
  React.useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true);
    ciConnectionApi
      .get(projectId)
      .then((c) => {
        if (!active) return;
        setConn(c);
        setValue({
          owner: c?.sourceRepoOwner ?? c?.repoOwner ?? "",
          name: c?.sourceRepoName ?? c?.repoName ?? "",
          branch: c?.sourceRepoOwner ? c.sourceDefaultBranch : (c?.defaultBranch ?? "main"),
          token: "",
        });
      })
      .catch(() => active && setConn(null))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [open, projectId]);

  const ready = !!value.owner.trim() && !!value.name.trim();

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    setSaving(true);
    try {
      const repoOwner = value.owner.trim();
      const repoName = value.name.trim();
      const branch = value.branch.trim() || "main";
      const token = value.token.trim() || undefined;
      if (conn) {
        // keep the tests repository as it is; only the code repository changes
        await ciConnectionApi.upsert(projectId, {
          repoOwner: conn.repoOwner,
          repoName: conn.repoName,
          workflowId: conn.workflowId,
          defaultBranch: conn.defaultBranch,
          source: { repoOwner, repoName, defaultBranch: branch, token },
        });
      } else {
        // first connection: one repository for code and tests; split them later under Continuous integration
        await ciConnectionApi.upsert(projectId, { repoOwner, repoName, defaultBranch: branch, githubToken: token });
      }
      toast.success(t("Repository connected"));
      onOpenChange(false);
      onSaved();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const testsRepo = conn ? `${conn.repoOwner}/${conn.repoName}` : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("Connect GitHub")}</DialogTitle>
          <DialogDescription>{t("Pick the repository that holds your application code. Veriqa reads its pull requests.")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={save}>
          <div className="space-y-4 px-6 py-4">
            {loading ? (
              <div className="flex items-center gap-2 py-6 text-xs text-muted-foreground">
                <Loader2 className="size-3.5 animate-spin" /> {t("Loading…")}
              </div>
            ) : (
              <>
                <SourceRepoPicker
                  workspaceId={workspaceId}
                  value={value}
                  onChange={setValue}
                  savedTokenLast4={conn?.sourceTokenLast4 ?? conn?.tokenLast4}
                  manualHint={conn ? undefined : t("Leave the token empty to use your workspace's GitHub account, if it is connected.")}
                />
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {testsRepo
                    ? t("Your tests keep running from {repo}. Change that under Continuous integration.", { repo: testsRepo })
                    : t("Your tests use this repository too, until you set a separate one under Continuous integration.")}
                </p>
              </>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {t("Cancel")}
            </Button>
            <Button type="submit" disabled={saving || loading || !ready}>
              {saving && <Loader2 className="animate-spin" />} {saving ? t("Saving...") : t("Connect")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
