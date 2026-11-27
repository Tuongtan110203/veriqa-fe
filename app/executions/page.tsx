import type { Metadata } from "next";
import { ExecutionsView } from "@/components/executions/executions-view";

export const metadata: Metadata = { title: "Test Executions" };

export default function Page() {
  return <ExecutionsView />;
}
