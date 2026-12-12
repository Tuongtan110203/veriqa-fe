import type { Metadata } from "next";
import { Suspense } from "react";
import { PrImpactView } from "@/components/pull-requests/pr-impact-view";

export const metadata: Metadata = { title: "PR Impact Analysis" };

export default function Page() {
  return (
    <Suspense>
      <PrImpactView />
    </Suspense>
  );
}
