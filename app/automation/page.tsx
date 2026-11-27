import type { Metadata } from "next";
import { Suspense } from "react";
import { AutomationView } from "@/components/automation/automation-view";

export const metadata: Metadata = { title: "Automation Scripts" };

export default function Page() {
  return (
    <Suspense>
      <AutomationView />
    </Suspense>
  );
}
