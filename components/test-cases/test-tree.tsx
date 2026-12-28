"use client";
import * as React from "react";
import { ChevronRight, Eye, FolderClosed, FolderInput, FolderOpen, FolderPlus, FolderX, Hand, ListTree, Loader2, MoreHorizontal, Pencil, Play, Plus, Trash2, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/controls";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Kbd } from "@/components/ui/input";
import { Tooltip } from "@/components/ui/tooltip";
import { PriorityIndicator, ResultIcon } from "@/components/shared/status";
import { errorMessage } from "@/lib/api/client";
import { testCasesApi } from "@/lib/api/test-management.api";
import { getCached, setCached } from "@/lib/cache/swr-cache";
import { type CaseRow, toRow } from "@/lib/test-cases/case-row";
import type { ShownSuite } from "@/lib/test-cases/suite-tree";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";

/** The place of tests that are in no suite. */
export const NO_SUITE = "none";
/** Tests of one suite loaded at a time. */
const PAGE = 100;

export type Adding = { parentId: string | null; kind: "folder" | "suite" };
export type TreeFilter = { q: string; tag: string | null };

/** What the rows of the tree can do; the workspace does it. */
export type TreeActions = {
  toggle: (id: string, open: boolean) => void;
  pick: (caseId: string) => void;
  openDetails: (caseId: string) => void;
  startAdding: (a: Adding) => void;
  cancelAdding: () => void;
  createSuite: (name: string) => Promise<void>;
  startRenaming: (id: string | null) => void;
  rename: (id: string, name: string) => void;
  move: (id: string) => void;
  moveToTop: (id: string) => void;
  remove: (id: string) => void;
  removeUnsuited: () => void;
  runOnCi: (id: string) => void;
  startNewTest: (suiteId: string | null) => void;
  createTest: (suiteId: string, title: string) => Promise<void>;
};

export type TreeState = {
  projectId: string;
  version: number;
  filter: TreeFilter;
  /** Every match, when there are few enough to have been loaded at once. */
  found: Map<string, CaseRow[]> | null;
  isOpen: (s: ShownSuite) => boolean;
  activeId: string | null;
  canEdit: boolean;
  /** Suites with automated tests, when the plan may run them on GitHub. */
  ciSuites: Set<string>;
  adding: Adding | null;
  renaming: string | null;
  newTestIn: string | null;
};

/** One step of depth, with the line that leads down from the suite above. */
function Guides({ depth }: { depth: number }) {
  return Array.from({ length: depth }, (_, i) => (
    <span key={i} aria-hidden className="relative w-5 shrink-0 self-stretch before:absolute before:inset-y-0 before:left-2.5 before:w-px before:bg-border" />
  ));
}

const ROW = "group flex min-h-9 w-full items-center gap-1 pl-2 pr-2 transition-colors";
const countLabel = (n: number) => (n === 1 ? t("1 test") : t("{0} tests", { 0: n }));

export function SuiteRows({ nodes, depth, state, actions }: { nodes: ShownSuite[]; depth: number; state: TreeState; actions: TreeActions }) {
  return nodes.map((n) => <SuiteRow key={n.id} node={n} depth={depth} state={state} actions={actions} />);
}

function SuiteRow({ node: n, depth, state, actions }: { node: ShownSuite; depth: number; state: TreeState; actions: TreeActions }) {
  const open = state.isOpen(n);
  const Icon = n.kind === "folder" ? (open ? FolderOpen : FolderClosed) : ListTree;
  const adding = state.adding?.parentId === n.id ? state.adding : null;
  const filtered = !!(state.filter.q || state.filter.tag);
  // the file its tests come from (Testomat.io import)
  const file = /\(([^()]+\.[a-z]+)\)$/.exec(n.description)?.[1];

  return (
    <li>
      <div className={cn(ROW, "rounded-md hover:bg-hover")}>
        <Guides depth={depth} />
        {state.renaming === n.id ? (
          <NameForm initial={n.name} label={t("Rename")} onSubmit={(name) => actions.rename(n.id, name)} onCancel={() => actions.startRenaming(null)} submitOnBlur />
        ) : (
          <button type="button" aria-expanded={open} onClick={() => actions.toggle(n.id, !open)} className="flex min-w-0 flex-1 items-center gap-2 self-stretch text-left text-sm">
            <ChevronRight className={cn("size-3.5 w-5 shrink-0 text-muted-foreground transition-transform motion-reduce:transition-none", open && "rotate-90")} />
            <Icon className={cn("size-4 shrink-0", n.kind === "folder" ? "text-primary" : "text-muted-foreground")} />
            <span className="truncate font-medium" title={n.name}>{n.name}</span>
            {file && <span className="hidden min-w-0 shrink-[2] truncate font-mono text-2xs text-faint @3xl:inline" title={file}>{file}</span>}
          </button>
        )}
        {state.canEdit && state.renaming !== n.id && <SuiteMenu node={n} state={state} actions={actions} />}
        <span className="tabular min-w-16 shrink-0 whitespace-nowrap text-right text-xs text-muted-foreground">{countLabel(n.total)}</span>
      </div>
      {open && (
        <ul>
          <SuiteRows nodes={n.children} depth={depth + 1} state={state} actions={actions} />
          {adding && (
            <li className={ROW}>
              <Guides depth={depth + 1} />
              <NewSuiteForm adding={adding} actions={actions} />
            </li>
          )}
          {n.own > 0 && <SuiteCases key={`${state.filter.q}|${state.filter.tag}`} suiteId={n.id} whole={n.whole} count={n.own} depth={depth + 1} state={state} actions={actions} />}
          {!n.own && !n.children.length && !adding && (
            <li className={cn(ROW, "text-xs text-faint")}>
              <Guides depth={depth + 1} />
              <span className="pl-1.5">{n.kind === "folder" ? t("This folder is empty.") : t("No tests here yet.")}</span>
            </li>
          )}
          {state.canEdit && !filtered && n.kind === "suite" && <NewTest suiteId={n.id} depth={depth + 1} state={state} actions={actions} />}
        </ul>
      )}
    </li>
  );
}

/** Tests that are in no suite, below the suites. */
export function NoSuiteRow({ count, open, state, actions }: { count: number; open: boolean; state: TreeState; actions: TreeActions }) {
  const filtered = !!(state.filter.q || state.filter.tag);
  return (
    <li>
      <div className={cn(ROW, "rounded-md hover:bg-hover")}>
        <button type="button" aria-expanded={open} onClick={() => actions.toggle(NO_SUITE, !open)} className="flex min-w-0 flex-1 items-center gap-2 self-stretch text-left text-sm">
          <ChevronRight className={cn("size-3.5 w-5 shrink-0 text-muted-foreground transition-transform motion-reduce:transition-none", open && "rotate-90")} />
          <FolderX className="size-4 shrink-0 text-muted-foreground" />
          <span className="truncate font-medium">{t("No suite")}</span>
        </button>
        {state.canEdit && !filtered && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="icon-xs" variant="ghost" className="reveal-on-hover data-[state=open]:opacity-100" aria-label={t("Actions for {0}", { 0: t("No suite") })}><MoreHorizontal /></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" onCloseAutoFocus={focusNameForm}>
              <DropdownMenuItem onSelect={() => actions.startNewTest(NO_SUITE)}><Plus /> {t("New test case")}</DropdownMenuItem>
              {count > 0 && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant="destructive" onSelect={actions.removeUnsuited}><Trash2 /> {t("Delete all")}</DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        <span className="tabular min-w-16 shrink-0 whitespace-nowrap text-right text-xs text-muted-foreground">{countLabel(count)}</span>
      </div>
      {open && (
        <ul>
          {count > 0 && <SuiteCases key={`${state.filter.q}|${state.filter.tag}`} suiteId={NO_SUITE} whole={false} count={count} depth={1} state={state} actions={actions} />}
          {state.canEdit && !filtered && <NewTest suiteId={NO_SUITE} depth={1} state={state} actions={actions} />}
        </ul>
      )}
    </li>
  );
}

function SuiteMenu({ node: n, state, actions }: { node: ShownSuite; state: TreeState; actions: TreeActions }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="icon-xs" variant="ghost" className="reveal-on-hover data-[state=open]:opacity-100" aria-label={t("Actions for {0}", { 0: n.name })}><MoreHorizontal /></Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" onCloseAutoFocus={focusNameForm}>
        {n.kind === "folder" ? (
          <>
            <DropdownMenuItem onSelect={() => actions.startAdding({ parentId: n.id, kind: "suite" })}><ListTree /> {t("New suite")}</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => actions.startAdding({ parentId: n.id, kind: "folder" })}><FolderPlus /> {t("New sub-folder")}</DropdownMenuItem>
          </>
        ) : (
          <>
            <DropdownMenuItem onSelect={() => actions.startNewTest(n.id)}><Plus /> {t("New test case")}</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => actions.startAdding({ parentId: n.id, kind: "suite" })}><ListTree /> {t("New sub-suite")}</DropdownMenuItem>
          </>
        )}
        {state.ciSuites.has(n.id) && <DropdownMenuItem onSelect={() => actions.runOnCi(n.id)}><Play /> {t("Run on GitHub CI")}</DropdownMenuItem>}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => actions.startRenaming(n.id)}><Pencil /> {t("Rename")}</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => actions.move(n.id)}><FolderInput /> {t("Move to…")}</DropdownMenuItem>
        {n.parentId && <DropdownMenuItem onSelect={() => actions.moveToTop(n.id)}><FolderOpen /> {t("Move to top level")}</DropdownMenuItem>}
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={() => actions.remove(n.id)}><Trash2 /> {t("Delete…")}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** The tests of an open suite, asked for when it is opened. */
function SuiteCases({ suiteId, whole, count, depth, state, actions }: { suiteId: string; whole: boolean; count: number; depth: number; state: TreeState; actions: TreeActions }) {
  const { projectId, version, filter } = state;
  // the filter found this suite by its name: all of it is shown
  const q = whole ? "" : filter.q;
  const given = whole ? undefined : state.found?.get(suiteId);
  const cacheKey = `tree:${projectId}:${suiteId}:${q}:${filter.tag ?? ""}`;
  const [loaded, setLoaded] = React.useState<{ rows: CaseRow[]; total: number } | null>(() => getCached(cacheKey) ?? null);
  const [pages, setPages] = React.useState(() => Math.max(1, Math.ceil((loaded?.rows.length ?? 0) / PAGE)));
  const [error, setError] = React.useState("");
  const [more, setMore] = React.useState(false);
  const skip = !!given || (!whole && !!state.found);

  React.useEffect(() => {
    if (skip) return;
    let alive = true;
    Promise.all(
      Array.from({ length: pages }, (_, i) =>
        testCasesApi.list(projectId, {
          suiteId,
          direct: suiteId === NO_SUITE ? undefined : true,
          q: q || undefined,
          tags: filter.tag ? [filter.tag] : undefined,
          sort: "number",
          page: i + 1,
          pageSize: PAGE,
        }),
      ),
    )
      .then((res) => {
        if (!alive) return;
        const next = { rows: res.flatMap((r) => r.data.map(toRow)), total: res[0].meta.total };
        setCached(cacheKey, next);
        setLoaded(next);
        setError("");
      })
      .catch((e) => alive && setError(errorMessage(e)))
      .finally(() => alive && setMore(false));
    return () => {
      alive = false;
    };
  }, [skip, projectId, suiteId, q, filter.tag, pages, version, cacheKey]);

  const rows = given ?? loaded?.rows;
  const total = given ? given.length : (loaded?.total ?? count);
  if (error && !rows)
    return (
      <li className={cn(ROW, "text-xs text-fail")} role="alert">
        <Guides depth={depth} /> <span className="pl-1.5">{t("Couldn't load test cases")}: {error}</span>
      </li>
    );
  if (!rows)
    return Array.from({ length: Math.min(count, 4) }, (_, i) => (
      <li key={i} className={ROW} aria-hidden>
        <Guides depth={depth} /> <Skeleton className="ml-1.5 h-4" style={{ width: `${55 - (i % 3) * 10}%` }} />
      </li>
    ));
  return (
    <>
      {rows.map((r) => <CaseLine key={r.id} row={r} depth={depth} active={state.activeId === r.id} tag={filter.tag ?? undefined} actions={actions} />)}
      {total > rows.length && (
        <li className={ROW}>
          <Guides depth={depth} />
          <Button size="xs" variant="ghost" disabled={more} onClick={() => { setMore(true); setPages((p) => p + 1); }}>
            {more && <Loader2 className="animate-spin" />} {t("Show {0} more", { 0: Math.min(PAGE, total - rows.length) })}
          </Button>
        </li>
      )}
    </>
  );
}

function CaseLine({ row: r, depth, active, tag, actions }: { row: CaseRow; depth: number; active: boolean; tag?: string; actions: TreeActions }) {
  // the tag people filter by must be one of the two that are shown
  const tags = tag && r.tags.includes(tag) ? [tag, ...r.tags.filter((name) => name !== tag)] : r.tags;
  const how = r.automated ? t("Automated") : t("Manual");
  return (
    <li className={cn(ROW, "rounded-md", active ? "bg-primary-soft shadow-[inset_2px_0_0_var(--primary)]" : "hover:bg-hover")}>
      <Guides depth={depth} />
      <button type="button" aria-current={active || undefined} onClick={() => actions.pick(r.id)} className="flex min-w-0 flex-1 items-center gap-2 self-stretch pl-1 text-left text-sm">
        <ResultIcon result={r.lastResult} />
        <span className="shrink-0" title={how}>
          {r.automated ? <Zap className="size-3.5 text-primary" /> : <Hand className="size-3.5 text-faint" />}
          <span className="sr-only">{how}</span>
        </span>
        <span className={cn("truncate", active && "font-medium", r.status === "Deprecated" && "text-faint line-through")} title={r.title}>{r.title}</span>
      </button>
      <Tooltip content={t("Open details")}>
        <Button size="icon-xs" variant="ghost" className="reveal-on-hover text-faint" onClick={() => actions.openDetails(r.id)} aria-label={t("Open {0} details", { 0: r.code })}><Eye /></Button>
      </Tooltip>
      {tags.length > 0 && (
        <span className="mr-2 hidden shrink-0 items-center gap-1 @2xl:flex">
          {tags.slice(0, 2).map((tag) => <span key={tag} title={tag} className="max-w-28 truncate rounded-tag bg-elevated px-2 text-2xs leading-5 text-muted-foreground">@{tag}</span>)}
          {tags.length > 2 && <span className="text-2xs text-faint" title={tags.slice(2).join(", ")}>+{tags.length - 2}</span>}
        </span>
      )}
      <PriorityIndicator priority={r.priority} showLabel={false} />
      <span className="hidden w-[4.75rem] shrink-0 text-right font-mono text-2xs text-faint @md:inline">{r.code}</span>
    </li>
  );
}

/** "New test" at the end of an open suite. */
function NewTest({ suiteId, depth, state, actions }: { suiteId: string; depth: number; state: TreeState; actions: TreeActions }) {
  const writing = state.newTestIn === suiteId;
  return (
    <li className={ROW}>
      <Guides depth={depth} />
      {writing ? (
        <NameForm label={t("Title of the new test")} placeholder={t("Title of the new test, then Enter")} maxLength={300} onSubmit={(title) => actions.createTest(suiteId, title)} onCancel={() => actions.startNewTest(null)} />
      ) : (
        <button type="button" onClick={() => actions.startNewTest(suiteId)} className="flex min-w-0 items-center gap-2 self-stretch rounded-md px-1 text-[0.8125rem] text-muted-foreground transition hover:text-foreground">
          <Plus className="size-3.5" /> {t("New test")}
        </button>
      )}
    </li>
  );
}

export function NewSuiteForm({ adding, actions }: { adding: Adding; actions: TreeActions }) {
  const label = adding.kind === "folder" ? t("Folder name") : adding.parentId ? t("Name of the suite inside") : t("Suite name");
  return <NameForm label={label} placeholder={label} onSubmit={actions.createSuite} onCancel={actions.cancelAdding} />;
}

/** One line of text in the tree: Enter saves, Escape or leaving it empty gives up. */
/** A closing menu gives the focus back to its button; when the choice opened a name form, the form gets it. */
function focusNameForm(e: Event) {
  const input = document.querySelector<HTMLInputElement>("[data-name-form] input");
  if (!input) return;
  e.preventDefault();
  input.focus();
  input.select();
}

function NameForm({
  initial = "",
  label,
  placeholder,
  maxLength = 120,
  submitOnBlur,
  onSubmit,
  onCancel,
}: {
  initial?: string;
  label: string;
  placeholder?: string;
  maxLength?: number;
  submitOnBlur?: boolean;
  onSubmit: (value: string) => void | Promise<void>;
  onCancel: () => void;
}) {
  const [value, setValue] = React.useState(initial);
  const [busy, setBusy] = React.useState(false);
  const done = React.useRef(false);
  const submit = async () => {
    if (done.current || !value.trim()) return;
    done.current = true;
    setBusy(true);
    await onSubmit(value.trim());
    // still here: it was refused, so let the person correct it
    done.current = false;
    setBusy(false);
  };
  return (
    <form
      data-name-form
      className="flex min-w-0 flex-1 items-center gap-2 py-1"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <input
        autoFocus
        aria-label={label}
        value={value}
        readOnly={busy}
        maxLength={maxLength}
        placeholder={placeholder}
        onChange={(e) => setValue(e.target.value)}
        onBlur={() => (submitOnBlur && value.trim() ? void submit() : !value.trim() && onCancel())}
        onKeyDown={(e) => {
          if (e.key !== "Escape") return;
          e.stopPropagation();
          done.current = true;
          onCancel();
        }}
        className="h-7 min-w-0 flex-1 rounded-md border border-ring bg-surface px-2 text-[0.8125rem] outline-none placeholder:text-faint"
      />
      {busy ? <Loader2 className="size-3.5 animate-spin text-faint" /> : <Kbd>↵</Kbd>}
    </form>
  );
}
