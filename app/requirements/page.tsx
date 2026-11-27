import type { Metadata } from "next";
import { Suspense } from "react";
import { RequirementsView } from "@/components/requirements/requirements-view";

export const metadata: Metadata = { title: "Requirements" };

export default function Page() {
  return (
    <Suspense>
      <RequirementsView />
    </Suspense>
  );
}
