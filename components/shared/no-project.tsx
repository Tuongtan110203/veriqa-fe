"use client";
import Link from "next/link";
import { FolderKanban, Plus } from "lucide-react";
import { EmptyState } from "@/components/shared/primitives";
import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";
import { atLeast, useSession } from "@/lib/session";

/** What a project page shows while the workspace has no project: why it is empty, and the way to the first one. */
export function NoProject({ description }: { description: string }) {
  const { workspace } = useSession();
  const canCreate = atLeast(workspace?.role, "admin");
  return (
    <div className="rounded-xl border border-border bg-surface">
      <EmptyState
        icon={<FolderKanban />}
        title={t("Create a project first")}
        description={canCreate ? description : t("Ask a workspace admin to create a project.")}
        action={
          canCreate ? (
            <Button asChild>
              <Link href="/projects?new=1"><Plus /> {t("Create project")}</Link>
            </Button>
          ) : undefined
        }
      />
    </div>
  );
}
