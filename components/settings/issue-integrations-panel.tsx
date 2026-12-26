"use client";

import { confirmDisconnect } from "@/lib/confirm";
import * as React from "react";
import { CheckCircle2 } from "lucide-react";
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
import { Badge } from "@/components/ui/badge";
import { BRANDS } from "@/components/shared/brand-marks";
import { SettingsCard, SettingsNoProject, SettingsPage } from "./settings-section";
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
    return <SettingsNoProject id="issues" text={t("Select a project to configure Jira or Linear issue tracking.")} />;
  }

  const jiraCfg = items.find((i) => i.provider === "jira");
  const linearCfg = items.find((i) => i.provider === "linear");

  return (
    <SettingsPage id="issues" scope={project.name}>
      {/* Jira */}
      <SettingsCard
        title={
          <>
            <BRANDS.jira.Mark className="size-5" /> Jira Cloud
            {jiraCfg?.hasToken && <Badge variant="pass"><CheckCircle2 /> {t("Connected")}</Badge>}
          </>
        }
        actions={
          jiraCfg && (
            <Button size="sm" variant="ghost" onClick={() => void removeProvider("jira")}>
              {t("Disconnect")}
            </Button>
          )
        }
        footer={
          <Button size="sm" disabled={saving === "jira" || !jiraUrl.trim() || !jiraKey.trim()} onClick={() => void saveProvider("jira")}>
            {saving === "jira" ? t("Saving...") : t("Save Jira")}
          </Button>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>{t("Jira site URL")}</Label>
            <Input value={jiraUrl} onChange={(e) => setJiraUrl(e.target.value)} placeholder="https://company.atlassian.net" />
          </div>
          <div className="space-y-1.5">
            <Label>{t("Project key")}</Label>
            <Input value={jiraKey} onChange={(e) => setJiraKey(e.target.value)} placeholder="QA" />
          </div>
          <div className="space-y-1.5">
            <Label>{t("Atlassian email")}</Label>
            <Input value={jiraEmail} onChange={(e) => setJiraEmail(e.target.value)} placeholder="qa@company.com" />
          </div>
          <div className="space-y-1.5">
            <Label>{t("API token")}</Label>
            <Input
              type="password"
              value={jiraToken}
              onChange={(e) => setJiraToken(e.target.value)}
              placeholder={jiraCfg?.hasToken ? `•••••••• (${t("leave blank to keep")})` : "ATATT3x..."}
            />
          </div>
        </div>
        <p className="mt-4 text-xs leading-5 text-muted-foreground">
          {t("Make sure your Jira project has the Bug issue type enabled (Project settings → Work types / Issue types → Add → Bug) before pushing bugs.")}
        </p>
      </SettingsCard>

      {/* Linear */}
      <SettingsCard
        title={
          <>
            <BRANDS.linear.Mark className="size-5" /> Linear
            {linearCfg?.hasToken && <Badge variant="pass"><CheckCircle2 /> {t("Connected")}</Badge>}
          </>
        }
        actions={
          linearCfg && (
            <Button size="sm" variant="ghost" onClick={() => void removeProvider("linear")}>
              {t("Disconnect")}
            </Button>
          )
        }
        footer={
          <Button size="sm" disabled={saving === "linear" || !linearTeam.trim()} onClick={() => void saveProvider("linear")}>
            {saving === "linear" ? t("Saving...") : t("Save Linear")}
          </Button>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>{t("Linear team ID")}</Label>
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
      </SettingsCard>
    </SettingsPage>
  );
}
