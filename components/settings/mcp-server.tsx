"use client";
import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { CheckCircle2, ChevronRight, Copy, Eye, KeyRound, Lock, Play, Plug, Sparkles, Wrench, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/input";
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
  read: { cls: "border-pass/30 text-pass", I: Eye, label: "Read" },
  run: { cls: "border-flaky/30 text-flaky", I: Play, label: "Run" },
  write: { cls: "border-fail/30 text-fail", I: Wrench, label: "Write" },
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
      <section className="rounded-xl border border-border bg-surface px-5 py-8 text-center text-sm">
        <p className="text-fail">{error}</p>
        <Button className="mt-3" variant="secondary" size="sm" onClick={() => void load()}>{t("Try again")}</Button>
      </section>
    );
  if (!settings) return <p className="px-1 py-8 text-sm text-muted-foreground">{t("Loading…")}</p>;

  const { enabled, permission, disabledTools, tools } = settings;
  const allCommands = tools.flatMap((tool) => tool.commands.map((c) => ({ tool, c })));
  const active = allCommands.filter(({ tool, c }) => isOn(tool.name, c.name, c.access, permission, disabledTools, tool.commands.length));
  const toggle = (name: string, on: boolean) =>
    void save({ disabledTools: on ? disabledTools.filter((x) => x !== name) : [...disabledTools, name] });

  return (
    <>
      <section className="rounded-xl border border-border bg-surface">
        <div className="flex flex-wrap items-start gap-4 border-b border-border px-5 py-4">
          <span className="flex size-10 items-center justify-center rounded-lg bg-primary/12 text-primary"><Plug className="size-5" /></span>
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-semibold">Veriqa MCP Server</h2>
            <p className="mt-0.5 max-w-2xl text-sm text-muted-foreground">
              {t("Let AI coding assistants (Claude Code, Cursor, VS Code…) use your test cases, runs and failure analyses.")}
            </p>
          </div>
          <label className="flex items-center gap-2 text-sm">
            {enabled ? t("Enabled") : t("Disabled")}
            <Switch checked={enabled} disabled={!canManage || saving} onCheckedChange={(v) => void save({ enabled: v })} aria-label={t("Enable MCP server")} />
          </label>
        </div>
        <div className={cn("grid gap-5 p-5 lg:grid-cols-2", !enabled && "opacity-60")}>
          <div className="grid content-start gap-1.5">
            <Label>{t("Server URL")}</Label>
            <div className="flex gap-2">
              <code className="flex h-9 min-w-0 flex-1 items-center truncate rounded-md border border-input bg-code px-3 font-mono text-[13px]">{MCP_ENDPOINT}</code>
              <Button variant="secondary" size="icon" onClick={() => copy(MCP_ENDPOINT)} aria-label={t("Copy server URL")}><Copy /></Button>
            </div>
            <p className="text-xs text-faint">{t("Streamable HTTP · authenticated with an API key")}</p>
          </div>
          <div className="grid content-start gap-1.5">
            <Label>{t("Permission level for connected assistants")}</Label>
            <Select value={permission} disabled={!canManage || saving} onValueChange={(v) => void save({ permission: v as McpPermission })}>
              <SelectTrigger aria-label={t("Permission level for connected assistants")}><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="read">{t("Read only")}</SelectItem>
                <SelectItem value="run">{t("Read + run tests (recommended)")}</SelectItem>
                <SelectItem value="write">{t("Full (read, run, create and edit)")}</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-faint">{t("A key never gets more than its own scopes and its creator's role allow. Tool runs and blocked calls are logged.")}</p>
          </div>
        </div>
      </section>

      <div className="grid gap-5 xl:grid-cols-[1.1fr_1fr]">
        <section className="rounded-xl border border-border bg-surface">
          <header className="border-b border-border px-5 py-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">{t("Exposed tools")}</h3>
              <span className="text-xs text-muted-foreground">{t("{n} of {total} commands on", { n: active.length, total: allCommands.length })}</span>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">{t("Each tool covers one kind of data; switch off a whole tool or single commands.")}</p>
          </header>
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
        </section>

        <div className="space-y-5">
          <section className="rounded-xl border border-border bg-surface">
            <h3 className="border-b border-border px-5 py-3 text-sm font-semibold">{t("Connect your assistant")}</h3>
            <Tabs defaultValue="claude" className="p-4">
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
              <p className="mt-3 flex items-start gap-1.5 text-xs text-muted-foreground">
                <KeyRound className="mt-0.5 size-3.5 shrink-0" />
                <span>
                  {t("Replace YOUR_KEY with an API key that has an mcp:* scope. Do not commit the key.")}{" "}
                  <Link href="/settings?tab=api" className="font-medium text-primary hover:underline">{t("Create key")}</Link>
                </span>
              </p>
              <p className="mt-1.5 text-xs text-muted-foreground">{t("Or leave the header out: clients that support OAuth open a sign-in page and you approve them there (admins only).")}</p>
            </Tabs>
            <div className="ai-dashed mx-4 mb-4 rounded-md p-3 text-xs">
              <div className="mb-1 flex items-center gap-1.5 font-medium text-ai"><Sparkles className="size-3.5" /> {t("Try asking your assistant")}</div>
              <ul className="space-y-0.5 text-muted-foreground">
                <li>{t("“Which Veriqa test cases cover the top-up flow?”")}</li>
                <li>{t("“Why did the latest run fail?”")}</li>
                <li>{t("“Create a manual run of the smoke suite on staging and mark PAY-12 passed.”")}</li>
                <li>{t("“How many open bugs do we have per severity?”")}</li>
              </ul>
            </div>
          </section>

          {canManage && workspace && <McpActivityList workspaceId={workspace.id} />}
        </div>
      </div>
    </>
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
    <span className={cn("inline-flex h-5 items-center gap-1 rounded-md border px-1.5 text-2xs", a.cls)}>
      <a.I className="size-3" /> {t(a.label)}
    </span>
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
            <code className="font-mono text-[13px] font-medium">{tool.name}</code>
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
    <section className="rounded-xl border border-border bg-surface">
      <h3 className="border-b border-border px-5 py-3 text-sm font-semibold">{t("Recent MCP activity")}</h3>
      {rows && rows.length === 0 ? (
        <p className="px-5 py-8 text-center text-sm text-muted-foreground">{t("No assistant has called Veriqa yet.")}</p>
      ) : (
        <ul className="divide-y divide-border">
          {rows?.map((a) => (
            <li key={a.id} className="flex items-start gap-3 px-5 py-3 text-sm">
              {a.metadata.ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-pass" aria-label={t("Succeeded")} /> : <XCircle className="mt-0.5 size-4 shrink-0 text-fail" aria-label={t("Failed")} />}
              <div className="min-w-0 flex-1">
                <div className="break-words">
                  <code className="font-mono text-[13px]">{a.action.replace(/^mcp\./, "")}</code>{" "}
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
    </section>
  );
}
