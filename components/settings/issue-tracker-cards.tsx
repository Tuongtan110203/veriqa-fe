"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ListTodo, Ticket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PlanLockedButton, usePlanAllows } from "@/components/shared/plan-lock";
import { type ApiIssueIntegration, type IssueProvider, projectQaApi } from "@/lib/api/projects.api";
import { useTestProject } from "@/lib/test-cases/use-test-project";
import { t } from "@/lib/i18n";

const CARDS: { provider: IssueProvider; name: string; icon: typeof Ticket; hint: string }[] = [
  { provider: "jira", name: "Jira", icon: Ticket, hint: "Send bugs to Jira as issues" },
  { provider: "linear", name: "Linear", icon: ListTodo, hint: "Send bugs to Linear as issues" },
];

/** Jira and Linear are set up per project (Settings → Jira & Linear); these cards show the selected project's state. */
export function IssueTrackerCards({ canManage }: { canManage: boolean }) {
  const router = useRouter();
  const { project } = useTestProject();
  const allowed = usePlanAllows("team");
  const [items, setItems] = React.useState<ApiIssueIntegration[]>([]);

  React.useEffect(() => {
    setItems([]);
    if (!project?.id) return;
    let stale = false;
    projectQaApi
      .listIssueIntegrations(project.id)
      .then((list) => !stale && setItems(list))
      .catch(() => undefined);
    return () => {
      stale = true;
    };
  }, [project?.id]);

  return (
    <>
      {CARDS.map(({ provider, name, icon: Icon, hint }) => {
        const found = items.find((i) => i.provider === provider && i.enabled);
        return (
          <div key={provider} className="flex items-center gap-3 rounded-md border border-border p-3">
            <span className="flex size-9 items-center justify-center rounded-md border border-border bg-elevated"><Icon className="size-4" /></span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-sm font-medium">
                {name}
                {found && (
                  <span className="inline-flex items-center gap-1 text-2xs font-normal text-pass">
                    <span className="size-1.5 rounded-full bg-pass" />{found.projectKey}
                  </span>
                )}
              </div>
              <div className="truncate text-xs text-muted-foreground">
                {found && project ? t("Connected for project {0}", { 0: project.name }) : t(hint)}
              </div>
            </div>
            {canManage && !found && !allowed ? (
              <PlanLockedButton plan="team" size="xs" variant="secondary">
                {t("Connect")}
              </PlanLockedButton>
            ) : canManage && (
              <Button size="xs" variant={found ? "ghost" : "secondary"} onClick={() => router.replace("/settings?tab=issues", { scroll: false })}>
                {found ? t("Manage") : t("Connect")}
              </Button>
            )}
          </div>
        );
      })}
    </>
  );
}
