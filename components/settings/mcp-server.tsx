"use client";
import * as React from "react";
import { toast } from "sonner";
import { CheckCircle2, Copy, Eye, Loader2, Lock, Play, Plug, ShieldCheck, Sparkles, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/input";
import { Switch } from "@/components/ui/controls";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CodeView } from "@/components/shared/code-view";
import { cn } from "@/lib/utils";

const ENDPOINT = "https://mcp.veriqa.ai/aurora-labs";

type Tool = { name: string; desc: string; access: "read" | "run" | "write" };
const TOOLS: Tool[] = [
  { name: "list_projects", desc: "List projects, environments and health", access: "read" },
  { name: "search_test_cases", desc: "Find tests by text, tag, suite or requirement", access: "read" },
  { name: "get_test_case", desc: "Steps, expected results and linked script", access: "read" },
  { name: "get_execution", desc: "Results, logs and artifacts of a run", access: "read" },
  { name: "analyze_failure", desc: "AI root-cause analysis with evidence", access: "read" },
  { name: "get_impacted_tests", desc: "Tests affected by a diff or branch", access: "read" },
  { name: "run_tests", desc: "Queue a run (asks the user to confirm)", access: "run" },
  { name: "create_test_case", desc: "Draft a test case in a suite", access: "write" },
];

const accessStyle = {
  read: { cls: "border-pass/30 text-pass", I: Eye, label: "Read" },
  run: { cls: "border-flaky/30 text-flaky", I: Play, label: "Run" },
  write: { cls: "border-fail/30 text-fail", I: Wrench, label: "Write" },
} as const;

const SNIPPETS: Record<string, { lang: string; code: string; hint: string }> = {
  claude: { lang: "bash", hint: "Run in your project folder", code: `claude mcp add --transport http veriqa ${ENDPOINT}` },
  cursor: {
    lang: "json",
    hint: "Add to .cursor/mcp.json",
    code: `{
  "mcpServers": {
    "veriqa": {
      "url": "${ENDPOINT}"
    }
  }
}`,
  },
  vscode: {
    lang: "json",
    hint: "Add to .vscode/mcp.json",
    code: `{
  "servers": {
    "veriqa": {
      "type": "http",
      "url": "${ENDPOINT}"
    }
  }
}`,
  },
  token: {
    lang: "json",
    hint: "Clients without OAuth: send a workspace API token",
    code: `{
  "mcpServers": {
    "veriqa": {
      "url": "${ENDPOINT}",
      "headers": { "Authorization": "Bearer \${VERIQA_TOKEN}" }
    }
  }
}`,
  },
};

const ACTIVITY = [
  { client: "Claude Code · Bao Tran", tool: "get_impacted_tests", detail: "branch fix/otp-step-up → 38 tests", when: "4 min ago", ok: true },
  { client: "Cursor · Duc Pham", tool: "analyze_failure", detail: "RUN-2476 → FA-317", when: "1 h ago", ok: true },
  { client: "Claude Code · Linh Nguyen", tool: "run_tests", detail: "Confirmed by user · RUN-2481 queued", when: "2 h ago", ok: true },
  { client: "VS Code · David Miller", tool: "create_test_case", detail: "Blocked: write tools disabled", when: "Yesterday", ok: false },
];

export function McpServerSettings() {
  const [enabled, setEnabled] = React.useState(true);
  const [level, setLevel] = React.useState<"read" | "run" | "write">("run");
  const [off, setOff] = React.useState<string[]>([]);
  const [testing, setTesting] = React.useState(false);
  const [tested, setTested] = React.useState(false);
  const rank = { read: 0, run: 1, write: 2 } as const;
  const allowed = (t: Tool) => rank[t.access] <= rank[level] && !off.includes(t.name);

  const copy = (text: string, what: string) => {
    navigator.clipboard?.writeText(text);
    toast.success(`${what} copied`);
  };

  return (
    <>
      <section className="rounded-lg border border-border bg-surface">
        <div className="flex flex-wrap items-start gap-4 border-b border-border px-5 py-4">
          <span className="flex size-10 items-center justify-center rounded-lg bg-primary/12 text-primary"><Plug className="size-5" /></span>
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-semibold">Veriqa MCP Server</h2>
            <p className="mt-0.5 max-w-2xl text-sm text-muted-foreground">
              Let AI coding assistants (Claude Code, Cursor, VS Code…) use Veriqa directly: “which tests cover my change?”, “why did RUN-2480 fail?”, “run the impacted tests”.
            </p>
          </div>
          <label className="flex items-center gap-2 text-sm">
            {enabled ? "Enabled" : "Disabled"}
            <Switch checked={enabled} onCheckedChange={(v) => { setEnabled(v); toast(v ? "MCP server enabled" : "MCP server disabled"); }} aria-label="Enable MCP server" />
          </label>
        </div>
        <div className={cn("grid gap-5 p-5 lg:grid-cols-2", !enabled && "pointer-events-none opacity-50")}>
          <div className="grid gap-1.5">
            <Label>Server URL</Label>
            <div className="flex gap-2">
              <code className="flex h-9 min-w-0 flex-1 items-center truncate rounded-md border border-input bg-code px-3 font-mono text-[13px]">{ENDPOINT}</code>
              <Button variant="secondary" size="icon" onClick={() => copy(ENDPOINT, "Server URL")} aria-label="Copy server URL"><Copy /></Button>
            </div>
            <p className="text-xs text-faint">Streamable HTTP transport · OAuth 2.1 with workspace SSO</p>
          </div>
          <div className="grid gap-1.5">
            <Label>Permission level for connected assistants</Label>
            <Select value={level} onValueChange={(v) => setLevel(v as typeof level)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="read">Read only</SelectItem>
                <SelectItem value="run">Read + run tests (recommended)</SelectItem>
                <SelectItem value="write">Full (read, run, create & edit)</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-faint">Each user still only sees projects they can access. Every call is logged.</p>
          </div>
          <div className="flex flex-wrap items-center gap-3 lg:col-span-2">
            <Button
              variant="secondary"
              disabled={testing}
              onClick={() => { setTesting(true); setTested(false); setTimeout(() => { setTesting(false); setTested(true); toast.success("MCP handshake OK", { description: `${TOOLS.filter(allowed).length} tools exposed · 142 ms` }); }, 1200); }}
            >
              {testing ? <Loader2 className="animate-spin" /> : <ShieldCheck />} {testing ? "Testing…" : "Test connection"}
            </Button>
            {tested && <span className="inline-flex items-center gap-1.5 text-sm text-pass"><CheckCircle2 className="size-4" /> initialize → tools/list succeeded</span>}
          </div>
        </div>
      </section>

      <div className={cn("grid gap-5 xl:grid-cols-[1.1fr_1fr]", !enabled && "pointer-events-none opacity-50")}>
        <section className="rounded-lg border border-border bg-surface">
          <header className="flex items-center justify-between border-b border-border px-5 py-3">
            <h3 className="text-sm font-semibold">Exposed tools</h3>
            <span className="text-xs text-muted-foreground">{TOOLS.filter(allowed).length} of {TOOLS.length} active</span>
          </header>
          <ul className="divide-y divide-border">
            {TOOLS.map((t) => {
              const a = accessStyle[t.access];
              const locked = rank[t.access] > rank[level];
              return (
                <li key={t.name} className="flex items-center gap-3 px-5 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <code className="font-mono text-[13px] font-medium">{t.name}</code>
                      <span className={cn("inline-flex h-5 items-center gap-1 rounded-md border px-1.5 text-2xs", a.cls)}><a.I className="size-3" /> {a.label}</span>
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">{t.desc}</p>
                  </div>
                  {locked ? (
                    <span className="inline-flex items-center gap-1 text-xs text-faint" title="Raise the permission level to enable"><Lock className="size-3.5" /> Locked</span>
                  ) : (
                    <Switch checked={!off.includes(t.name)} onCheckedChange={(v) => setOff((xs) => (v ? xs.filter((x) => x !== t.name) : [...xs, t.name]))} aria-label={`Enable ${t.name}`} />
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        <div className="space-y-5">
          <section className="rounded-lg border border-border bg-surface">
            <h3 className="border-b border-border px-5 py-3 text-sm font-semibold">Connect your assistant</h3>
            <Tabs defaultValue="claude" className="p-4">
              <TabsList variant="segmented">
                <TabsTrigger value="claude">Claude Code</TabsTrigger>
                <TabsTrigger value="cursor">Cursor</TabsTrigger>
                <TabsTrigger value="vscode">VS Code</TabsTrigger>
                <TabsTrigger value="token">API token</TabsTrigger>
              </TabsList>
              {Object.entries(SNIPPETS).map(([k, s]) => (
                <TabsContent key={k} value={k} className="mt-3">
                  <div className="mb-1.5 flex items-center justify-between text-xs text-muted-foreground">
                    <span>{s.hint}</span>
                    <Button size="xs" variant="ghost" onClick={() => copy(s.code, "Config")}><Copy /> Copy</Button>
                  </div>
                  <div className="overflow-hidden rounded-md border border-border">
                    <CodeView code={s.code} compact className="py-2" />
                  </div>
                </TabsContent>
              ))}
            </Tabs>
            <div className="ai-dashed mx-4 mb-4 rounded-md p-3 text-xs">
              <div className="mb-1 flex items-center gap-1.5 font-medium text-ai"><Sparkles className="size-3.5" /> Try asking your assistant</div>
              <ul className="space-y-0.5 text-muted-foreground">
                <li>“Which Veriqa tests cover the files I changed?”</li>
                <li>“Why did the nightly payments regression fail?”</li>
                <li>“Run the impacted tests on staging.”</li>
              </ul>
            </div>
          </section>

          <section className="rounded-lg border border-border bg-surface">
            <h3 className="border-b border-border px-5 py-3 text-sm font-semibold">Recent MCP activity</h3>
            <ul className="divide-y divide-border">
              {ACTIVITY.map((a, i) => (
                <li key={i} className="flex items-start gap-3 px-5 py-3 text-sm">
                  {a.ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-pass" /> : <Lock className="mt-0.5 size-4 shrink-0 text-fail" />}
                  <div className="min-w-0 flex-1">
                    <div><code className="font-mono text-[13px]">{a.tool}</code> <span className="text-muted-foreground">· {a.client}</span></div>
                    <div className="text-xs text-muted-foreground">{a.detail}</div>
                  </div>
                  <span className="shrink-0 text-xs text-faint">{a.when}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}
