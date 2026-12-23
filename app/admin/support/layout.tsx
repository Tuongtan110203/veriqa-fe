"use client";

import { SupportInbox } from "@/components/admin/support-inbox";
import { AdminPage } from "@/components/admin/ui";
import { t } from "@/lib/i18n";

/** The inbox list stays put while conversations open beside it. */
export default function SupportLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminPage title={t("Support inbox")} description={t("Customers the assistant could not help. Answer them here, and teach the assistant so it knows next time.")}>
      <SupportInbox>{children}</SupportInbox>
    </AdminPage>
  );
}
