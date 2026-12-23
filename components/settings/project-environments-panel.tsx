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
import { useTestProject } from "@/lib/test-cases/use-test-project";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { SettingsSection } from "./settings-section";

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
    return (
      <div className="rounded-xl border border-border bg-surface p-6 text-sm text-muted-foreground">
        {t("Select a project to manage environments and matrix presets.")}
      </div>
    );
  }

  return (
    <SettingsSection
      title={t("Environments & Matrix")}
      description={`${project.name} · ${t("Define target browser, OS, and base URL presets for test runs.")}`}
      actions={
        <Button size="sm" onClick={openNew}>
          <Plus className="mr-1.5 size-3.5" />
          {t("New Environment")}
        </Button>
      }
    >
      {loading ? (
        <div className="p-2 text-sm text-muted-foreground">{t("Loading environments...")}</div>
      ) : items.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border px-6 py-10 text-center">
          <Globe className="mx-auto size-5 text-faint" />
          <p className="mt-2 text-sm font-medium">{t("No environment presets yet")}</p>
          <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-muted-foreground">
            {t("Add Chrome Staging, Safari Production, or Mobile presets.")}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-border rounded-lg border border-border">
          {items.map((env) => (
            <div key={env.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <Globe className="size-3.5 text-muted-foreground" />
                  <span>{env.name}</span>
                  <span className="rounded bg-elevated px-2 py-0.5 font-mono text-2xs text-muted-foreground">
                    {env.browser} · {env.os} · {env.environment}
                  </span>
                </div>
                {env.baseUrl && (
                  <div className="font-mono text-xs text-muted-foreground">{env.baseUrl}</div>
                )}
              </div>
              <div className="flex items-center gap-1">
                <Button
                  size="icon-xs"
                  variant="ghost"
                  className="text-muted-foreground hover:text-foreground"
                  onClick={() => openEdit(env)}
                  aria-label={t("Edit environment")}
                >
                  <Pencil className="size-3.5" />
                </Button>
                <Button
                  size="icon-xs"
                  variant="ghost"
                  className="text-muted-foreground hover:text-fail"
                  disabled={deletingId === env.id}
                  onClick={() => void remove(env.id)}
                  aria-label={t("Delete environment")}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? t("Edit Environment Preset") : t("New Environment Preset")}</DialogTitle>
          </DialogHeader>
          <form onSubmit={save}>
            <div className="space-y-3.5 px-6 py-4">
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
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>{t("Cancel")}</Button>
              <Button type="submit" disabled={saving || !draft.name.trim()}>{saving ? t("Saving...") : t("Save")}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </SettingsSection>
  );
}
