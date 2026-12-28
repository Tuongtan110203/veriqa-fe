"use client";
import { CheckCircle2 } from "lucide-react";
import { CopySnippet } from "@/components/shared/copy-snippet";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { ApiWorkflowExists } from "@/lib/api/executions.api";
import { t } from "@/lib/i18n";

const PART_LABEL: Record<ApiWorkflowExists["missing"][number]["part"], string> = {
  inputs: "Inputs, so Veriqa can start chosen tests",
  command: "In the step that runs Playwright: use the inputs",
  secrets: "In the same step: where the reporter sends results",
};

/** The repository already has this workflow: Veriqa leaves it alone and shows the lines to add by hand. */
export function WorkflowLinesDialog({ workflow, onClose }: { workflow: ApiWorkflowExists | null; onClose: () => void }) {
  return (
    <Dialog open={workflow !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-xl">
        {workflow && (
          <>
            <DialogHeader>
              <DialogTitle>{workflow.missing.length ? t("Add these lines to your workflow") : t("Your workflow is ready")}</DialogTitle>
              <DialogDescription>
                {t("{path} already exists, so Veriqa did not change it.", { path: workflow.path })}
              </DialogDescription>
            </DialogHeader>
            <div className="max-h-[58vh] space-y-4 overflow-y-auto px-5 py-4">
              {workflow.missing.length ? (
                <>
                  {workflow.missing.map((m) => (
                    <CopySnippet key={m.part} label={t(PART_LABEL[m.part])} code={m.code} />
                  ))}
                  <p className="text-xs text-muted-foreground">
                    {t("Merge the lines into the blocks you already have. Choosing suites in Run on GitHub CI needs the grep input; without a choice it runs what your workflow does by default.")}
                  </p>
                </>
              ) : (
                <p className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="size-4 shrink-0 text-pass" />
                  {t("It has the inputs and the settings Veriqa needs.")}
                </p>
              )}
            </div>
            <DialogFooter>
              <Button onClick={onClose}>{t("Done")}</Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
