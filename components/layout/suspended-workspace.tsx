"use client";

import { Ban, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";
import { LEGAL } from "@/lib/legal";
import { useSession } from "@/lib/session";

/** Shown instead of the workspace while a Veriqa admin has it suspended: why, whom to contact, where else to go. */
export function SuspendedWorkspace() {
  const { workspace, workspaces, setWorkspaceId } = useSession();
  if (!workspace) return null;
  const others = workspaces.filter((w) => w.id !== workspace.id && !w.suspendedAt);
  return (
    <div className="grid min-h-full place-items-center p-6">
      <div className="w-full max-w-lg rounded-2xl border border-border bg-surface p-8 text-center shadow-sm">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-rose-500/10 text-rose-600">
          <Ban className="size-6" />
        </span>
        <h1 className="mt-4 text-xl font-semibold">{t("{name} is suspended", { name: workspace.name })}</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          {t("Nobody can open this workspace until Veriqa restores it. Your data is kept; nothing was deleted.")}
        </p>
        {workspace.suspendedReason && (
          <p className="mt-4 rounded-xl bg-elevated px-4 py-3 text-sm">
            <span className="font-medium">{t("Reason")}:</span> {workspace.suspendedReason}
          </p>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button asChild>
            <a href={`mailto:${LEGAL.supportEmail}?subject=${encodeURIComponent(`Suspended workspace: ${workspace.name}`)}`}>
              <Mail /> {t("Contact Veriqa support")}
            </a>
          </Button>
          {others.map((w) => (
            <Button key={w.id} variant="secondary" onClick={() => setWorkspaceId(w.id)}>
              {t("Open {name}", { name: w.name })}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}
