"use client";

import { confirmDisconnect } from "@/lib/confirm";
import * as React from "react";
import { CheckCircle2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  type ApiIssueIntegration,
  type IssueProvider,
  projectQaApi,
} from "@/lib/api/projects.api";
import { errorMessage } from "@/lib/api/client";
import { useTestProject } from "@/lib/test-cases/use-test-project";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { SettingsSection } from "./settings-section";
import { Input, Label } from "@/components/ui/input";

export function IssueIntegrationsPanel() {
  const { project } = useTestProject();
  const [items, setItems] = React.useState<ApiIssueIntegration[]>([]);
  const [saving, setSaving] = React.useState<IssueProvider | null>(null);

  const [jiraUrl, setJiraUrl] = React.useState("");
  const [jiraKey, setJiraKey] = React.useState("");
  const [jiraEmail, setJiraEmail] = React.useState("");
  const [jiraToken, setJiraToken] = React.useState("");

  const [linearTeam, setLinearTeam] = React.useState("");
  const [linearToken, setLinearToken] = React.useState("");

  const load = React.useCallback(async () => {
    if (!project?.id) return;
    try {
      const list = await projectQaApi.listIssueIntegrations(project.id);
      setItems(list);
      const jira = list.find((i) => i.provider === "jira");
      if (jira) {
        setJiraUrl(jira.baseUrl);
        setJiraKey(jira.projectKey);
        setJiraEmail(jira.email);
      }
      const linear = list.find((i) => i.provider === "linear");
      if (linear) {
        setLinearTeam(linear.projectKey);
      }
    } catch {
      // ignore
    }
  }, [project?.id]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const saveProvider = async (provider: IssueProvider) => {
    if (!project?.id) return;
    setSaving(provider);
    try {
      if (provider === "jira") {
        await projectQaApi.upsertIssueIntegration(project.id, {
          provider: "jira",
          baseUrl: jiraUrl.trim(),
          projectKey: jiraKey.trim(),
          email: jiraEmail.trim(),
          apiToken: jiraToken.trim() || undefined,
          enabled: true,
        });
        setJiraToken("");
      } else {
        await projectQaApi.upsertIssueIntegration(project.id, {
          provider: "linear",
          projectKey: linearTeam.trim(),
          apiToken: linearToken.trim() || undefined,
          enabled: true,
        });
        setLinearToken("");
      }
      toast.success(t("Integration saved"));
      await load();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setSaving(null);
    }
  };

  const removeProvider = async (provider: IssueProvider) => {
    if (!project?.id) return;
    if (!(await confirmDisconnect(provider === "jira" ? "Jira" : "Linear"))) return;
    try {
      await projectQaApi.deleteIssueIntegration(project.id, provider);
      toast.success(t("Integration removed"));
      await load();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  if (!project) {
    return (
      <div className="rounded-xl border border-border bg-surface p-6 text-sm text-muted-foreground">
        {t("Select a project to configure Jira or Linear issue tracking.")}
      </div>
    );
  }

  const jiraCfg = items.find((i) => i.provider === "jira");
  const linearCfg = items.find((i) => i.provider === "linear");

  return (
    <SettingsSection
      title={t("Jira & Linear Integrations")}
      description={`${project.name} · ${t("Push bugs directly from Veriqa to Jira or Linear and track linked issue keys.")}`}
      className="space-y-6"
    >

      {/* Jira */}
      <div className="rounded-lg border border-border bg-elevated/30 p-5">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold">Jira Cloud</h3>
            {jiraCfg?.hasToken && (
              <span className="inline-flex items-center gap-1 rounded-full bg-pass/15 px-2 py-0.5 text-2xs font-medium text-pass">
                <CheckCircle2 className="size-3" /> {t("Connected")}
              </span>
            )}
          </div>
          {jiraCfg && (
            <Button size="icon-xs" variant="ghost" onClick={() => void removeProvider("jira")}>
              <Trash2 className="size-3.5 text-muted-foreground hover:text-fail" />
            </Button>
          )}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>{t("Jira Site URL")}</Label>
            <Input value={jiraUrl} onChange={(e) => setJiraUrl(e.target.value)} placeholder="https://company.atlassian.net" />
          </div>
          <div className="space-y-1.5">
            <Label>{t("Project Key")}</Label>
            <Input value={jiraKey} onChange={(e) => setJiraKey(e.target.value)} placeholder="QA" />
          </div>
          <div className="space-y-1.5">
            <Label>{t("Atlassian Email")}</Label>
            <Input value={jiraEmail} onChange={(e) => setJiraEmail(e.target.value)} placeholder="qa@company.com" />
          </div>
          <div className="space-y-1.5">
            <Label>{t("API Token")}</Label>
            <Input
              type="password"
              value={jiraToken}
              onChange={(e) => setJiraToken(e.target.value)}
              placeholder={jiraCfg?.hasToken ? `•••••••• (${t("leave blank to keep")})` : "ATATT3x..."}
            />
          </div>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          {t("Make sure your Jira project has the Bug issue type enabled (Project settings → Work types / Issue types → Add → Bug) before pushing bugs.")}
        </p>
        <div className="mt-4 flex justify-end">
          <Button
            size="sm"
            disabled={saving === "jira" || !jiraUrl.trim() || !jiraKey.trim()}
            onClick={() => void saveProvider("jira")}
          >
            {saving === "jira" ? t("Saving...") : t("Save Jira")}
          </Button>
        </div>
      </div>

      {/* Linear */}
      <div className="rounded-lg border border-border bg-elevated/30 p-5">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold">Linear</h3>
            {linearCfg?.hasToken && (
              <span className="inline-flex items-center gap-1 rounded-full bg-pass/15 px-2 py-0.5 text-2xs font-medium text-pass">
                <CheckCircle2 className="size-3" /> {t("Connected")}
              </span>
            )}
          </div>
          {linearCfg && (
            <Button size="icon-xs" variant="ghost" onClick={() => void removeProvider("linear")}>
              <Trash2 className="size-3.5 text-muted-foreground hover:text-fail" />
            </Button>
          )}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>{t("Linear Team ID")}</Label>
            <Input value={linearTeam} onChange={(e) => setLinearTeam(e.target.value)} placeholder="team_uuid_or_key" />
          </div>
          <div className="space-y-1.5">
            <Label>{t("Linear API Key")}</Label>
            <Input
              type="password"
              value={linearToken}
              onChange={(e) => setLinearToken(e.target.value)}
              placeholder={linearCfg?.hasToken ? `•••••••• (${t("leave blank to keep")})` : "lin_api_..."}
            />
          </div>
        </div>
        <div className="mt-4 flex justify-end">
          <Button
            size="sm"
            disabled={saving === "linear" || !linearTeam.trim()}
            onClick={() => void saveProvider("linear")}
          >
            {saving === "linear" ? t("Saving...") : t("Save Linear")}
          </Button>
        </div>
      </div>
    </SettingsSection>
  );
}
