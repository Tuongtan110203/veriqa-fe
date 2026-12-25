import type { Metadata } from "next";
import { SharedRunReport } from "@/components/executions/shared-run-report";

// the link is a secret between the people who have it
export const metadata: Metadata = { title: "Test report", robots: { index: false, follow: false } };

export default async function PublicRunSharePage({ params }: { params: Promise<{ token: string }> }) {
  return <SharedRunReport token={(await params).token} />;
}
