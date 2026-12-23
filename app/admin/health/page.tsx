"use client";

import { RefreshCw } from "lucide-react";
import { AdminPage, Card, Loading, Pill, Stat, fmtDate, statusColor, useAdminItem } from "@/components/admin/ui";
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
