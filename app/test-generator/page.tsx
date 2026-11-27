import type { Metadata } from "next";
import { Suspense } from "react";
import { GeneratorView } from "@/components/test-generator/generator-view";

export const metadata: Metadata = { title: "AI Test Generator" };

export default function Page() {
  return (
    <Suspense>
      <GeneratorView />
    </Suspense>
  );
}
