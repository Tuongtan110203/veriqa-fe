import type { Metadata } from "next";
import { StatusPageContent } from "@/components/legal/status-view";

export const metadata: Metadata = {
  title: "System status",
  description: "Live health telemetry of the Veriqa web app, NestJS API, PostgreSQL database, and SMTP email delivery.",
};

export default function StatusPage() {
  return <StatusPageContent />;
}
