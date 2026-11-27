"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Bot,
  Check,
  ChevronDown,
  ChevronRight,
  Code2,
  Copy,
  Eye,
  FolderClosed,
  FolderOpen,
  Hand,
  Layers,
  MoreHorizontal,
  Pencil,
  Play,
  Plus,
  Save,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Kbd, Textarea } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip } from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, EmptyState, SearchInput } from "@/components/shared/primitives";
import { CodeView } from "@/components/shared/code-view";
import { CaseStatusBadge, PriorityIndicator, ResultIcon, TypeTag } from "@/components/shared/status";
import { executions, projectById, projects, requirements, scripts } from "@/lib/mock-data";
import type { Priority, TestCase, TestResult } from "@/lib/types";
import { cn } from "@/lib/utils";

/* ───────── text formats ───────── */

export function toMarkdown(t: TestCase) {
  const lines = [`### Preconditions`, `- ${t.preconditions}`, ``, `### Steps`];
  t.steps.forEach((s, i) => {
    lines.push(`${i + 1}. ${s.action}${s.data ? ` — data: \`${s.data}\`` : ""}`);
    lines.push(`   - *Expected:* ${s.expected}`);
  });
  return lines.join("\n");
}

export function toGherkin(t: TestCase) {
  const out = [`Feature: ${t.module}`, ``, `  ${t.tags.map((x) => "@" + x).join(" ")}`, `  Scenario: ${t.title}`, `    Given ${t.preconditions.replace(/\.$/, "")}`];
  t.steps.forEach((s, i) => out.push(`    ${i === 0 ? "When" : "And"} ${s.action.replace(/^\w/, (c) => c.toLowerCase())}${s.data ? ` "${s.data}"` : ""}`));
  t.steps.forEach((s, i) => out.push(`    ${i === 0 ? "Then" : "And"} ${s.expected.replace(/^\w/, (c) => c.toLowerCase())}`));
  return out.join("\n");
}

function inline(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/`(.+?)`/g, '<code class="rounded-[3px] bg-elevated px-1 font-mono text-[11.5px]">$1</code>')
    .replace(/\*(.+?)\*/g, '<em class="text-muted-foreground">$1</em>');
}

function Markdown({ text }: { text: string }) {
  return (
    <div className="space-y-1 text-sm leading-6">
      {text.split("\n").map((l, i) => {
        if (/^###\s/.test(l)) return <h4 key={i} className="pt-2 text-2xs font-semibold uppercase tracking-wide text-faint first:pt-0">{l.replace(/^###\s/, "")}</h4>;
        if (/^##\s/.test(l)) return <h3 key={i} className="pt-2 text-sm font-semibold">{l.replace(/^##\s/, "")}</h3>;
        const num = l.match(/^(\d+)\.\s(.*)/);
        if (num)
          return (
            <div key={i} className="flex gap-2">
              <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-elevated font-mono text-[10px] text-muted-foreground">{num[1]}</span>
              <span dangerouslySetInnerHTML={{ __html: inline(num[2]) }} />
            </div>
          );
        const sub = l.match(/^\s{2,}-\s(.*)/);
        if (sub) return <div key={i} className="ml-7 flex gap-1.5 text-[13px]"><span className="text-pass">→</span><span dangerouslySetInnerHTML={{ __html: inline(sub[1]) }} /></div>;
        const b = l.match(/^-\s(.*)/);
        if (b) return <div key={i} className="flex gap-2"><span className="text-faint">•</span><span dangerouslySetInnerHTML={{ __html: inline(b[1]) }} /></div>;
        if (!l.trim()) return <div key={i} className="h-1" />;
        return <p key={i} dangerouslySetInnerHTML={{ __html: inline(l) }} />;
      })}
    </div>
  );
}

function Gherkin({ text }: { text: string }) {
  return (
    <pre className="overflow-x-auto rounded-md border border-border bg-code p-3 font-mono text-[12.5px] leading-[21px]">
      {text.split("\n").map((l, i) => {
        const m = l.match(/^(\s*)(Feature:|Scenario:|Given|When|Then|And|But)(.*)$/);
        if (l.trim().startsWith("@")) return <div key={i} style={{ color: "var(--tok-type)" }}>{l}</div>;
        if (!m) return <div key={i}>{l || " "}</div>;
        const quoted = m[3].split(/(".*?")/g);
        return (
          <div key={i}>
            {m[1]}
            <span style={{ color: "var(--tok-kw)" }} className="font-semibold">{m[2]}</span>
            {quoted.map((q, j) => (q.startsWith('"') ? <span key={j} style={{ color: "var(--tok-str)" }}>{q}</span> : <span key={j}>{q}</span>))}
          </div>
        );
      })}
    </pre>
  );
}

/* ───────── workspace ───────── */

type Sel = { kind: "all" } | { kind: "project"; id: string } | { kind: "suite"; project: string; suite: string };

export function SuitesWorkspace({ rows, setRows }: { rows: TestCase[]; setRows: React.Dispatch<React.SetStateAction<TestCase[]>> }) {
  const router = useRouter();
  const [sel, setSel] = React.useState<Sel>({ kind: "suite", project: "p1", suite: "Payments" });
  const [expanded, setExpanded] = React.useState<Set<string>>(new Set(["p1", "p2"]));
  const [extraSuites, setExtraSuites] = React.useState<{ project: string; suite: string }[]>([]);
  const [addingSuite, setAddingSuite] = React.useState<string | null>(null);
  const [suiteName, setSuiteName] = React.useState("");
  const [q, setQ] = React.useState("");
  const [tag, setTag] = React.useState<string | null>(null);
  const [activeId, setActiveId] = React.useState<string | null>("TC-1043");
  const [format, setFormat] = React.useState<"classic" | "bdd">("classic");
  const [newTitle, setNewTitle] = React.useState("");
  const [desc, setDesc] = React.useState<Record<string, string>>({});
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState("");
  const [draftTitle, setDraftTitle] = React.useState("");
  const [preview, setPreview] = React.useState(false);

  const suitesOf = (pid: string) =>
    Array.from(new Set([...rows.filter((r) => r.projectId === pid).map((r) => r.module), ...extraSuites.filter((s) => s.project === pid).map((s) => s.suite)])).sort();

  const allTags = Array.from(new Set(rows.flatMap((r) => r.tags))).slice(0, 8);

  const inSel = (r: TestCase) =>
    sel.kind === "all" || (sel.kind === "project" ? r.projectId === sel.id : r.projectId === sel.project && r.module === sel.suite);
  const visible = rows.filter((r) => inSel(r) && (r.id + r.title).toLowerCase().includes(q.toLowerCase()) && (!tag || r.tags.includes(tag)));
  const groups = Array.from(new Set(visible.map((r) => `${r.projectId}::${r.module}`)));
  if (sel.kind === "suite" && !groups.includes(`${sel.project}::${sel.suite}`)) groups.push(`${sel.project}::${sel.suite}`);

  const active = rows.find((r) => r.id === activeId) ?? null;
  const md = active ? desc[active.id] ?? toMarkdown(active) : "";

  const pick = (id: string) => {
    if (editing) {
      toast("Save or cancel your edits first");
      return;
    }
    setActiveId(id);
  };

  const addTest = () => {
    if (sel.kind !== "suite") return;
    const title = newTitle.trim();
    if (title.length < 5) {
      toast.error("Test title must be at least 5 characters");
      return;
    }
    const id = `TC-${7100 + rows.length}`;
    const t: TestCase = {
      id, title, projectId: sel.project, module: sel.suite, priority: "Medium", type: "Functional", status: "Draft", lastResult: "Not run",
      automated: false, owner: "Linh Nguyen", updated: "Just now", preconditions: "—", steps: [{ action: "Describe the first step", expected: "Describe the expected result" }], tags: [],
    };
    setRows((rs) => [...rs, t]);
    setNewTitle("");
    setActiveId(id);
    setDraft(format === "bdd" ? toGherkin(t) : toMarkdown(t));
    setDraftTitle(t.title);
    setEditing(true);
    setPreview(false);
  };

  const save = () => {
    if (!active) return;
    if (draftTitle.trim().length < 5) {
      toast.error("Title must be at least 5 characters");
      return;
    }
    setDesc((d) => ({ ...d, [active.id]: draft }));
    setRows((rs) => rs.map((r) => (r.id === active.id ? { ...r, title: draftTitle.trim(), updated: "Just now" } : r)));
    setEditing(false);
    toast.success(`${active.id} saved`);
  };

  const update = (patch: Partial<TestCase>) => active && setRows((rs) => rs.map((r) => (r.id === active.id ? { ...r, ...patch } : r)));

  const script = active ? scripts.find((s) => s.linkedCases.includes(active.id)) : undefined;
  const req = active?.requirementId ? requirements.find((r) => r.id === active.requirementId) : undefined;

  const nodeCls = (on: boolean) => cn("flex h-7 w-full items-center gap-1.5 rounded-sm pr-2 text-left text-[13px] transition", on ? "bg-hover text-foreground" : "text-muted-foreground hover:bg-hover/60 hover:text-foreground");

  return (
    <div className="grid h-[calc(100dvh-210px)] min-h-[560px] overflow-hidden rounded-lg border border-border bg-surface md:grid-cols-[240px_1fr] xl:grid-cols-[240px_minmax(320px,1fr)_minmax(420px,1.25fr)]">
      {/* ── Tree ── */}
      <aside className="hidden min-h-0 flex-col border-r border-border md:flex">
        <div className="flex items-center justify-between border-b border-border px-3 py-2">
          <span className="text-2xs font-semibold uppercase tracking-wider text-faint">Suites</span>
          <Tooltip content="Expand all">
            <Button size="icon-xs" variant="ghost" onClick={() => setExpanded(new Set(projects.map((p) => p.id)))}><Layers /></Button>
          </Tooltip>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-1.5">
          <button onClick={() => setSel({ kind: "all" })} className={nodeCls(sel.kind === "all")} style={{ paddingLeft: 8 }}>
            <Layers className="size-3.5" /> All tests <span className="ml-auto font-mono text-[10px] text-faint">{rows.length}</span>
          </button>
          {projects.map((p) => {
            const open = expanded.has(p.id);
            const count = rows.filter((r) => r.projectId === p.id).length;
            return (
              <div key={p.id} className="mt-0.5">
                <div className={cn("group", nodeCls(sel.kind === "project" && sel.id === p.id))}>
                  <button
                    onClick={() => setExpanded((s) => { const x = new Set(s); if (x.has(p.id)) x.delete(p.id); else x.add(p.id); return x; })}
                    className="flex h-7 items-center pl-1.5"
                    aria-label={open ? "Collapse" : "Expand"}
                  >
                    {open ? <ChevronDown className="size-3" /> : <ChevronRight className="size-3" />}
                  </button>
                  <button onClick={() => { setSel({ kind: "project", id: p.id }); setExpanded((s) => new Set(s).add(p.id)); }} className="flex min-w-0 flex-1 items-center gap-1.5">
                    {open ? <FolderOpen className="size-3.5 shrink-0" style={{ color: p.color }} /> : <FolderClosed className="size-3.5 shrink-0" style={{ color: p.color }} />}
                    <span className="truncate">{p.name}</span>
                  </button>
                  <Tooltip content="New suite">
                    <button onClick={() => { setAddingSuite(p.id); setSuiteName(""); setExpanded((s) => new Set(s).add(p.id)); }} className="rounded-sm p-0.5 text-faint opacity-0 transition hover:bg-hover hover:text-foreground group-hover:opacity-100" aria-label="Add suite">
                      <Plus className="size-3" />
                    </button>
                  </Tooltip>
                  <span className="font-mono text-[10px] text-faint">{count}</span>
                </div>
                {open && (
                  <div>
                    {suitesOf(p.id).map((s) => {
                      const n = rows.filter((r) => r.projectId === p.id && r.module === s);
                      const failing = n.some((r) => r.lastResult === "Failed");
                      return (
                        <button key={s} onClick={() => setSel({ kind: "suite", project: p.id, suite: s })} className={nodeCls(sel.kind === "suite" && sel.project === p.id && sel.suite === s)} style={{ paddingLeft: 30 }}>
                          <span className={cn("size-1.5 shrink-0 rounded-full", failing ? "bg-fail" : n.length ? "bg-pass/70" : "bg-border-strong")} />
                          <span className="truncate">{s}</span>
                          <span className="ml-auto font-mono text-[10px] text-faint">{n.length}</span>
                        </button>
                      );
                    })}
                    {addingSuite === p.id && (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const name = suiteName.trim();
                          if (!name) return;
                          if (suitesOf(p.id).includes(name)) { toast.error(`Suite “${name}” already exists`); return; }
                          setExtraSuites((x) => [...x, { project: p.id, suite: name }]);
                          setSel({ kind: "suite", project: p.id, suite: name });
                          setAddingSuite(null);
                          toast.success(`Suite “${name}” created`);
                        }}
                        className="py-0.5 pl-7 pr-1"
                      >
                        <input
                          autoFocus
                          value={suiteName}
                          onChange={(e) => setSuiteName(e.target.value)}
                          onBlur={() => !suiteName && setAddingSuite(null)}
                          onKeyDown={(e) => e.key === "Escape" && setAddingSuite(null)}
                          placeholder="Suite name ↵"
                          className="h-7 w-full rounded-sm border border-ring bg-surface px-2 text-xs outline-none"
                        />
                      </form>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </aside>

      {/* ── Test list ── */}
      <section className={cn("flex min-h-0 min-w-0 flex-col border-r border-border", active && "hidden xl:flex")}>
        <div className="space-y-2 border-b border-border p-2.5">
          <div className="flex gap-2">
            <SearchInput value={q} onChange={setQ} placeholder="Search tests…" className="flex-1 [&_input]:h-7 [&_input]:text-xs" />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm" variant="secondary" className="font-mono">{format === "classic" ? "Classic" : "BDD"} <ChevronDown /></Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Test description format</DropdownMenuLabel>
                <DropdownMenuRadioGroup value={format} onValueChange={(v) => { setFormat(v as "classic" | "bdd"); setEditing(false); }}>
                  <DropdownMenuRadioItem value="classic">Classic (Markdown steps)</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="bdd">BDD (Gherkin)</DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <div className="flex flex-wrap gap-1">
            {allTags.map((t) => (
              <button key={t} onClick={() => setTag(tag === t ? null : t)} className={cn("rounded-[3px] px-1.5 py-px font-mono text-[10.5px] transition", tag === t ? "bg-foreground text-background" : "bg-elevated text-muted-foreground hover:text-foreground")}>
                @{t}
              </button>
            ))}
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          {groups.length === 0 && <EmptyState icon={<Layers />} title="No tests found" description="Try another suite, tag or search term." />}
          {groups.map((g) => {
            const [pid, suite] = g.split("::");
            const items = visible.filter((r) => r.projectId === pid && r.module === suite);
            return (
              <div key={g}>
                <div className="sticky top-0 z-[1] flex items-center gap-2 border-b border-border bg-surface/95 px-3 py-1.5 backdrop-blur">
                  <FolderOpen className="size-3.5 text-faint" />
                  <span className="text-xs font-semibold">{suite}</span>
                  {sel.kind !== "suite" && <span className="truncate text-2xs text-faint">{projectById(pid).name}</span>}
                  <span className="ml-auto font-mono text-[10px] text-faint">{items.length}</span>
                </div>
                {items.map((r) => (
                  <div
                    key={r.id}
                    onClick={() => pick(r.id)}
                    className={cn("group flex cursor-pointer items-center gap-2 border-b border-border px-3 py-2 transition", activeId === r.id ? "bg-hover shadow-[inset_2px_0_0_var(--foreground)]" : "hover:bg-hover/50")}
                  >
                    <ResultIcon result={r.lastResult} />
                    <Tooltip content={r.automated ? "Automated" : "Manual"}>
                      {r.automated ? <Code2 className="size-3.5 shrink-0 text-run" /> : <Hand className="size-3.5 shrink-0 text-faint" />}
                    </Tooltip>
                    <div className="min-w-0 flex-1">
                      <div className={cn("truncate text-[13px]", r.status === "Deprecated" && "text-faint line-through")}>{r.title}</div>
                      <div className="mt-0.5 flex items-center gap-1.5 overflow-hidden">
                        <span className="font-mono text-[10px] text-faint">@{r.id}</span>
                        {r.external && (
                          <span className="shrink-0 rounded-[3px] border border-border px-1 font-mono text-[9.5px] text-muted-foreground" title={`Imported from ${r.external.source}`}>
                            ↙ {r.external.key}
                          </span>
                        )}
                        {r.tags.slice(0, 3).map((t) => <span key={t} className="font-mono text-[10px] text-muted-foreground">@{t}</span>)}
                      </div>
                    </div>
                    <PriorityIndicator priority={r.priority} showLabel={false} />
                    <Tooltip content="Run this test">
                      <button
                        onClick={(e) => { e.stopPropagation(); toast.success(`Queued ${r.id}`, { description: "Single-test run · Staging · Chromium" }); }}
                        className="rounded-sm p-1 text-faint opacity-0 transition hover:bg-hover hover:text-foreground group-hover:opacity-100"
                        aria-label="Run test"
                      >
                        <Play className="size-3" />
                      </button>
                    </Tooltip>
                  </div>
                ))}
              </div>
            );
          })}
        </div>

        <form onSubmit={(e) => { e.preventDefault(); addTest(); }} className="flex items-center gap-2 border-t border-border p-2">
          <Plus className="ml-1 size-3.5 text-faint" />
          <input
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            disabled={sel.kind !== "suite"}
            placeholder={sel.kind === "suite" ? `New test in ${sel.suite}… press Enter` : "Select a suite to add tests"}
            className="h-7 flex-1 bg-transparent text-[13px] outline-none placeholder:text-faint disabled:cursor-not-allowed"
          />
          {newTitle && <Kbd>↵</Kbd>}
        </form>
      </section>

      {/* ── Detail ── */}
      <section className={cn("min-h-0 min-w-0 flex-col", active ? "flex" : "hidden xl:flex")}>
        {!active ? (
          <EmptyState icon={<Eye />} title="Select a test" description="Pick a test from the list to read or edit its steps." className="m-auto" />
        ) : (
          <>
            <div className="border-b border-border px-5 pb-3 pt-4">
              <div className="mb-1.5 flex items-center gap-2 text-xs text-muted-foreground">
                <button className="xl:hidden" onClick={() => setActiveId(null)} aria-label="Back to list"><ChevronRight className="size-3.5 rotate-180" /></button>
                <span className="font-mono">@{active.id}</span>
                <span className="text-faint">·</span>
                <span className="truncate">{projectById(active.projectId).name} / {active.module}</span>
                {active.external && (
                  <span className="shrink-0 rounded-[3px] bg-elevated px-1.5 py-px text-[10.5px]">
                    Imported from {active.external.source} · <span className="font-mono">{active.external.key}</span>
                  </span>
                )}
                <div className="ml-auto flex items-center gap-1">
                  {editing ? (
                    <>
                      <Button size="xs" variant="ghost" onClick={() => setEditing(false)}><X /> Cancel</Button>
                      <Button size="xs" onClick={save}><Save /> Save</Button>
                    </>
                  ) : (
                    <>
                      <Button size="xs" variant="ghost" onClick={() => { setDraft(format === "bdd" ? toGherkin(active) : md); setDraftTitle(active.title); setEditing(true); setPreview(false); }}><Pencil /> Edit</Button>
                      <Button size="xs" variant="secondary" onClick={() => toast.success(`Queued ${active.id}`, { description: "Single-test run · Staging" })}><Play /> Run</Button>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild><Button size="icon-xs" variant="ghost" aria-label="More"><MoreHorizontal /></Button></DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => { navigator.clipboard?.writeText(format === "bdd" ? toGherkin(active) : md); toast.success("Copied as " + (format === "bdd" ? "Gherkin" : "Markdown")); }}><Copy /> Copy as {format === "bdd" ? "Gherkin" : "Markdown"}</DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => {
                            const id = `TC-${7100 + rows.length}`;
                            setRows((rs) => [...rs, { ...active, id, title: active.title + " (copy)", status: "Draft", lastResult: "Not run" }]);
                            setActiveId(id);
                            toast.success(`Duplicated as ${id}`);
                          }}><Copy /> Duplicate</DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem variant="destructive" onSelect={() => {
                            const removed = active;
                            setRows((rs) => rs.filter((r) => r.id !== removed.id));
                            setActiveId(null);
                            toast(`Deleted ${removed.id}`, { action: { label: "Undo", onClick: () => setRows((rs) => [...rs, removed]) } });
                          }}><Trash2 /> Delete</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </>
                  )}
                </div>
              </div>
              {editing ? (
                <input value={draftTitle} onChange={(e) => setDraftTitle(e.target.value)} className="w-full rounded-md border border-ring bg-surface px-2 py-1 text-[17px] font-semibold outline-none" />
              ) : (
                <h2 className="text-[17px] font-semibold leading-6">{active.title}</h2>
              )}
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <CaseStatusBadge status={active.status} />
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className="rounded-sm px-1 transition hover:bg-hover"><PriorityIndicator priority={active.priority} /></button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    {(["Critical", "High", "Medium", "Low"] as Priority[]).map((p) => (
                      <DropdownMenuItem key={p} onSelect={() => { update({ priority: p }); toast.success(`Priority: ${p}`); }}><PriorityIndicator priority={p} /></DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
                <TypeTag type={active.type} />
                <span className={cn("inline-flex h-5 items-center gap-1 rounded-sm border px-1.5 text-2xs", active.automated ? "border-run/30 text-run" : "border-border text-muted-foreground")}>
                  {active.automated ? <Code2 className="size-3" /> : <Hand className="size-3" />} {active.automated ? "Automated" : "Manual"}
                </span>
                <span className="ml-auto flex items-center gap-1.5 text-xs text-muted-foreground"><Avatar name={active.owner} size={18} /> {active.owner}</span>
              </div>
            </div>

            <Tabs defaultValue="desc" key={active.id} className="flex min-h-0 flex-1 flex-col">
              <div className="px-5">
                <TabsList>
                  <TabsTrigger value="desc">Description</TabsTrigger>
                  <TabsTrigger value="code">Code {active.automated && <span className="size-1.5 rounded-full bg-run" />}</TabsTrigger>
                  <TabsTrigger value="runs">Runs</TabsTrigger>
                </TabsList>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto">
                <TabsContent value="desc" className="p-5">
                  {editing ? (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-2xs text-faint">{format === "bdd" ? "Gherkin · Feature / Scenario / Given / When / Then / And, @tags" : "Markdown · supports ###, 1., -, **bold**, `code`"}</span>
                        <div className="flex gap-0.5 rounded-md border border-border bg-elevated p-0.5 text-xs">
                          {[["Write", false], ["Preview", true]].map(([l, v]) => (
                            <button key={String(l)} onClick={() => setPreview(v as boolean)} className={cn("rounded-[4px] px-2 py-0.5", preview === v ? "bg-surface text-foreground" : "text-muted-foreground")}>{l as string}</button>
                          ))}
                        </div>
                      </div>
                      {preview ? (
                        format === "bdd" ? <Gherkin text={draft} /> : <div className="rounded-md border border-border p-3"><Markdown text={draft} /></div>
                      ) : (
                        <Textarea value={draft} onChange={(e) => setDraft(e.target.value)} spellCheck={false} className="min-h-[320px] font-mono text-[12.5px] leading-5" autoFocus />
                      )}
                      <div className="flex items-center gap-2">
                        <Button size="xs" variant="secondary" className="text-ai" onClick={() => {
                          setDraft((d) => d + (format === "bdd" ? `\n    And an audit log entry is written` : `\n${active.steps.length + 1}. Verify an audit log entry is written\n   - *Expected:* Entry contains user ID, amount and timestamp`));
                          toast("AI suggested 1 extra step", { description: "Review before saving." });
                        }}>
                          <Sparkles /> Suggest missing steps
                        </Button>
                      </div>
                    </div>
                  ) : format === "bdd" ? (
                    <Gherkin text={desc[active.id] && desc[active.id].startsWith("Feature") ? desc[active.id] : toGherkin(active)} />
                  ) : (
                    <Markdown text={md} />
                  )}
                  {!editing && req && (
                    <button onClick={() => router.push("/requirements")} className="mt-5 flex w-full items-center gap-2 rounded-md border border-border p-2.5 text-left text-xs transition hover:bg-hover/50">
                      <span className="font-mono text-muted-foreground">{req.id}</span>
                      <span className="truncate">{req.title}</span>
                      <ChevronRight className="ml-auto size-3.5 text-faint" />
                    </button>
                  )}
                </TabsContent>

                <TabsContent value="code" className="p-5">
                  {script ? (
                    <div className="overflow-hidden rounded-md border border-border">
                      <div className="flex items-center justify-between border-b border-border bg-elevated/40 px-3 py-1.5">
                        <span className="font-mono text-xs text-muted-foreground">{script.path}</span>
                        <Button size="xs" variant="ghost" onClick={() => router.push(`/automation?file=${script.id}`)}>Open in editor</Button>
                      </div>
                      <CodeView code={script.code} className="max-h-[420px] py-2" compact />
                    </div>
                  ) : (
                    <EmptyState
                      icon={<Bot />}
                      title={active.automated ? "Script not linked yet" : "This is a manual test"}
                      description="Generate a Playwright test from these steps. You can review it before it joins the suite."
                      action={<Button variant="ai" size="sm" onClick={() => router.push("/automation")}><Sparkles /> Generate Playwright code</Button>}
                    />
                  )}
                </TabsContent>

                <TabsContent value="runs" className="space-y-1 p-5">
                  {executions.slice(0, 6).map((e, i) => {
                    const r: TestResult = i === 0 ? active.lastResult : (["Passed", "Passed", "Flaky", "Passed", "Failed"] as TestResult[])[i - 1];
                    return (
                      <button key={e.id} onClick={() => router.push(`/executions/${e.id}`)} className="flex w-full items-center gap-3 rounded-md px-2 py-2 text-left text-sm transition hover:bg-hover/50">
                        <ResultIcon result={r} />
                        <span className="font-mono text-xs text-muted-foreground">{e.id}</span>
                        <span className="flex-1 truncate">{e.name}</span>
                        <span className="text-xs text-faint">{e.startedAt}</span>
                      </button>
                    );
                  })}
                  {active.lastResult === "Not run" && <p className="px-2 pt-2 text-xs text-muted-foreground">This test hasn&apos;t run yet. History above is from its suite.</p>}
                </TabsContent>
              </div>
            </Tabs>
            {editing && (
              <div className="flex items-center gap-2 border-t border-border bg-elevated/40 px-5 py-2 text-xs text-muted-foreground">
                <Check className="size-3.5" /> Changes are kept locally in this prototype.
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
