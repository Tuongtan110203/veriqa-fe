"use client";

import { confirmDelete } from "@/lib/confirm";
import * as React from "react";
import { Globe, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  type ApiEnvironment,
  type ApiProjectEnvironment,
  projectQaApi,
} from "@/lib/api/projects.api";
import { errorMessage } from "@/lib/api/client";
import { ENV_LABEL } from "@/lib/projects/use-workspace-projects";
import { useTestProject } from "@/lib/test-cases/use-test-project";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState, ListSkeleton } from "@/components/shared/primitives";
import { EnvBadge } from "@/components/shared/status";
import { SettingsCard, SettingsNoProject, SettingsPage } from "./settings-section";

type Draft = {
  name: string;
  environment: ApiEnvironment;
  browser: string;
  os: string;
  baseUrl: string;
};

const EMPTY_DRAFT: Draft = { name: "", environment: "staging", browser: "chromium", os: "linux", baseUrl: "" };

export function ProjectEnvironmentsPanel() {
  const { project } = useTestProject();
  const [items, setItems] = React.useState<ApiProjectEnvironment[]>([]);
  const [loading, setLoading] = React.useState(false);

  // dialog: `editing` is the preset being changed, null means "new preset"
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<ApiProjectEnvironment | null>(null);
  const [draft, setDraft] = React.useState<Draft>(EMPTY_DRAFT);
  const [saving, setSaving] = React.useState(false);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    if (!project?.id) return;
    setLoading(true);
    try {
      setItems(await projectQaApi.listEnvironments(project.id));
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [project?.id]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));

  const openNew = () => {
    setEditing(null);
    setDraft(EMPTY_DRAFT);
    setOpen(true);
  };

  const openEdit = (env: ApiProjectEnvironment) => {
    setEditing(env);
    setDraft({
      name: env.name,
      environment: env.environment,
      browser: env.browser,
      os: env.os,
      baseUrl: env.baseUrl ?? "",
    });
    setOpen(true);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!project?.id || !draft.name.trim()) return;
    setSaving(true);
    try {
      if (editing) {
        // baseUrl "" clears the URL on the server
        await projectQaApi.updateEnvironment(project.id, editing.id, {
          name: draft.name.trim(),
          environment: draft.environment,
          browser: draft.browser,
          os: draft.os,
          baseUrl: draft.baseUrl.trim(),
        });
        toast.success(t("Environment updated"));
      } else {
        await projectQaApi.createEnvironment(project.id, {
          name: draft.name.trim(),
          environment: draft.environment,
          browser: draft.browser,
          os: draft.os,
          baseUrl: draft.baseUrl.trim() || undefined,
        });
        toast.success(t("Environment added"));
      }
      setOpen(false);
      await load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    if (!project?.id) return;
    if (!(await confirmDelete(items.find((x) => x.id === id)?.name ?? t("this environment")))) return;
    setDeletingId(id);
    try {
      await projectQaApi.deleteEnvironment(project.id, id);
      toast.success(t("Environment removed"));
      await load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setDeletingId(null);
    }
  };

  if (!project) {
    return <SettingsNoProject id="environments" text={t("Select a project to manage environments and matrix presets.")} />;
  }

  return (
    <SettingsPage
      id="environments"
      scope={project.name}
      actions={
        <Button size="sm" onClick={openNew}>
          <Plus /> {t("New environment")}
        </Button>
      }
    >
      <SettingsCard flush>
        {loading ? (
          <ListSkeleton rows={3} />
        ) : items.length === 0 ? (
          <EmptyState icon={<Globe />} title={t("No environment presets yet")} description={t("Add Chrome Staging, Safari Production, or Mobile presets.")} />
        ) : (
          <ul className="divide-y divide-border">
            {items.map((env) => (
              <li key={env.id} className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-hover/50">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-[0.8125rem] font-medium">{env.name}</span>
                    <EnvBadge env={ENV_LABEL[env.environment]} />
                  </div>
                  <div className="mt-0.5 flex flex-wrap gap-x-2 text-xs text-muted-foreground">
                    <span>{env.browser} · {env.os}</span>
                    {env.baseUrl && <span className="truncate font-mono text-faint">{env.baseUrl}</span>}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-0.5">
                  <Button size="icon-xs" variant="ghost" onClick={() => openEdit(env)} aria-label={t("Edit environment")}>
                    <Pencil />
                  </Button>
                  <Button size="icon-xs" variant="ghost" className="hover:text-fail" disabled={deletingId === env.id} onClick={() => void remove(env.id)} aria-label={t("Delete environment")}>
                    <Trash2 />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </SettingsCard>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? t("Edit environment preset") : t("New environment preset")}</DialogTitle>
          </DialogHeader>
          <form onSubmit={save}>
            <div className="space-y-3.5 px-5 py-4">
              <div className="space-y-1.5">
                <Label>{t("Name")}</Label>
                <Input value={draft.name} onChange={(e) => set("name", e.target.value)} placeholder="Chrome · Staging" required />
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label>{t("Environment")}</Label>
                  <Select value={draft.environment} onValueChange={(v) => set("environment", v as ApiEnvironment)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="development">Development</SelectItem>
                      <SelectItem value="staging">Staging</SelectItem>
                      <SelectItem value="uat">UAT</SelectItem>
                      <SelectItem value="production">Production</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>{t("Browser")}</Label>
                  <Select value={draft.browser} onValueChange={(v) => set("browser", v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="chromium">Chromium</SelectItem>
                      <SelectItem value="firefox">Firefox</SelectItem>
                      <SelectItem value="webkit">WebKit / Safari</SelectItem>
                      <SelectItem value="mobile">Mobile</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>{t("OS")}</Label>
                  <Select value={draft.os} onValueChange={(v) => set("os", v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="linux">Linux</SelectItem>
                      <SelectItem value="windows">Windows</SelectItem>
                      <SelectItem value="macos">macOS</SelectItem>
                      <SelectItem value="ios">iOS</SelectItem>
                      <SelectItem value="android">Android</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>{t("Base URL (optional)")}</Label>
                <Input value={draft.baseUrl} onChange={(e) => set("baseUrl", e.target.value)} placeholder="https://staging.example.com" />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>{t("Cancel")}</Button>
              <Button type="submit" disabled={saving || !draft.name.trim()}>{saving ? t("Saving...") : t("Save")}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </SettingsPage>
  );
}
