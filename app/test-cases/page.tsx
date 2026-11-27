import type { Metadata } from "next";
import { Suspense } from "react";
import { TestCasesView } from "@/components/test-cases/test-cases-view";

export const metadata: Metadata = { title: "Test Cases" };

export default function Page() {
  return (
    <Suspense>
      <TestCasesView />
    </Suspense>
  );
}
