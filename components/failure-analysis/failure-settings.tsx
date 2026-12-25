"use client";
import * as React from "react";
import { Loader2, Settings2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/controls";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { type FailureSettings, failureAnalysisApi } from "@/lib/api/failure-analysis.api";
import { errorMessage } from "@/lib/api/client";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const MAX_GROUPS = 50;

/**
 * How the project analyzes CI failures by itself: grouping always happens when a run finishes; the AI explanation
 * is a choice of an admin (it spends AI turns in their name).
 */
export function FailureAutoSettings({ projectId, canEdit }: { projectId: string; canEdit: boolean }) {
  const [open, setOpen] = React.useState(false);
  const [value, setValue] = React.useState<FailureSettings | null>(null);
  const [limit, setLimit] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    let stale = false;
    failureAnalysisApi
      .settings(projectId)
      .then((s) => {
        if (stale) return;
        setValue(s);
        setLimit(String(s.maxGroupsPerRun));
      })
      .catch((e) => !stale && toast.error(errorMessage(e)));
    return () => {
      stale = true;
    };
  }, [open, projectId]);

  const groups = Number(limit);
  const limitValid = Number.isInteger(groups) && groups >= 1 && groups <= MAX_GROUPS;
  const limitChanged = !!value && limit !== String(value.maxGroupsPerRun);

  const saveLimit = async () => {
    setSaving(true);
    try {
      const saved = await failureAnalysisApi.saveSettings(projectId, { maxGroupsPerRun: groups });
      setValue(saved);
      setLimit(String(saved.maxGroupsPerRun));
      toast.success(t("The AI explains up to {0} groups per run", { 0: saved.maxGroupsPerRun }));
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const save = async (on: boolean) => {
    setSaving(true);
    try {
      setValue(await failureAnalysisApi.saveSettings(projectId, { autoAnalyzeWithAi: on }));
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
            <div className="rounded-lg border border-border p-3">
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium">{t("Explain new groups with AI")}</div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {t("Each group is one AI turn, counted in the name of the admin who switches it on (while they are an admin).")}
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
              {value && (
                <form
                  className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-border pt-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (limitChanged && limitValid) void saveLimit();
                  }}
                >
                  <label htmlFor="fa-limit" className="min-w-0 flex-1 text-sm">
                    {t("Groups per run")}
                    <span className={cn("block text-xs", limitValid ? "text-muted-foreground" : "text-fail")} id="fa-limit-hint">
                      {limitValid
                        ? t("The other groups wait: explain them yourself, or on the next run they fail in.")
                        : t("Enter a whole number from 1 to {0}.", { 0: MAX_GROUPS })}
                    </span>
                  </label>
                  <Input
                    id="fa-limit"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={MAX_GROUPS}
                    value={limit}
                    disabled={!canEdit || saving}
                    aria-invalid={!limitValid}
                    aria-describedby="fa-limit-hint"
                    onChange={(e) => setLimit(e.target.value)}
                    className="w-20"
                  />
                  {canEdit && (
                    <Button type="submit" size="sm" variant="secondary" disabled={!limitChanged || !limitValid || saving}>
                      {t("Save")}
                    </Button>
                  )}
                </form>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
