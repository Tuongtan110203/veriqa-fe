"use client";
import { NoProject } from "@/components/shared/no-project";
import { confirmDelete, confirmDisconnect } from "@/lib/confirm";
import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { useRealtime } from "@/lib/realtime";
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Copy,
  ExternalLink,
  FolderPlus,
  FolderTree,
  GitBranch,
  GitPullRequest,
  Hand,
  KeyRound,
  Layers,
  List,
  Loader2,
  MoreHorizontal,
  Play,
  PlayCircle,
  Plug,
  RefreshCw,
  Unplug,
  UploadCloud,
  Zap,
} from "lucide-react";
import { PageContainer } from "@/components/layout/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StatStrip } from "@/components/shared/stat-strip";
import { Progress, Skeleton } from "@/components/ui/controls";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input, Label } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, EmptyState, PageHeader, ResultMeter, SearchInput, Th } from "@/components/shared/primitives";
import { PaginationBar } from "@/components/shared/pagination";
import { EnvBadge, RunStatusBadge } from "@/components/shared/status";
import { AiAnalyzedChip } from "@/components/failure-analysis/run-failure-groups";
import { RunSuiteDialog } from "@/components/shared/run-dialog";
import { ApiError, API_URL, errorMessage } from "@/lib/api/client";
import {
  type ApiCiConnection,
  type ApiGithubBranch,
  type ApiGithubRepo,
  type ApiGithubWorkflow,
  type ApiGithubWorkflowRun,
  type ApiRun,
  type ApiRunGroup,
  type ApiRunKind,
  type ApiWorkflowExists,
  type ApiWorkspaceGithubStatus,
  ciConnectionApi,
  runGroupsApi,
  runsApi,
  userOf,
  workspaceGithubApi,
} from "@/lib/api/executions.api";
import type { ApiEnvironment } from "@/lib/api/projects.api";
import type { PageMeta } from "@/lib/api/types";
import { formatCiSource, formatMs, formatRunTitle, RUN_STATUS_LABEL } from "@/lib/executions/labels";
import { RelativeTime } from "@/components/shared/relative-time";
import { getCached, setCached } from "@/lib/cache/swr-cache";
import { ENV_LABEL } from "@/lib/projects/use-workspace-projects";
import { atLeast, useSession } from "@/lib/session";
import { useTestProject } from "@/lib/test-cases/use-test-project";
import { t } from "@/lib/i18n";
import { useProjectRole } from "@/lib/projects/use-project-role";
import { RunGroupsTree } from "./run-groups-tree";
import { CopySnippet } from "@/components/shared/copy-snippet";
import { PlanLockedButton, usePlanAllows } from "@/components/shared/plan-lock";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { type ApiTestSchedule, testSchedulesApi } from "@/lib/api/test-schedules.api";
import { timeUntil } from "@/lib/executions/when";
import { ImportResultsDialog } from "./import-results-dialog";
import { SchedulesDialog } from "./schedules-dialog";
import { WorkflowLinesDialog } from "./workflow-lines-dialog";

const KIND_TABS = [
  { v: "all", l: "All runs", I: Layers },
  { v: "manual", l: "Manual", I: Hand },
  { v: "automated", l: "Automated", I: Zap },
] as const;
type KindTab = (typeof KIND_TABS)[number]["v"];

const STATUS_TABS = [
  { v: "all", l: "All" },
  { v: "queued", l: "Queued" },
  { v: "running", l: "In progress" },
  { v: "failed", l: "Failed" },
  { v: "passed", l: "Passed" },
  { v: "cancelled", l: "Cancelled" },
] as const;
type StatusTab = (typeof STATUS_TABS)[number]["v"];

export const runHref = (run: Pick<ApiRun, "id" | "projectId">) => `/executions/${run.id}?project=${run.projectId}`;

function GitHubIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
    </svg>
  );
}

function ConnectCiDialog({
  open,
  onOpenChange,
  workspaceId,
  projectId,
  projectKey,
  connection,
  canAdmin,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  workspaceId: string | undefined;
  projectId: string;
  projectKey: string;
  connection: ApiCiConnection | null;
  canAdmin: boolean;
  onSaved: (next: ApiCiConnection | null) => void;
}) {
  const [ghStatus, setGhStatus] = React.useState<ApiWorkspaceGithubStatus | null>(null);
  const [ghTokenInput, setGhTokenInput] = React.useState("");
  const [showPatFallback, setShowPatFallback] = React.useState(false);
  const [ghBusy, setGhBusy] = React.useState(false);
  const [settingUpWorkflow, setSettingUpWorkflow] = React.useState(false);
  const [existingWorkflow, setExistingWorkflow] = React.useState<ApiWorkflowExists | null>(null);

  const handleSetupWorkflow = async () => {
    setSettingUpWorkflow(true);
    try {
      const pr = await ciConnectionApi.setupWorkflow(projectId);
      toast.success(t("Opened workflow PR #{n}", { n: pr.number }), {
        description: pr.path,
        action: { label: t("Open PR"), onClick: () => window.open(pr.url, "_blank", "noopener") },
      });
    } catch (e) {
      if (e instanceof ApiError && e.code === "WORKFLOW_EXISTS") setExistingWorkflow(e.details as ApiWorkflowExists);
      else toast.error(errorMessage(e));
    } finally {
      setSettingUpWorkflow(false);
    }
  };

  const [repos, setRepos] = React.useState<ApiGithubRepo[]>([]);
  const [reposLoading, setReposLoading] = React.useState(false);
  const [branches, setBranches] = React.useState<ApiGithubBranch[]>([]);
  const [workflows, setWorkflows] = React.useState<ApiGithubWorkflow[]>([]);
  const [metaLoading, setMetaLoading] = React.useState(false);

  const [owner, setOwner] = React.useState(connection?.repoOwner ?? "");
  const [repo, setRepo] = React.useState(connection?.repoName ?? "");
  const [workflowId, setWorkflowId] = React.useState(connection?.workflowId ?? "playwright.yml");
  const [branch, setBranch] = React.useState(connection?.defaultBranch ?? "main");
  const [busy, setBusy] = React.useState(false);
  const [ciTab, setCiTab] = React.useState<"reporter" | "github">(connection ? "github" : "reporter");

  const loadRepoDetails = React.useCallback(
    async (wsId: string, nextOwner: string, nextRepo: string, preferBranch?: string, preferWorkflow?: string) => {
      if (!nextOwner || !nextRepo) {
        setWorkflows([]);
        setBranches([]);
        return;
      }
      setMetaLoading(true);
      try {
        const [wfList, brList] = await Promise.all([
          workspaceGithubApi.repoWorkflows(wsId, nextOwner, nextRepo).catch(() => []),
          workspaceGithubApi.repoBranches(wsId, nextOwner, nextRepo).catch(() => []),
        ]);
        setWorkflows(wfList);
        setBranches(brList);

        if (wfList.length > 0) {
          const files = wfList.map((w) => w.path.split("/").pop() ?? String(w.id));
          if (preferWorkflow && files.includes(preferWorkflow)) {
            setWorkflowId(preferWorkflow);
          } else {
            const pw = files.find((f) => /playwright|e2e|test/i.test(f));
            setWorkflowId(pw ?? files[0]);
          }
        }
        if (brList.length > 0) {
          const names = brList.map((b) => b.name);
          if (preferBranch && names.includes(preferBranch)) {
            setBranch(preferBranch);
          } else if (names.includes("main")) {
            setBranch("main");
          } else if (names.includes("master")) {
            setBranch("master");
          } else {
            setBranch(names[0]);
          }
        }
      } finally {
        setMetaLoading(false);
      }
    },
    [],
  );

  const loadGithubWorkspace = React.useCallback(
    async (wsId: string) => {
      setReposLoading(true);
      try {
        const status = await workspaceGithubApi.get(wsId);
        setGhStatus(status);
        setShowPatFallback(!status.oauthEnabled);
        if (!status.connected) {
          setRepos([]);
          return;
        }
        const repoList = await workspaceGithubApi.repos(wsId).catch(() => []);
        setRepos(repoList);

        const initialOwner =
          connection?.repoOwner ||
          status.connection?.githubLogin ||
          repoList[0]?.owner ||
          "";
        const ownerRepos = repoList.filter((r) => r.owner === initialOwner);
        const pickedRepo =
          repoList.find((r) => r.owner === connection?.repoOwner && r.name === connection?.repoName) ??
          ownerRepos[0] ??
          repoList[0];

        const nextOwner = pickedRepo?.owner ?? initialOwner;
        const nextRepo = connection?.repoName || pickedRepo?.name || "";
        const nextBranch = connection?.defaultBranch || pickedRepo?.defaultBranch || "main";
        const nextWorkflow = connection?.workflowId || "playwright.yml";

        setOwner(nextOwner);
        setRepo(nextRepo);
        setBranch(nextBranch);
        setWorkflowId(nextWorkflow);

        if (nextOwner && nextRepo) {
          void loadRepoDetails(wsId, nextOwner, nextRepo, nextBranch, nextWorkflow);
        }
      } catch {
        setGhStatus(null);
      } finally {
        setReposLoading(false);
      }
    },
    [connection, loadRepoDetails],
  );

  React.useEffect(() => {
    if (!open) return;
    setCiTab(connection ? "github" : "reporter");
    setOwner(connection?.repoOwner ?? "");
    setRepo(connection?.repoName ?? "");
    setWorkflowId(connection?.workflowId ?? "playwright.yml");
    setBranch(connection?.defaultBranch ?? "main");
    setGhTokenInput("");
    if (workspaceId) {
      void loadGithubWorkspace(workspaceId);
    }
  }, [open, workspaceId, connection, loadGithubWorkspace]);

  const startOAuth = async () => {
    if (!workspaceId) return;
    setGhBusy(true);
    try {
      const { url } = await workspaceGithubApi.oauthStart(
        workspaceId,
        `/executions?project=${projectId}&openCi=1`,
      );
      window.location.href = url;
    } catch (err) {
      toast.error(errorMessage(err));
      setGhBusy(false);
    }
  };

  const connectWithPat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspaceId || !ghTokenInput.trim()) return;
    setGhBusy(true);
    try {
      const status = await workspaceGithubApi.connectToken(workspaceId, ghTokenInput.trim());
      setGhStatus(status);
      setGhTokenInput("");
      toast.success(t("GitHub account connected"));
      await loadGithubWorkspace(workspaceId);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setGhBusy(false);
    }
  };

  const disconnectWorkspaceGithub = async () => {
    if (!workspaceId) return;
    if (!(await confirmDisconnect("GitHub"))) return;
    setGhBusy(true);
    try {
      await workspaceGithubApi.disconnect(workspaceId);
      setGhStatus((s) => (s ? { ...s, connected: false, connection: null } : null));
      setRepos([]);
      setWorkflows([]);
      setBranches([]);
      toast.success(t("GitHub account disconnected"));
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setGhBusy(false);
    }
  };

  const handleOwnerChange = (nextOwner: string) => {
    setOwner(nextOwner);
    const matching = repos.filter((r) => r.owner === nextOwner);
    const first = matching[0];
    if (first && workspaceId) {
      setRepo(first.name);
      setBranch(first.defaultBranch);
      void loadRepoDetails(workspaceId, nextOwner, first.name, first.defaultBranch);
    } else {
      setRepo("");
      setWorkflows([]);
      setBranches([]);
    }
  };

  const handleRepoChange = (nextRepo: string) => {
    setRepo(nextRepo);
    const picked = repos.find((r) => r.owner === owner && r.name === nextRepo);
    const nextBranch = picked?.defaultBranch ?? "main";
    setBranch(nextBranch);
    if (workspaceId && owner && nextRepo) {
      void loadRepoDetails(workspaceId, owner, nextRepo, nextBranch);
    }
  };

  const saveGithub = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await ciConnectionApi.upsert(projectId, {
        repoOwner: owner.trim(),
        repoName: repo.trim(),
        workflowId: workflowId.trim() || "playwright.yml",
        defaultBranch: branch.trim() || "main",
      });
      setWorkflows(res.workflows);
      onSaved(res.connection);
      toast.success(t("GitHub CI connected"));
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const disconnectGithub = async () => {
    if (!(await confirmDisconnect(t("GitHub CI")))) return;
    setBusy(true);
    try {
      await ciConnectionApi.remove(projectId);
      onSaved(null);
      toast.success(t("GitHub CI disconnected"));
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const owners = React.useMemo(() => {
    const set = new Set<string>();
    if (ghStatus?.connection?.githubLogin) set.add(ghStatus.connection.githubLogin);
    for (const r of repos) set.add(r.owner);
    if (owner) set.add(owner);
    return Array.from(set);
  }, [ghStatus, repos, owner]);

  const ownerRepos = React.useMemo(() => {
    const list = owner ? repos.filter((r) => r.owner === owner) : repos;
    return list;
  }, [repos, owner]);

  const veriqaApiUrl = ghStatus?.apiUrl || API_URL;

  const pwConfig = `import { defineConfig } from '@playwright/test';

export default defineConfig({
  use: {
    screenshot: 'on',
    trace: 'retain-on-failure',
  },
  reporter: [
    ['list'],
    [
      '@veriqa-digiex/playwright-reporter',
      {
        apiUrl: process.env.VERIQA_API_URL || '${veriqaApiUrl}',
        apiToken: process.env.VERIQA_API_TOKEN,
        projectId: process.env.VERIQA_PROJECT_ID,
        environment: process.env.VERIQA_ENVIRONMENT || 'staging',
      },
    ],
  ],
});`;

  const ghAction = `name: Playwright Tests
on:
  push:
    branches: [main]
  pull_request:
  workflow_dispatch:
    inputs:
      spec:
        description: Run only this spec file
        required: false
        default: ""
      grep:
        description: Filter tests by tag or title (e.g. SD123587)
        required: false
        default: ""
      project:
        description: Run only this Playwright project (browser)
        required: false
        default: ""
jobs:
  e2e:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: npm ci
      - run: npx playwright install --with-deps chromium firefox webkit
      - run: npx playwright test \${SPEC:+"\$SPEC"} \${PROJECT:+--project="\$PROJECT"} \${GREP:+--grep "\$GREP"}
        env:
          SPEC: \${{ inputs.spec }}
          GREP: \${{ inputs.grep }}
          PROJECT: \${{ inputs.project }}
          VERIQA_API_URL: \${{ secrets.VERIQA_API_URL }}
          VERIQA_API_TOKEN: \${{ secrets.VERIQA_API_TOKEN }}
          VERIQA_PROJECT_ID: \${{ secrets.VERIQA_PROJECT_ID }}`;

  const gitlabCi = `e2e:
  image: node:22
  script:
    - npm ci
    - npx playwright install --with-deps chromium
    - npx playwright test
  # add VERIQA_API_URL, VERIQA_API_TOKEN and VERIQA_PROJECT_ID under Settings → CI/CD → Variables
  artifacts:
    when: always
    paths: [test-results/]`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {t("Connect Playwright CI")} · {projectKey}
          </DialogTitle>
          <DialogDescription>
            {t("Link a GitHub repository to trigger Playwright runs from Veriqa, and configure the reporter to stream results back.")}
          </DialogDescription>
        </DialogHeader>

        <Tabs value={ciTab} onValueChange={(v) => setCiTab(v as "reporter" | "github")} className="px-5">
          <TabsList className="mb-3">
            <TabsTrigger value="reporter">
              <Plug className="size-3.5" /> {t("1. Reporter & YAML Setup")}
            </TabsTrigger>
            <TabsTrigger value="github">
              <GitHubIcon className="size-3.5" /> {t("2. Connect GitHub & Run CI")}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="github" className="max-h-[58vh] space-y-4 overflow-y-auto py-1">
            {ghStatus?.connected && ghStatus.connection ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-elevated/40 px-3 py-2.5">
                <div className="flex items-center gap-2.5">
                  {ghStatus.connection.avatarUrl ? (
                    <img
                      src={ghStatus.connection.avatarUrl}
                      alt={ghStatus.connection.githubLogin}
                      className="size-7 rounded-full border border-border"
                    />
                  ) : (
                    <GitHubIcon className="size-6" />
                  )}
                  <div>
                    <div className="flex items-center gap-1.5 text-sm font-medium">
                      <span>@{ghStatus.connection.githubLogin}</span>
                      <span className="inline-flex items-center gap-1 rounded-tag bg-pass/15 px-2 py-0.5 text-2xs font-medium text-pass">
                        <span className="size-1.5 rounded-full bg-pass" />
                        {t("Connected")}
                      </span>
                    </div>
                    <p className="text-2xs text-muted-foreground">
                      {t("Token")} ••••{ghStatus.connection.tokenLast4} · {t("Repositories loaded automatically")}
                    </p>
                  </div>
                </div>
                {canAdmin && (
                  <Button
                    type="button"
                    size="xs"
                    variant="ghost"
                    className="text-muted-foreground hover:text-fail"
                    disabled={ghBusy}
                    onClick={() => void disconnectWorkspaceGithub()}
                  >
                    <Unplug className="size-3" /> {t("Switch / Disconnect")}
                  </Button>
                )}
              </div>
            ) : (
              <div className="space-y-3 rounded-lg border border-dashed border-border bg-elevated/30 p-4">
                <div className="flex items-start gap-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-md border border-border bg-surface">
                    <GitHubIcon className="size-5" />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="text-sm font-medium">{t("Connect directly to GitHub")}</div>
                    <p className="text-xs text-muted-foreground">
                      {t("Authorize GitHub once for this workspace to auto-fill Owners, Repositories, Workflows, and Branches.")}
                    </p>
                  </div>
                </div>

                {ghStatus?.oauthEnabled && canAdmin && (
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <Button type="button" onClick={() => void startOAuth()} disabled={ghBusy}>
                      <GitHubIcon className="size-4" />
                      {ghBusy ? t("Redirecting to GitHub…") : t("Connect with GitHub")}
                    </Button>
                    <Button
                      type="button"
                      variant={showPatFallback ? "secondary" : "outline"}
                      onClick={() => setShowPatFallback((v) => !v)}
                    >
                      <KeyRound className="size-3.5" />
                      {t("Use personal token")}
                    </Button>
                  </div>
                )}

                {(!ghStatus?.oauthEnabled || showPatFallback) && (
                  <form
                    onSubmit={connectWithPat}
                    className={ghStatus?.oauthEnabled ? "space-y-2.5 border-t border-border/70 pt-3" : "space-y-2.5 pt-1"}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-muted-foreground">
                        {t("Authorize on GitHub and paste your token (repo + workflow scopes):")}
                      </span>
                      <a
                        href="https://github.com/settings/tokens/new?scopes=repo,workflow&description=Veriqa+CI"
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                      >
                        {t("Open GitHub to authorize")} <ExternalLink className="size-3" />
                      </a>
                    </div>
                    <div className="flex gap-2">
                      <Input
                        type="password"
                        value={ghTokenInput}
                        onChange={(e) => setGhTokenInput(e.target.value)}
                        placeholder="ghp_... or github_pat_..."
                        disabled={!canAdmin || ghBusy}
                        required
                      />
                      <Button type="submit" disabled={!canAdmin || ghBusy || !ghTokenInput.trim()}>
                        <GitHubIcon className="size-3.5" />
                        {ghBusy ? t("Connecting…") : t("Connect GitHub")}
                      </Button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {ghStatus?.connected && (
              <form onSubmit={saveGithub} className="space-y-3.5">
                {reposLoading ? (
                  <div className="flex items-center gap-2 py-4 text-xs text-muted-foreground">
                    <Loader2 className="size-3.5 animate-spin" /> {t("Loading repositories from GitHub…")}
                  </div>
                ) : (
                  <>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="grid gap-1.5">
                        <Label>{t("GitHub Owner / Org")}</Label>
                        {owners.length > 0 ? (
                          <Select value={owner} onValueChange={handleOwnerChange} disabled={!canAdmin}>
                            <SelectTrigger>
                              <SelectValue placeholder={t("Select owner")} />
                            </SelectTrigger>
                            <SelectContent>
                              {owners.map((o) => (
                                <SelectItem key={o} value={o}>
                                  {o}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : (
                          <Input
                            value={owner}
                            onChange={(e) => setOwner(e.target.value)}
                            placeholder="my-org"
                            disabled={!canAdmin}
                            required
                          />
                        )}
                      </div>
                      <div className="grid gap-1.5">
                        <Label>{t("Repository name")}</Label>
                        {ownerRepos.length > 0 ? (
                          <Select value={repo} onValueChange={handleRepoChange} disabled={!canAdmin}>
                            <SelectTrigger>
                              <SelectValue placeholder={t("Select repository")} />
                            </SelectTrigger>
                            <SelectContent>
                              {ownerRepos.map((r) => (
                                <SelectItem key={r.id} value={r.name}>
                                  {r.name} {r.private ? `· ${t("private")}` : ""}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : (
                          <Input
                            value={repo}
                            onChange={(e) => setRepo(e.target.value)}
                            placeholder="my-app-e2e"
                            disabled={!canAdmin}
                            required
                          />
                        )}
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="grid gap-1.5">
                        <Label className="flex items-center gap-1.5">
                          {t("Workflow File or ID")}
                          {metaLoading && <Loader2 className="size-3 animate-spin text-muted-foreground" />}
                        </Label>
                        {workflows.length > 0 ? (
                          <Select value={workflowId} onValueChange={setWorkflowId} disabled={!canAdmin}>
                            <SelectTrigger>
                              <SelectValue placeholder={t("Select workflow")} />
                            </SelectTrigger>
                            <SelectContent>
                              {workflows.map((w) => {
                                const file = w.path.split("/").pop() ?? String(w.id);
                                return (
                                  <SelectItem key={w.id} value={file}>
                                    {w.name} ({file})
                                  </SelectItem>
                                );
                              })}
                            </SelectContent>
                          </Select>
                        ) : (
                          <Input
                            value={workflowId}
                            onChange={(e) => setWorkflowId(e.target.value)}
                            placeholder="playwright.yml"
                            disabled={!canAdmin}
                          />
                        )}
                      </div>
                      <div className="grid gap-1.5">
                        <Label>{t("Default branch")}</Label>
                        {branches.length > 0 ? (
                          <Select value={branch} onValueChange={setBranch} disabled={!canAdmin}>
                            <SelectTrigger>
                              <SelectValue placeholder={t("Select branch")} />
                            </SelectTrigger>
                            <SelectContent>
                              {branches.map((b) => (
                                <SelectItem key={b.name} value={b.name}>
                                  {b.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : (
                          <Input
                            value={branch}
                            onChange={(e) => setBranch(e.target.value)}
                            placeholder="main"
                            disabled={!canAdmin}
                          />
                        )}
                      </div>
                    </div>
                    {ghStatus?.connected && repo && !metaLoading && workflows.length === 0 && (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-flaky/40 bg-flaky/10 px-3 py-2 text-xs text-foreground">
                        <span>{t("No workflow files found in this repo yet. Add .github/workflows/playwright.yml in Step 1 first.")}</span>
                        <div className="flex items-center gap-1.5">
                          {connection && canAdmin && (
                            <Button type="button" size="xs" variant="default" disabled={settingUpWorkflow} onClick={() => void handleSetupWorkflow()}>
                              {settingUpWorkflow ? <Loader2 className="animate-spin" /> : <GitPullRequest />}
                              {t("1-Click Setup PR")}
                            </Button>
                          )}
                          <Button type="button" size="xs" variant="outline" onClick={() => setCiTab("reporter")}>
                            {t("View Step 1")}
                          </Button>
                        </div>
                      </div>
                    )}
                  </>
                )}

                {canAdmin && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-2">
                      {connection ? (
                        <>
                          <Button type="button" variant="ghost" className="text-fail hover:text-fail" disabled={busy} onClick={() => void disconnectGithub()}>
                            <Unplug className="size-3.5" /> {t("Disconnect project")}
                          </Button>
                          <Button type="button" variant="outline" size="sm" disabled={settingUpWorkflow} onClick={() => void handleSetupWorkflow()}>
                            {settingUpWorkflow ? <Loader2 className="size-3.5 animate-spin" /> : <GitPullRequest className="size-3.5" />}
                            {t("Setup workflow PR")}
                          </Button>
                        </>
                      ) : (
                        <span />
                      )}
                    </div>
                    <Button type="submit" disabled={busy || !owner.trim() || !repo.trim()}>
                      {busy ? t("Saving…") : connection ? t("Save connection") : t("Link repository")}
                    </Button>
                  </div>
                )}
              </form>
            )}
          </TabsContent>

          <TabsContent value="reporter" className="max-h-[58vh] space-y-4 overflow-y-auto py-1">
            <div className="rounded-lg border border-border bg-elevated/40 px-3.5 py-2.5 text-xs text-muted-foreground">
              <span className="font-medium text-foreground">{t("Start here:")}</span>{" "}
              {t("Configure the Veriqa reporter and GitHub Actions workflow in your test repository first, then switch to Step 2 to connect GitHub and trigger runs.")}
            </div>
            <CopySnippet label={t("1. Install reporter in your test repo")} code="npm install -D @veriqa-digiex/playwright-reporter" />
            <CopySnippet label={t("2. Add reporter to playwright.config.ts")} code={pwConfig} />
            <p className="rounded-md border border-border/70 bg-elevated/30 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
              <span className="font-medium text-foreground">{t("Note:")}</span>{" "}
              {t("Pass apiUrl, apiToken, projectId, and environment in the reporter options (or set VERIQA_API_URL, VERIQA_API_TOKEN, VERIQA_PROJECT_ID, and VERIQA_ENVIRONMENT in .env / CI Secrets) so Playwright streams results to the right project.")}
            </p>
            <CopySnippet label={t("3. Add workflow file (.github/workflows/playwright.yml)")} code={ghAction} />
            <CopySnippet label={t("Using GitLab instead? Add this to .gitlab-ci.yml")} code={gitlabCi} />
            <div className="space-y-2">
              <div className="text-xs font-medium text-muted-foreground">
                {t("4. Add GitHub Actions Secrets (Repo → Settings → Secrets and variables → Actions → Secrets)")}
              </div>
              <div className="space-y-2">
                {[
                  { name: "VERIQA_API_URL", value: ghStatus?.apiUrl || API_URL, canCopyValue: true },
                  { name: "VERIQA_API_TOKEN", value: "vq_live_...", hint: t("Create in Manage API keys"), canCopyValue: false },
                  { name: "VERIQA_PROJECT_ID", value: projectId, canCopyValue: true },
                ].map((s) => (
                  <div key={s.name} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-code px-3 py-2">
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-foreground">{s.name}</span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(s.name);
                            toast.success(t("Copied to clipboard"));
                          }}
                          className="text-2xs text-muted-foreground hover:text-foreground hover:underline"
                        >
                          {t("Copy name")}
                        </button>
                      </div>
                      <div className="truncate font-mono text-xs text-muted-foreground">
                        {s.value}
                        {s.hint ? <span className="ml-2 font-sans text-2xs text-faint">({t(s.hint)})</span> : null}
                      </div>
                    </div>
                    {s.canCopyValue ? (
                      <Button
                        type="button"
                        size="xs"
                        variant="outline"
                        onClick={() => {
                          navigator.clipboard?.writeText(s.value);
                          toast.success(t("Copied to clipboard"));
                        }}
                      >
                        <Copy className="size-3" /> {t("Copy")}
                      </Button>
                    ) : (
                      <Button type="button" size="xs" variant="outline" asChild>
                        <Link href="/settings?tab=api">
                          <KeyRound className="size-3" /> {t("Create key")}
                        </Link>
                      </Button>
                    )}
                  </div>
                ))}
              </div>
              <p className="text-2xs text-muted-foreground">
                {t("Note: GitHub cloud runners cannot reach localhost — use your public API URL (or a tunnel like cloudflared / ngrok in dev) for VERIQA_API_URL.")}
              </p>
            </div>
            <div className="space-y-2 rounded-lg border border-border bg-elevated/30 p-3">
              <div className="text-xs font-medium text-foreground">
                {t("5. Or run directly from Local CLI (optional)")}
              </div>
              <p className="text-2xs text-muted-foreground">
                {t("To upload runs from your own machine with `npx playwright test`, load a `.env` file via `dotenv` (Step 1: `npm i -D dotenv`, add `import 'dotenv/config'` to line 1 of `playwright.config.ts`) or pass the variables inline:")}
              </p>
              <CopySnippet
                label={t("Create .env in your test repo & run")}
                code={`# .env (keep out of git!)\nVERIQA_API_URL=${ghStatus?.apiUrl || API_URL}\nVERIQA_API_TOKEN=vq_live_...\nVERIQA_PROJECT_ID=${projectId}\nVERIQA_ENVIRONMENT=staging\n\n# Then run:\nnpx playwright test`}
              />
            </div>
            <div className="flex justify-end pt-1">
              <Button type="button" onClick={() => setCiTab("github")}>
                {t("Next: Connect GitHub")} <ArrowRight className="size-3.5" />
              </Button>
            </div>
          </TabsContent>
        </Tabs>

        <DialogFooter className="justify-between sm:justify-between">
          <Button variant="secondary" asChild>
            <Link href="/settings?tab=api">
              <KeyRound /> {t("Manage API keys")}
            </Link>
          </Button>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            {t("Done")}
          </Button>
        </DialogFooter>
        <WorkflowLinesDialog workflow={existingWorkflow} onClose={() => setExistingWorkflow(null)} />
      </DialogContent>
    </Dialog>
  );
}

export function ExecutionsView() {
  const router = useRouter();
  const params = useSearchParams();
  const { workspace } = useSession();
  const canAdmin = atLeast(workspace?.role, "admin");
  const { project, projects, loading: projectsLoading } = useTestProject(params.get("project"));
  const role = useProjectRole(project?.id);
  const canRun = atLeast(role, "member");

  const initialKind = params.get("kind");
  const [kind, setKind] = React.useState<KindTab>(
    initialKind === "manual" || initialKind === "automated" ? initialKind : "all",
  );
  const [tab, setTab] = React.useState<StatusTab>("all");
  const [env, setEnv] = React.useState("all");
  const [q, setQ] = React.useState("");
  const [query, setQuery] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(25);
  const [runs, setRuns] = React.useState<ApiRun[] | null>(null);
  const [runGroups, setRunGroups] = React.useState<ApiRunGroup[]>([]);
  const [viewMode, setViewMode] = React.useState<"tree" | "table">("tree");
  const [meta, setMeta] = React.useState<PageMeta | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [runOpen, setRunOpen] = React.useState(false);
  const [defaultRunGroupId, setDefaultRunGroupId] = React.useState<string | null>(null);
  const [groupDialog, setGroupDialog] = React.useState<{ mode: "create" | "rename"; parentId?: string | null; group?: ApiRunGroup } | null>(null);
  const [groupName, setGroupName] = React.useState("");
  const [groupKind, setGroupKind] = React.useState<ApiRunKind>("manual");
  const [savingGroup, setSavingGroup] = React.useState(false);
  const [ciOpen, setCiOpen] = React.useState(false);
  const [ciConn, setCiConn] = React.useState<ApiCiConnection | null>(null);
  const [ghRuns, setGhRuns] = React.useState<ApiGithubWorkflowRun[]>([]);
  const [triggering, setTriggering] = React.useState(false);
  const [importOpen, setImportOpen] = React.useState(false);
  const [schedulesOpen, setSchedulesOpen] = React.useState(false);
  const [schedules, setSchedules] = React.useState<ApiTestSchedule[]>([]);

  const changeKind = (next: KindTab) => {
    setKind(next);
    const sp = new URLSearchParams(params.toString());
    if (next === "all") sp.delete("kind");
    else sp.set("kind", next);
    const qs = sp.toString();
    router.replace(qs ? `/executions?${qs}` : "/executions", { scroll: false });
  };

  React.useEffect(() => {
    const tmr = setTimeout(() => setQuery(q.trim()), 300);
    return () => clearTimeout(tmr);
  }, [q]);
  React.useEffect(() => setPage(1), [kind, tab, env, query, pageSize, project?.id]);

  const load = React.useCallback(async () => {
    if (!project) return;
    const cacheKey = `executions:${project.id}:${kind}:${tab}:${env}:${query}:${page}:${pageSize}`;
    try {
      const [res, groups] = await Promise.all([
        runsApi.list(project.id, {
          kind: kind === "all" ? undefined : (kind as ApiRunKind),
          status: tab === "all" ? undefined : tab,
          environment: env === "all" ? undefined : (env as ApiEnvironment),
          q: query || undefined,
          page,
          pageSize,
        }),
        runGroupsApi.list(project.id, kind === "all" ? undefined : (kind as ApiRunKind)).catch(() => []),
      ]);
      setRuns(res.data);
      setRunGroups(groups);
      setMeta(res.meta);
      setError(null);
      setCached(cacheKey, { runs: res.data, groups, meta: res.meta });
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [project, kind, tab, env, query, page, pageSize]);

  const openCreateGroup = (parentId: string | null = null) => {
    setGroupName("");
    setGroupKind(kind === "automated" ? "automated" : "manual");
    setGroupDialog({ mode: "create", parentId });
  };

  const openRenameGroup = (group: ApiRunGroup) => {
    setGroupName(group.name);
    setGroupDialog({ mode: "rename", group });
  };

  const saveGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!project || !groupDialog || !groupName.trim()) return;
    setSavingGroup(true);
    try {
      if (groupDialog.mode === "create") {
        await runGroupsApi.create(project.id, {
          name: groupName.trim(),
          kind: groupDialog.parentId ? undefined : groupKind,
          parentId: groupDialog.parentId ?? null,
        });
        toast.success(t("Group created"));
      } else if (groupDialog.group) {
        await runGroupsApi.update(project.id, groupDialog.group.id, { name: groupName.trim() });
        toast.success(t("Group renamed"));
      }
      setGroupDialog(null);
      void load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSavingGroup(false);
    }
  };

  const deleteGroup = async (group: ApiRunGroup) => {
    if (!project) return;
    if (!(await confirmDelete(group.name))) return;
    try {
      await runGroupsApi.remove(project.id, group.id);
      toast.success(t("Group deleted"));
      void load();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const moveRunToGroup = async (runId: string, runGroupId: string | null) => {
    if (!project) return;
    try {
      await runsApi.update(project.id, runId, { runGroupId });
      toast.success(t("Run moved"));
      void load();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const loadCi = React.useCallback(async () => {
    if (!project) return;
    void testSchedulesApi.list(project.id).then(setSchedules, () => setSchedules([]));
    try {
      const conn = await ciConnectionApi.get(project.id);
      setCiConn(conn);
      if (conn) {
        setGhRuns(await ciConnectionApi.runs(project.id).catch(() => []));
      } else {
        setGhRuns([]);
      }
    } catch {
      setCiConn(null);
      setGhRuns([]);
    }
  }, [project]);

  useRealtime("executions", () => {
    void load();
    void loadCi();
  });

  React.useEffect(() => {
    const gh = params.get("github");
    const ghErr = params.get("github_error");
    const openCi = params.get("openCi");
    const openSchedules = params.get("schedules");
    if (!gh && !ghErr && !openCi && !openSchedules) return;
    if (gh === "connected") toast.success(t("GitHub account connected"));
    if (ghErr) toast.error(t("Could not connect GitHub ({err})", { err: ghErr }));
    if (openCi === "1" && canAdmin) setCiOpen(true);
    if (openSchedules) setSchedulesOpen(true);
    const sp = new URLSearchParams(params.toString());
    sp.delete("github");
    sp.delete("github_error");
    sp.delete("openCi");
    sp.delete("schedules");
    const qs = sp.toString();
    router.replace(qs ? `/executions?${qs}` : "/executions", { scroll: false });
  }, [params, router, canAdmin]);

  React.useEffect(() => {
    if (!project) return;
    const cacheKey = `executions:${project.id}:${kind}:${tab}:${env}:${query}:${page}:${pageSize}`;
    const cached = getCached<{ runs: ApiRun[]; groups: ApiRunGroup[]; meta: PageMeta }>(cacheKey);
    if (cached) {
      setRuns(cached.runs);
      setRunGroups(cached.groups);
      setMeta(cached.meta);
    } else {
      setRuns(null);
    }
    void load();
  }, [load, project, kind, tab, env, query, page, pageSize]);

  React.useEffect(() => {
    void loadCi();
  }, [loadCi]);

  const openCount = (runs ?? []).filter((r) => r.status === "running" || r.status === "queued").length;
  React.useEffect(() => {
    if (openCount === 0) return;
    const id = setInterval(() => {
      void load();
      void loadCi();
    }, 5000);
    return () => clearInterval(id);
  }, [openCount, load, loadCi]);

  const triggerCi = async () => {
    if (!project || !ciConn) return;
    setTriggering(true);
    try {
      const res = await ciConnectionApi.trigger(project.id, { branch: ciConn.defaultBranch });
      toast.success(t("GitHub Actions workflow dispatched"), {
        description: `${ciConn.repoOwner}/${ciConn.repoName} · ${res.branch}`,
      });
      void load();
      setTimeout(() => void loadCi(), 2500);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setTriggering(false);
    }
  };

  // connecting and running GitHub CI is part of the Team plan (the CI reporter works on every plan)
  const ciAllowed = usePlanAllows("team");
  const done = (runs ?? []).filter((r) => r.status === "passed" || r.status === "failed");
  // pass rate as everywhere: passed over executed (passed, failed, flaky, blocked)
  const executed = done.reduce(
    (a, r) => ({ p: a.p + r.passed, t: a.t + r.passed + r.failed + r.flaky + r.blocked }),
    { p: 0, t: 0 }
  );
  const open = (runs ?? []).filter((r) => r.status === "running" || r.status === "queued");
  const nextRun = schedules.filter((s) => s.enabled).sort((a, b) => a.nextRunAt.localeCompare(b.nextRunAt))[0];
  const flakyTotal = (runs ?? []).reduce((a, r) => a + r.flaky, 0);

  if (!projectsLoading && !projects.length) {
    return (
      <PageContainer wide>
        <PageHeader title={t("Test Executions")} description={t("Manual test runs and automated runs from CI — progress, evidence and history.")} />
        <NoProject description={t("Test runs belong to a project.")} />
      </PageContainer>
    );
  }

  return (
    <PageContainer wide>
      <PageHeader
        className="pb-2"
        title={t("Test Executions")}
        description={t("Manual test runs and automated runs from CI — progress, evidence and history.")}
        actions={
          <>
            {canAdmin && !ciConn &&
              (ciAllowed ? (
                <Button variant="secondary" onClick={() => setCiOpen(true)} disabled={!project}>
                  <Plug /> {t("Connect CI")}
                </Button>
              ) : (
                <PlanLockedButton plan="team" variant="secondary">
                  <Plug /> {t("Connect CI")}
                </PlanLockedButton>
              ))}
            {ciConn &&
              (ciAllowed ? (
                <Button variant={kind === "automated" ? "default" : "secondary"} className={kind !== "automated" ? "max-sm:hidden" : undefined} onClick={() => void triggerCi()} disabled={!canRun || triggering}>
                  {triggering ? <Loader2 className="animate-spin" /> : <GitHubIcon />}
                  {t("Run on GitHub CI")}
                </Button>
              ) : (
                canRun && (
                  <PlanLockedButton plan="team" variant="secondary">
                    <GitHubIcon /> {t("Run on GitHub CI")}
                  </PlanLockedButton>
                )
              ))}
            <Button variant="secondary" className="max-sm:hidden" onClick={() => setSchedulesOpen(true)} disabled={!project}>
              <CalendarClock /> {t("Schedules & report")}
            </Button>
            {kind !== "automated" && (
              <Button onClick={() => { setDefaultRunGroupId(null); setRunOpen(true); }} disabled={!canRun || !project} title={canRun ? undefined : t("Viewers can't start runs")}>
                <Play /> {t("New test run")}
              </Button>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="icon" variant="secondary" aria-label={t("More actions")} disabled={!project}><MoreHorizontal /></Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {ciConn && ciAllowed && kind !== "automated" && (
                  <DropdownMenuItem className="sm:hidden" disabled={!canRun || triggering} onSelect={() => void triggerCi()}><Zap /> {t("Run on GitHub CI")}</DropdownMenuItem>
                )}
                <DropdownMenuItem className="sm:hidden" onSelect={() => setSchedulesOpen(true)}><CalendarClock /> {t("Schedules & report")}</DropdownMenuItem>
                <DropdownMenuItem disabled={!canRun} onSelect={() => setImportOpen(true)}><UploadCloud /> {t("Import results (JUnit XML)")}</DropdownMenuItem>
                <DropdownMenuItem disabled={!canRun} onSelect={() => openCreateGroup(null)}><FolderPlus /> {t("New group")}</DropdownMenuItem>
                {canAdmin && ciConn && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onSelect={() => setCiOpen(true)}><Plug /> {t("CI Settings")}</DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        }
      />

      {/* Primary Manual vs CI (Automated) switcher */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-3 border-b border-border">
        <Tabs value={kind} onValueChange={(v) => changeKind(v as KindTab)}>
          <TabsList className="border-b-0">
            {KIND_TABS.map((k) => (
              <TabsTrigger key={k.v} value={k.v}>
                <k.I className="size-3.5" /> {t(k.l)}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        {ciConn && (
          <div className="flex min-w-0 flex-wrap items-center gap-2 py-1.5 text-xs">
            <GitHubIcon className="size-3.5 text-muted-foreground" />
            <span className="font-mono font-medium">
              {ciConn.repoOwner}/{ciConn.repoName}
            </span>
            <span className="text-faint">·</span>
            <span className="font-mono text-muted-foreground">{ciConn.workflowId}</span>
            {ghRuns[0] && (
              <>
                <span className="text-faint">·</span>
                <a
                  href={ghRuns[0].url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-primary hover:underline"
                >
                  #{ghRuns[0].runNumber} ({ghRuns[0].conclusion ?? ghRuns[0].status})
                  <ExternalLink className="size-3" />
                </a>
              </>
            )}
            {nextRun && (
              <>
                <span className="text-faint">·</span>
                <button type="button" onClick={() => setSchedulesOpen(true)} title={nextRun.name} className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground">
                  <CalendarClock className="size-3.5" /> {t("Next run {when}", { when: timeUntil(nextRun.nextRunAt) })}
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => void loadCi()}
              className="rounded p-1 text-muted-foreground hover:bg-hover hover:text-foreground"
              aria-label={t("Refresh GitHub status")}
            >
              <RefreshCw className="size-3" />
            </button>
          </div>
        )}
      </div>

      <StatStrip
        className="mb-4"
        items={[
          {
            label: kind === "automated" ? t("CI Runs") : kind === "manual" ? t("Manual runs") : t("Runs"),
            value: meta ? String(meta.total) : "—",
            hint: tab === "all" ? t("in this project") : t("matching the filter"),
            icon: <PlayCircle />,
          },
          { label: t("In progress"), value: runs ? String(open.length) : "—", hint: t("on this page"), icon: <Loader2 /> },
          {
            label: t("Pass rate"),
            value: executed.t ? `${((executed.p / executed.t) * 100).toFixed(1)}%` : "—",
            hint: t("executed tests of completed runs"),
            icon: <CheckCircle2 />,
          },
          kind === "automated"
            ? { label: t("Flaky tests"), value: runs ? String(flakyTotal) : "—", hint: t("passed on retry"), icon: <AlertTriangle /> }
            : { label: t("Left to test"), value: runs ? String(open.reduce((a, r) => a + r.untested, 0)) : "—", hint: t("untested in open runs"), icon: <ClipboardCheck /> },
        ]}
      />

      <div className="overflow-hidden rounded-xl border border-border bg-surface">
        <div className="@container flex flex-wrap items-center gap-2 border-b border-border p-3">
          <Tabs value={tab} onValueChange={(v) => setTab(v as StatusTab)}>
            <TabsList variant="segmented" aria-label={t("Status")}>
              {STATUS_TABS.map((x) => <TabsTrigger key={x.v} value={x.v}>{t(x.l)}</TabsTrigger>)}
            </TabsList>
          </Tabs>
          <div className="flex w-full flex-wrap items-center gap-2 @[1020px]:ml-auto @[1020px]:w-auto">
            <SearchInput value={q} onChange={setQ} placeholder={t("#number, name, build, branch…")} className="w-full sm:w-auto sm:flex-1 @[1020px]:w-72 @[1020px]:flex-none" />
            <Select value={env} onValueChange={setEnv}>
              <SelectTrigger className="w-36 flex-1 sm:w-44 sm:flex-none" aria-label={t("Environment")}><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("All environments")}</SelectItem>
                {(Object.keys(ENV_LABEL) as ApiEnvironment[]).map((e) => <SelectItem key={e} value={e}>{t(ENV_LABEL[e])}</SelectItem>)}
              </SelectContent>
            </Select>
            <Tabs value={viewMode} onValueChange={(v) => setViewMode(v as typeof viewMode)}>
              <TabsList variant="segmented" aria-label={t("View")}>
                <TabsTrigger value="tree"><FolderTree /> {t("Groups")}</TabsTrigger>
                <TabsTrigger value="table"><List /> {t("Table")}</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </div>

        <div className="overflow-x-auto">
          {viewMode === "tree" && !error && runs && (runGroups.length > 0 || runs.length > 0) ? (
            <RunGroupsTree
              groups={runGroups}
              runs={runs}
              canRun={canRun}
              showKindBadge={kind === "all"}
              runHref={runHref}
              onNewRunInGroup={(groupId) => {
                setDefaultRunGroupId(groupId);
                setRunOpen(true);
              }}
              onNewSubgroup={(parentId) => openCreateGroup(parentId)}
              onRenameGroup={openRenameGroup}
              onDeleteGroup={(g) => void deleteGroup(g)}
              onMoveRun={(runId, runGroupId) => void moveRunToGroup(runId, runGroupId)}
            />
          ) : (
          <>
          {/* phones: one card per run instead of a 980 px wide table */}
          <ul className="divide-y divide-border md:hidden">
            {(runs ?? []).map((r) => {
              const openRun = r.status === "running" || r.status === "queued";
              return (
                <li key={r.id}>
                  <Link href={runHref(r)} className="block px-4 py-3 transition-colors hover:bg-hover/60">
                    <div className="flex items-center gap-2">
                      <span className="shrink-0 font-mono text-xs text-faint">#{r.number}</span>
                      <span className="min-w-0 flex-1 truncate text-sm font-medium">{formatRunTitle(r)}</span>
                      {openRun && r.kind === "manual" ? (
                        <Badge variant="run"><Clock /> {t("In progress")}</Badge>
                      ) : (
                        <><AiAnalyzedChip count={r.failureClusters} /><RunStatusBadge status={RUN_STATUS_LABEL[r.status]} /></>
                      )}
                    </div>
                    <div className="mt-2">
                      {openRun ? (
                        <Progress value={r.progress ?? 0} indicatorClassName="bg-run" className="h-1.5" />
                      ) : (
                        <ResultMeter passed={r.passed} failed={r.failed} skipped={r.skipped + r.untested} flaky={r.flaky + r.retest} blocked={r.blocked} quarantined={r.quarantined} />
                      )}
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-2xs text-muted-foreground">
                      <span className="text-pass">{t("{n} passed", { n: r.passed })}</span>
                      {r.failed > 0 && <span className="text-fail">{t("{n} failed", { n: r.failed })}</span>}
                      <span>·</span>
                      <span>{r.kind === "manual" ? t("Manual") : "CI"}</span>
                      <EnvBadge env={ENV_LABEL[r.environment]} />
                      <span className="ml-auto"><RelativeTime value={r.startedAt ?? r.createdAt} /></span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
          <table className="hidden w-full min-w-[980px] text-sm md:table">
            <thead className="border-b border-border bg-elevated/30">
              <tr>
                <Th>{t("Run")}</Th>
                <Th>{t("Status")}</Th>
                <Th>{t("Results")}</Th>
                <Th>{t("Duration")}</Th>
                <Th>{t("Environment")}</Th>
                <Th>{kind === "automated" ? t("Source / CI") : t("Started by")}</Th>
                <Th>{t("Started")}</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {runs === null && !error
                ? Array.from({ length: 6 }).map((_, i) => (
                    <tr key={i} className="border-b border-border"><td colSpan={8} className="px-3 py-3.5"><Skeleton className="h-6" /></td></tr>
                  ))
                : (runs ?? []).map((r) => {
                    const by = userOf(r.createdBy);
                    const openRun = r.status === "running" || r.status === "queued";
                    return (
                      <tr key={r.id} onClick={() => router.push(runHref(r))} className="group cursor-pointer border-b border-border transition-colors last:border-0 hover:bg-hover">
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-2">
                            <span className="shrink-0 font-mono text-xs text-faint">#{r.number}</span>
                            <Link href={runHref(r)} onClick={(ev) => ev.stopPropagation()} className="truncate rounded-sm font-medium hover:underline">{formatRunTitle(r)}</Link>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-2 whitespace-nowrap text-xs text-faint">
                            <span className={r.kind === "automated" ? "inline-flex items-center gap-1 text-primary" : "inline-flex items-center gap-1"}>
                              {r.kind === "manual" ? <Hand className="size-3" /> : <GitBranch className="size-3" />}
                              {r.kind === "manual" ? t("Manual") : "CI"}
                            </span>
                            {r.build && <><span>·</span><span className="font-mono">{r.build}</span></>}
                            {r.branch && <><span>·</span><span className="font-mono">{r.branch}</span></>}
                            {r.commitSha && <><span>·</span><span className="font-mono">{r.commitSha.slice(0, 7)}</span></>}
                            {r.browsers.length > 0 && <><span>·</span><span>{r.browsers.join(", ")}</span></>}
                            {r.rerunOfId && <><span>·</span><span>{t("rerun")}</span></>}
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          {openRun && r.kind === "manual" ? (
                            <Badge variant="run"><Clock /> {t("In progress")}</Badge>
                          ) : (
                            <><AiAnalyzedChip count={r.failureClusters} /><RunStatusBadge status={RUN_STATUS_LABEL[r.status]} /></>
                          )}
                        </td>
                        <td className="px-3 py-3">
                          <div className="w-48">
                            {openRun ? (
                              <Progress value={r.progress ?? 0} indicatorClassName="bg-run" className="h-1.5" />
                            ) : (
                              <ResultMeter passed={r.passed} failed={r.failed} skipped={r.skipped + r.untested} flaky={r.flaky + r.retest} blocked={r.blocked} quarantined={r.quarantined} />
                            )}
                            <div className="tabular mt-1 flex gap-2.5 text-2xs">
                              <span className="text-pass" title={t("Passed")}>{r.passed}</span>
                              <span className={r.failed ? "text-fail" : "text-faint"} title={t("Failed")}>{r.failed}</span>
                              {r.flaky > 0 && <span className="text-flaky" title={t("Flaky")}>{r.flaky} {t("flaky")}</span>}
                              {r.blocked > 0 && <span className="text-flaky" title={t("Blocked")}>{t("{n} blocked", { n: r.blocked })}</span>}
                              {r.untested > 0 && <span className="text-faint" title={t("Untested")}>{t("{n} left", { n: r.untested })}</span>}
                              <span className="ml-auto text-faint">{openRun ? `${r.progress ?? 0}%` : r.total}</span>
                            </div>
                          </div>
                        </td>
                        <td className="tabular px-3 py-3 font-mono text-xs">{formatMs(r.durationMs)}</td>
                        <td className="px-3 py-3"><EnvBadge env={ENV_LABEL[r.environment]} /></td>
                        <td className="max-w-[160px] px-3 py-3">
                          {by ? (
                            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                              <Avatar name={by.name} color={by.color} size={18} />
                              <span className="truncate">{by.name}</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-xs text-faint">
                              {r.ciProvider === "github_actions" ? <GitHubIcon className="size-3.5" /> : <Zap className="size-3.5" />}
                              {formatCiSource(r.ciProvider, r.trigger)}
                            </span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-xs text-muted-foreground" title={r.startedAt ?? r.createdAt}>
                          <RelativeTime value={r.startedAt ?? r.createdAt} />
                        </td>
                        <td className="px-3 py-3 text-right">
                          <Button size="xs" variant="ghost" asChild onClick={(ev) => ev.stopPropagation()}>
                            <Link href={runHref(r)}>
                              {openRun && r.kind === "manual" ? t("Continue") : t("View")} <ArrowRight className="transition group-hover:translate-x-0.5" />
                            </Link>
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
            </tbody>
          </table>
          </>
          )}
          {error && (
            <EmptyState icon={<PlayCircle />} title={t("Couldn't load runs")} description={error} action={<Button variant="secondary" onClick={() => void load()}>{t("Try again")}</Button>} />
          )}
          {!error && runs && runs.length === 0 && (
            tab === "all" && env === "all" && !query ? (
              kind === "automated" ? (
                <EmptyState
                  icon={<Zap />}
                  title={t("No CI runs yet")}
                  description={t("Stream Playwright results from CI, or import the JUnit XML file of any other test tool.")}
                  action={
                    <div className="flex flex-wrap justify-center gap-2">
                      {canAdmin && <Button onClick={() => setCiOpen(true)}><Plug /> {t("Connect Playwright CI")}</Button>}
                      {canRun && <Button variant="secondary" onClick={() => setImportOpen(true)}><UploadCloud /> {t("Import results")}</Button>}
                    </div>
                  }
                />
              ) : (
                <EmptyState
                  icon={<ClipboardCheck />}
                  title={kind === "manual" ? t("No manual test runs yet") : t("No test runs yet")}
                  description={t("Start a run to execute test cases by hand: mark each step, attach screenshots and discuss failures.")}
                  action={canRun ? <Button onClick={() => setRunOpen(true)}><Play /> {t("New test run")}</Button> : undefined}
                />
              )
            ) : (
              <EmptyState
                icon={<PlayCircle />}
                title={t("No runs match")}
                description={t("Try another status, environment or search.")}
                action={
                  <Button variant="secondary" onClick={() => { setTab("all"); setEnv("all"); setQ(""); }}>
                    {t("Clear filters")}
                  </Button>
                }
              />
            )
          )}
        </div>

        {meta && (
          <PaginationBar
            page={page}
            pageSize={pageSize}
            total={meta.total}
            onPageChange={setPage}
            onPageSizeChange={(n) => {
              setPageSize(n);
              setPage(1);
            }}
          />
        )}
      </div>

      {project && (
        <>
          <RunSuiteDialog open={runOpen} onOpenChange={setRunOpen} defaultProject={project.id} defaultGroupId={defaultRunGroupId} />
          <Dialog open={!!groupDialog} onOpenChange={(v) => !v && setGroupDialog(null)}>
            <DialogContent className="max-w-md">
              <form onSubmit={(e) => void saveGroup(e)}>
                <DialogHeader>
                  <DialogTitle>
                    {groupDialog?.mode === "rename"
                      ? t("Rename group")
                      : groupDialog?.parentId
                        ? t("New subgroup")
                        : t("New run group")}
                  </DialogTitle>
                  <DialogDescription>
                    {t("Organize manual and automated runs into release or feature folders.")}
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-3 p-5">
                  <div className="grid gap-1.5">
                    <Label htmlFor="run-group-name">{t("Group name")}</Label>
                    <Input
                      id="run-group-name"
                      autoFocus
                      value={groupName}
                      onChange={(e) => setGroupName(e.target.value)}
                      placeholder={t("e.g. Manual, Release: BC, Smoke")}
                      maxLength={120}
                    />
                  </div>
                  {groupDialog?.mode === "create" && !groupDialog.parentId && kind === "all" && (
                    <div className="grid gap-1.5">
                      <Label>{t("Type")}</Label>
                      <Select value={groupKind} onValueChange={(v) => setGroupKind(v as ApiRunKind)}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="manual">{t("Manual")}</SelectItem>
                          <SelectItem value="automated">{t("Automated")}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>
                <DialogFooter>
                  <Button type="button" variant="ghost" onClick={() => setGroupDialog(null)}>
                    {t("Cancel")}
                  </Button>
                  <Button type="submit" disabled={savingGroup || !groupName.trim()}>
                    {savingGroup && <Loader2 className="animate-spin" />}
                    {groupDialog?.mode === "rename" ? t("Save") : t("Create")}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
          <ImportResultsDialog open={importOpen} onOpenChange={setImportOpen} project={project} canManageKeys={canAdmin} />
          <SchedulesDialog
            open={schedulesOpen}
            onOpenChange={setSchedulesOpen}
            projectId={project.id}
            connection={ciConn}
            canEdit={canRun}
            onConnectCi={canAdmin ? () => { setSchedulesOpen(false); setCiOpen(true); } : undefined}
            onChanged={() => { void load(); void loadCi(); }}
          />
          <ConnectCiDialog
            open={ciOpen}
            onOpenChange={setCiOpen}
            workspaceId={workspace?.id}
            projectId={project.id}
            projectKey={project.key}
            connection={ciConn}
            canAdmin={canAdmin}
            onSaved={(next) => {
              setCiConn(next);
              void loadCi();
            }}
          />
        </>
      )}
    </PageContainer>
  );
}
