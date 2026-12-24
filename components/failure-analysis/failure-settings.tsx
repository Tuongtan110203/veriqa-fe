"use client";
import * as React from "react";
import { Loader2, Settings2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/controls";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { type FailureSettings, failureAnalysisApi } from "@/lib/api/failure-analysis.api";
import { errorMessage } from "@/lib/api/client";
import { t } from "@/lib/i18n";

/**
 * How the project analyzes CI failures by itself: grouping always happens when a run finishes; the AI explanation
 * is a choice of an admin (it spends AI turns in their name).
 */
export function FailureAutoSettings({ projectId, canEdit }: { projectId: string; canEdit: boolean }) {
  const [open, setOpen] = React.useState(false);
  const [value, setValue] = React.useState<FailureSettings | null>(null);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    let stale = false;
    failureAnalysisApi
      .settings(projectId)
      .then((s) => !stale && setValue(s))
      .catch((e) => !stale && toast.error(errorMessage(e)));
    return () => {
      stale = true;
    };
  }, [open, projectId]);

  const save = async (on: boolean) => {
    setSaving(true);
    try {
      setValue(await failureAnalysisApi.saveSettings(projectId, on));
      toast.success(on ? t("New CI failures will be explained by the AI") : t("Automatic AI explanation is off"));
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>
        <Settings2 /> {t("Automation")}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{t("Automatic analysis")}</DialogTitle>
            <DialogDescription>{t("What happens by itself when a CI run finishes with failures.")}</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 p-5 pt-0">
            <div className="rounded-lg border border-border p-3">
              <div className="text-sm font-medium">{t("Group failures by root cause")}</div>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {t("Always on and free. A group that was resolved and fails again is reopened as a regression.")}
              </p>
            </div>
            <div className="flex items-start gap-3 rounded-lg border border-border p-3">
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium">{t("Explain new groups with AI")}</div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {t("Up to 5 groups per run, each one AI turn, counted in the name of the admin who switches it on (while they are an admin).")}
                </p>
                {!canEdit && <p className="mt-1.5 text-2xs text-faint">{t("Only admins can change this.")}</p>}
              </div>
              {!value ? (
                <Loader2 className="mt-1 size-4 animate-spin text-muted-foreground" />
              ) : (
                <Switch
                  checked={value.autoAnalyzeWithAi}
                  disabled={!canEdit || saving}
                  onCheckedChange={(v) => void save(v)}
                  aria-label={t("Explain new groups with AI")}
                />
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
