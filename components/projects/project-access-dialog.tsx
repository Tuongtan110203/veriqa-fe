"use client";
import * as React from "react";
import { EyeOff } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar } from "@/components/shared/primitives";
import { errorMessage } from "@/lib/api/client";
import { type ApiProject, type ProjectMember, projectMembersApi } from "@/lib/api/projects.api";
import type { ProjectRoleOverride } from "@/lib/api/types";
import { t } from "@/lib/i18n";
import { ROLE_LABEL, atLeast } from "@/lib/session";

const SAME = "workspace";

/** Workspace admins: give a member or viewer another role in this one project, or hide it completely. */
export function ProjectAccessDialog({ project, onClose }: { project: ApiProject | null; onClose: () => void }) {
  const [members, setMembers] = React.useState<ProjectMember[] | null>(null);
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState<string | null>(null);
  const projectId = project?.id;

  const load = React.useCallback(() => {
    if (!projectId) return;
    setError("");
    projectMembersApi.list(projectId).then(setMembers).catch((e) => setError(errorMessage(e)));
  }, [projectId]);
  React.useEffect(() => {
    setMembers(null);
    load();
  }, [load]);

  const change = async (m: ProjectMember, value: string) => {
    if (!projectId) return;
    setBusy(m.userId);
    try {
      const next = await projectMembersApi.setRole(projectId, m.userId, value === SAME ? null : (value as ProjectRoleOverride));
      setMembers((all) => all?.map((x) => (x.userId === m.userId ? { ...x, ...next } : x)) ?? null);
      toast.success(t("Access updated"));
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Dialog open={!!project} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("Access to {0}", { 0: project?.name ?? "" })}</DialogTitle>
          <DialogDescription>{t("Members and viewers can have a different role in this project, or no access at all. Workspace owners and admins keep theirs.")}</DialogDescription>
        </DialogHeader>
        {error ? (
          <div className="flex items-center gap-3 px-5 pb-5 text-sm text-fail">
            {error}
            <Button variant="outline" size="sm" onClick={load}>{t("Try again")}</Button>
          </div>
        ) : !members ? (
          <p className="px-5 pb-5 text-sm text-muted-foreground">{t("Loading…")}</p>
        ) : (
          <ul className="max-h-[60vh] divide-y divide-border overflow-y-auto px-5 pb-3">
            {members.map((m) => (
              <li key={m.userId} className="flex items-center gap-3 py-2.5">
                <Avatar name={m.name} size={28} className="ring-0" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 truncate text-sm">
                    <span className="truncate">{m.name}</span>
                    {m.role === "none" && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-elevated px-1.5 py-0.5 text-2xs text-muted-foreground">
                        <EyeOff className="size-3" /> {t("Hidden")}
                      </span>
                    )}
                  </div>
                  <div className="truncate text-xs text-muted-foreground">{m.email}</div>
                </div>
                {atLeast(m.workspaceRole, "admin") ? (
                  <span className="w-48 text-right text-xs text-muted-foreground">{t(ROLE_LABEL[m.workspaceRole]!)}</span>
                ) : (
                  <Select value={m.projectRole ?? SAME} onValueChange={(v) => void change(m, v)} disabled={busy === m.userId}>
                    <SelectTrigger className="w-52" aria-label={t("Role of {0} in this project", { 0: m.name })}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={SAME}>{t("Workspace role ({0})", { 0: t(ROLE_LABEL[m.workspaceRole]!) })}</SelectItem>
                      {(["admin", "member", "viewer"] as const).map((r) => (
                        <SelectItem key={r} value={r}>{t(ROLE_LABEL[r]!)}</SelectItem>
                      ))}
                      <SelectItem value="none">{t("No access (hidden)")}</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}
