"use client";

import * as React from "react";
import { Plus, RotateCcw, X } from "lucide-react";
import { toast } from "sonner";
import { type CustomStatusesMap, projectSettingsApi } from "@/lib/api/projects.api";
import { errorMessage } from "@/lib/api/client";
import { useTestProject } from "@/lib/test-cases/use-test-project";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ListSkeleton } from "@/components/shared/primitives";
import { badgeVariants } from "@/components/ui/badge";
import { SettingsCard, SettingsNoProject, SettingsPage } from "./settings-section";
import { Input } from "@/components/ui/input";

type OutcomeKey = keyof CustomStatusesMap;

/** Tinted like the result they belong to (passed / failed / skipped badges elsewhere). */
const OUTCOME_GROUPS: Array<{
  key: OutcomeKey;
  label: string;
  variant: "pass" | "fail" | "default";
}> = [
  {
    key: "passed",
    label: "Custom statuses when test is passed",
    variant: "pass",
  },
  {
    key: "failed",
    label: "Custom statuses when test is failed",
    variant: "fail",
  },
  {
    key: "skipped",
    label: "Custom statuses when test is skipped",
    variant: "default",
  },
];

const DEFAULT_MAP: CustomStatusesMap = {
  passed: ["Expected behaviour", "Management decision", "Minor issue"],
  failed: ["Expected error", "Known issue", "Dependent defect"],
  skipped: [
    "Blocked",
    "Obsolete",
    "Missing implementation",
    "Unexecuted",
    "Not ready",
    "No time",
  ],
};

export function CustomStatusesPanel() {
  const { project } = useTestProject();
  const [statuses, setStatuses] = React.useState<CustomStatusesMap>(DEFAULT_MAP);
  const [drafts, setDrafts] = React.useState<Record<OutcomeKey, string>>({
    passed: "",
    failed: "",
    skipped: "",
  });
  const [loading, setLoading] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    if (!project?.id) return;
    setLoading(true);
    projectSettingsApi
      .getCustomStatuses(project.id)
      .then((res) => setStatuses(res))
      .catch((err) => toast.error(errorMessage(err)))
      .finally(() => setLoading(false));
  }, [project?.id]);

  const persist = async (next: CustomStatusesMap) => {
    if (!project?.id) return;
    setSaving(true);
    try {
      const saved = await projectSettingsApi.setCustomStatuses(project.id, next);
      setStatuses(saved);
      toast.success(t("Custom statuses updated"));
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const addTag = (group: OutcomeKey) => {
    const val = drafts[group].trim();
    if (!val) return;
    if (statuses[group].includes(val)) {
      setDrafts((prev) => ({ ...prev, [group]: "" }));
      return;
    }
    const next = {
      ...statuses,
      [group]: [...statuses[group], val],
    };
    setDrafts((prev) => ({ ...prev, [group]: "" }));
    void persist(next);
  };

  const removeTag = (group: OutcomeKey, tag: string) => {
    const next = {
      ...statuses,
      [group]: statuses[group].filter((item) => item !== tag),
    };
    void persist(next);
  };

  if (!project) {
    return <SettingsNoProject id="statuses" text={t("Select a project from the sidebar or Projects hub to configure custom statuses.")} />;
  }

  return (
    <SettingsPage
      id="statuses"
      scope={project.name}
      actions={
        <Button size="sm" variant="secondary" disabled={saving} onClick={() => void persist(DEFAULT_MAP)}>
          <RotateCcw /> {t("Reset defaults")}
        </Button>
      }
    >
      <SettingsCard flush>
        {loading ? (
          <ListSkeleton rows={3} />
        ) : (
          <div className="divide-y divide-border">
            {OUTCOME_GROUPS.map((group) => (
              <div key={group.key} className="grid gap-3 px-5 py-4 sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] sm:gap-8">
                <div className="text-[0.8125rem] font-medium leading-[1.375rem]">{t(group.label)}</div>
                <div className="min-w-0 space-y-3">
                  <div className="flex min-h-[1.375rem] flex-wrap items-center gap-1.5">
                    {statuses[group.key].map((tag) => (
                      <span key={tag} className={cn(badgeVariants({ variant: group.variant }), "pr-0.5")}>
                        {tag}
                        <button
                          type="button"
                          onClick={() => removeTag(group.key, tag)}
                          disabled={saving}
                          className="grid size-4 place-items-center rounded-sm opacity-70 hover:bg-foreground/10 hover:opacity-100"
                          title={t("Remove")}
                          aria-label={t("Remove {name}", { name: tag })}
                        >
                          <X />
                        </button>
                      </span>
                    ))}
                    {statuses[group.key].length === 0 && <span className="text-xs text-muted-foreground">{t("No custom statuses configured.")}</span>}
                  </div>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      addTag(group.key);
                    }}
                    className="flex max-w-sm items-center gap-2"
                  >
                    <Input
                      value={drafts[group.key]}
                      onChange={(e) => setDrafts((prev) => ({ ...prev, [group.key]: e.target.value }))}
                      placeholder={t("Add status tag...")}
                      aria-label={`${t(group.label)}: ${t("Add status tag...")}`}
                      className="h-8"
                    />
                    <Button type="submit" size="sm" variant="secondary" disabled={saving || !drafts[group.key].trim()}>
                      <Plus /> {t("Add")}
                    </Button>
                  </form>
                </div>
              </div>
            ))}
          </div>
        )}
      </SettingsCard>
    </SettingsPage>
  );
}
