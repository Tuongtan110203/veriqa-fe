"use client";

import * as React from "react";
import { Globe, Plus, Trash2 } from "lucide-react";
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

export function ProjectEnvironmentsPanel() {
  const { project } = useTestProject();
  const [items, setItems] = React.useState<ApiProjectEnvironment[]>([]);
  const [loading, setLoading] = React.useState(false);

  const [open, setOpen] = React.useState(false);
  const [name, setName] = React.useState("");
  const [environment, setEnvironment] = React.useState<ApiEnvironment>("staging");
  const [browser, setBrowser] = React.useState("chromium");
  const [os, setOs] = React.useState("linux");
  const [baseUrl, setBaseUrl] = React.useState("");
  const [saving, setSaving] = React.useState(false);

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

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!project?.id || !name.trim()) return;
    setSaving(true);
    try {
      await projectQaApi.createEnvironment(project.id, {
        name: name.trim(),
        environment,
        browser,
        os,
        baseUrl: baseUrl.trim() || undefined,
      });
      setOpen(false);
      setName("");
      setBaseUrl("");
      toast.success(t("Environment added"));
      await load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    if (!project?.id) return;
    try {
      await projectQaApi.deleteEnvironment(project.id, id);
      toast.success(t("Environment removed"));
      await load();
    } catch (err) {
      toast.error(errorMessage(err));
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
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">{t("Environments & Matrix")}</h2>
          <p className="text-xs text-muted-foreground">
            {project.name} · {t("Define target browser, OS, and base URL presets for test runs.")}
          </p>
        </div>
        <Button size="sm" onClick={() => setOpen(true)}>
          <Plus className="mr-1.5 size-3.5" />
          {t("New Environment")}
        </Button>
      </div>

      {loading ? (
        <div className="rounded-xl border border-border bg-surface p-6 text-sm text-muted-foreground">
          {t("Loading environments...")}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-surface p-8 text-center text-sm text-muted-foreground">
          {t("No environment presets yet. Add Chrome Staging, Safari Production, or Mobile presets.")}
        </div>
      ) : (
        <div className="divide-y divide-border rounded-xl border border-border bg-surface">
          {items.map((env) => (
            <div key={env.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <Globe className="size-3.5 text-muted-foreground" />
                  <span>{env.name}</span>
                  <span className="rounded bg-elevated px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
                    {env.browser} · {env.os} · {env.environment}
                  </span>
                </div>
                {env.baseUrl && (
                  <div className="font-mono text-xs text-muted-foreground">{env.baseUrl}</div>
                )}
              </div>
              <Button
                size="icon-xs"
                variant="ghost"
                className="text-muted-foreground hover:text-fail"
                onClick={() => void remove(env.id)}
              >
                <Trash2 className="size-3.5" />
              </Button>
            </div>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("New Environment Preset")}</DialogTitle>
          </DialogHeader>
          <form onSubmit={create}>
            <div className="space-y-3.5 px-6 py-4">
              <div className="space-y-1.5">
                <Label>{t("Name")}</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Chrome · Staging" required />
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label>{t("Environment")}</Label>
                  <Select value={environment} onValueChange={(v) => setEnvironment(v as ApiEnvironment)}>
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
                  <Select value={browser} onValueChange={setBrowser}>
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
                  <Select value={os} onValueChange={setOs}>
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
                <Input value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)} placeholder="https://staging.example.com" />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>{t("Cancel")}</Button>
              <Button type="submit" disabled={saving || !name.trim()}>{saving ? t("Saving...") : t("Save")}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
