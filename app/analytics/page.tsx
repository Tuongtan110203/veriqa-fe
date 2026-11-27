import type { Metadata } from "next";
import { AnalyticsView } from "@/components/analytics/analytics-view";

export const metadata: Metadata = { title: "Reports & Analytics" };

export default function Page() {
  return <AnalyticsView />;
}
