"use client";
/** Lets GitHub tell Veriqa about new and updated pull requests (admins; needs a public API address). */
import { confirmAction } from "@/lib/confirm";
import * as React from "react";
import { toast } from "sonner";
import { Copy, Webhook } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/controls";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { errorMessage } from "@/lib/api/client";
import { pullRequestsApi, type PrSettings, type PrWebhook } from "@/lib/api/pull-requests.api";
import { t, timeAgo } from "@/lib/i18n";

function Value({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="mb-1 text-xs text-muted-foreground">{label}</div>
      <div className="flex items-center gap-2">
        <code className="min-w-0 flex-1 break-all rounded-md bg-elevated px-2 py-1.5 font-mono text-2xs">{value}</code>
        <Button size="icon-xs" variant="ghost" aria-label={t("Copy")} onClick={() => void navigator.clipboard?.writeText(value).then(() => toast.success(t("Copied")))}>
          <Copy />
        </Button>
      </div>
    </div>
  );
}

export function WebhookDialog({ projectId }: { projectId: string }) {
  const [open, setOpen] = React.useState(false);
  const [hook, setHook] = React.useState<PrWebhook | null>(null);
  const [secret, setSecret] = React.useState<string | null>(null);
  const [settings, setSettings] = React.useState<PrSettings | null>(null);

  React.useEffect(() => {
    setHook(null);
    setSecret(null);
    setSettings(null);
    if (!open) return;
    pullRequestsApi.webhook(projectId).then(setHook).catch((e) => toast.error(errorMessage(e)));
    pullRequestsApi.settings(projectId).then(setSettings).catch((e) => toast.error(errorMessage(e)));
  }, [open, projectId]);

  const setBlockMerge = async (blockMerge: boolean) => {
    const before = settings;
    setSettings({ blockMerge });
    try {
      setSettings(await pullRequestsApi.updateSettings(projectId, { blockMerge }));
    } catch (e) {
      setSettings(before);
      toast.error(errorMessage(e));
    }
  };

  const enable = async () => {
    try {
      const made = await pullRequestsApi.enableWebhook(projectId);
      setHook(made);
      setSecret(made.secret);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const disable = async () => {
    if (!(await confirmAction({ title: t("Turn off Auto-analyze?"), description: t("Calls from GitHub are refused from now on; a pull request is analyzed only when someone presses Analyze."), confirmLabel: t("Turn off"), tone: "danger" }))) return;
    try {
      await pullRequestsApi.disableWebhook(projectId);
      setSecret(null);
      setHook(await pullRequestsApi.webhook(projectId));
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="secondary">
          <Webhook /> {t("Auto-analyze")}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("Analyze pull requests automatically")}</DialogTitle>
          <DialogDescription>{t("Add a webhook in your GitHub repository (Settings → Webhooks): content type application/json, event “Pull requests”. Veriqa must be reachable from the internet. Each analysis uses the AI budget.")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3 px-5 pb-5">
          {!hook ? (
            <p className="text-sm text-muted-foreground">{t("Loading…")}</p>
          ) : (
            <>
              <Value label="Payload URL" value={hook.url} />
              {secret && (
                <>
                  <Value label="Secret" value={secret} />
                  <p className="text-xs text-flaky">{t("The secret is shown only now.")}</p>
                </>
              )}
              {hook.enabled && <p className="text-xs text-faint">{hook.lastEventAt ? t("Last call from GitHub: {time}", { time: timeAgo(hook.lastEventAt) }) : t("GitHub has not called yet.")}</p>}
              <div className="flex gap-2">
                <Button onClick={() => void enable()}>{hook.enabled ? t("New secret") : t("Turn on")}</Button>
                {hook.enabled && (
                  <Button variant="ghost" className="text-fail hover:text-fail" onClick={() => void disable()}>
                    {t("Turn off")}
                  </Button>
                )}
              </div>
            </>
          )}
          <p className="text-xs text-faint">{t("Draft pull requests are analyzed only when they are marked ready for review.")}</p>
          {settings && (
            <label className="flex items-start gap-3 rounded-lg border border-border p-3">
              <Switch checked={settings.blockMerge} onCheckedChange={(v) => void setBlockMerge(v)} />
              <span className="min-w-0">
                <span className="block text-sm font-medium">{t("Hold the merge until reviewed")}</span>
                <span className="block text-xs text-muted-foreground">
                  {t("The “veriqa/impact” check stays pending while proposed tests are undecided or cross-repository warnings remain. Off: it is always green and says what is left. Only blocks a merge if a branch protection rule requires the check.")}
                </span>
              </span>
            </label>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
