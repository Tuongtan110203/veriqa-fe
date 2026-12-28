"use client";
import * as React from "react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/controls";
import { errorMessage } from "@/lib/api/client";
import { healingApi, type HealMode, type HealPolicy } from "@/lib/api/healing.api";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const MODES: { mode: HealMode; label: string; what: string }[] = [
  { mode: "suggest", label: "Suggest only", what: "The AI proposes a new locator and waits. The pull request opens when you approve it." },
  {
    mode: "auto_apply",
    label: "Auto pull request",
    what: "At least {n}% sure: the pull request opens by itself and the test runs again on CI. Less sure: it waits for you.",
  },
  { mode: "off", label: "Off", what: "CI failures are not scanned and no pull request is opened." },
];

/** What Veriqa may do with a broken locator, and when it looks for one. */
export function HealingPolicy({ projectId, policy, canEdit, onChange }: { projectId: string; policy: HealPolicy; canEdit: boolean; onChange: (p: HealPolicy) => void }) {
  // shown at once: the answer takes a moment
  const [saving, setSaving] = React.useState<Partial<HealPolicy> | null>(null);
  const { mode, autoScan, autoApplyMinConfidence } = { ...policy, ...saving };

  const save = async (patch: Partial<HealPolicy>) => {
    setSaving(patch);
    try {
      onChange(await healingApi.setPolicy(projectId, patch));
      toast.success(t("Healing policy updated"));
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setSaving(null);
    }
  };

  return (
    <section aria-label={t("Healing policy")} className="mb-4 flex flex-col rounded-xl border border-border bg-surface max-lg:divide-y lg:flex-row lg:divide-x divide-border">
      <div className="min-w-0 flex-1 px-5 py-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
          <h2 id="heal-mode" className="text-sm font-medium">{t("When a new locator is found")}</h2>
          <div role="radiogroup" aria-labelledby="heal-mode" className="flex max-w-full gap-0.5 rounded-lg border border-border bg-elevated p-0.5 max-sm:w-full">
            {MODES.map((m) => (
              <button
                key={m.mode}
                type="button"
                role="radio"
                aria-checked={mode === m.mode}
                disabled={!canEdit || !!saving}
                onClick={() => mode !== m.mode && void save({ mode: m.mode })}
                className={cn(
                  "min-h-8 whitespace-nowrap rounded-md px-3 text-[0.8125rem] font-medium text-muted-foreground outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/40 enabled:cursor-pointer enabled:hover:text-foreground max-sm:flex-auto max-sm:px-2",
                  mode === m.mode && "bg-surface text-foreground shadow-[0_1px_2px_rgb(24_24_27/0.08),0_0_0_1px_var(--border)]",
                )}
              >
                {t(m.label)}
              </button>
            ))}
          </div>
        </div>
        <p role="status" className="mt-2.5 text-xs leading-5 text-muted-foreground">
          {t(MODES.find((m) => m.mode === mode)!.what, { n: Math.round(autoApplyMinConfidence * 100) })}
          {!canEdit && <span className="text-faint"> {t("Only admins can change this.")}</span>}
        </p>
      </div>
      <label className={cn("flex items-start gap-3 px-5 py-4 lg:w-80 lg:shrink-0", mode === "off" && "opacity-60")}>
        <Switch
          className="mt-0.5"
          checked={autoScan && mode !== "off"}
          disabled={!canEdit || !!saving || mode === "off"}
          onCheckedChange={(v) => void save({ autoScan: v })}
        />
        <span className="min-w-0">
          <span className="block text-sm font-medium leading-6">{t("Scan when CI fails")}</span>
          <span className="block text-xs leading-5 text-muted-foreground">
            {autoScan || mode === "off" ? t("Uses the AI budget each time a CI run fails.") : t("Off: press Scan CI failures yourself.")}
          </span>
        </span>
      </label>
    </section>
  );
}
