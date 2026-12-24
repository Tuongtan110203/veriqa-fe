"use client";
import * as React from "react";
import Link from "next/link";
import { Bug } from "lucide-react";
import { Button } from "@/components/ui/button";
import { bugsApi, type BugItem } from "@/lib/api/bugs.api";
import { atLeast, useSession } from "@/lib/session";
import { t } from "@/lib/i18n";
import { CreateBugDialog, type BugSource } from "./create-bug-dialog";
import { STATUS_LABEL } from "./labels";
import { useProjectRole } from "@/lib/projects/use-project-role";

/** The bugs already raised for a failure, plus a button to raise one (member+). */
export function ReportBug({
  projectId,
  source,
  defaultTitle,
  size = "xs",
  onCreated,
}: {
  projectId: string;
  source: BugSource;
  defaultTitle?: string;
  /** the size of the buttons it stands next to */
  size?: "xs" | "sm";
  onCreated?: () => void;
}) {
  const role = useProjectRole(projectId);
  const canReport = atLeast(role, "member");
  const [bugs, setBugs] = React.useState<BugItem[]>([]);
  const [open, setOpen] = React.useState(false);
  const { resultId, clusterId, snapshotId } = source;

  const load = React.useCallback(() => {
    bugsApi
      .list(projectId, { resultId, clusterId, snapshotId, pageSize: 20 })
      .then((res) => setBugs(res.data))
      .catch(() => setBugs([]));
  }, [projectId, resultId, clusterId, snapshotId]);
  React.useEffect(() => {
    setBugs([]);
    load();
  }, [load]);

  return (
    <div className="flex flex-wrap items-center gap-2">
      {bugs.map((b) => (
        <Link
          key={b.id}
          href={`/bugs?project=${projectId}&bug=${b.id}`}
          className="inline-flex h-6 items-center gap-1 rounded-full border border-border px-2 text-2xs hover:bg-hover"
          title={b.title}
        >
          <Bug className="size-3" /> {b.code} · {t(STATUS_LABEL[b.status])}
        </Link>
      ))}
      {canReport && (
        <Button size={size} variant="secondary" onClick={() => setOpen(true)}>
          <Bug /> {t("Report bug")}
        </Button>
      )}
      <CreateBugDialog open={open} onOpenChange={setOpen} projectId={projectId} source={source} defaultTitle={defaultTitle} onCreated={() => { load(); onCreated?.(); }} />
    </div>
  );
}
