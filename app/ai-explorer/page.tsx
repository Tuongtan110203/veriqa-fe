import type { Metadata } from "next";
import { Suspense } from "react";
import { AiExplorerView } from "@/components/ai-explorer/ai-explorer-view";

export const metadata: Metadata = { title: "AI Explorer" };

export default function Page() {
  return (
    <Suspense>
      <AiExplorerView />
    </Suspense>
  );
}
