import type { Metadata } from "next";
import { StatusPageContent } from "@/components/legal/status-view";

export const metadata: Metadata = {
  title: "System status",
  description: "Live status of Veriqa: the website, servers, database and email.",
};

export default function StatusPage() {
  return <StatusPageContent />;
}
