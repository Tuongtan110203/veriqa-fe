"use client";
import * as React from "react";
import { Eye, Loader2, Lock, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/controls";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { aiStatusApi, type ApiAiStatus, type ApiSelectableAiModel } from "@/lib/api/ai.api";
import { errorMessage, isApiError } from "@/lib/api/client";
import { atLeast, PLAN_LABEL, useSession } from "@/lib/session";
import { t } from "@/lib/i18n";

const DEFAULT_VALUE = "__default";

const TIER_LABEL: Record<ApiSelectableAiModel["tier"], string> = {
  fast: "Fast",
  balanced: "Balanced",
  best: "Pro",
};

const TIER_CLASS: Record<ApiSelectableAiModel["tier"], string> = {
  fast: "bg-elevated text-muted-foreground",
  balanced: "bg-primary-soft text-primary dark:text-ring",
  best: "bg-ai-soft text-ai ring-1 ring-ai-border",
};

export function AiModelCard({ planKey }: { planKey?: string }) {
  const { workspace } = useSession();
  const canManage = workspace ? atLeast(workspace.role, "admin") : false;
  const [status, setStatus] = React.useState<ApiAiStatus | null>(null);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    if (!workspace?.id) return;
    let alive = true;
    aiStatusApi
      .get(workspace.id)
      .then((res) => alive && setStatus(res))
      .catch(() => alive && setStatus(null));
    return () => {
      alive = false;
    };
  }, [workspace?.id, planKey]);

  if (!workspace) return null;
  if (status && (!status.models || status.models.length === 0)) return null;

  const models = status?.models ?? [];

  const onChange = async (value: string) => {
    const nextModel = value === DEFAULT_VALUE ? null : value;
    setSaving(true);
    try {
      const updated = await aiStatusApi.setModel(workspace.id, nextModel);
      setStatus(updated);
      const chosen = updated.models?.find((m) => m.id === (updated.selectedModel ?? updated.effectiveModel));
      toast.success(t("AI model updated"), {
        description: chosen ? chosen.label : t("Platform default"),
      });
    } catch (e) {
      if (isApiError(e, "AI_MODEL_PLAN_LOCKED")) {
        toast.error(t("Upgrade plan to unlock this model"), { description: e.message });
      } else {
        toast.error(t("Could not update AI model"), { description: errorMessage(e) });
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="rounded-xl border border-border bg-surface px-6 py-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5 min-w-0">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-ai-soft text-ai ring-1 ring-ai-border">
            <Sparkles className="size-4.5" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-semibold tracking-tight">{t("AI Model")}</h3>
              {status?.plan === "enterprise" ? (
                <span className="rounded-full bg-primary-soft px-2 py-0.5 text-2xs font-semibold text-primary">
                  {t("All models unlocked · Unlimited")}
                </span>
              ) : status?.plan ? (
                <span className="rounded-full bg-elevated px-2 py-0.5 text-2xs font-medium text-muted-foreground">
                  {t(PLAN_LABEL[status.plan] ?? status.plan)}
                </span>
              ) : null}
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {canManage
                ? t("Select the default AI model for this workspace.")
                : t("Managed by workspace admins.")}
            </p>
          </div>
        </div>

        <div className="w-full sm:w-[320px] shrink-0">
          {!status ? (
            <Skeleton className="h-10 rounded-lg" />
          ) : (
            <div className="flex items-center gap-2">
              <Select
                value={status.selectedModel ?? DEFAULT_VALUE}
                onValueChange={(v) => void onChange(v)}
                disabled={!canManage || saving}
              >
                <SelectTrigger className="h-10 w-full rounded-lg bg-surface text-xs shadow-xs">
                  <SelectValue placeholder={t("Select AI model")} />
                </SelectTrigger>
                <SelectContent className="max-h-80 min-w-[340px]">
                  <SelectItem value={DEFAULT_VALUE}>
                    <span className="text-xs font-medium">{t("Default")}</span>
                  </SelectItem>
                  {models.map((m) => (
                    <SelectItem key={m.id} value={m.id} disabled={!m.allowed}>
                      <span className="flex w-full items-center gap-2 whitespace-nowrap text-xs">
                        {!m.allowed && <Lock className="size-3 shrink-0 text-faint" />}
                        <span className="font-medium">{m.label}</span>
                        <span className={`shrink-0 rounded-full px-2 py-px text-2xs font-medium ${TIER_CLASS[m.tier]}`}>
                          {TIER_LABEL[m.tier]}
                        </span>
                        {m.vision && (
                          <span className="inline-flex shrink-0 items-center text-pass" title={t("Vision")}>
                            <Eye className="size-3" />
                          </span>
                        )}
                        {!m.allowed && (
                          <span className="ml-auto shrink-0 text-2xs text-faint">
                            {t(PLAN_LABEL[m.minPlan] ?? m.minPlan)}
                          </span>
                        )}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {saving && <Loader2 className="size-4 shrink-0 animate-spin text-muted-foreground" />}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
