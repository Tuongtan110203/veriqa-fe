"use client";

import * as React from "react";
import { Plus, RotateCcw, X } from "lucide-react";
import { toast } from "sonner";
import { type CustomStatusesMap, projectSettingsApi } from "@/lib/api/projects.api";
import { errorMessage } from "@/lib/api/client";
import { useTestProject } from "@/lib/test-cases/use-test-project";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type OutcomeKey = keyof CustomStatusesMap;

const OUTCOME_GROUPS: Array<{
  key: OutcomeKey;
  label: string;
  pillClass: string;
}> = [
  {
    key: "passed",
    label: "Custom statuses when test is passed",
    pillClass: "bg-sky-500/90 text-white",
  },
  {
    key: "failed",
    label: "Custom statuses when test is failed",
    pillClass: "bg-sky-500/90 text-white",
  },
  {
    key: "skipped",
    label: "Custom statuses when test is skipped",
    pillClass: "bg-sky-500/90 text-white",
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
    return (
      <div className="rounded-xl border border-border bg-surface p-6 text-sm text-muted-foreground">
        {t("Select a project from the sidebar or Projects hub to configure custom statuses.")}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">{t("Custom statuses")}</h2>
          <p className="text-xs text-muted-foreground">
            {t("On this page, you can configure custom status tags for")} <strong className="text-foreground">{project.name}</strong>.
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
          disabled={saving}
          onClick={() => void persist(DEFAULT_MAP)}
        >
          <RotateCcw className="mr-1.5 size-3.5" />
          {t("Reset defaults")}
        </Button>
      </div>

      {loading ? (
        <div className="rounded-xl border border-border bg-surface p-6 text-sm text-muted-foreground">
          {t("Loading custom statuses...")}
        </div>
      ) : (
        <div className="space-y-5">
          {OUTCOME_GROUPS.map((group) => (
            <div key={group.key} className="space-y-2">
              <div className="text-sm font-medium text-foreground">{t(group.label)}</div>
              <div className="rounded-xl border border-border bg-elevated/40 p-3">
                <div className="flex flex-wrap items-center gap-2">
                  {statuses[group.key].map((tag) => (
                    <span
                      key={tag}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium ${group.pillClass}`}
                    >
                      {tag}
                      <button
                        type="button"
                        onClick={() => removeTag(group.key, tag)}
                        disabled={saving}
                        className="rounded-full p-0.5 hover:bg-black/15"
                        title={t("Remove")}
                      >
                        <X className="size-3" />
                      </button>
                    </span>
                  ))}
                  {statuses[group.key].length === 0 && (
                    <span className="text-xs text-muted-foreground">
                      {t("No custom statuses configured.")}
                    </span>
                  )}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    addTag(group.key);
                  }}
                  className="mt-3 flex max-w-sm items-center gap-2"
                >
                  <Input
                    value={drafts[group.key]}
                    onChange={(e) =>
                      setDrafts((prev) => ({ ...prev, [group.key]: e.target.value }))
                    }
                    placeholder={t("Add status tag...")}
                    className="h-8 bg-surface text-xs"
                  />
                  <Button
                    type="submit"
                    size="sm"
                    variant="outline"
                    className="h-8 shrink-0"
                    disabled={saving || !drafts[group.key].trim()}
                  >
                    <Plus className="mr-1 size-3.5" />
                    {t("Add")}
                  </Button>
                </form>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
