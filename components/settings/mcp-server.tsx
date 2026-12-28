"use client";
import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { CheckCircle2, ChevronRight, Copy, Eye, Lock, Play, Plug, Wrench, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState, ListSkeleton } from "@/components/shared/primitives";
import { SettingsCard, SettingsPage, SettingsRow } from "./settings-section";
import { Switch } from "@/components/ui/controls";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CodeView } from "@/components/shared/code-view";
import { PaginationBar } from "@/components/shared/pagination";
import { errorMessage } from "@/lib/api/client";
import { mcpApi, MCP_ENDPOINT, type McpActivity, type McpPermission, type McpSettings, type McpTool } from "@/lib/api/mcp.api";
import { atLeast, useSession } from "@/lib/session";
import { t, timeAgo } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const RANK: Record<McpPermission, number> = { read: 0, run: 1, write: 2 };
const PAGE_SIZE = 10;

const accessStyle = {
  read: { I: Eye, label: "Read" },
  run: { I: Play, label: "Run" },
  write: { I: Wrench, label: "Write" },
} as const;

const json = (value: unknown) => JSON.stringify(value, null, 2);
const BEARER = "Bearer vq_live_YOUR_KEY";

const SNIPPETS: { id: string; label: string; hint: string; code: string; note?: string }[] = [
  {
    id: "claude",
    label: "Claude Code",
    hint: "Run in your project folder",
    code: `claude mcp add --transport http veriqa ${MCP_ENDPOINT} --header "Authorization: ${BEARER}"`,
  },
  {
    id: "claude-ai",
    label: "Claude (web & desktop)",
    hint: "Settings → Connectors → Add custom connector",
    code: MCP_ENDPOINT,
    note: "Paste the server URL as the connector URL and leave the OAuth fields empty. Claude opens a Veriqa sign-in page; a workspace admin approves it.",
  },
  {
    id: "cursor",
    label: "Cursor",
    hint: "Add to .cursor/mcp.json",
    code: json({ mcpServers: { veriqa: { url: MCP_ENDPOINT, headers: { Authorization: BEARER } } } }),
  },
  {
    id: "vscode",
    label: "VS Code",
    hint: "Add to .vscode/mcp.json",
    code: json({ servers: { veriqa: { type: "http", url: MCP_ENDPOINT, headers: { Authorization: BEARER } } } }),
  },
];

export function McpServerSettings() {
  const { workspace } = useSession();
  const canManage = workspace ? atLeast(workspace.role, "admin") : false;
  const [settings, setSettings] = React.useState<McpSettings | null>(null);
  const [error, setError] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  const load = React.useCallback(async () => {
    if (!workspace) return;
    setError("");
    try {
      setSettings(await mcpApi.get(workspace.id));
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [workspace]);
  React.useEffect(() => {
    void load();
  }, [load]);

  const save = async (patch: Parameters<typeof mcpApi.update>[1]) => {
    if (!workspace) return;
    setSaving(true);
    try {
      setSettings(await mcpApi.update(workspace.id, patch));
      toast.success(t("MCP settings saved"));
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const copy = (text: string) => {
    navigator.clipboard?.writeText(text);
    toast.success(t("Copied"));
  };

  if (error)
    return (
      <SettingsPage id="mcp">
        <SettingsCard flush>
          <EmptyState icon={<Plug />} title={error} action={<Button variant="secondary" size="sm" onClick={() => void load()}>{t("Try again")}</Button>} />
        </SettingsCard>
      </SettingsPage>
    );
  if (!settings) return <SettingsPage id="mcp"><SettingsCard flush><ListSkeleton rows={6} /></SettingsCard></SettingsPage>;

  const { enabled, permission, disabledTools, tools } = settings;
  const allCommands = tools.flatMap((tool) => tool.commands.map((c) => ({ tool, c })));
  const active = allCommands.filter(({ tool, c }) => isOn(tool.name, c.name, c.access, permission, disabledTools, tool.commands.length));
  const toggle = (name: string, on: boolean) =>
    void save({ disabledTools: on ? disabledTools.filter((x) => x !== name) : [...disabledTools, name] });

  return (
    <SettingsPage
      id="mcp"
      actions={
        <label className="flex h-8 items-center gap-2.5 text-[0.8125rem] font-medium">
          {enabled ? t("Enabled") : t("Disabled")}
          <Switch checked={enabled} disabled={!canManage || saving} onCheckedChange={(v) => void save({ enabled: v })} aria-label={t("Enable MCP server")} />
        </label>
      }
    >
      <SettingsCard flush className={cn("divide-y divide-border", !enabled && "opacity-60")}>
        <SettingsRow label={t("Server URL")} hint={t("Streamable HTTP · authenticated with an API key")}>
          <div className="flex max-w-lg gap-2">
            <code className="flex h-9 min-w-0 flex-1 items-center truncate rounded-lg border border-input bg-elevated/50 px-3 font-mono text-xs">{MCP_ENDPOINT}</code>
            <Button variant="secondary" size="icon" onClick={() => copy(MCP_ENDPOINT)} aria-label={t("Copy server URL")}><Copy /></Button>
          </div>
        </SettingsRow>
        <SettingsRow label={t("Permission level for connected assistants")} hint={t("A key never gets more than its own scopes and its creator's role allow. Tool runs and blocked calls are logged.")}>
          <Select value={permission} disabled={!canManage || saving} onValueChange={(v) => void save({ permission: v as McpPermission })}>
            <SelectTrigger className="max-w-lg" aria-label={t("Permission level for connected assistants")}><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="read">{t("Read only")}</SelectItem>
              <SelectItem value="run">{t("Read + run tests (recommended)")}</SelectItem>
              <SelectItem value="write">{t("Full (read, run, create and edit)")}</SelectItem>
            </SelectContent>
          </Select>
        </SettingsRow>
      </SettingsCard>

      <div className="grid items-start gap-4 2xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <SettingsCard
          flush
          title={t("Exposed tools")}
          description={t("Each tool covers one kind of data; switch off a whole tool or single commands.")}
          actions={<span className="tabular text-xs text-muted-foreground">{t("{n} of {total} commands on", { n: active.length, total: allCommands.length })}</span>}
        >
          <ul className="divide-y divide-border">
            {tools.map((tool) => (
              <McpToolRow
                key={tool.name}
                tool={tool}
                permission={permission}
                disabledTools={disabledTools}
                editable={canManage && !saving}
                onToggle={toggle}
              />
            ))}
          </ul>
        </SettingsCard>

        {/* first on narrow screens: connecting comes before fine-tuning */}
        <div className="min-w-0 space-y-4 max-2xl:order-first">
          <SettingsCard title={t("Connect your assistant")}>
            <Tabs defaultValue="claude">
              <TabsList variant="segmented">
                {SNIPPETS.map((s) => <TabsTrigger key={s.id} value={s.id}>{s.label}</TabsTrigger>)}
              </TabsList>
              {SNIPPETS.map((s) => (
                <TabsContent key={s.id} value={s.id} className="mt-3">
                  <div className="mb-1.5 flex items-center justify-between text-xs text-muted-foreground">
                    <span>{t(s.hint)}</span>
                    <Button size="xs" variant="ghost" onClick={() => copy(s.code)}><Copy /> {t("Copy")}</Button>
                  </div>
                  <div className="overflow-hidden rounded-md border border-border">
                    <CodeView code={s.code} compact className="py-2" />
                  </div>
                  {s.note && <p className="mt-2 text-xs text-muted-foreground">{t(s.note)}</p>}
                </TabsContent>
              ))}
              <div className="mt-3 space-y-1.5 text-xs leading-5 text-muted-foreground">
                <p>
                  {t("Replace YOUR_KEY with an API key that has an mcp:* scope. Do not commit the key.")}{" "}
                  <Link href="/settings?tab=api" className="font-medium text-primary hover:underline dark:text-ring">{t("Create key")}</Link>
                </p>
                <p>{t("Or leave the header out: clients that support OAuth open a sign-in page and you approve them there (admins only).")}</p>
              </div>
            </Tabs>
            <div className="mt-5 border-t border-border pt-4 text-xs">
              <div className="mb-2 font-medium">{t("Try asking your assistant")}</div>
              <ul className="space-y-1.5 leading-5 text-muted-foreground">
                {["“Which Veriqa test cases cover the top-up flow?”", "“Why did the latest run fail?”", "“Create a manual run of the smoke suite on staging and mark PAY-12 passed.”", "“How many open bugs do we have per severity?”"].map((q) => (
                  <li key={q}>{t(q)}</li>
                ))}
              </ul>
            </div>
          </SettingsCard>

          {canManage && workspace && <McpActivityList workspaceId={workspace.id} />}
        </div>
      </div>
    </SettingsPage>
  );
}

/** A command is on when the permission level allows it and neither its tool nor itself is switched off. */
function isOn(tool: string, command: string, access: McpPermission, permission: McpPermission, disabled: string[], commandCount: number) {
  if (RANK[access] > RANK[permission] || disabled.includes(tool)) return false;
  return commandCount === 1 || !disabled.includes(`${tool}.${command}`);
}

function AccessBadge({ access }: { access: McpPermission }) {
  const a = accessStyle[access];
  return (
    <Badge variant={access === "read" ? "skip" : access === "run" ? "run" : "flaky"} className="h-5">
      <a.I /> {t(a.label)}
    </Badge>
  );
}

function McpToolRow({
  tool,
  permission,
  disabledTools,
  editable,
  onToggle,
}: {
  tool: McpTool;
  permission: McpPermission;
  disabledTools: string[];
  editable: boolean;
  onToggle: (name: string, on: boolean) => void;
}) {
  const [open, setOpen] = React.useState(false);
  const toolOn = !disabledTools.includes(tool.name);
  const reachable = tool.commands.filter((c) => RANK[c.access] <= RANK[permission]);
  const on = tool.commands.filter((c) => isOn(tool.name, c.name, c.access, permission, disabledTools, tool.commands.length));
  const single = tool.commands.length === 1;
  const levels = [...new Set(tool.commands.map((c) => c.access))].sort((a, b) => RANK[a] - RANK[b]);
  const listId = `mcp-commands-${tool.name}`;

  return (
    <li className="px-5 py-3">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <code className="font-mono text-xs font-medium">{tool.name}</code>
            {levels.map((l) => <AccessBadge key={l} access={l} />)}
            {!single && (
              <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                aria-expanded={open}
                aria-controls={listId}
                className="inline-flex items-center gap-0.5 rounded text-xs text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <ChevronRight className={cn("size-3.5 transition-transform", open && "rotate-90")} aria-hidden />
                {t("{n} of {total} commands on", { n: on.length, total: tool.commands.length })}
                <span className="sr-only">· {t(open ? "Hide commands" : "Show commands")}</span>
              </button>
            )}
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">{t(tool.description)}</p>
        </div>
        {reachable.length === 0 ? (
          <span className="inline-flex items-center gap-1 text-xs text-faint" title={t("Raise the permission level to enable")}><Lock className="size-3.5" /> {t("Locked")}</span>
        ) : (
          <Switch checked={toolOn} disabled={!editable} onCheckedChange={(v) => onToggle(tool.name, v)} aria-label={t("Enable {0}", { 0: tool.name })} />
        )}
      </div>
      {!single && open && (
        <ul id={listId} className="mt-2 space-y-1.5 border-l border-border pl-3">
          {tool.commands.map((c) => {
            const name = `${tool.name}.${c.name}`;
            const locked = RANK[c.access] > RANK[permission];
            return (
              <li key={c.name} className={cn("flex items-center gap-3", !toolOn && "opacity-60")}>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <code className="font-mono text-xs">{c.name}</code>
                    <AccessBadge access={c.access} />
                  </div>
                  <p className="text-xs text-muted-foreground">{t(c.description)}</p>
                </div>
                {locked ? (
                  <span className="text-faint" title={t("Raise the permission level to enable")}><Lock className="size-3.5" aria-label={t("Locked")} /></span>
                ) : (
                  <Switch
                    checked={toolOn && !disabledTools.includes(name)}
                    disabled={!editable || !toolOn}
                    onCheckedChange={(v) => onToggle(name, v)}
                    aria-label={t("Enable {0}", { 0: name })}
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </li>
  );
}

function McpActivityList({ workspaceId }: { workspaceId: string }) {
  const [rows, setRows] = React.useState<McpActivity[] | null>(null);
  const [total, setTotal] = React.useState(0);
  const [page, setPage] = React.useState(1);

  React.useEffect(() => {
    let stale = false;
    mcpApi
      .activity(workspaceId, { page, pageSize: PAGE_SIZE })
      .then((res) => {
        if (stale) return;
        setRows(res.data);
        setTotal(res.meta.total);
      })
      .catch((e) => {
        if (!stale) toast.error(errorMessage(e));
      });
    return () => {
      stale = true;
    };
  }, [workspaceId, page]);

  return (
    <SettingsCard flush title={t("Recent MCP activity")}>
      {rows && rows.length === 0 ? (
        <p className="px-5 py-8 text-center text-sm text-muted-foreground">{t("No assistant has called Veriqa yet.")}</p>
      ) : (
        <ul className="divide-y divide-border">
          {rows?.map((a) => (
            <li key={a.id} className="flex items-start gap-3 px-5 py-3 text-sm">
              {a.metadata.ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-pass" aria-label={t("Succeeded")} /> : <XCircle className="mt-0.5 size-4 shrink-0 text-fail" aria-label={t("Failed")} />}
              <div className="min-w-0 flex-1">
                <div className="break-words">
                  <code className="font-mono text-[0.8125rem]">{a.action.replace(/^mcp\./, "")}</code>{" "}
                  <span className="text-muted-foreground">· {a.metadata.tokenName}{a.user ? ` · ${a.user.name}` : ""}</span>
                </div>
                <div className="break-words text-xs text-muted-foreground">{a.metadata.detail}</div>
                <div className="truncate text-xs text-faint">{a.metadata.client}</div>
              </div>
              <span className="shrink-0 text-xs text-faint">{timeAgo(a.createdAt)}</span>
            </li>
          ))}
        </ul>
      )}
      <PaginationBar page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} />
    </SettingsCard>
  );
}
