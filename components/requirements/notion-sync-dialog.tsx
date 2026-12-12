"use client";
import * as React from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ExternalLink,
  GitCompare,
  Loader2,
  Plus,
  RefreshCw,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox, Skeleton, Switch } from "@/components/ui/controls";
import { Input } from "@/components/ui/input";
import { errorMessage } from "@/lib/api/client";
import {
  type ApiNotionDiffLine,
  type ApiNotionSyncPreview,
  type ApiRequirementDetail,
  requirementsApi,
} from "@/lib/api/requirements.api";
import { cn } from "@/lib/utils";
import { NotionMark } from "./notion-import-dialog";
import { t } from "@/lib/i18n";

type ProposedItem = {
  id: string;
  text: string;
  checked: boolean;
};

/** Keeps changed lines + up to `ctx` lines of context around each change. */
function filterContextLines(lines: ApiNotionDiffLine[], ctx = 2): (ApiNotionDiffLine | { kind: "gap"; count: number })[] {
  const show = new Set<number>();
  lines.forEach((l, i) => {
    if (l.kind !== "same") {
      for (let k = Math.max(0, i - ctx); k <= Math.min(lines.length - 1, i + ctx); k++) {
        show.add(k);
      }
    }
  });
  if (!show.size) return [];

  const out: (ApiNotionDiffLine | { kind: "gap"; count: number })[] = [];
  let hidden = 0;
  lines.forEach((l, i) => {
    if (show.has(i)) {
      if (hidden > 0) {
        out.push({ kind: "gap", count: hidden });
        hidden = 0;
      }
      out.push(l);
    } else {
      hidden++;
    }
  });
  if (hidden > 0) out.push({ kind: "gap", count: hidden });
  return out;
}

export function NotionSyncDialog({
  open,
  onOpenChange,
  projectId,
  requirement,
  aiReady,
  onApplied,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  projectId: string;
  requirement: ApiRequirementDetail;
  aiReady: boolean;
  onApplied: (next: ApiRequirementDetail) => Promise<void>;
}) {
  const [loading, setLoading] = React.useState(false);
  const [applying, setApplying] = React.useState(false);
  const [error, setError] = React.useState("");
  const [preview, setPreview] = React.useState<ApiNotionSyncPreview | null>(null);
  const [diffMode, setDiffMode] = React.useState<"changes" | "full">("changes");

  const [items, setItems] = React.useState<ProposedItem[]>([]);
  const [customAc, setCustomAc] = React.useState("");
  const [selectedRisks, setSelectedRisks] = React.useState<string[]>([]);
  const [applySummary, setApplySummary] = React.useState(true);

  const loadPreview = React.useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await requirementsApi.previewSyncNotion(projectId, requirement.id, aiReady);
      setPreview(res);
      setItems(
        res.suggestedCriteria.map((text, idx) => ({
          id: `prop-${idx}`,
          text,
          checked: true,
        })),
      );
      setSelectedRisks(res.newRisks);
      setApplySummary(Boolean(res.updatedSummary));
    } catch (e) {
      setError(errorMessage(e));
      setPreview(null);
    } finally {
      setLoading(false);
    }
  }, [projectId, requirement.id, aiReady]);

  React.useEffect(() => {
    if (open) void loadPreview();
  }, [open, loadPreview]);

  const approvedCriteria = items
    .filter((i) => i.checked && i.text.trim().length >= 3)
    .map((i) => i.text.trim());

  const addCustomAc = () => {
    const t = customAc.trim();
    if (t.length < 3) return;
    setItems((prev) => [...prev, { id: `custom-${Date.now()}`, text: t, checked: true }]);
    setCustomAc("");
  };

  const handleApply = async () => {
    if (!preview) return;
    setApplying(true);
    setError("");
    try {
      const updated = await requirementsApi.applySyncNotion(projectId, requirement.id, {
        title: preview.newTitle,
        contentText: preview.newContentText,
        notionUrl: preview.notionUrl,
        notionPath: preview.notionPath,
        sourceChangedAt: preview.sourceChangedAt,
        approvedCriteria,
        summary: applySummary && preview.updatedSummary ? preview.updatedSummary : null,
        addRisks: selectedRisks,
      });
      await onApplied(updated);
      onOpenChange(false);
      toast.success(
        approvedCriteria.length
          ? `Synced ${requirement.code} & added ${approvedCriteria.length} AC${approvedCriteria.length > 1 ? "s" : ""}`
          : t("Synced {0} from Notion", { 0: String(requirement.code) }),
      );
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setApplying(false);
    }
  };

  const renderedDiff = React.useMemo(() => {
    if (!preview) return [];
    if (diffMode === "full") return preview.diff.lines;
    return filterContextLines(preview.diff.lines, 2);
  }, [preview, diffMode]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[960px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <NotionMark className="size-5 text-xs" />
            {t("Sync & Review Changes ·")}{" "}{requirement.code}
          </DialogTitle>
          <DialogDescription>
            {t("Compare your current version with Notion and review proposed Acceptance Criteria before adding them. Existing criteria & test links are preserved.")}
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="space-y-4 p-6">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="size-4 animate-spin text-ai" />
              {t("Fetching latest Notion blocks, computing diff")}{aiReady ? t(", and generating AC proposals…") : "…"}
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <Skeleton className="h-[320px] rounded-xl" />
              <Skeleton className="h-[320px] rounded-xl" />
            </div>
          </div>
        ) : error && !preview ? (
          <div className="space-y-4 p-6">
            <div className="flex items-start gap-2.5 rounded-xl border border-fail/30 bg-fail/5 p-4 text-sm text-fail">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" />
              <span>{error}</span>
            </div>
            <Button variant="secondary" size="sm" onClick={() => void loadPreview()}>
              <RefreshCw className="size-3.5" />{" "}{t("Retry")}
            </Button>
          </div>
        ) : preview ? (
          <>
            {/* Summary strip */}
            <div className="flex flex-wrap items-center gap-2 border-b border-border bg-elevated/40 px-5 py-2.5 text-xs">
              {preview.hasChanges ? (
                <>
                  <Badge variant="run">
                    <GitCompare className="size-3" />{" "}{t("Changes detected")}
                  </Badge>
                  <Badge variant="pass">+{preview.diff.addedLines}{" "}{t("lines")}</Badge>
                  {preview.diff.removedLines > 0 && <Badge variant="fail">−{preview.diff.removedLines}{" "}{t("lines")}</Badge>}
                  {preview.titleChanged && (
                    <span className="text-muted-foreground">
                      {t("Title:")}{" "}<span className="line-through">{preview.oldTitle}</span> →{" "}
                      <strong className="text-foreground">{preview.newTitle}</strong>
                    </span>
                  )}
                </>
              ) : (
                <Badge variant="pass">
                  <CheckCircle2 className="size-3" />{" "}{t("Already up to date with Notion")}
                </Badge>
              )}

              <a
                href={preview.notionUrl}
                target="_blank"
                rel="noreferrer"
                className="ml-auto inline-flex items-center gap-1 font-medium text-primary hover:underline"
              >
                {t("Open in Notion")}{" "}<ExternalLink className="size-3" />
              </a>
            </div>

            <div className="grid max-h-[58vh] divide-y divide-border overflow-hidden md:grid-cols-2 md:divide-x md:divide-y-0">
              {/* Left: Line Diff */}
              <div className="flex min-h-[300px] flex-col overflow-hidden">
                <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
                  <span className="text-xs font-semibold text-foreground">{t("Document Diff (Old vs. Notion)")}</span>
                  <div className="inline-flex rounded-lg bg-elevated p-0.5 text-2xs">
                    {(["changes", "full"] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setDiffMode(m)}
                        className={cn(
                          "rounded-md px-2 py-0.5 font-medium transition-colors",
                          diffMode === m ? "bg-surface text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {m === "changes" ? t("Changes only") : t("Full diff")}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto bg-code p-3 font-mono text-2xs leading-5">
                  {!preview.diff.hasChanges ? (
                    <div className="flex h-full items-center justify-center text-center font-sans text-xs text-muted-foreground">
                      {t("No content lines changed since the last sync.")}
                    </div>
                  ) : (
                    renderedDiff.map((line, idx) => {
                      if (line.kind === "gap") {
                        return (
                          <div key={`gap-${idx}`} className="my-1 rounded bg-elevated/70 px-2 py-0.5 text-center text-2xs text-faint">
                            ··· {line.count}{" "}{t("unchanged line")}{line.count === 1 ? "" : "s"} ···
                          </div>
                        );
                      }
                      return (
                        <div
                          key={idx}
                          className={cn(
                            "flex gap-2 rounded-xs px-2 py-0.5 whitespace-pre-wrap break-words",
                            line.kind === "add" && "bg-pass/12 text-pass",
                            line.kind === "remove" && "bg-fail/12 text-fail line-through decoration-fail/60",
                            line.kind === "same" && "text-muted-foreground",
                          )}
                        >
                          <span className="w-4 shrink-0 select-none font-semibold">
                            {line.kind === "add" ? "+" : line.kind === "remove" ? "−" : " "}
                          </span>
                          <span className="min-w-0 flex-1">{line.text || " "}</span>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Right: Proposed ACs to Review & Approve */}
              <div className="flex min-h-[300px] flex-col overflow-hidden">
                <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
                    <Sparkles className="size-3.5 text-ai" />
                    {t("New Acceptance Criteria (")}{approvedCriteria.length}/{items.length})
                  </span>
                  {items.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        const allChecked = items.every((i) => i.checked);
                        setItems((prev) => prev.map((i) => ({ ...i, checked: !allChecked })));
                      }}
                      className="text-2xs font-medium text-primary hover:underline"
                    >
                      {items.every((i) => i.checked) ? t("Deselect all") : t("Select all")}
                    </button>
                  )}
                </div>

                <div className="flex-1 space-y-3 overflow-y-auto p-4">
                  {preview.aiError && (
                    <div className="rounded-lg border border-flaky/30 bg-flaky/5 px-3 py-2 text-xs text-flaky">
                      {t("AI suggestion skipped:")}{" "}{preview.aiError}{t(". You can still sync the content and add criteria manually below.")}
                    </div>
                  )}

                  {items.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                      {preview.hasChanges
                        ? t("No new acceptance criteria were proposed for this edit. Add custom criteria below if needed.")
                        : t("Document matches Notion. You can still add custom criteria below.")}
                    </div>
                  ) : (
                    <ul className="space-y-2">
                      {items.map((item) => (
                        <li
                          key={item.id}
                          className={cn(
                            "flex items-start gap-2.5 rounded-xl border p-2.5 transition-colors",
                            item.checked ? "border-primary/35 bg-primary-soft/40" : "border-border bg-surface opacity-70",
                          )}
                        >
                          <span className="mt-1.5">
                            <Checkbox
                              checked={item.checked}
                              onCheckedChange={(v) =>
                                setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, checked: !!v } : x)))
                              }
                              aria-label={t("Approve acceptance criterion")}
                            />
                          </span>
                          <Input
                            value={item.text}
                            onChange={(e) =>
                              setItems((prev) =>
                                prev.map((x) => (x.id === item.id ? { ...x, text: e.target.value } : x)),
                              )
                            }
                            className="h-8 flex-1 text-xs"
                          />
                        </li>
                      ))}
                    </ul>
                  )}

                  {/* Add custom AC manually */}
                  <div className="flex gap-1.5 pt-1">
                    <Input
                      value={customAc}
                      onChange={(e) => setCustomAc(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addCustomAc();
                        }
                      }}
                      placeholder={t("Add another AC manually…")}
                      className="h-8 text-xs"
                    />
                    <Button type="button" size="xs" variant="secondary" onClick={addCustomAc} disabled={customAc.trim().length < 3}>
                      <Plus className="size-3" />{" "}{t("Add")}
                    </Button>
                  </div>

                  {/* New Risks + Summary update options */}
                  {preview.newRisks.length > 0 && (
                    <div className="space-y-1.5 rounded-xl border border-border bg-elevated/40 p-3">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                        <ShieldAlert className="size-3.5 text-flaky" />{" "}{t("New risks detected")}
                      </div>
                      {preview.newRisks.map((risk) => {
                        const checked = selectedRisks.includes(risk);
                        return (
                          <label key={risk} className="flex cursor-pointer items-start gap-2 text-xs text-muted-foreground">
                            <Checkbox
                              checked={checked}
                              onCheckedChange={(v) =>
                                setSelectedRisks((prev) => (v ? [...prev, risk] : prev.filter((r) => r !== risk)))
                              }
                              className="mt-0.5"
                            />
                            <span>{risk}</span>
                          </label>
                        );
                      })}
                    </div>
                  )}

                  {preview.updatedSummary && (
                    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-border px-3 py-2">
                      <span>
                        <span className="block text-xs font-medium text-foreground">{t("Update overview summary")}</span>
                        <span className="block line-clamp-2 text-2xs text-muted-foreground">{preview.updatedSummary}</span>
                      </span>
                      <Switch checked={applySummary} onCheckedChange={setApplySummary} />
                    </label>
                  )}
                </div>
              </div>
            </div>

            <DialogFooter>
              {error && <span className="mr-auto text-xs text-fail">{error}</span>}
              <Button variant="ghost" onClick={() => onOpenChange(false)}>
                {t("Cancel")}
              </Button>
              <Button onClick={() => void handleApply()} disabled={applying}>
                {applying ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
                {applying
                  ? t("Applying…")
                  : approvedCriteria.length > 0
                    ? `Apply Sync & Add ${approvedCriteria.length} AC${approvedCriteria.length > 1 ? "s" : ""}`
                    : preview.hasChanges
                      ? t("Apply Sync")
                      : t("Confirm Up to Date")}
              </Button>
            </DialogFooter>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
