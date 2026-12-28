"use client";
import { confirmDelete } from "@/lib/confirm";
import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Archive,
  Bot,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  ExternalLink,
  Eye,
  FolderClosed,
  FolderInput,
  FolderOpen,
  FolderPlus,
  FolderX,
  GitPullRequest,
  Hand,
  Layers,
  ListTree,
  Loader2,
  MoreHorizontal,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Tag,
  Trash2,
  X,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Kbd, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/controls";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip } from "@/components/ui/tooltip";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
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
import { CaseStatusBadge, PriorityIndicator, ResultBadge, ResultIcon, ScriptStatusBadge, TypeTag } from "@/components/shared/status";
import { CodeView } from "@/components/shared/code-view";
import { errorMessage } from "@/lib/api/client";
import { type ApiCaseRunEntry, runsApi } from "@/lib/api/executions.api";
import type { ApiProject } from "@/lib/api/projects.api";
import { type ApiArchivedTestCase, type ApiPriority, type ApiSuite, type ApiTag, type ApiTestCaseDetail, suitesApi, tagsApi, type TestCaseInput, testCasesApi } from "@/lib/api/test-management.api";
import { RunSuiteDialog } from "@/components/shared/run-dialog";
import { usePlanAllows } from "@/components/shared/plan-lock";
import { CiRunDialog } from "@/components/executions/ci-run-dialog";
import { CaseRunsList } from "./case-runs-list";
import { MoveSuiteDialog } from "./move-suite-dialog";
import { ResizableSplit } from "@/components/shared/resizable-split";
import { toRow, type CaseRow } from "@/lib/test-cases/case-row";
import { caseText, parseMarkdownSteps } from "@/lib/test-cases/case-text";
import { PRIORITY_LABEL, RESULT_LABEL, STATUS_LABEL, TYPE_LABEL } from "@/lib/test-cases/labels";
import { automatedTree, buildSuiteTree, flattenTree, type SuiteNode } from "@/lib/test-cases/suite-tree";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";

/* ───────── text views ───────── */

function inline(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/`(.+?)`/g, '<code class="rounded-md bg-elevated px-1 font-mono text-[0.75rem]">$1</code>')
    .replace(/\*(.+?)\*/g, '<em class="text-muted-foreground">$1</em>');
}

function Markdown({ text }: { text: string }) {
  return (
    <div className="space-y-1 text-sm leading-6">
      {text.split("\n").map((l, i) => {
        if (/^###\s/.test(l)) return <h4 key={i} className="pt-2 text-2xs font-semibold text-faint first:pt-0">{l.replace(/^###\s/, "")}</h4>;
        if (/^##\s/.test(l)) return <h3 key={i} className="pt-2 text-sm font-semibold">{l.replace(/^##\s/, "")}</h3>;
        const num = l.match(/^(\d+)\.\s(.*)/);
        if (num)
          return (
            <div key={i} className="flex gap-2">
              <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-elevated font-mono text-2xs text-muted-foreground">{num[1]}</span>
              <span dangerouslySetInnerHTML={{ __html: inline(num[2]) }} />
            </div>
          );
        const sub = l.match(/^\s{2,}-\s(.*)/);
        if (sub) return <div key={i} className="ml-7 flex gap-1.5 text-[0.8125rem]"><span className="text-pass">→</span><span dangerouslySetInnerHTML={{ __html: inline(sub[1]) }} /></div>;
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
    <pre className="overflow-x-auto rounded-md border border-border bg-code p-3 font-mono text-[0.78125rem] leading-[1.3125rem]">
      {text.split("\n").map((l, i) => {
        const m = l.match(/^(\s*)(Feature:|Scenario:|Scenario Outline:|Background:|Given|When|Then|And|But)(.*)$/);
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

type Sel = { kind: "all" } | { kind: "none" } | { kind: "archive" } | { kind: "suite"; id: string };
const LIST_LIMIT = 200;

export function SuitesWorkspace({
  project,
  suites,
  canEdit,
  version,
  onChanged,
  onOpenDetails,
}: {
  project: ApiProject;
  suites: ApiSuite[];
  canEdit: boolean;
  version: number;
  onChanged: () => void;
  onOpenDetails: (id: string) => void;
}) {
  const router = useRouter();
  const tree = React.useMemo(() => buildSuiteTree(suites), [suites]);
  const automated = React.useMemo(() => new Set(flattenTree(automatedTree(suites)).map((s) => s.id)), [suites]);
  const [sel, setSel] = React.useState<Sel>({ kind: "all" });
  const [expanded, setExpanded] = React.useState<Set<string>>(new Set());
  const [adding, setAdding] = React.useState<{ parentId: string | null; kind: "folder" | "suite" } | null>(null);
  const [suiteName, setSuiteName] = React.useState("");
  const newTestInputRef = React.useRef<HTMLInputElement>(null);
  const [renaming, setRenaming] = React.useState<string | null>(null);
  const [toDelete, setToDelete] = React.useState<SuiteNode | null>(null);
  const [moveTarget, setMoveTarget] = React.useState<
    | { kind: "case"; id: string; title: string; suiteId: string | null }
    | { kind: "suite"; node: SuiteNode }
    | null
  >(null);

  const [q, setQ] = React.useState("");
  const [dq, setDq] = React.useState("");
  const [tag, setTag] = React.useState<string | null>(null);
  const [tags, setTags] = React.useState<ApiTag[]>([]);
  const [rows, setRows] = React.useState<CaseRow[] | null>(null);
  const [total, setTotal] = React.useState(0);

  const [activeId, setActiveId] = React.useState<string | null>(null);
  const [active, setActive] = React.useState<ApiTestCaseDetail | null>(null);
  const [runs, setRuns] = React.useState<ApiCaseRunEntry[] | null>(null);
  const [runOpen, setRunOpen] = React.useState(false);
  const [ciSuite, setCiSuite] = React.useState<string | null>(null);
  const ciAllowed = usePlanAllows("team");
  const [format, setFormat] = React.useState<"classic" | "bdd">("classic");
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState("");
  const [draftTitle, setDraftTitle] = React.useState("");
  const [preview, setPreview] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [newTitle, setNewTitle] = React.useState("");
  const [creating, setCreating] = React.useState(false);
  const [deleteUnsuitedOpen, setDeleteUnsuitedOpen] = React.useState(false);
  const [deletingUnsuited, setDeletingUnsuited] = React.useState(false);
  const [archivedRows, setArchivedRows] = React.useState<ApiArchivedTestCase[] | null>(null);
  const [archivedTotal, setArchivedTotal] = React.useState(0);
  const [restoringId, setRestoringId] = React.useState<string | null>(null);
  const [restoringAll, setRestoringAll] = React.useState(false);
  const [emptyArchiveOpen, setEmptyArchiveOpen] = React.useState(false);
  const [emptyingArchive, setEmptyingArchive] = React.useState(false);
  const [permanentDeleteTarget, setPermanentDeleteTarget] = React.useState<ApiArchivedTestCase | null>(null);
  const [deletingPermanent, setDeletingPermanent] = React.useState(false);

  // Top-level suites start expanded.
  React.useEffect(() => {
    setExpanded((s) => (s.size ? s : new Set(tree.map((n) => n.id))));
  }, [tree]);

  // The selected suite was deleted (it was in the previous list and is gone now) → back to all tests.
  // A suite created a moment ago isn't in the list yet, so "not in the list" alone isn't enough.
  const prevSuiteIds = React.useRef<Set<string>>(new Set());
  React.useEffect(() => {
    if (sel.kind === "suite" && prevSuiteIds.current.has(sel.id) && !suites.some((s) => s.id === sel.id)) setSel({ kind: "all" });
    prevSuiteIds.current = new Set(suites.map((s) => s.id));
  }, [suites, sel]);

  React.useEffect(() => {
    const t = setTimeout(() => setDq(q), 300);
    return () => clearTimeout(t);
  }, [q]);

  React.useEffect(() => {
    tagsApi.list(project.id).then((t) => setTags([...t].sort((a, b) => b.caseCount - a.caseCount))).catch(() => setTags([]));
  }, [project.id, version]);

  // Cases of the selection (a suite includes its sub-suites; archive lists soft-deleted cases).
  React.useEffect(() => {
    let alive = true;
    if (sel.kind === "archive") {
      testCasesApi
        .listArchived(project.id, {
          q: dq.trim() || undefined,
          pageSize: LIST_LIMIT,
        })
        .then((res) => {
          if (!alive) return;
          setArchivedRows(res.data);
          setArchivedTotal(res.meta.total);
        })
        .catch((e) => {
          if (!alive) return;
          setArchivedRows([]);
          toast.error(t("Couldn't load archived test cases"), { description: errorMessage(e) });
        });
      return () => {
        alive = false;
      };
    }

    testCasesApi
      .list(project.id, {
        suiteId: sel.kind === "suite" ? sel.id : sel.kind === "none" ? "none" : undefined,
        q: dq.trim() || undefined,
        tags: tag ? [tag] : undefined,
        sort: "number",
        pageSize: LIST_LIMIT,
      })
      .then((res) => {
        if (!alive) return;
        setRows(res.data.map(toRow));
        setTotal(res.meta.total);
      })
      .catch((e) => {
        if (!alive) return;
        setRows([]);
        toast.error(t("Couldn't load test cases"), { description: errorMessage(e) });
      });
    return () => {
      alive = false;
    };
  }, [project.id, sel, dq, tag, version]);

  // Detail and run history of the picked case.
  React.useEffect(() => {
    if (!activeId) {
      setActive(null);
      setRuns(null);
      return;
    }
    let alive = true;
    setRuns(null);
    runsApi
      .caseHistory(project.id, activeId)
      .then((r) => alive && setRuns(r))
      .catch(() => alive && setRuns([]));
    testCasesApi
      .get(project.id, activeId)
      .then((c) => alive && setActive(c))
      .catch(() => {
        if (!alive) return;
        setActive(null);
        setActiveId(null);
      });
    return () => {
      alive = false;
    };
  }, [project.id, activeId, version]);

  // Wide screens show list and detail side by side: open the first test of a new list instead of an empty pane.
  // Once per loaded list, so a test that is gone by now is not asked for again and again.
  const autoPicked = React.useRef<CaseRow[] | null>(null);
  React.useEffect(() => {
    if (!rows || autoPicked.current === rows) return;
    autoPicked.current = rows;
    if (!activeId && sel.kind !== "archive" && rows.length && window.matchMedia("(min-width: 1280px)").matches) setActiveId(rows[0].id);
  }, [rows, activeId, sel.kind]);

  const pick = (id: string) => {
    if (editing) {
      toast(t("Save or cancel your edits first"));
      return;
    }
    setActiveId(id);
  };

  const startEdit = (c: ApiTestCaseDetail) => {
    setDraft(caseText(c, format));
    setDraftTitle(c.title);
    setEditing(true);
    setPreview(false);
  };

  /* ── suite actions ── */

  const createSuite = async () => {
    const name = suiteName.trim();
    if (!adding || !name) return;
    try {
      const s = await suitesApi.create(project.id, {
        name,
        parentId: adding.parentId,
        kind: adding.kind,
      });
      setAdding(null);
      setSuiteName("");
      if (adding.parentId) setExpanded((x) => new Set(x).add(adding.parentId!));
      setSel({ kind: "suite", id: s.id });
      onChanged();
      toast.success(t("{0} “{1}” created", { 0: String(adding.kind === "folder" ? "Folder" : adding.parentId ? "Sub-suite" : "Suite"), 1: String(s.name) }));
    } catch (e) {
      toast.error(t("Couldn't create"), { description: errorMessage(e) });
    }
  };

  const renameSuite = async (id: string) => {
    const name = suiteName.trim();
    setRenaming(null);
    if (!name || suites.find((s) => s.id === id)?.name === name) return;
    try {
      await suitesApi.update(project.id, id, { name });
      onChanged();
    } catch (e) {
      toast.error(t("Couldn't rename the suite"), { description: errorMessage(e) });
    }
  };

  const deleteSuite = async (node: SuiteNode) => {
    try {
      await suitesApi.remove(project.id, node.id);
      setToDelete(null);
      if (sel.kind === "suite") setSel({ kind: "all" });
      onChanged();
      toast.success(t("Deleted suite “{0}”", { 0: String(node.name) }), { description: node.total ? t("{0} test case{1} deleted.", { 0: String(node.total), 1: String(node.total === 1 ? "" : "s") }) : undefined });
    } catch (e) {
      toast.error(t("Couldn't delete the suite"), { description: errorMessage(e) });
    }
  };

  const deleteUnsuited = async () => {
    setDeletingUnsuited(true);
    try {
      const res = await testCasesApi.deleteUnsuited(project.id);
      setDeleteUnsuitedOpen(false);
      if (activeId && rows?.some((r) => r.id === activeId && !r.suiteId)) {
        setActiveId(null);
        setActive(null);
      }
      onChanged();
      toast.success(
        t("Deleted {0} test case{1} from “No suite”", {
          0: String(res.deleted),
          1: res.deleted === 1 ? "" : "s",
        }),
      );
    } catch (e) {
      toast.error(t("Couldn't delete test cases"), {
        description: errorMessage(e),
      });
    } finally {
      setDeletingUnsuited(false);
    }
  };

  const restoreArchived = async (id: string) => {
    setRestoringId(id);
    try {
      await testCasesApi.restore(project.id, id);
      setArchivedRows((prev) => prev?.filter((r) => r.id !== id) ?? null);
      setArchivedTotal((n) => Math.max(0, n - 1));
      onChanged();
      toast.success(t("Test case restored"));
    } catch (e) {
      toast.error(t("Couldn't restore test case"), { description: errorMessage(e) });
    } finally {
      setRestoringId(null);
    }
  };

  const restoreAllArchived = async () => {
    if (!archivedRows?.length) return;
    setRestoringAll(true);
    try {
      const res = await testCasesApi.bulkRestore(
        project.id,
        archivedRows.map((r) => r.id),
      );
      onChanged();
      toast.success(
        t("Restored {0} test case{1}", {
          0: String(res.restored),
          1: res.restored === 1 ? "" : "s",
        }),
      );
    } catch (e) {
      toast.error(t("Couldn't restore test cases"), { description: errorMessage(e) });
    } finally {
      setRestoringAll(false);
    }
  };

  const emptyArchive = async () => {
    setEmptyingArchive(true);
    try {
      const res = await testCasesApi.emptyArchive(project.id);
      setEmptyArchiveOpen(false);
      setArchivedRows([]);
      setArchivedTotal(0);
      onChanged();
      toast.success(
        t("Permanently deleted {0} test case{1}", {
          0: String(res.deleted),
          1: res.deleted === 1 ? "" : "s",
        }),
      );
    } catch (e) {
      toast.error(t("Couldn't empty archive"), { description: errorMessage(e) });
    } finally {
      setEmptyingArchive(false);
    }
  };

  const permanentDeleteArchived = async () => {
    if (!permanentDeleteTarget) return;
    const target = permanentDeleteTarget;
    setDeletingPermanent(true);
    try {
      await testCasesApi.permanentDelete(project.id, target.id);
      setArchivedRows((prev) => prev?.filter((r) => r.id !== target.id) ?? null);
      setArchivedTotal((n) => Math.max(0, n - 1));
      setPermanentDeleteTarget(null);
      onChanged();
      toast.success(t("Permanently deleted @{0}", { 0: target.code }));
    } catch (e) {
      toast.error(t("Couldn't permanently delete test case"), {
        description: errorMessage(e),
      });
    } finally {
      setDeletingPermanent(false);
    }
  };

  /* ── case actions ── */

  const addTest = async () => {
    const title = newTitle.trim();
    if (title.length < 3) {
      toast.error(t("Test title must be at least 3 characters"));
      return;
    }
    setCreating(true);
    try {
      const created = await testCasesApi.create(project.id, {
        title,
        suiteId: sel.kind === "suite" ? sel.id : null,
        steps: [{ action: "Describe the first step", expected: "Describe the expected result" }],
      });
      setNewTitle("");
      onChanged();
      setActiveId(created.id);
      setActive(created);
      startEdit(created);
    } catch (e) {
      toast.error(t("Couldn't create the test"), { description: errorMessage(e) });
    } finally {
      setCreating(false);
    }
  };

  const save = async () => {
    if (!active) return;
    const title = draftTitle.trim();
    if (title.length < 3) {
      toast.error(t("Title must be at least 3 characters"));
      return;
    }
    let patch: Partial<TestCaseInput>;
    if (format === "bdd") patch = { title, format: "gherkin", body: draft };
    else {
      const parsed = parseMarkdownSteps(draft);
      patch = parsed
        ? { title, format: "steps", body: null, preconditions: parsed.preconditions, steps: parsed.steps }
        : { title, format: "markdown", body: draft };
    }
    setSaving(true);
    try {
      const saved = await testCasesApi.update(project.id, active.id, patch);
      setActive(saved);
      setEditing(false);
      onChanged();
      toast.success(t("{0} saved", { 0: String(saved.code) }), {
        description: patch.format === "steps" ? t("{0} structured steps", { 0: String(saved.steps.length) }) : t("Saved as {0}", { 0: String(patch.format === "gherkin" ? "Gherkin" : "free Markdown") }),
      });
    } catch (e) {
      toast.error(t("Couldn't save"), { description: errorMessage(e) });
    } finally {
      setSaving(false);
    }
  };

  const setPriority = async (p: ApiPriority) => {
    if (!active) return;
    try {
      setActive(await testCasesApi.update(project.id, active.id, { priority: p }));
      onChanged();
      toast.success(t("Priority: {0}", { 0: String(PRIORITY_LABEL[p]) }));
    } catch (e) {
      toast.error(t("Couldn't change priority"), { description: errorMessage(e) });
    }
  };

  const duplicate = async (c: ApiTestCaseDetail) => {
    try {
      const copy = await testCasesApi.create(project.id, {
        title: `${c.title} (copy)`.slice(0, 300),
        suiteId: c.suite?.id ?? null,
        module: c.module,
        priority: c.priority,
        type: c.type,
        format: c.format,
        preconditions: c.preconditions,
        body: c.body,
        steps: c.steps,
        tags: c.tags,
      });
      onChanged();
      setActiveId(copy.id);
      toast.success(t("Duplicated as {0}", { 0: String(copy.code) }));
    } catch (e) {
      toast.error(t("Couldn't duplicate"), { description: errorMessage(e) });
    }
  };

  const remove = async (c: ApiTestCaseDetail) => {
    if (!(await confirmDelete(String(c.code), t("It moves to the archive; you can restore it from there.")))) return;
    try {
      await testCasesApi.remove(project.id, c.id);
      setActiveId(null);
      onChanged();
      toast(t("Deleted {0}", { 0: String(c.code) }), {
        action: {
          label: t("Undo"),
          onClick: async () => {
            try {
              await testCasesApi.restore(project.id, c.id);
              onChanged();
              setActiveId(c.id);
            } catch (e) {
              toast.error(t("Couldn't restore"), { description: errorMessage(e) });
            }
          },
        },
      });
    } catch (e) {
      toast.error(t("Couldn't delete"), { description: errorMessage(e) });
    }
  };

  /* ── render helpers ── */

  const nodeCls = (on: boolean) =>
    cn("group flex h-8 w-full items-center gap-1.5 rounded-md pr-2 text-left text-[0.8125rem] transition", on ? "bg-primary-soft font-medium text-foreground" : "text-muted-foreground hover:bg-hover/60 hover:text-foreground");
  const totalCases = tree.reduce((n, s) => n + s.total, 0);
  const selectedSuite = sel.kind === "suite" ? suites.find((s) => s.id === sel.id) : undefined;

  const addSuiteInput = (parentId: string | null, depth: number) =>
    adding && adding.parentId === parentId ? (
      <form onSubmit={(e) => { e.preventDefault(); void createSuite(); }} className="py-0.5 pr-1" style={{ paddingLeft: 22 + depth * 14 }}>
        <input
          autoFocus
          value={suiteName}
          onChange={(e) => setSuiteName(e.target.value)}
          onBlur={() => !suiteName && setAdding(null)}
          onKeyDown={(e) => e.key === "Escape" && setAdding(null)}
          placeholder={adding.kind === "folder" ? t("Folder name ↵") : adding.parentId ? t("Sub-suite name ↵") : t("Suite name ↵")}
          maxLength={120}
          className="h-7 w-full rounded-sm border border-ring bg-surface px-2 text-xs outline-none"
        />
      </form>
    ) : null;

  const renderNode = (n: SuiteNode): React.ReactNode => {
    const open = expanded.has(n.id);
    const on = sel.kind === "suite" && sel.id === n.id;
    return (
      <div key={n.id}>
        <div className={nodeCls(on)} style={{ paddingLeft: 4 + n.depth * 14 }}>
          <button
            onClick={() => setExpanded((s) => { const x = new Set(s); if (x.has(n.id)) x.delete(n.id); else x.add(n.id); return x; })}
            className={cn("flex size-4 shrink-0 items-center justify-center", !n.children.length && "invisible")}
            aria-label={open ? t("Collapse") : t("Expand")}
          >
            {open ? <ChevronDown className="size-3" /> : <ChevronRight className="size-3" />}
          </button>
          {renaming === n.id ? (
            <form onSubmit={(e) => { e.preventDefault(); void renameSuite(n.id); }} className="min-w-0 flex-1">
              <input
                autoFocus
                value={suiteName}
                onChange={(e) => setSuiteName(e.target.value)}
                onBlur={() => void renameSuite(n.id)}
                onKeyDown={(e) => e.key === "Escape" && setRenaming(null)}
                maxLength={120}
                className="h-6 w-full rounded-sm border border-ring bg-surface px-1.5 text-xs outline-none"
              />
            </form>
          ) : (
            <button onClick={() => setSel({ kind: "suite", id: n.id })} className="flex min-w-0 flex-1 items-center gap-1.5">
              {n.kind === "folder" ? (
                open && n.children.length ? (
                  <FolderOpen className="size-3.5 shrink-0" style={{ color: project.color }} />
                ) : (
                  <FolderClosed className="size-3.5 shrink-0" style={{ color: project.color }} />
                )
              ) : (
                <ListTree className="size-3.5 shrink-0" style={{ color: project.color }} />
              )}
              <span className="truncate">{n.name}</span>
            </button>
          )}
          {canEdit && renaming !== n.id && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="rounded-sm p-0.5 text-faint opacity-0 transition hover:bg-hover hover:text-foreground focus:opacity-100 group-hover:opacity-100" aria-label={t("Actions for {0}", { 0: String(n.name) })}>
                  <MoreHorizontal className="size-3" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                {n.kind === "folder" ? (
                  <>
                    <DropdownMenuItem onSelect={() => { setAdding({ parentId: n.id, kind: "suite" }); setSuiteName(""); setExpanded((s) => new Set(s).add(n.id)); }}><ListTree />{" "}{t("New suite")}</DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => { setAdding({ parentId: n.id, kind: "folder" }); setSuiteName(""); setExpanded((s) => new Set(s).add(n.id)); }}><FolderPlus />{" "}{t("New sub-folder")}</DropdownMenuItem>
                  </>
                ) : (
                  <>
                    <DropdownMenuItem onSelect={() => { setAdding({ parentId: n.id, kind: "suite" }); setSuiteName(""); setExpanded((s) => new Set(s).add(n.id)); }}><ListTree />{" "}{t("New sub-suite")}</DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => { setSel({ kind: "suite", id: n.id }); setTimeout(() => newTestInputRef.current?.focus(), 0); }}><Plus />{" "}{t("New test case")}</DropdownMenuItem>
                  </>
                )}
                {ciAllowed && automated.has(n.id) && (
                  <DropdownMenuItem onSelect={() => setCiSuite(n.id)}><Play />{" "}{t("Run on GitHub CI")}</DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => { setRenaming(n.id); setSuiteName(n.name); }}><Pencil />{" "}{t("Rename")}</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setMoveTarget({ kind: "suite", node: n })}><FolderInput />{" "}{t("Move to…")}</DropdownMenuItem>
                {n.parentId && (
                  <DropdownMenuItem onSelect={() => void suitesApi.update(project.id, n.id, { parentId: null }).then(onChanged, (e) => toast.error(t("Couldn't move"), { description: errorMessage(e) }))}>
                    <FolderOpen />{" "}{t("Move to top level")}
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onSelect={() => setToDelete(n)}><Trash2 />{" "}{t("Delete…")}</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          <span className="font-mono text-2xs text-faint">{n.total}</span>
        </div>
        {open && (
          <>
            {n.children.map(renderNode)}
            {addSuiteInput(n.id, n.depth + 1)}
          </>
        )}
      </div>
    );
  };

  // Group the list by suite so sub-suites stay readable.
  const groups = React.useMemo(() => {
    const m = new Map<string, { name: string; items: CaseRow[] }>();
    for (const r of rows ?? []) {
      const k = r.suiteId ?? "__none";
      if (!m.has(k)) m.set(k, { name: r.suiteName ?? t("No suite"), items: [] });
      m.get(k)!.items.push(r);
    }
    return [...m.entries()];
  }, [rows]);

  const listTitle =
    sel.kind === "all"
      ? t("All tests")
      : sel.kind === "none"
        ? t("No suite")
        : sel.kind === "archive"
          ? t("Archive")
          : (selectedSuite?.name ?? "Suite");

  return (
    <div className="h-[calc(100dvh-16.375rem)] min-h-[35rem] overflow-hidden rounded-xl border border-border bg-surface">
      <ResizableSplit
        storageKey="suites-workspace"
        breakpoint="md"
        className="h-full"
        panes={[
          { defaultWidth: 250, minWidth: 180, maxWidth: 480, className: "hidden min-h-0 flex-col md:flex" },
          { defaultWidth: 380, minWidth: 260, maxWidth: 700, className: cn("flex min-h-0 flex-1 flex-col max-xl:!w-auto xl:flex-none", activeId && "hidden xl:flex") },
          { minWidth: 320, className: cn("flex min-h-0 flex-col", !activeId && "hidden xl:flex") },
        ]}
      >
      {/* ── Tree ── */}
      <aside className="flex h-full min-h-0 flex-col">
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-border pl-4 pr-2">
          <span className="text-sm font-semibold">{t("Suites")}</span>
          <div className="flex items-center gap-0.5">
            {canEdit && (
              <DropdownMenu>
                <Tooltip content={t("New folder or suite")}>
                  <DropdownMenuTrigger asChild>
                    <Button size="icon-xs" variant="ghost" aria-label={t("New folder or suite")}><Plus /></Button>
                  </DropdownMenuTrigger>
                </Tooltip>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onSelect={() => { setAdding({ parentId: null, kind: "folder" }); setSuiteName(""); }}>
                    <FolderPlus />{" "}{t("New folder")}
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => { setAdding({ parentId: null, kind: "suite" }); setSuiteName(""); }}>
                    <ListTree />{" "}{t("New suite")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            <Tooltip content={t("Expand all")}>
              <Button size="icon-xs" variant="ghost" onClick={() => setExpanded(new Set(suites.map((s) => s.id)))} aria-label={t("Expand all")}><Layers /></Button>
            </Tooltip>
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-2">
          <button onClick={() => setSel({ kind: "all" })} className={nodeCls(sel.kind === "all")} style={{ paddingLeft: 8 }}>
            <Layers className="size-3.5" />{" "}{t("All tests")}{" "}<span className="ml-auto font-mono text-2xs text-faint">{sel.kind === "all" && !dq && !tag ? total : ""}</span>
          </button>
          <div className="mt-0.5">{tree.map(renderNode)}</div>
          {addSuiteInput(null, 0)}
          <button onClick={() => setSel({ kind: "none" })} className={cn(nodeCls(sel.kind === "none"), "mt-0.5")} style={{ paddingLeft: 8 }}>
            <FolderX className="size-3.5" />{" "}{t("No suite")}
          </button>
          <button
            onClick={() => {
              setSel({ kind: "archive" });
              setActiveId(null);
              setActive(null);
            }}
            className={cn(nodeCls(sel.kind === "archive"), "mt-0.5")}
            style={{ paddingLeft: 8 }}
          >
            <Archive className="size-3.5" />{" "}{t("Archive")}
          </button>
          {!tree.length && !adding && (
            <p className="px-2 pt-3 text-xs text-faint">
              {t("No suites yet.")}{canEdit && <> <button className="underline underline-offset-2 hover:text-foreground" onClick={() => { setAdding({ parentId: null, kind: "suite" }); setSuiteName(""); }}>{t("Create one")}</button>{" "}{t("to group tests.")}</>}
            </p>
          )}
          {totalCases > 0 && <p className="px-2 pt-3 text-2xs text-faint">{totalCases}{" "}{t("tests in suites")}</p>}
        </div>
        {canEdit && (
            <div className="flex h-12 shrink-0 items-center gap-1 border-t border-border px-2">
              <Button
                type="button"
                size="xs"
                variant="outline"
                className="flex-1 justify-center gap-1.5"
                onClick={() => { setAdding({ parentId: null, kind: "folder" }); setSuiteName(""); }}
              >
                <FolderPlus className="size-3.5" /> {t("New folder")}
              </Button>
              <Button
                type="button"
                size="xs"
                variant="outline"
                className="flex-1 justify-center gap-1.5"
                onClick={() => { setAdding({ parentId: null, kind: "suite" }); setSuiteName(""); }}
              >
                <ListTree className="size-3.5" /> {t("New suite")}
              </Button>
            </div>
        )}
      </aside>

      {/* ── Test list ── */}
      <section className="flex h-full min-h-0 min-w-0 flex-col">
        <div className="flex h-14 shrink-0 items-center gap-2 border-b border-border px-3">
          <SearchInput value={q} onChange={setQ} placeholder={t("Search {0}…", { 0: String(listTitle.toLowerCase()) })} className="min-w-0 flex-1 [&_input]:h-9" />
          {tags.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm" variant="secondary" className={cn("shrink-0", tag && "border-primary/40 bg-primary-soft text-primary dark:text-ring")} aria-label={tag ? t("Filtered by tag {0}", { 0: tag }) : t("Filter by tag")}>
                  <Tag /> <span className="max-w-24 truncate">{tag ?? t("Tags")}</span> <ChevronDown />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="max-h-80 w-56 overflow-y-auto">
                <DropdownMenuRadioGroup value={tag ?? ""} onValueChange={(v) => setTag(v || null)}>
                  <DropdownMenuRadioItem value="">{t("All tags")}</DropdownMenuRadioItem>
                  <DropdownMenuSeparator />
                  {tags.map((x) => (
                    <DropdownMenuRadioItem key={x.id} value={x.name}>
                      <span className="min-w-0 flex-1 truncate">{x.name}</span>
                      <span className="tabular text-2xs text-faint">{x.caseCount}</span>
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          {sel.kind === "archive" ? (
            archivedRows === null ? (
              <div className="space-y-2 p-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-9" />)}</div>
            ) : archivedRows.length === 0 ? (
              <EmptyState
                icon={<Archive />}
                title={dq ? t("No archived tests match your search") : t("Archive is empty")}
                description={t("Deleted test cases appear here and are excluded from all counts and summaries.")}
              />
            ) : (
              <div>
                <div className="sticky top-0 z-[1] flex flex-wrap items-center gap-2 border-b border-border bg-surface/95 px-3 py-1.5 backdrop-blur">
                  <Archive className="size-3.5 text-faint" />
                  <span className="text-xs font-semibold">{t("Archive")}</span>
                  <span className="font-mono text-2xs text-faint">{archivedTotal}</span>
                  {canEdit && (
                    <div className="ml-auto flex items-center gap-1">
                      <Button
                        size="xs"
                        variant="ghost"
                        className="h-6 px-2"
                        disabled={restoringAll || emptyingArchive}
                        onClick={() => void restoreAllArchived()}
                      >
                        {restoringAll ? <Loader2 className="size-3 animate-spin" /> : <RotateCcw className="size-3" />} {t("Restore all")}
                      </Button>
                      <Button
                        size="xs"
                        variant="ghost"
                        className="h-6 px-2 text-fail hover:bg-fail/10 hover:text-fail"
                        disabled={restoringAll || emptyingArchive || deletingPermanent}
                        onClick={() => setEmptyArchiveOpen(true)}
                      >
                        <Trash2 className="size-3" /> {t("Delete permanently all")}
                      </Button>
                    </div>
                  )}
                </div>
                <p className="border-b border-border bg-elevated/30 px-3 py-1.5 text-2xs text-muted-foreground">
                  {t("Deleted test cases are excluded from all counts, overviews, and summaries. Restore any case to bring it back.")}
                </p>
                {archivedRows.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center gap-2.5 border-b border-border px-4 py-2.5 hover:bg-hover/40"
                  >
                    <Tooltip content={r.automated ? t("Automated") : t("Manual")}>
                      {r.automated ? <Zap className="size-3.5 shrink-0 text-faint" /> : <Hand className="size-3.5 shrink-0 text-faint" />}
                    </Tooltip>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium text-muted-foreground">{r.title}</div>
                      <div className="mt-0.5 flex items-center gap-2 text-2xs text-faint">
                        <span className="font-mono">@{r.code}</span>
                        <span>·</span>
                        <span>{t("Deleted")} {new Date(r.deletedAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                    {canEdit && (
                      <div className="flex shrink-0 items-center gap-1">
                        <Button
                          size="xs"
                          variant="outline"
                          disabled={restoringId === r.id || restoringAll || emptyingArchive || deletingPermanent}
                          onClick={() => void restoreArchived(r.id)}
                        >
                          {restoringId === r.id ? <Loader2 className="size-3 animate-spin" /> : <RotateCcw className="size-3" />}
                          {t("Restore")}
                        </Button>
                        <Tooltip content={t("Delete permanently")}>
                          <Button
                            size="icon-xs"
                            variant="ghost"
                            className="text-faint hover:bg-fail/10 hover:text-fail"
                            disabled={restoringId === r.id || restoringAll || emptyingArchive || deletingPermanent}
                            onClick={() => setPermanentDeleteTarget(r)}
                            aria-label={t("Delete permanently")}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </Tooltip>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )
          ) : rows === null ? (
            <div className="space-y-2 p-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-9" />)}</div>
          ) : rows.length === 0 ? (
            <EmptyState
              icon={<Layers />}
              title={dq || tag ? t("No tests found") : t("No tests in {0}", { 0: String(listTitle) })}
              description={dq || tag ? t("Try another suite, tag or search term.") : canEdit ? t("Type a title below and press Enter to add one.") : t("Nothing here yet.")}
            />
          ) : (
            groups.map(([key, g]) => (
              <div key={key}>
                <div className="sticky top-0 z-[1] flex items-center gap-2 border-b border-border bg-surface/95 px-3 py-1.5 backdrop-blur">
                  <FolderOpen className="size-3.5 text-faint" />
                  <span className="text-xs font-semibold">{g.name}</span>
                  <span className="ml-auto font-mono text-2xs text-faint">
                    {key === "__none" && sel.kind === "none" && !dq && !tag ? total : g.items.length}
                  </span>
                  {key === "__none" && sel.kind === "none" && canEdit && total > 0 && (
                    <Button
                      size="xs"
                      variant="ghost"
                      className="h-6 px-2 text-fail hover:bg-fail/10 hover:text-fail"
                      onClick={() => setDeleteUnsuitedOpen(true)}
                    >
                      <Trash2 className="size-3" /> {t("Delete all")}
                    </Button>
                  )}
                </div>
                {g.items.map((r) => (
                  <div
                    key={r.id}
                    onClick={() => pick(r.id)}
                    className={cn("group flex cursor-pointer items-center gap-2.5 border-b border-border px-4 py-2.5 transition", activeId === r.id ? "bg-primary-soft shadow-[inset_3px_0_0_var(--primary)]" : "hover:bg-hover")}
                  >
                    <ResultIcon result={r.lastResult} />
                    <Tooltip content={r.automated ? t("Automated") : t("Manual")}>
                      {r.automated ? <Zap className="size-3.5 shrink-0 text-primary" /> : <Hand className="size-3.5 shrink-0 text-faint" />}
                    </Tooltip>
                    <div className="min-w-0 flex-1">
                      <div className={cn("line-clamp-2 text-sm font-medium leading-5", r.status === "Deprecated" && "text-faint line-through")}>{r.title}</div>
                      <div className="mt-1 flex items-center gap-1.5 overflow-hidden whitespace-nowrap">
                        <span className="shrink-0 font-mono text-2xs text-faint">@{r.code}</span>
                        {r.tags.slice(0, 2).map((tg) => <span key={tg} className="max-w-[6.5rem] truncate rounded-tag bg-elevated px-2 text-2xs leading-5 text-muted-foreground" title={tg}>{tg}</span>)}
                        {r.tags.length > 2 && <span className="shrink-0 text-2xs text-faint">+{r.tags.length - 2}</span>}
                        <Tooltip content={t("Open details")}>
                          <button
                            onClick={(e) => { e.stopPropagation(); onOpenDetails(r.id); }}
                            className="reveal-on-hover -my-1 ml-auto shrink-0 rounded-md p-1.5 text-faint hover:bg-hover hover:text-foreground"
                            aria-label={t("Open {0} details", { 0: String(r.code) })}
                          >
                            <Eye className="size-3.5" />
                          </button>
                        </Tooltip>
                      </div>
                    </div>
                    <PriorityIndicator priority={r.priority} showLabel={false} />
                  </div>
                ))}
              </div>
            ))
          )}
          {rows && total > rows.length && (
            <p className="px-3 py-2 text-center text-2xs text-faint">{t("Showing the first")}{" "}{rows.length}{" "}{t("of")}{" "}{total}{" "}{t("— use search or the Table view for the rest.")}</p>
          )}
        </div>

        {canEdit && (
          <form onSubmit={(e) => { e.preventDefault(); void addTest(); }} className="flex h-12 shrink-0 items-center gap-2 border-t border-border px-4">
            {creating ? <Loader2 className="size-3.5 animate-spin text-faint" /> : <Plus className="size-3.5 text-faint" />}
            <input
              ref={newTestInputRef}
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              disabled={creating}
              maxLength={300}
              placeholder={sel.kind === "suite" ? t("New test in {0}… press Enter", { 0: String(listTitle) }) : t("New test (no suite)… press Enter")}
              className="h-7 flex-1 bg-transparent text-[0.8125rem] outline-none placeholder:text-faint disabled:cursor-not-allowed"
            />
            {newTitle && <Kbd>↵</Kbd>}
          </form>
        )}
      </section>

      {/* ── Detail ── */}
      <section className="flex h-full min-h-0 min-w-0 flex-col">
        {!activeId ? (
          <EmptyState icon={<Eye />} title={t("Select a test")} description={t("Pick a test from the list to read or edit its steps.")} className="m-auto" />
        ) : !active ? (
          <div className="space-y-3 p-5"><Skeleton className="h-4 w-40" /><Skeleton className="h-6 w-3/4" /><Skeleton className="mt-4 h-48" /></div>
        ) : (
          <>
            <div className="border-b border-border px-5 pb-3 pt-4">
              <div className="mb-1.5 flex items-center gap-2 text-xs text-muted-foreground">
                <button className="xl:hidden" onClick={() => { if (!editing) setActiveId(null); }} aria-label={t("Back to list")}><ChevronRight className="size-3.5 rotate-180" /></button>
                <span className="shrink-0 whitespace-nowrap font-mono">@{active.code}</span>
                <span className="text-faint">·</span>
                <span className="truncate">{project.name} / {active.suite?.name ?? t("No suite")}</span>
                <div className="ml-auto flex items-center gap-1">
                  {editing ? (
                    <>
                      <Button size="xs" variant="ghost" onClick={() => setEditing(false)} disabled={saving}><X />{" "}{t("Cancel")}</Button>
                      <Button size="xs" onClick={() => void save()} disabled={saving}>{saving ? <Loader2 className="animate-spin" /> : <Save />}{" "}{t("Save")}</Button>
                    </>
                  ) : (
                    <>
                      {canEdit && <Button size="xs" variant="ghost" onClick={() => startEdit(active)}><Pencil />{" "}{t("Edit")}</Button>}
                      {canEdit && (
                        <Button
                          size="xs"
                          variant="ghost"
                          onClick={() =>
                            setMoveTarget({
                              kind: "case",
                              id: active.id,
                              title: active.title,
                              suiteId: active.suite?.id ?? null,
                            })
                          }
                        >
                          <FolderInput />{" "}{t("Move")}
                        </Button>
                      )}
                      {canEdit && <Button size="xs" variant="secondary" onClick={() => setRunOpen(true)}><Play />{" "}{t("Run")}</Button>}
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild><Button size="icon-xs" variant="ghost" aria-label={t("More")}><MoreHorizontal /></Button></DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => onOpenDetails(active.id)}><Eye />{" "}{t("Details & history")}</DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => { void navigator.clipboard?.writeText(caseText(active, format)); toast.success("Copied as " + (format === "bdd" ? "Gherkin" : "Markdown")); }}><Copy />{" "}{t("Copy as")}{" "}{format === "bdd" ? t("Gherkin") : t("Markdown")}</DropdownMenuItem>
                          {canEdit && (
                            <>
                              <DropdownMenuItem onSelect={() => void duplicate(active)}><Copy />{" "}{t("Duplicate")}</DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem variant="destructive" onSelect={() => void remove(active)}><Trash2 />{" "}{t("Delete")}</DropdownMenuItem>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </>
                  )}
                </div>
              </div>
              {editing ? (
                <input value={draftTitle} onChange={(e) => setDraftTitle(e.target.value)} maxLength={300} aria-label={t("Title")} className="w-full rounded-md border border-ring bg-surface px-2 py-1 text-[1.0625rem] font-semibold outline-none" />
              ) : (
                <h2 className="text-[1.0625rem] font-semibold leading-6">{active.title}</h2>
              )}
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <CaseStatusBadge status={STATUS_LABEL[active.status]} />
                {canEdit ? (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button className="rounded-sm px-1 transition hover:bg-hover" aria-label={t("Change priority")}><PriorityIndicator priority={PRIORITY_LABEL[active.priority]} /></button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      {(Object.keys(PRIORITY_LABEL) as ApiPriority[]).map((p) => (
                        <DropdownMenuItem key={p} onSelect={() => void setPriority(p)}><PriorityIndicator priority={PRIORITY_LABEL[p]} /></DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                ) : (
                  <PriorityIndicator priority={PRIORITY_LABEL[active.priority]} />
                )}
                <TypeTag type={TYPE_LABEL[active.type]} />
                <span className={cn("inline-flex h-5 items-center gap-1 rounded-sm border px-1.5 text-2xs", active.automated ? "border-run/30 text-run" : "border-border text-muted-foreground")}>
                  {active.automated ? <Zap className="size-3 text-primary" /> : <Hand className="size-3" />} {active.automated ? t("Automated") : t("Manual")}
                </span>
                <span className="ml-auto flex items-center gap-1.5 text-xs text-muted-foreground"><Avatar name={active.owner?.name ?? t("Unassigned")} size={18} /> {active.owner?.name ?? t("Unassigned")}</span>
              </div>
            </div>

            <Tabs defaultValue="desc" key={active.id} className="flex min-h-0 flex-1 flex-col">
              <div className="flex items-center justify-between gap-3 border-b border-border px-5">
                <TabsList className="border-b-0">
                  <TabsTrigger value="desc">{t("Description")}</TabsTrigger>
                  <TabsTrigger value="code">
                    {t("Code")}{" "}
                    {(active.linkedScripts.length > 0 || active.automated) && (
                      <span className="ml-1 inline-flex items-center gap-1">
                        <span className="size-1.5 rounded-full bg-run" />
                        {active.linkedScripts.length > 0 && <span className="text-faint">{active.linkedScripts.length}</span>}
                      </span>
                    )}
                  </TabsTrigger>
                  <TabsTrigger value="runs">{t("Runs")}{" "}{runs && <span className="text-faint">{runs.length}</span>}</TabsTrigger>
                </TabsList>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button size="xs" variant="ghost" className="shrink-0" disabled={editing} aria-label={t("Test description format")}>
                      {format === "classic" ? t("Classic") : "BDD"} <ChevronDown />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuLabel>{t("Test description format")}</DropdownMenuLabel>
                    <DropdownMenuRadioGroup value={format} onValueChange={(v) => setFormat(v as "classic" | "bdd")}>
                      <DropdownMenuRadioItem value="classic">{t("Classic (Markdown steps)")}</DropdownMenuRadioItem>
                      <DropdownMenuRadioItem value="bdd">{t("BDD (Gherkin)")}</DropdownMenuRadioItem>
                    </DropdownMenuRadioGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto">
                <TabsContent value="desc" className="p-5">
                  {editing ? (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-2xs text-faint">
                          {format === "bdd"
                            ? t("Gherkin · Feature / Scenario / Given / When / Then / And, @tags — saved as text")
                            : t("Markdown · keep “### Steps” and “### Expected Result” to save structured steps")}
                        </span>
                        <div className="flex shrink-0 gap-0.5 rounded-md border border-border bg-elevated p-0.5 text-xs">
                          {([["Write", false], ["Preview", true]] as const).map(([l, v]) => (
                            <button key={l} onClick={() => setPreview(v)} className={cn("rounded-md px-2 py-0.5", preview === v ? "bg-surface text-foreground" : "text-muted-foreground")}>{l}</button>
                          ))}
                        </div>
                      </div>
                      {preview ? (
                        format === "bdd" ? <Gherkin text={draft} /> : <div className="rounded-md border border-border p-3"><Markdown text={draft} /></div>
                      ) : (
                        <Textarea value={draft} onChange={(e) => setDraft(e.target.value)} spellCheck={false} maxLength={50_000} className="min-h-[20rem] font-mono text-[0.78125rem] leading-5" autoFocus aria-label={t("Description")} />
                      )}
                    </div>
                  ) : format === "bdd" ? (
                    <Gherkin text={caseText(active, "bdd")} />
                  ) : (
                    <Markdown text={caseText(active, "classic")} />
                  )}
                </TabsContent>

                <TabsContent value="code" className="space-y-4 p-5">
                  {active.linkedScripts.length ? (
                    active.linkedScripts.map((s) => (
                      <div key={s.id} className="overflow-hidden rounded-xl border border-border bg-surface">
                        <div className="flex flex-wrap items-center gap-2 border-b border-border px-3.5 py-2.5 text-xs">
                          <Zap className="size-3.5 shrink-0 text-primary" />
                          <span className="truncate font-mono font-medium">{s.path}</span>
                          <ScriptStatusBadge status={s.status === "ai_generated" ? "AI Generated" : s.status === "in_review" ? "In Review" : s.status === "approved" ? "Approved" : "Draft"} />
                          <ResultBadge result={RESULT_LABEL[s.lastResult]} />
                          {s.pullRequest && (
                            <a href={s.pullRequest.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
                              <GitPullRequest className="size-3" /> #{s.pullRequest.number} <ExternalLink className="size-2.5" />
                            </a>
                          )}
                          <div className="ml-auto flex items-center gap-1">
                            <Button
                              size="xs"
                              variant="ghost"
                              onClick={() => {
                                void navigator.clipboard?.writeText(s.content);
                                toast.success(t("Copied to clipboard"));
                              }}
                            >
                              <Copy className="size-3" /> {t("Copy")}
                            </Button>
                            <Button size="xs" variant="secondary" onClick={() => router.push(`/automation?project=${project.id}&script=${s.id}`)}>
                              {t("Open in Automation")}
                            </Button>
                          </div>
                        </div>
                        <CodeView code={s.content} compact className="max-h-96" />
                      </div>
                    ))
                  ) : (
                    <EmptyState
                      icon={<Bot />}
                      title={active.automated ? t("Script not linked yet") : t("This is a manual test")}
                      description={t("Generate a Playwright script for this test case with AI, review it, and open a pull request.")}
                      action={
                        canEdit ? (
                          <Button variant="ai" size="sm" onClick={() => router.push(`/automation?project=${project.id}&generateFor=${active.id}`)}>
                            <Sparkles />{" "}{t("Generate Playwright script")}
                          </Button>
                        ) : (
                          <Button variant="secondary" size="sm" onClick={() => router.push(`/automation?project=${project.id}`)}>
                            {t("Open Automation")}
                          </Button>
                        )
                      }
                    />
                  )}
                </TabsContent>

                <TabsContent value="runs" className="p-5">
                  <CaseRunsList projectId={project.id} runs={runs} />
                </TabsContent>
              </div>
            </Tabs>
            {editing && (
              <div className="flex items-center gap-2 border-t border-border bg-elevated/40 px-5 py-2 text-xs text-muted-foreground">
                <Check className="size-3.5" />{" "}{t("Saving adds a version to the test's history.")}
              </div>
            )}
          </>
        )}
      </section>
      </ResizableSplit>

      <Dialog open={!!toDelete} onOpenChange={(v) => !v && setToDelete(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("Delete suite “")}{toDelete?.name}”?</DialogTitle>
            <DialogDescription>
              {toDelete?.children.length ? t("Its {0} sub-suite{1} are deleted too. ", { 0: String(toDelete.children.length), 1: String(toDelete.children.length === 1 ? "" : "s") }) : ""}
              {toDelete?.total
                ? t("The {0} test case{1} inside will be deleted too.", { 0: String(toDelete.total), 1: String(toDelete.total === 1 ? "" : "s") })
                : t("It has no test cases.")}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setToDelete(null)}>{t("Cancel")}</Button>
            <Button variant="destructive" onClick={() => toDelete && void deleteSuite(toDelete)}><Trash2 />{" "}{t("Delete suite")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={deleteUnsuitedOpen} onOpenChange={(v) => !deletingUnsuited && setDeleteUnsuitedOpen(v)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t("Delete all test cases in “No suite”?")}</DialogTitle>
            <DialogDescription>
              {t("This will delete all {0} test case{1} currently not assigned to any suite (restorable via history/API).", {
                0: String(total),
                1: total === 1 ? "" : "s",
              })}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDeleteUnsuitedOpen(false)} disabled={deletingUnsuited}>
              {t("Cancel")}
            </Button>
            <Button variant="destructive" onClick={() => void deleteUnsuited()} disabled={deletingUnsuited}>
              {deletingUnsuited ? <Loader2 className="animate-spin" /> : <Trash2 />} {t("Delete all")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={emptyArchiveOpen} onOpenChange={(v) => !emptyingArchive && setEmptyArchiveOpen(v)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t("Delete all archived test cases permanently?")}</DialogTitle>
            <DialogDescription>
              {t("This will permanently delete all {0} archived test case{1}. This action cannot be undone.", {
                0: String(archivedTotal),
                1: archivedTotal === 1 ? "" : "s",
              })}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setEmptyArchiveOpen(false)} disabled={emptyingArchive}>
              {t("Cancel")}
            </Button>
            <Button variant="destructive" onClick={() => void emptyArchive()} disabled={emptyingArchive}>
              {emptyingArchive ? <Loader2 className="animate-spin" /> : <Trash2 />} {t("Delete permanently all")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!permanentDeleteTarget}
        onOpenChange={(v) => !v && !deletingPermanent && setPermanentDeleteTarget(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t("Delete test case permanently?")}</DialogTitle>
            <DialogDescription>
              {t("This will permanently delete “{0}” (@{1}). This action cannot be undone.", {
                0: String(permanentDeleteTarget?.title ?? ""),
                1: String(permanentDeleteTarget?.code ?? ""),
              })}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => setPermanentDeleteTarget(null)}
              disabled={deletingPermanent}
            >
              {t("Cancel")}
            </Button>
            <Button
              variant="destructive"
              onClick={() => void permanentDeleteArchived()}
              disabled={deletingPermanent}
            >
              {deletingPermanent ? <Loader2 className="animate-spin" /> : <Trash2 />} {t("Delete permanently")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {active && <RunSuiteDialog open={runOpen} onOpenChange={setRunOpen} defaultProject={project.id} caseIds={[active.id]} />}
      <CiRunDialog open={!!ciSuite} onOpenChange={(v) => !v && setCiSuite(null)} projectId={project.id} suiteIds={ciSuite ? [ciSuite] : []} />
      <MoveSuiteDialog
        open={!!moveTarget}
        onOpenChange={(v) => !v && setMoveTarget(null)}
        title={
          moveTarget?.kind === "suite"
            ? t("Move suite “{0}”", { 0: String(moveTarget.node.name) })
            : t("Move “{0}”", { 0: String(moveTarget?.title ?? "test case") })
        }
        description={
          moveTarget?.kind === "suite"
            ? t("Choose a parent suite or move it to top level.")
            : t("Choose a suite or sub-suite from the tree.")
        }
        suites={suites}
        rootLabel={moveTarget?.kind === "suite" ? t("Top level (root suite)") : t("No suite")}
        currentSuiteId={moveTarget?.kind === "suite" ? moveTarget.node.parentId : moveTarget?.suiteId}
        disabledSuiteIds={
          moveTarget?.kind === "suite"
            ? new Set(flattenTree([moveTarget.node]).map((x) => x.id))
            : undefined
        }
        accentColor={project.color}
        onConfirm={async (targetSuiteId) => {
          if (!moveTarget) return;
          try {
            if (moveTarget.kind === "suite") {
              await suitesApi.update(project.id, moveTarget.node.id, { parentId: targetSuiteId });
              toast.success(t("Moved suite “{0}”", { 0: String(moveTarget.node.name) }));
            } else {
              await testCasesApi.update(project.id, moveTarget.id, { suiteId: targetSuiteId });
              toast.success(t("Test case moved"));
            }
            onChanged();
          } catch (e) {
            toast.error(t("Couldn't move"), { description: errorMessage(e) });
          }
        }}
      />
    </div>
  );
}
