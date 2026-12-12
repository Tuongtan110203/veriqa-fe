import type { Metadata } from "next";
import { Suspense } from "react";
import { VisualRegressionView } from "@/components/visual-regression/visual-regression-view";

export const metadata: Metadata = { title: "Visual Regression AI" };

export default function Page() {
  return (
    <Suspense>
      <VisualRegressionView />
    </Suspense>
  );
}
