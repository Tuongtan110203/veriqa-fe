"use client";

import * as React from "react";
import { BellRing, Bot, CircleDollarSign, Loader2, Mail, Play, Save, Send, ServerCrash, ShieldAlert, Wallet } from "lucide-react";
import { toast } from "sonner";
import { AdminPage, Card, fmtAgo, fmtDate, useAdminItem } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/controls";
import { type AlertRow, type OpsSettings, adminApi } from "@/lib/api/admin.api";
import { errorMessage } from "@/lib/api/client";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const ALERT_ICON: Record<string, { icon: React.ComponentType<{ className?: string }>; chip: string }> = {
  payment: { icon: Wallet, chip: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300" },
  unmatched_payment: { icon: CircleDollarSign, chip: "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300" },
  ai_cost: { icon: Bot, chip: "bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300" },
  errors: { icon: ServerCrash, chip: "bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300" },
  sign_ins: { icon: ShieldAlert, chip: "bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300" },
  digest: { icon: Mail, chip: "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300" },
};

function NumberBox({ value, onChange, step = 1, min, suffix, prefix, label }: { value: number; onChange: (n: number) => void; step?: number; min: number; suffix?: string; prefix?: string; label: string }) {
  return (
    <label className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background/60 px-2.5 text-[0.8125rem] transition focus-within:border-primary focus-within:shadow-[0_0_0_4px_rgb(79_70_229/0.12)]">
      {prefix && <span className="text-faint">{prefix}</span>}
      <input
        type="number"
        aria-label={label}
        value={Number.isFinite(value) ? value : ""}
        min={min}
        step={step}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-16 bg-transparent text-right font-semibold tabular outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
      />
      {suffix && <span className="whitespace-nowrap text-faint">{suffix}</span>}
    </label>
  );
}

function AlertSetting({ icon: Icon, chip, title, description, on, onToggle, children }: { icon: React.ComponentType<{ className?: string }>; chip: string; title: string; description: string; on: boolean; onToggle: (v: boolean) => void; children?: React.ReactNode }) {
  return (
    <div className={cn("flex flex-wrap items-center gap-4 border-b border-border/60 px-5 py-4 last:border-0 transition-opacity", !on && "opacity-60")}>
      <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", chip)}>
        <Icon className="size-[1.125rem]" />
      </span>
      <div className="min-w-[12.5rem] flex-1">
        <p className="text-[0.875rem] font-semibold">{title}</p>
        <p className="mt-0.5 text-[0.8125rem] leading-5 text-muted-foreground">{description}</p>
      </div>
      {children}
      <Switch checked={on} onCheckedChange={onToggle} aria-label={title} />
    </div>
  );
}

export default function AdminAlerts() {
  const ops = useAdminItem(() => adminApi.ops(), []);
  const digest = useAdminItem(() => adminApi.digest(), []);
  const [draft, setDraft] = React.useState<OpsSettings | null>(null);
  const [recent, setRecent] = React.useState<AlertRow[] | null>(null);
  const [busy, setBusy] = React.useState("");

  React.useEffect(() => {
    if (ops.item) {
      setDraft(structuredClone(ops.item.settings));
      setRecent(ops.item.recent);
    }
  }, [ops.item]);
  const dirty = !!draft && !!ops.item && JSON.stringify(draft) !== JSON.stringify(ops.item.settings);
  const edit = (fn: (d: OpsSettings) => void) =>
    setDraft((d) => {
      if (!d) return d;
      const next = structuredClone(d);
      fn(next);
      return next;
    });

  const run = async (key: string, work: () => Promise<unknown>) => {
    setBusy(key);
    try {
      await work();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy("");
    }
  };
  const save = () =>
    run("save", async () => {
      const saved = await adminApi.saveOps(draft!);
      ops.setItem((o) => (o ? { ...o, settings: saved } : o));
      toast.success(t("Settings saved"));
    });
  const send = (everyone: boolean) =>
    run(everyone ? "all" : "me", async () => {
      const r = await adminApi.sendDigest(everyone);
      toast.success(everyone ? t("Digest sent to {n} admins", { n: r.sent }) : t("Digest sent to your inbox"));
      if (everyone) ops.reload();
    });
  const check = () =>
    run("check", async () => {
      setRecent(await adminApi.runChecks());
      toast.success(t("Checks done"));
    });

  const d = draft;
  const hours = Array.from({ length: 24 }, (_, h) => h);

  return (
    <AdminPage
      title={t("Alerts & digest")}
      description={t("Veriqa watches itself and emails you: a summary every morning, and an alert the moment something needs you.")}
      actions={
        <Button variant="secondary" disabled={!!busy} onClick={() => void check()}>
          {busy === "check" ? <Loader2 className="animate-spin" /> : <Play />} {t("Run checks now")}
        </Button>
      }
    >
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_25rem]">
        <div className="grid content-start gap-4">
          {/* digest */}
          <Card
            title={t("Daily digest")}
            description={t("One email with the last 24 hours: people, money, AI, support and errors.")}
            actions={d && <Switch checked={d.digest.enabled} onCheckedChange={(v) => edit((x) => (x.digest.enabled = v))} aria-label={t("Daily digest")} />}
          >
            <div className="flex flex-wrap items-center gap-3 border-t border-border/60 bg-elevated/30 px-5 py-3.5">
              <span className="text-[0.8125rem] text-muted-foreground">{t("Send every day at")}</span>
              <select
                aria-label={t("Hour")}
                disabled={!d?.digest.enabled}
                value={d?.digest.hour ?? 8}
                onChange={(e) => edit((x) => (x.digest.hour = Number(e.target.value)))}
                className="h-9 rounded-lg border border-border bg-surface px-2.5 text-[0.8125rem] font-semibold outline-none focus:border-primary disabled:opacity-50"
              >
                {hours.map((h) => (
                  <option key={h} value={h}>{`${String(h).padStart(2, "0")}:00`}</option>
                ))}
              </select>
              <span className="text-xs text-faint">{t("Vietnam time")}</span>
              <span className="ml-auto flex gap-2">
                <Button size="sm" variant="secondary" disabled={!!busy} onClick={() => void send(false)}>
                  {busy === "me" ? <Loader2 className="animate-spin" /> : <Send />} {t("Send me one now")}
                </Button>
                <Button size="sm" variant="ghost" disabled={!!busy} onClick={() => void send(true)}>
                  {busy === "all" ? <Loader2 className="animate-spin" /> : <Mail />} {t("Send to all admins")}
                </Button>
              </span>
            </div>
            {/* preview */}
            <div className="border-t border-border/60 px-5 py-5">
              <p className="mb-3 text-[0.6875rem] font-semibold uppercase tracking-[0.1em] text-faint">{t("Preview · what it would say now")}</p>
              {!digest.item ? (
                <div className="grid gap-2">{[0, 1].map((i) => <div key={i} className="h-16 animate-pulse rounded-xl bg-elevated/70" />)}</div>
              ) : (
                <>
                  <p className="text-[0.9375rem] font-medium leading-6">{digest.item.headline}</p>
                  <div className="mt-4 grid gap-4 lg:grid-cols-2">
                    {digest.item.sections.map((s) => (
                      <div key={s.title}>
                        <p className="mb-2 text-xs font-semibold text-muted-foreground">{t(s.title)}</p>
                        <div className="grid grid-cols-2 gap-2">
                          {s.items.map((i) => (
                            <div key={i.label} className="rounded-xl border border-border/80 bg-elevated/30 px-3 py-2">
                              <p className="truncate text-[0.71875rem] text-muted-foreground">{t(i.label)}</p>
                              <p className={cn("text-[1.0625rem] font-bold tabular", i.flag && "text-rose-600")}>{i.value}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                  {digest.item.notes.length > 0 && (
                    <div className="mt-4 rounded-xl border border-amber-200/70 bg-amber-50/60 px-4 py-3 dark:border-amber-500/20 dark:bg-amber-500/10">
                      <p className="mb-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300">{t("To look at")}</p>
                      <ul className="list-disc space-y-1 pl-4 text-[0.8125rem] text-amber-900 dark:text-amber-200">
                        {digest.item.notes.map((n) => (
                          <li key={n}>{n}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </>
              )}
            </div>
          </Card>

          {/* alerts */}
          <Card title={t("Alerts")} description={t("Emailed to every admin right away. The same alert is not repeated for a few hours.")} bodyClassName="border-t border-border/60">
            {!d ? (
              <div className="grid gap-2 p-5">{[0, 1, 2].map((i) => <div key={i} className="h-14 animate-pulse rounded-lg bg-elevated/70" />)}</div>
            ) : (
              <>
                <AlertSetting {...ALERT_ICON.payment} title={t("A customer paid")} description={t("Every payment through SePay or a 100 % discount code.")} on={d.alerts.payment} onToggle={(v) => edit((x) => (x.alerts.payment = v))} />
                <AlertSetting
                  {...ALERT_ICON.unmatched_payment}
                  title={t("Money no order matched")}
                  description={t("Someone transferred money but the amount or the transfer text did not match an order: nothing started for them.")}
                  on={d.alerts.unmatchedPayment}
                  onToggle={(v) => edit((x) => (x.alerts.unmatchedPayment = v))}
                />
                <AlertSetting {...ALERT_ICON.ai_cost} title={t("AI spending")} description={t("AI cost today went past this amount.")} on={d.alerts.aiCost.enabled} onToggle={(v) => edit((x) => (x.alerts.aiCost.enabled = v))}>
                  <NumberBox label={t("AI spending")} prefix="$" min={0.01} step={0.5} value={d.alerts.aiCost.usdPerDay} onChange={(n) => edit((x) => (x.alerts.aiCost.usdPerDay = n))} suffix={t("a day")} />
                </AlertSetting>
                <AlertSetting {...ALERT_ICON.errors} title={t("Server errors")} description={t("Customers keep getting “Something went wrong”.")} on={d.alerts.errors.enabled} onToggle={(v) => edit((x) => (x.alerts.errors.enabled = v))}>
                  <NumberBox label={t("Server errors")} min={1} value={d.alerts.errors.perTenMinutes} onChange={(n) => edit((x) => (x.alerts.errors.perTenMinutes = n))} suffix={t("in 10 min")} />
                </AlertSetting>
                <AlertSetting {...ALERT_ICON.sign_ins} title={t("Password guessing")} description={t("Failed sign-ins from one address — someone may be trying passwords.")} on={d.alerts.signIns.enabled} onToggle={(v) => edit((x) => (x.alerts.signIns.enabled = v))}>
                  <NumberBox label={t("Password guessing")} min={3} value={d.alerts.signIns.failedPerIp} onChange={(n) => edit((x) => (x.alerts.signIns.failedPerIp = n))} suffix={t("in 15 min")} />
                </AlertSetting>
              </>
            )}
          </Card>
        </div>

        {/* recent */}
        <Card title={t("Recently sent")} description={t("Alerts and digests, newest first")} className="xl:sticky xl:top-20 xl:self-start">
          {!recent ? (
            <div className="grid gap-2 px-5 pb-5">{[0, 1, 2].map((i) => <div key={i} className="h-14 animate-pulse rounded-lg bg-elevated/70" />)}</div>
          ) : recent.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-6 pb-10 pt-4 text-center">
              <span className="grid size-11 place-items-center rounded-2xl bg-primary/10 text-primary">
                <BellRing className="size-5" />
              </span>
              <p className="text-[0.8125rem] font-semibold">{t("Nothing sent yet")}</p>
              <p className="text-xs text-muted-foreground">{t("When something needs you, it shows up here and in your inbox.")}</p>
            </div>
          ) : (
            <ol className="relative max-h-[calc(100dvh-13.75rem)] overflow-y-auto px-5 pb-4">
              {recent.map((a) => {
                const ic = ALERT_ICON[a.kind] ?? ALERT_ICON.digest;
                return (
                  <li key={a.id} className="group relative flex gap-3 pb-4 last:pb-0">
                    <span className="absolute bottom-0 left-[0.9375rem] top-9 w-px bg-border group-last:hidden" />
                    <span className={cn("relative grid size-8 shrink-0 place-items-center rounded-lg", ic.chip)}>
                      <ic.icon className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1 pt-0.5">
                      <span className="block text-[0.8125rem] font-semibold leading-5">{a.title}</span>
                      {a.body && <span className="mt-0.5 line-clamp-3 block whitespace-pre-line text-xs leading-5 text-muted-foreground">{a.body}</span>}
                      <span className="mt-0.5 block text-[0.6875rem] text-faint" title={fmtDate(a.createdAt)}>
                        {fmtAgo(a.createdAt)}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ol>
          )}
        </Card>
      </div>

      {/* save bar */}
      <div className={cn("pointer-events-none fixed inset-x-0 bottom-6 z-40 flex justify-center transition-all duration-200", dirty ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0")}>
        <div className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-border bg-surface/95 py-2 pl-4 pr-2 shadow-pop backdrop-blur">
          <span className="text-[0.8125rem] font-medium">{t("You have unsaved changes")}</span>
          <Button size="sm" variant="ghost" onClick={() => ops.item && setDraft(structuredClone(ops.item.settings))}>
            {t("Discard")}
          </Button>
          <Button size="sm" disabled={busy === "save"} onClick={() => void save()}>
            {busy === "save" ? <Loader2 className="animate-spin" /> : <Save />} {t("Save")}
          </Button>
        </div>
      </div>
    </AdminPage>
  );
}
