import type { Metadata } from "next";
import { Suspense } from "react";
import { RunView } from "@/components/executions/run-view";

export const metadata: Metadata = { title: "Test run" };

/** A run is addressed by id (?project=<projectId>). */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense>
      <RunView runId={id} />
    </Suspense>
  );
}
