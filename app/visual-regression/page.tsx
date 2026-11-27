import type { Metadata } from "next";
import { VisualRegressionView } from "@/components/visual-regression/visual-regression-view";

export const metadata: Metadata = { title: "Visual Regression AI" };

export default function Page() {
  return <VisualRegressionView />;
}
