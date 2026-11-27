import type { Metadata } from "next";
import { FailureAnalysisView } from "@/components/failure-analysis/failure-analysis-view";

export const metadata: Metadata = { title: "AI Failure Analysis" };

export default function Page() {
  return <FailureAnalysisView />;
}
