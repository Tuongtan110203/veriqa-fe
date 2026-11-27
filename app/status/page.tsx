import type { Metadata } from "next";
import { PublicPage } from "@/components/legal/public-page";
import { StatusView } from "@/components/legal/status-view";

export const metadata: Metadata = { title: "System status" };

export default function StatusPage() {
  return (
    <PublicPage
      eyebrow="Status"
      title="System status"
      description="Live health of the Veriqa web app, API, database and email delivery."
    >
      <div className="max-w-4xl">
        <StatusView />
      </div>
    </PublicPage>
  );
}
