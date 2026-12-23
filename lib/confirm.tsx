"use client";

import * as React from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { t } from "@/lib/i18n";

export type ConfirmOptions = {
  title: string;
  description?: React.ReactNode;
  /** text of the confirming button; "Delete" for a danger dialog, else "Confirm" */
  confirmLabel?: string;
  /** danger = a red button and a warning icon (deleting, removing, disconnecting) */
  tone?: "danger" | "default";
};

type Pending = ConfirmOptions & { resolve: (ok: boolean) => void };
let show: ((p: Pending) => void) | null = null;

/**
 * Asks before something is done; resolves true when the person confirms. Every delete goes through it, so a
 * slip of the mouse never removes anything. Rendered by <ConfirmHost/> (mounted once in the app providers).
 */
export function confirmAction(options: ConfirmOptions): Promise<boolean> {
  // before the host mounts (never in practice): still ask
  if (!show) return Promise.resolve(window.confirm(options.title));
  return new Promise((resolve) => show!({ ...options, resolve }));
}

/** "Delete X?" with the usual warning; `what` is how the person knows the thing (a name, a code, "this comment"). */
export function confirmDelete(what: string, description?: React.ReactNode, confirmLabel?: string) {
  return confirmAction({
    title: t("Delete {what}?", { what }),
    description: description ?? t("This cannot be undone."),
    confirmLabel: confirmLabel ?? t("Delete"),
    tone: "danger",
  });
}

/** "Disconnect X?" for an integration: what it reads or sends stops until it is connected again. */
export function confirmDisconnect(what: string) {
  return confirmAction({
    title: t("Disconnect {what}?", { what }),
    description: t("Veriqa stops using it until it is connected again."),
    confirmLabel: t("Disconnect"),
    tone: "danger",
  });
}

export function ConfirmHost() {
  const [queue, setQueue] = React.useState<Pending[]>([]);
  React.useEffect(() => {
    show = (p) => setQueue((q) => [...q, p]);
    return () => {
      show = null;
    };
  }, []);
  const current = queue[0];
  const close = (ok: boolean) => {
    current?.resolve(ok);
    setQueue((q) => q.slice(1));
  };
  const danger = current?.tone !== "default";

  return (
    <Dialog open={!!current} onOpenChange={(open) => !open && close(false)}>
      {current && (
        <DialogContent className="max-w-md" onOpenAutoFocus={(e) => e.preventDefault()}>
          <DialogHeader className="flex-row items-start gap-3 p-5 pb-2">
            {danger && (
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-fail/10 text-fail">
                <AlertTriangle className="size-4" />
              </span>
            )}
            <div className="grid gap-1.5 pr-6">
              <DialogTitle>{current.title}</DialogTitle>
              {current.description && <DialogDescription>{current.description}</DialogDescription>}
            </div>
          </DialogHeader>
          <DialogFooter className="p-5 pt-3">
            <Button variant="secondary" onClick={() => close(false)}>
              {t("Cancel")}
            </Button>
            <Button variant={danger ? "destructive" : "default"} autoFocus onClick={() => close(true)}>
              {current.confirmLabel ?? (danger ? t("Delete") : t("Confirm"))}
            </Button>
          </DialogFooter>
        </DialogContent>
      )}
    </Dialog>
  );
}
