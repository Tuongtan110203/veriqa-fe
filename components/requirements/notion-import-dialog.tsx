"use client";
import * as React from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronRight,
  Database,
  FileText,
  Loader2,
  Lock,
  Plug,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Unplug,
} from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Checkbox, Progress, Switch } from "@/components/ui/controls";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SearchInput } from "@/components/shared/primitives";
import { projects } from "@/lib/mock-data";
import { cn } from "@/lib/utils";

export type NotionPage = {
  id: string;
  title: string;
  path: string;
  kind: "page" | "row";
  edited: string;
  editor: string;
  criteria: number;
  status?: string;
  excerpt: string;
  imported?: boolean;
};

type Node = { id: string; title: string; kind: "teamspace" | "page" | "database"; children?: Node[]; pageId?: string };

const pages: NotionPage[] = [
  { id: "n1", title: "VietQR refund flow", path: "Product Specs / Payments", kind: "page", edited: "Today, 10:12", editor: "Sarah Chen", criteria: 6, excerpt: "Merchants can refund a VietQR payment within 7 days. Partial refunds are allowed up to the original amount. Refund status is pushed to the customer via notification…" },
  { id: "n2", title: "Bill pay – water utilities (SAWACO)", path: "Product Specs / Payments", kind: "page", edited: "Yesterday", editor: "Linh Nguyen", criteria: 4, excerpt: "Customers look up water bills by customer code, see outstanding amount and due date, and pay in one tap. Overdue bills show late fee breakdown…" },
  { id: "n3", title: "P2P transfer limits & daily caps", path: "Product Specs / Payments", kind: "page", edited: "25 min ago", editor: "Sarah Chen", criteria: 3, excerpt: "Per-transaction and daily limits by KYC tier…", imported: true },
  { id: "n4", title: "Biometric login on Android 15", path: "Product Specs / Auth", kind: "page", edited: "Nov 21", editor: "David Miller", criteria: 5, excerpt: "Support class 3 biometrics with fallback to PIN after 3 failed attempts. Respect the new Credential Manager APIs…" },
  { id: "n5", title: "PRD-118 · Split bill with friends", path: "Requirements DB", kind: "row", status: "Ready for QA", edited: "Nov 24", editor: "Bao Tran", criteria: 7, excerpt: "Create a split request from any transaction, invite up to 10 contacts, track who has paid, send reminders…" },
  { id: "n6", title: "PRD-121 · Savings goals", path: "Requirements DB", kind: "row", status: "In design", edited: "Nov 23", editor: "Ha Le", criteria: 4, excerpt: "Users create savings goals with a target amount and date; auto-save rules move money weekly…" },
  { id: "n7", title: "PRD-124 · Merchant QR stickers", path: "Requirements DB", kind: "row", status: "Ready for QA", edited: "Nov 20", editor: "Sarah Chen", criteria: 3, excerpt: "Merchants order printed QR stickers; each sticker maps to a store and terminal ID…" },
];

const tree: Node[] = [
  {
    id: "t1",
    title: "Aurora Product",
    kind: "teamspace",
    children: [
      {
        id: "f1",
        title: "Product Specs",
        kind: "page",
        children: [
          { id: "f2", title: "Payments", kind: "page", children: [{ id: "x1", title: "", kind: "page", pageId: "n1" }, { id: "x2", title: "", kind: "page", pageId: "n2" }, { id: "x3", title: "", kind: "page", pageId: "n3" }] },
          { id: "f3", title: "Auth", kind: "page", children: [{ id: "x4", title: "", kind: "page", pageId: "n4" }] },
        ],
      },
      { id: "d1", title: "Requirements DB", kind: "database", children: [{ id: "x5", title: "", kind: "page", pageId: "n5" }, { id: "x6", title: "", kind: "page", pageId: "n6" }, { id: "x7", title: "", kind: "page", pageId: "n7" }] },
    ],
  },
];

export function NotionMark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex size-4 items-center justify-center rounded-[3px] bg-foreground font-serif text-[10px] font-bold leading-none text-background", className)}>N</span>
  );
}

export function NotionImportDialog({
  open,
  onOpenChange,
  connected,
  onConnectedChange,
  onImport,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  connected: boolean;
  onConnectedChange: (v: boolean) => void;
  onImport: (items: NotionPage[], opts: { projectId: string; analyze: boolean; sync: boolean }) => void;
}) {
  const [connecting, setConnecting] = React.useState(0);
  const [q, setQ] = React.useState("");
  const [sel, setSel] = React.useState<string[]>(["n1", "n5"]);
  const [focus, setFocus] = React.useState("n1");
  const [open2, setOpen2] = React.useState<Set<string>>(new Set(["t1", "f1", "f2", "d1"]));
  const [project, setProject] = React.useState("p1");
  const [analyze, setAnalyze] = React.useState(true);
  const [sync, setSync] = React.useState(true);
  const [statusFilter, setStatusFilter] = React.useState("ready");
  const [error, setError] = React.useState("");

  const connect = () => {
    let n = 5;
    setConnecting(n);
    const iv = setInterval(() => {
      n = Math.min(100, n + 19);
      setConnecting(n);
      if (n >= 100) {
        clearInterval(iv);
        setTimeout(() => {
          setConnecting(0);
          onConnectedChange(true);
        }, 250);
      }
    }, 260);
  };

  const page = (id?: string) => pages.find((p) => p.id === id);
  const focused = page(focus);
  const matches = (p?: NotionPage) => !!p && (p.title + p.path).toLowerCase().includes(q.toLowerCase());

  const renderNode = (n: Node, depth: number): React.ReactNode => {
    if (n.pageId) {
      const p = page(n.pageId)!;
      if (!matches(p)) return null;
      if (p.kind === "row" && statusFilter === "ready" && p.status !== "Ready for QA") return null;
      return (
        <div
          key={n.id}
          onClick={() => setFocus(p.id)}
          className={cn("group flex h-8 cursor-pointer items-center gap-2 rounded-sm pr-2 text-sm transition", focus === p.id ? "bg-hover" : "hover:bg-hover/60")}
          style={{ paddingLeft: depth * 14 + 8 }}
        >
          <span onClick={(e) => e.stopPropagation()} className="flex">
            <Checkbox
              checked={sel.includes(p.id)}
              disabled={p.imported}
              onCheckedChange={(v) => { setError(""); setSel((s) => (v ? [...s, p.id] : s.filter((x) => x !== p.id))); }}
              aria-label={`Select ${p.title}`}
            />
          </span>
          <FileText className="size-3.5 shrink-0 text-faint" />
          <span className={cn("truncate", p.imported && "text-muted-foreground")}>{p.title}</span>
          {p.status && <span className={cn("ml-auto shrink-0 rounded-[3px] px-1 text-[10px]", p.status === "Ready for QA" ? "bg-pass/10 text-pass" : "bg-elevated text-muted-foreground")}>{p.status}</span>}
          {p.imported && <span className="ml-auto shrink-0 text-[10px] text-faint">Imported</span>}
        </div>
      );
    }
    const isOpen = open2.has(n.id) || !!q;
    const kids = n.children?.map((c) => renderNode(c, depth + 1)).filter(Boolean) ?? [];
    if (q && !kids.length) return null;
    const Icon = n.kind === "database" ? Database : n.kind === "teamspace" ? Lock : FileText;
    return (
      <div key={n.id}>
        <button
          onClick={() => setOpen2((s) => { const x = new Set(s); if (x.has(n.id)) x.delete(n.id); else x.add(n.id); return x; })}
          className="flex h-8 w-full items-center gap-1.5 rounded-sm pr-2 text-left text-sm text-muted-foreground transition hover:bg-hover/60 hover:text-foreground"
          style={{ paddingLeft: depth * 14 + 4 }}
        >
          {isOpen ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
          <Icon className="size-3.5" />
          <span className={cn(n.kind === "teamspace" && "text-2xs font-medium uppercase tracking-wide")}>{n.title}</span>
          {n.kind === "database" && <span className="ml-auto text-2xs text-faint">{n.children?.length} rows</span>}
        </button>
        {isOpen && kids}
      </div>
    );
  };

  const selected = pages.filter((p) => sel.includes(p.id) && !p.imported);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[860px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <NotionMark className="size-5 text-xs" /> Import requirements from Notion
          </DialogTitle>
          <DialogDescription>
            Connected through the Notion MCP server. Veriqa reads pages you select and keeps them in sync. It never writes to Notion.
          </DialogDescription>
        </DialogHeader>

        {!connected ? (
          <div className="grid gap-5 p-6 md:grid-cols-[1fr_260px]">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-lg border border-border-strong bg-elevated"><Plug className="size-4" /></span>
                <div>
                  <div className="text-sm font-semibold">Connect your Notion workspace</div>
                  <div className="text-xs text-muted-foreground">Authorize once; every QA member in Aurora Labs can import.</div>
                </div>
              </div>
              <div className="grid gap-1.5">
                <Label>MCP server</Label>
                <div className="flex gap-2">
                  <Input value="https://mcp.notion.com/mcp" readOnly tabIndex={-1} className="font-mono text-xs" />
                  <Select defaultValue="oauth">
                    <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="oauth">OAuth (recommended)</SelectItem>
                      <SelectItem value="token">Integration token</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              {connecting > 0 ? (
                <div className="space-y-2 rounded-md border border-border p-3">
                  <div className="flex items-center gap-2 text-xs">
                    <Loader2 className="size-3.5 animate-spin text-ai" />
                    {connecting < 40 ? "Opening Notion authorization…" : connecting < 80 ? "Exchanging token with MCP server…" : "Listing teamspaces & databases…"}
                  </div>
                  <Progress value={connecting} className="h-1" indicatorClassName="bg-ai" />
                </div>
              ) : (
                <Button onClick={connect}>
                  <NotionMark className="bg-background text-foreground" /> Connect Notion
                </Button>
              )}
              <p className="text-2xs text-faint">Prototype: the connection is simulated. No data leaves this page.</p>
            </div>
            <div className="space-y-2 rounded-md border border-border bg-elevated/30 p-4">
              <div className="flex items-center gap-1.5 text-xs font-medium"><ShieldCheck className="size-3.5 text-pass" /> Requested access</div>
              {["Read pages you share with Veriqa", "Read databases and their properties", "Watch page changes (for sync)", "No write or delete access"].map((t) => (
                <div key={t} className="flex items-start gap-2 text-xs text-muted-foreground"><Check className="mt-0.5 size-3 shrink-0 text-foreground" />{t}</div>
              ))}
            </div>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2 border-b border-border px-5 py-2.5 text-xs">
              <span className="inline-flex items-center gap-1.5 text-pass"><span className="size-1.5 rounded-full bg-pass" /> Connected</span>
              <span className="text-muted-foreground">Aurora Labs workspace · via MCP · 4 tools available</span>
              <Button size="xs" variant="ghost" className="ml-auto" onClick={() => onConnectedChange(false)}><Unplug /> Disconnect</Button>
            </div>
            <div className="grid md:grid-cols-[1fr_300px]">
              <div className="border-b border-border md:border-b-0 md:border-r">
                <div className="flex gap-2 p-3">
                  <SearchInput value={q} onChange={setQ} placeholder="Search Notion pages…" className="flex-1" />
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ready">DB status: Ready for QA</SelectItem>
                      <SelectItem value="all">DB status: Any</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="h-[300px] overflow-y-auto px-2 pb-2">
                  {tree.map((n) => renderNode(n, 0))}
                </div>
              </div>
              <div className="flex flex-col p-4">
                {focused ? (
                  <>
                    <div className="text-2xs text-faint">{focused.path}</div>
                    <div className="mt-0.5 text-sm font-semibold">{focused.title}</div>
                    <div className="mt-1 text-2xs text-muted-foreground">Edited {focused.edited} by {focused.editor}</div>
                    <p className="mt-3 line-clamp-5 rounded-md border border-border bg-background p-3 font-serif text-xs leading-5 text-muted-foreground">{focused.excerpt}</p>
                    <div className="ai-dashed mt-3 rounded-md p-2.5 text-xs">
                      <div className="flex items-center gap-1.5 font-medium text-ai"><Sparkles className="size-3" /> AI pre-scan</div>
                      <div className="mt-1 text-muted-foreground">~{focused.criteria} acceptance criteria detected · 1 table · 2 linked Figma frames</div>
                    </div>
                    {focused.imported && <div className="mt-3 text-xs text-muted-foreground">Already imported as REQ-244 and kept in sync.</div>}
                  </>
                ) : (
                  <div className="m-auto text-xs text-muted-foreground">Select a page to preview</div>
                )}
              </div>
            </div>
            <div className="grid gap-3 border-t border-border px-5 py-4 sm:grid-cols-3">
              <div className="grid gap-1.5">
                <Label>Import into project</Label>
                <Select value={project} onValueChange={setProject}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <label className="flex cursor-pointer items-center justify-between gap-3 self-end rounded-md border border-border px-3 py-1.5">
                <span><span className="block text-xs font-medium">Analyze with AI</span><span className="block text-2xs text-faint">Right after import</span></span>
                <Switch checked={analyze} onCheckedChange={setAnalyze} />
              </label>
              <label className="flex cursor-pointer items-center justify-between gap-3 self-end rounded-md border border-border px-3 py-1.5">
                <span><span className="flex items-center gap-1 text-xs font-medium"><RefreshCw className="size-3" /> Keep in sync</span><span className="block text-2xs text-faint">Flag tests when page changes</span></span>
                <Switch checked={sync} onCheckedChange={setSync} />
              </label>
            </div>
          </>
        )}

        <DialogFooter>
          {connected && (
            <span className="mr-auto text-xs text-muted-foreground">
              {error ? <span className="text-fail">{error}</span> : `${selected.length} page${selected.length === 1 ? "" : "s"} selected`}
            </span>
          )}
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          {connected && (
            <Button
              onClick={() => {
                if (!selected.length) { setError("Select at least one page to import."); return; }
                onImport(selected, { projectId: project, analyze, sync });
                onOpenChange(false);
                setSel([]);
              }}
            >
              Import {selected.length || ""} <ArrowRight />
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
