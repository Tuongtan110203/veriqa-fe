import type { Metadata } from "next";
import { Suspense } from "react";
import { ExecutionDetail } from "@/components/executions/execution-detail";
import { RunView } from "@/components/executions/run-view";
import { executionById } from "@/lib/mock-data";

export const metadata: Metadata = { title: "Test run" };

/** Real runs are addressed by id (?project=<projectId>); RUN-xxxx ids still show the CI design mock (phase 3b). */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const mock = executionById(id);
  if (mock) return <ExecutionDetail exec={mock} />;
  return (
    <Suspense>
      <RunView runId={id} />
    </Suspense>
  );
}
