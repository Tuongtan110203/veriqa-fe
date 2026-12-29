"use client";
import { confirmDisconnect } from "@/lib/confirm";
import * as React from "react";
import { toast } from "sonner";
import { Loader2, MessageSquare, Send } from "lucide-react";
import { BRANDS } from "@/components/shared/brand-marks";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input, Label } from "@/components/ui/input";
import { Switch } from "@/components/ui/controls";
import { errorMessage, isApiError } from "@/lib/api/client";
import { slackApi, type SlackChoices, type SlackStatus } from "@/lib/api/slack.api";
import { t } from "@/lib/i18n";
import { PlanLockedButton, usePlanAllows } from "@/components/shared/plan-lock";

/** Slack Incoming Webhook: failed test runs (or every finished one) are posted to the channel it belongs to. */
export function SlackCard({ workspaceId, canManage }: { workspaceId: string; canManage: boolean }) {
  // Slack alerts are part of the Team plan; a connected hook can still be removed on any plan
  const allowed = usePlanAllows("team");
  const [status, setStatus] = React.useState<SlackStatus | null>(null);
  const [open, setOpen] = React.useState(false);
  const [url, setUrl] = React.useState("");
  const [channel, setChannel] = React.useState("");
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  const load = React.useCallback(() => {
    slackApi.get(workspaceId).then(setStatus).catch(() => setStatus(null));
  }, [workspaceId]);
  React.useEffect(load, [load]);

  const act = async (work: () => Promise<unknown>, done: string) => {
    setBusy(true);
    try {
      await work();
      toast.success(done);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
      load();
    }
  };

  const connect = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      setStatus(await slackApi.connect(workspaceId, { webhookUrl: url.trim(), channel: channel.trim() || undefined }));
      setOpen(false);
      setUrl("");
      toast.success(t("Slack connected"));
    } catch (err) {
      setError(isApiError(err) && err.fields.webhookUrl ? err.fields.webhookUrl : errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const choose = (choice: SlackChoices, done: string) => {
    setStatus((s) => s && { ...s, ...choice }); // act() reloads the saved value, also after an error
    void act(() => slackApi.update(workspaceId, choice), done);
  };
  const choices = status?.connected
    ? [
        {
          id: "all",
          on: status.notifyAll,
          label: t("Also send passed runs"),
          hint: status.notifyAll ? t("On: a message for every run that passes or fails.") : t("Off: a message only when a run fails."),
          set: (notifyAll: boolean) =>
            choose({ notifyAll }, notifyAll ? t("Slack now gets passed and failed runs") : t("Slack now gets failed runs only")),
        },
        {
          id: "started",
          on: status.notifyStarted,
          label: t("Also send when a scheduled run starts"),
          hint: status.notifyStarted
            ? t("On: a message when a schedule starts its tests, or cannot.")
            : t("Off: a message only when a schedule cannot start its tests."),
          set: (notifyStarted: boolean) =>
            choose(
              { notifyStarted },
              notifyStarted ? t("Slack now hears when a scheduled run starts") : t("Slack no longer hears when a scheduled run starts"),
            ),
        },
      ]
    : [];

  return (
    <div>
      <div className="flex items-center gap-3.5 px-5 py-3.5">
        <BRANDS.slack.Mark className="size-6 shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-sm font-medium">
            Slack
            {status?.connected && (
              <span className={`inline-flex items-center gap-1 text-2xs font-normal ${status.status === "error" ? "text-fail" : "text-pass"}`}>
                <span className={`size-1.5 rounded-full ${status.status === "error" ? "bg-fail" : "bg-pass"}`} />
                {status.status === "error" ? t("Delivery failed") : status.channel || t("Connected")}
              </span>
            )}
          </div>
          <div className="text-xs text-muted-foreground" title={status?.lastError ?? undefined}>
            {status?.status === "error" && status.lastError ? status.lastError : status?.notifyAll ? t("Get a message when a test run passes or fails") : t("Get a message when a test run fails")}
          </div>
        </div>
        {canManage && status && (
          <div className="flex shrink-0 gap-1">
            {status.connected && allowed && (
              <Button size="xs" variant="ghost" disabled={busy} onClick={() => void act(() => slackApi.test(workspaceId), t("Test message sent"))}>
                <Send /> {t("Test")}
              </Button>
            )}
            {!status.connected && !allowed ? (
              <PlanLockedButton plan="team" size="xs" variant="secondary">
                {t("Connect")}
              </PlanLockedButton>
            ) : (
            <Button
              size="xs"
              variant={status.connected ? "ghost" : "secondary"}
              disabled={busy}
              onClick={() => (status.connected ? void confirmDisconnect("Slack").then(async (ok) => {
                      if (ok) await act(() => slackApi.disconnect(workspaceId), t("Slack disconnected"));
                    }) : setOpen(true))}
            >
              {status.connected ? t("Disconnect") : t("Connect")}
            </Button>
            )}
          </div>
        )}
      </div>
      {choices.map((c) => (
        <label key={c.id} className="flex items-start gap-3 pb-4 pl-[3.625rem] pr-5">
          <Switch
            className="mt-0.5"
            checked={c.on}
            disabled={!canManage || !allowed || busy}
            onCheckedChange={c.set}
            aria-describedby={`slack-${c.id}-hint`}
          />
          <span className="min-w-0">
            <span className="block text-[0.8125rem] font-medium leading-6">{c.label}</span>
            <span id={`slack-${c.id}-hint`} className="block text-xs text-muted-foreground">
              {c.hint}
            </span>
          </span>
        </label>
      ))}

      <Dialog open={open} onOpenChange={(o) => { setOpen(o); setError(""); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("Connect Slack")}</DialogTitle>
            <DialogDescription>{t("In Slack, create an Incoming Webhook for the channel and paste its URL here.")}</DialogDescription>
          </DialogHeader>
          <form onSubmit={connect}>
            <div className="space-y-4 p-5">
              <div className="grid gap-1.5">
                <Label htmlFor="slack-url">{t("Webhook URL")}</Label>
                <Input id="slack-url" type="password" autoComplete="off" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://hooks.slack.com/services/…" autoFocus />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="slack-channel">{t("Channel name (optional)")}</Label>
                <Input id="slack-channel" value={channel} maxLength={80} onChange={(e) => setChannel(e.target.value)} placeholder="#qa-alerts" />
              </div>
              <a className="text-xs text-primary hover:underline" href="https://api.slack.com/messaging/webhooks" target="_blank" rel="noreferrer">
                {t("How to create a webhook")}
              </a>
              {error && <p className="text-xs text-fail" role="alert">{error}</p>}
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>{t("Cancel")}</Button>
              <Button type="submit" disabled={busy || !url.trim()}>{busy && <Loader2 className="animate-spin" />} {t("Connect")}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
