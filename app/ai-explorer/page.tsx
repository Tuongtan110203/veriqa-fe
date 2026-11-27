import type { Metadata } from "next";
import { AiExplorerView } from "@/components/ai-explorer/ai-explorer-view";

export const metadata: Metadata = { title: "AI Explorer" };

export default function Page() {
  return <AiExplorerView />;
}
