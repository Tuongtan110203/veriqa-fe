"use client";

import * as React from "react";
import Link from "next/link";
import { Activity, ArrowUpRight, Bot, Clock, Database, Eraser, GitBranch, Loader2, Mail, RefreshCw, Server, ServerCrash, Webhook } from "lucide-react";
import { toast } from "sonner";
import { AdminPage, Card, Facts, KpiCard, Loading, Pill, fmtDate, fmtNum, statusColor, useAdminItem } from "@/components/admin/ui";
import { errorMessage } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { adminApi, type SystemEventKind } from "@/lib/api/admin.api";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const uptime = (s: number) => {
  const d = Math.floor(s / 86_400);
  const h = Math.floor((s % 86_400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  return d ? `${d} d ${h} h` : h ? `${h} h ${m} m` : `${m} m`;
};
const CHECK_ICON: Record<string, React.ComponentType<{ className?: string }>> = { api: Server, database: Database, email: Mail };
const ERRORS: { kind: SystemEventKind; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { kind: "http", label: "Server errors", icon: ServerCrash },
  { kind: "mail", label: "Emails not sent", icon: Mail },
  { kind: "webhook", label: "Webhooks refused", icon: Webhook },
  { kind: "job", label: "AI jobs failed", icon: Bot },
];

export default function AdminHealth() {
  const { item: h, error, reload } = useAdminItem(() => adminApi.health(), []);
  const errors = useAdminItem(() => adminApi.errorSummary(), []);
  const [pruning, setPruning] = React.useState(false);
  const prune = async () => {
    setPruning(true);
    try {
      const r = await adminApi.prune();
      toast.success(t("Removed {n} old log lines and {s} expired sessions", { n: fmtNum(r.deletedLines), s: fmtNum(r.deletedSessions) }));
      reload();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setPruning(false);
    }
  };
  if (error) return <AdminPage title={t("System health")}><p className="text-sm text-fail">{error}</p></AdminPage>;
  if (!h) return <Loading />;
  const ok = h.status === "operational";
  const count = (k: SystemEventKind) => errors.item?.totals.find((x) => x.kind === k)?.day ?? 0;
  return (
    <AdminPage
      title={t("System health")}
      description={t("Checked {when}", { when: fmtDate(h.checkedAt) })}
      actions={
        <Button size="sm" variant="secondary" onClick={reload}>
          <RefreshCw /> {t("Check again")}
        </Button>
      }
    >
      <div className={cn("anim-fade-up flex items-center gap-4 rounded-2xl border px-5 py-4", ok ? "border-emerald-500/25 bg-emerald-500/[0.06]" : "border-amber-500/30 bg-amber-500/[0.07]")}>
        <span className={cn("relative grid size-11 place-items-center rounded-xl text-white", ok ? "bg-emerald-500" : "bg-amber-500")}>
          <Activity className="size-5" />
        </span>
        <div>
          <p className="text-[1rem] font-semibold">{ok ? t("Everything is running") : t("Something is not quite right")}</p>
          <p className="text-[0.8125rem] text-muted-foreground">{ok ? t("The API, the database and email all answer.") : t("A service below is slow or not answering — customers may notice.")}</p>
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <KpiCard label={t("API up for")} value={uptime(h.uptimeS)} hint={t("since the last restart")} icon={Clock} accent="sky" />
        <KpiCard label={t("Version")} value={h.version} hint={t("what the server runs")} icon={GitBranch} accent="violet" delay={40} />
        <KpiCard label={t("Errors in the last 24 hours")} value={errors.item ? fmtNum(ERRORS.reduce((n, e) => n + count(e.kind), 0)) : "—"} hint={t("server, email, webhooks, AI")} icon={ServerCrash} accent="rose" delay={80} />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card title={t("Checks")} description={t("Asked every time you open this page")}>
          <ul className="grid gap-2 px-5 pb-5">
            {Object.entries(h.checks).map(([name, c]) => {
              const Icon = CHECK_ICON[name] ?? Server;
              return (
                <li key={name} className="flex items-center gap-3 rounded-xl border border-border/70 px-3.5 py-3">
                  <span className="grid size-9 place-items-center rounded-lg bg-elevated text-muted-foreground">
                    <Icon className="size-4" />
                  </span>
                  <span className="flex-1 text-sm font-semibold capitalize">{name}</span>
                  {c.latencyMs !== undefined && <span className="text-xs tabular text-muted-foreground">{c.latencyMs} ms</span>}
                  {c.delivery && <span className="text-xs text-muted-foreground">{c.delivery}</span>}
                  <Pill color={statusColor(c.status)}>{c.status}</Pill>
                </li>
              );
            })}
          </ul>
        </Card>
        <Card
          title={t("Errors today")}
          description={t("What went wrong in the last 24 hours")}
          actions={
            <Link href="/admin/errors" className="inline-flex items-center gap-1 text-[0.8125rem] font-medium text-primary hover:underline">
              {t("System errors")} <ArrowUpRight className="size-3.5" />
            </Link>
          }
        >
          <ul className="grid grid-cols-2 gap-2 px-5 pb-5">
            {ERRORS.map((e) => {
              const n = count(e.kind);
              return (
                <li key={e.kind}>
                  <Link href="/admin/errors" className="flex items-center gap-3 rounded-xl border border-border/70 px-3.5 py-3 transition hover:border-border-strong">
                    <e.icon className={cn("size-4", n ? "text-rose-500" : "text-faint")} />
                    <span className="min-w-0 flex-1 truncate text-[0.8125rem] text-muted-foreground">{t(e.label)}</span>
                    <span className={cn("text-lg font-bold tabular", n ? "text-rose-600" : "text-foreground")}>{errors.item ? n : "—"}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>

      {h.retention && (
        <Card
          title={t("Activity log keeping")}
          description={h.retention.days ? t("Lines older than {n} days are removed once a day (ACTIVITY_RETENTION_DAYS). The log of admin actions is kept.", { n: h.retention.days }) : t("Kept for ever (ACTIVITY_RETENTION_DAYS = 0).")}
          className="mt-4"
          actions={
            <Button size="sm" variant="secondary" disabled={pruning} onClick={() => void prune()}>
              {pruning ? <Loader2 className="animate-spin" /> : <Eraser />} {t("Clean up now")}
            </Button>
          }
        >
          <Facts
            items={[
              [t("Kept for"), h.retention.days ? t("{n} days", { n: h.retention.days }) : t("Forever")],
              [t("Last clean-up"), fmtDate(h.retention.lastRunAt)],
              [t("Lines removed"), fmtNum(h.retention.deletedLines)],
              [t("Expired sessions removed"), fmtNum(h.retention.deletedSessions)],
            ]}
          />
        </Card>
      )}
    </AdminPage>
  );
}
