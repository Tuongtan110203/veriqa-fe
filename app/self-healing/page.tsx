import type { Metadata } from "next";
import { Suspense } from "react";
import { SelfHealingView } from "@/components/self-healing/self-healing-view";

export const metadata: Metadata = { title: "Self-Healing Tests" };

export default function Page() {
  return (
    <Suspense>
      <SelfHealingView />
    </Suspense>
  );
}
