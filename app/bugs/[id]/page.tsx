import { BugDetailView } from "@/components/bugs/bug-detail-view";

export default async function BugDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <BugDetailView bugId={id} />;
}
