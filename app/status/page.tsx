import type { Metadata } from "next";
import { PublicPage } from "@/components/legal/public-page";
import { StatusView } from "@/components/legal/status-view";

export const metadata: Metadata = { title: "System status" };

export default function StatusPage() {
  return (
    <PublicPage>
      <StatusView />
    </PublicPage>
  );
}
