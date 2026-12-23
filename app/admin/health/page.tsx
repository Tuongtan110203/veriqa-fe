"use client";

import * as React from "react";
import { Eraser, Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { AdminPage, Card, Facts, Loading, Pill, Stat, fmtDate, fmtNum, statusColor, useAdminItem } from "@/components/admin/ui";
import { errorMessage } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { adminApi } from "@/lib/api/admin.api";
import { t } from "@/lib/i18n";

const uptime = (s: number) => {
  const d = Math.floor(s / 86_400);
  const h = Math.floor((s % 86_400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  return d ? `${d} d ${h} h` : h ? `${h} h ${m} m` : `${m} m`;
};

export default function AdminHealth() {
  const { item: h, error, reload } = useAdminItem(() => adminApi.health(), []);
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
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label={t("Overall")} value={<Pill color={statusColor(h.status)}>{h.status}</Pill>} />
        <Stat label={t("API up for")} value={uptime(h.uptimeS)} />
        <Stat label={t("Version")} value={h.version} />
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
      <Card title={t("Checks")} className="mt-4">
        <ul className="divide-y divide-border">
          {Object.entries(h.checks).map(([name, c]) => (
            <li key={name} className="flex items-center justify-between px-4 py-3 text-sm">
              <span className="font-medium capitalize">{name}</span>
              <span className="flex items-center gap-3 text-muted-foreground">
                {c.latencyMs !== undefined && <span className="tabular">{c.latencyMs} ms</span>}
                {c.delivery && <span>{c.delivery}</span>}
                <Pill color={statusColor(c.status)}>{c.status}</Pill>
              </span>
            </li>
          ))}
        </ul>
      </Card>
    </AdminPage>
  );
}
