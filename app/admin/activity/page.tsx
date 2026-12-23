"use client";

import * as React from "react";
import { ActivityFeed } from "@/components/admin/activity-feed";
import { AdminActions } from "@/components/admin/admin-actions";
import { AdminPage, Card } from "@/components/admin/ui";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export default function AdminActivity() {
  const [tab, setTab] = React.useState<"customers" | "admins">("customers");
  return (
    <AdminPage title={t("Activity log")} description={t("Everything people do in Veriqa — every change, sign-in and failed attempt — and what admins did here.")}>
      <Card
        title={
          <span className="inline-flex gap-1 rounded-lg bg-elevated p-0.5">
            {(
              [
                ["customers", t("Customers")],
                ["admins", t("By admins")],
              ] as const
            ).map(([k, l]) => (
              <button key={k} onClick={() => setTab(k)} className={cn("rounded-md px-3 py-1 text-xs font-medium", tab === k ? "bg-surface text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground")}>
                {l}
              </button>
            ))}
          </span>
        }
      >
        {tab === "customers" ? <ActivityFeed /> : <AdminActions />}
      </Card>
    </AdminPage>
  );
}
