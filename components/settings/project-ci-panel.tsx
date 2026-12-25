"use client";

import { confirmDisconnect } from "@/lib/confirm";
import * as React from "react";
import Link from "next/link";
import { Check, CheckCircle2, ExternalLink, GitBranch, Play, Settings2, Unplug } from "lucide-react";
import { toast } from "sonner";
import { type ApiCiConnection, ciConnectionApi } from "@/lib/api/executions.api";
import { errorMessage } from "@/lib/api/client";
import { useTestProject } from "@/lib/test-cases/use-test-project";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/controls";
import { SettingsSection } from "./settings-section";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function ProjectCiPanel() {
  const { project } = useTestProject();
  const [conn, setConn] = React.useState<ApiCiConnection | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [open, setOpen] = React.useState(false);

  const [repoOwner, setRepoOwner] = React.useState("");
  const [repoName, setRepoName] = React.useState("");
  const [workflowId, setWorkflowId] = React.useState("playwright.yml");
  const [defaultBranch, setDefaultBranch] = React.useState("main");
  const [githubToken, setGithubToken] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [triggering, setTriggering] = React.useState(false);

  const load = React.useCallback(async () => {
    if (!project?.id) {
      setConn(null);
      return;
    }
    setLoading(true);
    try {
      const data = await ciConnectionApi.get(project.id);
      setConn(data);
      if (data) {
        setRepoOwner(data.repoOwner);
        setRepoName(data.repoName);
        setWorkflowId(data.workflowId ?? "playwright.yml");
        setDefaultBranch(data.defaultBranch ?? "main");
      }
    } catch {
      setConn(null);
    } finally {
      setLoading(false);
    }
  }, [project?.id]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!project?.id || !repoOwner.trim() || !repoName.trim()) return;
    setSaving(true);
    try {
      const res = await ciConnectionApi.upsert(project.id, {
        repoOwner: repoOwner.trim(),
        repoName: repoName.trim(),
        workflowId: workflowId.trim() || undefined,
        defaultBranch: defaultBranch.trim() || "main",
        githubToken: githubToken.trim() || undefined,
      });
      setConn(res.connection);
      setGithubToken("");
      setOpen(false);
      toast.success(t("CI connection saved"));
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDisconnect = async () => {
    if (!project?.id) return;
    if (!(await confirmDisconnect(t("GitHub CI")))) return;
    try {
      await ciConnectionApi.remove(project.id);
      setConn(null);
      toast.success(t("CI connection removed"));
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const handleTrigger = async () => {
    if (!project?.id) return;
    setTriggering(true);
    try {
      const res = await ciConnectionApi.trigger(project.id, {
        branch: conn?.defaultBranch || "main",
      });
      toast.success(t("Triggered CI workflow on {branch}", { branch: res.branch }));
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setTriggering(false);
    }
  };

  if (!project) {
    return (
      <div className="rounded-xl border border-border bg-surface p-6 text-sm text-muted-foreground">
        {t("Select a project from the sidebar or Projects hub to configure Continuous Integration.")}
      </div>
    );
  }

  return (
    <SettingsSection
      title={t("Continuous integration")}
      description={`${project.name} · ${t("Connect GitHub Actions or CI pipelines to launch automated runs directly from Veriqa.")}`}
      className="space-y-6"
      actions={
        conn ? (
          <Button size="sm" variant="secondary" onClick={() => setOpen(true)}>
            <Settings2 /> {t("Configure CI")}
          </Button>
        ) : undefined
      }
    >

      {loading ? (
        <Skeleton className="h-20 rounded-lg" />
      ) : conn ? (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-4 rounded-lg border border-border p-4">
          <div className="flex min-w-0 flex-1 basis-64 items-center gap-3.5">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-elevated">
              <GitBranch className="size-[18px] text-muted-foreground" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <a href={`https://github.com/${conn.repoOwner}/${conn.repoName}`} target="_blank" rel="noreferrer" className="truncate text-sm font-semibold hover:underline">
                  {conn.repoOwner}/{conn.repoName}
                </a>
                <span className="inline-flex h-[22px] items-center gap-1 rounded-full bg-pass/10 px-2 text-2xs font-medium text-pass">
                  <CheckCircle2 className="size-3" /> {t("Connected")}
                </span>
              </div>
              <p className="mt-0.5 truncate font-mono text-xs text-muted-foreground">
                {conn.workflowId || "auto"} · {conn.defaultBranch || "main"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="secondary" onClick={handleTrigger} disabled={triggering}>
              <Play /> {triggering ? t("Triggering...") : t("Run workflow")}
            </Button>
            <Button size="sm" variant="ghost" onClick={handleDisconnect}>
              <Unplug /> {t("Disconnect")}
            </Button>
          </div>
          <p className="w-full border-t border-border pt-3 text-xs leading-5 text-muted-foreground">
            {t("Application repositories for PR Impact are added on the PR Impact page (Repositories).")}{" "}
            <Link href={`/pull-requests?project=${project.id}`} className="font-medium text-primary hover:underline dark:text-ring">
              {t("Open PR Impact")}
            </Link>
          </p>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-x-8 gap-y-5 rounded-lg border border-dashed border-border-strong p-5">
          <div className="min-w-0 flex-1 basis-72">
            <p className="text-sm font-semibold">{t("Start tests from Veriqa")}</p>
            <ul className="mt-2.5 grid gap-1.5 text-[13px] text-muted-foreground">
              {[t("Connect with your GitHub Actions / CI server"), t("Run your tests and suites directly from Veriqa"), t("Launch test plans and rerun failed suites on CI")].map((x) => (
                <li key={x} className="flex items-center gap-2">
                  <Check className="size-3.5 shrink-0 text-pass" /> {x}
                </li>
              ))}
            </ul>
          </div>
          <Button onClick={() => setOpen(true)}>
            <GitBranch /> {t("Connect to CI")}
          </Button>
        </div>
      )}

      <div className="grid gap-6 border-t border-border pt-6 md:grid-cols-2">
        <div className="space-y-1.5">
          <h3 className="text-sm font-semibold">
            {t("Do I need to connect CI to receive run reports?")}
          </h3>
          <p className="text-xs leading-relaxed text-muted-foreground">
            <strong className="text-foreground">{t("No, this is not necessary.")}</strong>{" "}
            {t("The Veriqa Playwright reporter sends test results directly to Veriqa via your Project ID and API token.")}
          </p>
          <p className="text-xs leading-relaxed text-muted-foreground">
            {t("Connect CI only when you want to trigger automated test runs directly from the Veriqa UI.")}
          </p>
          <Link href="/docs?article=ci-reporter" className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline dark:text-ring">
            {t("Read docs")} <ExternalLink className="size-3" />
          </Link>
        </div>

        <div className="space-y-1.5">
          <h3 className="text-sm font-semibold">{t("How tests are picked?")}</h3>
          <p className="text-xs leading-relaxed text-muted-foreground">
            {t("Veriqa launches Playwright tests with the")}{" "}
            <code className="rounded bg-elevated px-1.5 py-0.5 text-foreground">--grep</code>{" "}
            {t("option using each test case's ID (for example")} <code className="rounded bg-elevated px-1.5 py-0.5 text-foreground">@{project.key}12</code>).{" "}
            {t("Make sure your test titles or annotations include their Veriqa Test IDs so individual runs can be targeted.")}
          </p>
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{t("Connect Continuous Integration")}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave}>
            <div className="space-y-3.5 px-6 py-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>{t("Repository owner")}</Label>
                  <Input
                    value={repoOwner}
                    onChange={(e) => setRepoOwner(e.target.value)}
                    placeholder="my-org"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>{t("Repository name")}</Label>
                  <Input
                    value={repoName}
                    onChange={(e) => setRepoName(e.target.value)}
                    placeholder="my-app-e2e"
                    required
                  />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>{t("Workflow file")}</Label>
                  <Input
                    value={workflowId}
                    onChange={(e) => setWorkflowId(e.target.value)}
                    placeholder="playwright.yml"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>{t("Default branch")}</Label>
                  <Input
                    value={defaultBranch}
                    onChange={(e) => setDefaultBranch(e.target.value)}
                    placeholder="main"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>{t("GitHub Token (optional if workspace GitHub App is connected)")}</Label>
                <Input
                  type="password"
                  value={githubToken}
                  onChange={(e) => setGithubToken(e.target.value)}
                  placeholder="ghp_..."
                />
              </div>

            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                {t("Cancel")}
              </Button>
              <Button
                type="submit"
                disabled={saving || !repoOwner.trim() || !repoName.trim()}
              >
                {saving ? t("Saving...") : t("Save CI connection")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </SettingsSection>
  );
}
