"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, ExternalLink, GitBranch, Info, Play, Unplug } from "lucide-react";
import { toast } from "sonner";
import { type ApiCiConnection, ciConnectionApi } from "@/lib/api/executions.api";
import { errorMessage } from "@/lib/api/client";
import { useTestProject } from "@/lib/test-cases/use-test-project";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/controls";
import { Input, Label } from "@/components/ui/input";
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
  // the repository with the application code, when it is not the tests repository (PR Impact reads it)
  const [separateSource, setSeparateSource] = React.useState(false);
  const [sourceOwner, setSourceOwner] = React.useState("");
  const [sourceName, setSourceName] = React.useState("");
  const [sourceBranch, setSourceBranch] = React.useState("main");
  const [sourceToken, setSourceToken] = React.useState("");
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
        setSeparateSource(!!data.sourceRepoOwner);
        setSourceOwner(data.sourceRepoOwner ?? "");
        setSourceName(data.sourceRepoName ?? "");
        setSourceBranch(data.sourceDefaultBranch ?? "main");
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
    if (separateSource && (!sourceOwner.trim() || !sourceName.trim())) return;
    setSaving(true);
    try {
      const res = await ciConnectionApi.upsert(project.id, {
        repoOwner: repoOwner.trim(),
        repoName: repoName.trim(),
        workflowId: workflowId.trim() || undefined,
        defaultBranch: defaultBranch.trim() || "main",
        githubToken: githubToken.trim() || undefined,
        // null = the code is in the tests repository
        source: separateSource
          ? {
              repoOwner: sourceOwner.trim(),
              repoName: sourceName.trim(),
              defaultBranch: sourceBranch.trim() || "main",
              token: sourceToken.trim() || undefined,
            }
          : null,
      });
      setConn(res.connection);
      setGithubToken("");
      setSourceToken("");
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">{t("Continuous integration")}</h2>
          <p className="text-xs text-muted-foreground">
            {project.name} · {t("Connect GitHub Actions or CI pipelines to launch automated runs directly from Veriqa.")}
          </p>
        </div>
        <Button size="sm" onClick={() => setOpen(true)}>
          <GitBranch className="mr-1.5 size-3.5" />
          {conn ? t("Configure CI") : t("Connect to CI")}
        </Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <div className="flex min-h-[132px] flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface p-5 text-center">
          {loading ? (
            <span className="text-sm text-muted-foreground">{t("Checking CI status...")}</span>
          ) : conn ? (
            <div className="flex w-full flex-col items-start gap-3 text-left sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <CheckCircle2 className="size-4 text-emerald-500" />
                  {conn.repoOwner}/{conn.repoName}
                </div>
                <div className="text-xs text-muted-foreground">
                  {t("Workflow")}: <code className="rounded bg-elevated px-1.5 py-0.5">{conn.workflowId || "auto"}</code> ·{" "}
                  {t("Branch")}: <code className="rounded bg-elevated px-1.5 py-0.5">{conn.defaultBranch || "main"}</code>
                </div>
                <div className="text-xs text-muted-foreground">
                  {t("PR Impact reads")}:{" "}
                  <code className="rounded bg-elevated px-1.5 py-0.5">
                    {conn.sourceRepoOwner ? `${conn.sourceRepoOwner}/${conn.sourceRepoName}` : t("the same repository")}
                  </code>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="outline" onClick={handleTrigger} disabled={triggering}>
                  <Play className="mr-1.5 size-3.5" />
                  {triggering ? t("Triggering...") : t("Run workflow")}
                </Button>
                <Button size="sm" variant="ghost" onClick={handleDisconnect}>
                  <Unplug className="mr-1.5 size-3.5" />
                  {t("Disconnect")}
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-1.5">
              <p className="text-sm text-muted-foreground">
                {t("Continuous integration service is not enabled.")}
              </p>
              <button
                type="button"
                onClick={() => setOpen(true)}
                className="text-sm font-medium text-primary underline underline-offset-4 hover:opacity-80"
              >
                {t("Connect CI service")}
              </button>{" "}
              <span className="text-sm text-muted-foreground">
                {t("to run automated tests from Veriqa.")}
              </span>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-border bg-surface p-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-2 font-medium text-foreground">
            <Info className="size-4 text-primary" />
            {t("Veriqa can connect with your CI and launch tests in one click:")}
          </div>
          <ul className="mt-2.5 list-disc space-y-1.5 pl-5">
            <li>{t("Connect with your GitHub Actions / CI server")}</li>
            <li>{t("Run your tests and suites directly from Veriqa")}</li>
            <li>{t("Launch test plans and rerun failed suites on CI")}</li>
          </ul>
          <Link
            href="/docs?article=ci-reporter"
            className="mt-3 inline-flex items-center gap-1 font-medium text-primary hover:underline"
          >
            {t("Read docs")}
            <ExternalLink className="size-3" />
          </Link>
        </div>
      </div>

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
        </div>

        <div className="space-y-1.5">
          <h3 className="text-sm font-semibold">{t("How tests are picked?")}</h3>
          <p className="text-xs leading-relaxed text-muted-foreground">
            {t("Veriqa launches Playwright tests with the")}{" "}
            <code className="rounded bg-elevated px-1.5 py-0.5 text-foreground">--grep</code>{" "}
            {t("option using each test case's ID (for example")} <code className="rounded bg-elevated px-1.5 py-0.5 text-foreground">{project.key}-TC-12</code>).{" "}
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

              <div className="space-y-3 rounded-lg border border-border p-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-0.5">
                    <Label htmlFor="separate-source">{t("My application code is in a different repository")}</Label>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {t("The repository above holds your tests. PR Impact reads the pull requests of your application code, so name that repository here. Leave this off when tests and code share one repository.")}
                    </p>
                  </div>
                  <Switch id="separate-source" checked={separateSource} onCheckedChange={setSeparateSource} />
                </div>
                {separateSource && (
                  <div className="space-y-3">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label>{t("Code repository owner")}</Label>
                        <Input value={sourceOwner} onChange={(e) => setSourceOwner(e.target.value)} placeholder="my-org" required />
                      </div>
                      <div className="space-y-1.5">
                        <Label>{t("Code repository name")}</Label>
                        <Input value={sourceName} onChange={(e) => setSourceName(e.target.value)} placeholder="my-app" required />
                      </div>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label>{t("Default branch")}</Label>
                        <Input value={sourceBranch} onChange={(e) => setSourceBranch(e.target.value)} placeholder="main" />
                      </div>
                      <div className="space-y-1.5">
                        <Label>{t("Token for this repository (optional)")}</Label>
                        <Input
                          type="password"
                          value={sourceToken}
                          onChange={(e) => setSourceToken(e.target.value)}
                          placeholder={conn?.sourceTokenLast4 ? `••••${conn.sourceTokenLast4}` : "ghp_..."}
                        />
                      </div>
                    </div>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {t("Without its own token, the token above is used, so it must be able to read this repository too. “Run tests” on a pull request runs your test repository's workflow on its default branch.")}
                    </p>
                  </div>
                )}
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                {t("Cancel")}
              </Button>
              <Button
                type="submit"
                disabled={saving || !repoOwner.trim() || !repoName.trim() || (separateSource && (!sourceOwner.trim() || !sourceName.trim()))}
              >
                {saving ? t("Saving...") : t("Save CI connection")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
