import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ExecutionDetail } from "@/components/executions/execution-detail";
import { executionById, executions } from "@/lib/mock-data";

export function generateStaticParams() {
  return executions.map((e) => ({ id: e.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  return { title: id };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const exec = executionById(id);
  if (!exec) notFound();
  return <ExecutionDetail exec={exec} />;
}
