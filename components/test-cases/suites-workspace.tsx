"use client";
import * as React from "react";
import { toast } from "sonner";
import { Archive, ChevronsDownUp, ChevronsUpDown, FolderPlus, Layers, ListTree, Loader2, SearchX, Tag, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tooltip } from "@/components/ui/tooltip";
import { EmptyState, ListSkeleton, SearchInput } from "@/components/shared/primitives";
import { usePlanAllows } from "@/components/shared/plan-lock";
import { ResizableSplit } from "@/components/shared/resizable-split";
import { CiRunDialog } from "@/components/executions/ci-run-dialog";
import { errorMessage } from "@/lib/api/client";
import type { ApiProject } from "@/lib/api/projects.api";
import { type ApiSuite, suitesApi, testCasesApi } from "@/lib/api/test-management.api";
import { type CaseRow, toRow } from "@/lib/test-cases/case-row";
import { automatedTree, buildSuiteTree, flattenTree, matchingTree, type ShownSuite, type SuiteNode, wholeTree } from "@/lib/test-cases/suite-tree";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";
import { ArchiveList } from "./archive-list";
import { CaseDetail, type CaseToMove } from "./case-detail";
import { MoveSuiteDialog } from "./move-suite-dialog";
import { type Adding, NewSuiteForm, NO_SUITE, NoSuiteRow, SuiteRows, type TreeActions, type TreeFilter, type TreeState } from "./test-tree";

/** Up to this many matches are loaded at once and shown opened; more of them wait for a click on their suite. */
const FOUND_AT_ONCE = 200;

/** Where the tests that match the filter are. */
type Matches = { key: string; filter: TreeFilter; total: number; noSuite: number; counts: Map<string, number>; rows: Map<string, CaseRow[]> | null };

type Pane = { kind: "case"; id: string } | { kind: "archive" } | null;

/** What was open, per project, so that going to the table and back does not close the tree. */
const openedBefore = new Map<string, Set<string>>();

/** An import makes one folder that holds everything: closed, it says nothing. */
function firstFolders(tree: SuiteNode[]) {
  const open = new Set<string>();
  for (let level = tree; level.length === 1 && level[0].kind === "folder" && level[0].children.length; level = level[0].children) open.add(level[0].id);
  return open;
}

/** Folders, suites and tests of a project in one tree, with the picked test beside it. */
export function SuitesWorkspace({
  project,
  suites,
  canEdit,
  version,
  tag,
  onTag,
  onOpenTags,
  onChanged,
  onOpenDetails,
}: {
  project: ApiProject;
  /** null while they load */
  suites: ApiSuite[] | null;
  canEdit: boolean;
  version: number;
  /** Only tests with this tag. */
  tag: string | null;
  onTag: (tag: string | null) => void;
  onOpenTags: () => void;
  onChanged: () => void;
  onOpenDetails: (id: string) => void;
}) {
  const tree = React.useMemo(() => buildSuiteTree(suites ?? []), [suites]);
  const nodes = React.useMemo(() => new Map(flattenTree(tree).map((n) => [n.id, n])), [tree]);
  const ciAllowed = usePlanAllows("team");
  const ciSuites = React.useMemo(() => new Set(ciAllowed ? flattenTree(automatedTree(suites ?? [])).map((s) => s.id) : []), [suites, ciAllowed]);

  const [search, setSearch] = React.useState("");
  const [q, setQ] = React.useState("");
  const [matches, setMatches] = React.useState<Matches | null>(null);
  const [opened, setOpened] = React.useState<Set<string> | null>(() => openedBefore.get(project.id) ?? null);
  /** Suites the person opened or closed among the matches. */
  const [flipped, setFlipped] = React.useState<{ key: string; open: Map<string, boolean> }>({ key: "", open: new Map() });

  const [pane, setPane] = React.useState<Pane>(null);
  const [newCaseId, setNewCaseId] = React.useState<string | null>(null);
  const editing = React.useRef(false);

  const [adding, setAdding] = React.useState<Adding | null>(null);
  const [renaming, setRenaming] = React.useState<string | null>(null);
  const [newTestIn, setNewTestIn] = React.useState<string | null>(null);
  const [toDelete, setToDelete] = React.useState<SuiteNode | null>(null);
  const [moveTarget, setMoveTarget] = React.useState<({ kind: "case" } & CaseToMove) | { kind: "suite"; node: SuiteNode } | null>(null);
  const [ciSuite, setCiSuite] = React.useState<string | null>(null);
  const [ciTest, setCiTest] = React.useState<{ id: string; code: string; title: string } | null>(null);
  const [deleteUnsuitedOpen, setDeleteUnsuitedOpen] = React.useState(false);
  const [deletingUnsuited, setDeletingUnsuited] = React.useState(false);

  React.useEffect(() => {
    const timer = setTimeout(() => setQ(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  React.useEffect(() => {
    if (opened) openedBefore.set(project.id, opened);
  }, [opened, project.id]);

  // The whole project is searched, whatever is open: a tag belongs to tests of any suite.
  const filtered = !!(q || tag);
  const key = `${q}|${tag ?? ""}`;
  React.useEffect(() => {
    let alive = true;
    const filter = { q: q || undefined, tags: tag ? [tag] : undefined };
    Promise.all([
      testCasesApi.perSuite(project.id, filter),
      q || tag ? testCasesApi.list(project.id, { ...filter, sort: "number", pageSize: FOUND_AT_ONCE }) : null,
    ])
      .then(([where, first]) => {
        if (!alive) return;
        let rows: Matches["rows"] = null;
        if (first && first.meta.total <= FOUND_AT_ONCE) {
          rows = new Map();
          for (const c of first.data) rows.set(c.suite?.id ?? NO_SUITE, [...(rows.get(c.suite?.id ?? NO_SUITE) ?? []), toRow(c)]);
        }
        setMatches({ key, filter: { q, tag }, total: where.total, noSuite: where.noSuite, counts: new Map(where.suites.map((s) => [s.id, s.count])), rows });
      })
      .catch((e) => alive && toast.error(t("Couldn't load test cases"), { description: errorMessage(e) }));
    return () => {
      alive = false;
    };
  }, [project.id, q, tag, key, version]);

  // while a new filter is being looked up, the tree still shows what the last one found
  const shownFilter = matches && filtered ? matches.filter : { q: "", tag: null };
  const byMatches = !!(shownFilter.q || shownFilter.tag);
  const shown = React.useMemo(
    () => (byMatches && matches ? matchingTree(tree, matches.counts, matches.filter.tag ? "" : matches.filter.q) : wholeTree(tree)),
    [byMatches, matches, tree],
  );
  const found = byMatches ? (matches?.rows ?? null) : null;
  const nowOpen = opened ?? firstFolders(tree);

  const isOpen = (s: ShownSuite) => {
    if (!byMatches) return nowOpen.has(s.id);
    // few matches are all in sight; of many, only the folders on the way to them
    return (flipped.key === matches!.key ? flipped.open.get(s.id) : undefined) ?? (!s.whole && (!!found || !s.own));
  };
  const noSuiteOpen = byMatches ? ((flipped.key === matches!.key ? flipped.open.get(NO_SUITE) : undefined) ?? !!found) : nowOpen.has(NO_SUITE);

  const toggle = (id: string, open: boolean) => {
    if (byMatches)
      return setFlipped((f) => {
        const next = new Map(f.key === matches!.key ? f.open : []);
        return { key: matches!.key, open: next.set(id, open) };
      });
    const next = new Set(nowOpen);
    if (open) next.add(id);
    else next.delete(id);
    setOpened(next);
  };
  /** Shows a suite of the unfiltered tree, opened: something is about to be added to it. */
  const reveal = (id: string) => {
    if (!byMatches) return toggle(id, true);
    clearFilter();
    const next = new Set(nowOpen).add(id);
    for (let up = nodes.get(id)?.parentId; up; up = nodes.get(up)?.parentId) next.add(up);
    setOpened(next);
  };
  const clearFilter = () => {
    setSearch("");
    setQ("");
    onTag(null);
  };

  /** An unsaved text must not vanish because of a click elsewhere. */
  const free = () => {
    if (editing.current) toast(t("Save or cancel your edits first"));
    return !editing.current;
  };
  const onEditing = React.useCallback((now: boolean) => {
    editing.current = now;
    if (now) setNewCaseId(null);
  }, []);
  const pick = (id: string) => {
    if (free()) setPane({ kind: "case", id });
  };

  const failed = (title: string) => (e: unknown) => void toast.error(title, { description: errorMessage(e) });

  const actions: TreeActions = {
    toggle,
    pick,
    openDetails: onOpenDetails,
    startAdding: (a) => {
      setAdding(a);
      if (a.parentId) reveal(a.parentId);
    },
    cancelAdding: () => setAdding(null),
    createSuite: async (name) => {
      if (!adding) return;
      try {
        const s = await suitesApi.create(project.id, { name, parentId: adding.parentId, kind: adding.kind });
        setAdding(null);
        setOpened((prev) => new Set(prev ?? nowOpen).add(s.id)); // shows where its first test goes
        onChanged();
        toast.success(t("{0} “{1}” created", { 0: adding.kind === "folder" ? t("Folder") : adding.parentId ? t("Sub-suite") : t("Suite"), 1: s.name }));
      } catch (e) {
        failed(t("Couldn't create"))(e);
      }
    },
    startRenaming: setRenaming,
    rename: (id, name) => {
      setRenaming(null);
      if (nodes.get(id)?.name !== name) suitesApi.update(project.id, id, { name }).then(onChanged, failed(t("Couldn't rename the suite")));
    },
    move: (id) => setMoveTarget({ kind: "suite", node: nodes.get(id)! }),
    moveToTop: (id) => void suitesApi.update(project.id, id, { parentId: null }).then(onChanged, failed(t("Couldn't move"))),
    // the suite as it is, not only what the filter shows of it
    remove: (id) => setToDelete(nodes.get(id)!),
    removeUnsuited: () => setDeleteUnsuitedOpen(true),
    runOnCi: setCiSuite,
    startNewTest: (suiteId) => {
      if (suiteId && !free()) return;
      setNewTestIn(suiteId);
      if (suiteId) reveal(suiteId);
    },
    createTest: async (suiteId, title) => {
      if (title.length < 3) return void toast.error(t("Test title must be at least 3 characters"));
      try {
        const created = await testCasesApi.create(project.id, {
          title,
          suiteId: suiteId === NO_SUITE ? null : suiteId,
          steps: [{ action: "Describe the first step", expected: "Describe the expected result" }],
        });
        setNewTestIn(null);
        setNewCaseId(created.id);
        setPane({ kind: "case", id: created.id });
        onChanged();
      } catch (e) {
        failed(t("Couldn't create the test"))(e);
      }
    },
  };

  const deleteSuite = async (node: SuiteNode) => {
    try {
      await suitesApi.remove(project.id, node.id);
      setToDelete(null);
      onChanged();
      toast.success(t("Deleted suite “{0}”", { 0: node.name }), { description: node.total ? t("{0} test case{1} deleted.", { 0: String(node.total), 1: node.total === 1 ? "" : "s" }) : undefined });
    } catch (e) {
      failed(t("Couldn't delete the suite"))(e);
    }
  };

  const deleteUnsuited = async () => {
    setDeletingUnsuited(true);
    try {
      const res = await testCasesApi.deleteUnsuited(project.id);
      setDeleteUnsuitedOpen(false);
      onChanged();
      toast.success(t("Deleted {0} test case{1} from “No suite”", { 0: String(res.deleted), 1: res.deleted === 1 ? "" : "s" }));
    } catch (e) {
      failed(t("Couldn't delete test cases"))(e);
    } finally {
      setDeletingUnsuited(false);
    }
  };

  const noSuite = matches?.noSuite ?? 0;
  const folders = flattenTree(tree).filter((n) => n.children.length);
  const allOpen = folders.every((n) => nowOpen.has(n.id));
  const state: TreeState = { projectId: project.id, version, filter: shownFilter, found, isOpen, activeId: pane?.kind === "case" ? pane.id : null, canEdit, ciSuites, adding, renaming, newTestIn };
  const addRoot = (kind: Adding["kind"]) => {
    clearFilter();
    setOpened(new Set(nowOpen)); // a second root must not close the first one
    actions.startAdding({ parentId: null, kind });
  };

  const treePane = (
    <section key="tree" aria-label={t("Tests")} className="@container flex h-full min-h-0 min-w-0 flex-col">
      <div className="flex h-14 shrink-0 items-center gap-2 border-b border-border px-3">
        <SearchInput value={search} onChange={setSearch} placeholder={t("Search suites and tests…")} className="min-w-0 max-w-md flex-1" />
        {tag ? (
          <span className="flex h-8 min-w-0 shrink items-center rounded-lg border border-primary/40 bg-primary-soft text-xs font-medium text-primary dark:text-ring">
            <button type="button" onClick={onOpenTags} className="flex min-w-0 items-center gap-1.5 self-stretch pl-2.5" aria-label={t("Filtered by tag {0}", { 0: tag })}>
              <Tag className="size-3.5 shrink-0" /> <span className="max-w-40 truncate">{tag}</span>
            </button>
            <button type="button" onClick={() => onTag(null)} className="flex items-center self-stretch px-2" aria-label={t("Clear the tag filter")}><X className="size-3.5" /></button>
          </span>
        ) : (
          <Button size="sm" variant="secondary" className="shrink-0" onClick={onOpenTags}><Tag /> {t("Tags")}</Button>
        )}
        <div className="ml-auto flex shrink-0 items-center gap-0.5">
          {folders.length > 0 && !byMatches && (
            <Tooltip content={allOpen ? t("Collapse all") : t("Show all suites")}>
              <Button size="icon-xs" variant="ghost" onClick={() => setOpened(allOpen ? new Set() : new Set([...nowOpen, ...folders.map((n) => n.id)]))} aria-label={allOpen ? t("Collapse all") : t("Show all suites")}>
                {allOpen ? <ChevronsDownUp /> : <ChevronsUpDown />}
              </Button>
            </Tooltip>
          )}
        </div>
      </div>

      {/* relative: the hidden labels of the rows must scroll with the tree, not make the page longer */}
      <div className="relative min-h-0 flex-1 overflow-y-auto p-2" aria-busy={filtered && matches?.key !== key}>
        <p className="sr-only" role="status">{byMatches && matches ? t("{0} matching tests", { 0: matches.total }) : ""}</p>
        {byMatches && matches && (
          <p className="flex items-center justify-between gap-3 px-2 pb-2 text-xs text-muted-foreground" aria-hidden>
            <span>{matches.total === 1 ? t("1 matching test in the whole project") : t("{0} matching tests in the whole project", { 0: matches.total })}</span>
            {filtered && matches.key !== key && <Loader2 className="size-3.5 animate-spin" />}
          </p>
        )}
        {suites === null ? (
          <ListSkeleton rows={6} />
        ) : byMatches && !shown.length && !noSuite ? (
          <EmptyState icon={<SearchX />} title={t("No tests found")} description={t("Nothing in this project matches the search and tag.")} action={<Button size="sm" variant="secondary" onClick={clearFilter}>{t("Clear filters")}</Button>} />
        ) : !byMatches && !shown.length && !noSuite && !adding && newTestIn !== NO_SUITE ? (
          <EmptyState
            icon={<Layers />}
            title={t("No tests yet")}
            description={canEdit ? t("Make a suite and add tests to it, or import the ones you have.") : t("Nothing here yet.")}
            action={canEdit ? <Button size="sm" onClick={() => addRoot("suite")}><ListTree /> {t("New suite")}</Button> : undefined}
          />
        ) : (
          <ul>
            <SuiteRows nodes={shown} depth={0} state={state} actions={actions} />
            {adding && adding.parentId === null && <li className="flex min-h-9 items-center px-2"><NewSuiteForm adding={adding} actions={actions} /></li>}
            {(noSuite > 0 || newTestIn === NO_SUITE) && <NoSuiteRow count={noSuite} open={noSuiteOpen} state={state} actions={actions} />}
          </ul>
        )}
      </div>

      <div className="flex h-12 shrink-0 items-center gap-1 border-t border-border px-2">
        {canEdit && (
          <>
            <Button size="xs" variant="ghost" onClick={() => addRoot("folder")}><FolderPlus /> {t("New folder")}</Button>
            <Button size="xs" variant="ghost" onClick={() => addRoot("suite")}><ListTree /> {t("New suite")}</Button>
          </>
        )}
        <Button size="xs" variant="ghost" className="ml-auto" aria-pressed={pane?.kind === "archive"} onClick={() => free() && setPane(pane?.kind === "archive" ? null : { kind: "archive" })}>
          <Archive /> {t("Archive")}
        </Button>
      </div>
    </section>
  );

  const sidePane = pane && (
    <div key="side" className="flex h-full min-h-0 flex-col">
      {pane.kind === "archive" ? (
        <ArchiveList project={project} canEdit={canEdit} version={version} onChanged={onChanged} onClose={() => setPane(null)} />
      ) : (
        <CaseDetail
          key={pane.id}
          project={project}
          caseId={pane.id}
          canEdit={canEdit}
          version={version}
          startEditing={newCaseId === pane.id}
          onEditing={onEditing}
          onPick={(id) => setPane({ kind: "case", id })}
          onClose={() => setPane(null)}
          onMove={(c) => setMoveTarget({ kind: "case", ...c })}
          onRunOnCi={ciAllowed ? setCiTest : undefined}
          onChanged={onChanged}
          onOpenDetails={onOpenDetails}
        />
      )}
    </div>
  );

  return (
    <div className="h-[calc(100dvh-16.375rem)] min-h-[35rem] overflow-hidden rounded-xl border border-border bg-surface">
      {/* one split with or without the side pane, so that opening a test keeps the tree where it was */}
      <ResizableSplit
        storageKey="test-tree"
        className="h-full"
        panes={[
          { minWidth: 320, className: cn("min-h-0", sidePane && "hidden lg:block") },
          { defaultWidth: 600, minWidth: 380, maxWidth: 1100, className: "min-h-0 flex-1 lg:max-w-[70%] lg:flex-none" },
        ]}
      >
        {sidePane ? [treePane, sidePane] : [treePane]}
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
              {t("This will delete all {0} test case{1} currently not assigned to any suite (restorable via history/API).", { 0: String(noSuite), 1: noSuite === 1 ? "" : "s" })}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDeleteUnsuitedOpen(false)} disabled={deletingUnsuited}>{t("Cancel")}</Button>
            <Button variant="destructive" onClick={() => void deleteUnsuited()} disabled={deletingUnsuited}>
              {deletingUnsuited ? <Loader2 className="animate-spin" /> : <Trash2 />} {t("Delete all")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <CiRunDialog open={!!ciSuite} onOpenChange={(v) => !v && setCiSuite(null)} projectId={project.id} suiteIds={ciSuite ? [ciSuite] : []} />
      <CiRunDialog open={!!ciTest} onOpenChange={(v) => !v && setCiTest(null)} projectId={project.id} test={ciTest ?? undefined} />
      <MoveSuiteDialog
        open={!!moveTarget}
        onOpenChange={(v) => !v && setMoveTarget(null)}
        title={moveTarget?.kind === "suite" ? t("Move suite “{0}”", { 0: moveTarget.node.name }) : t("Move “{0}”", { 0: moveTarget?.title ?? "test case" })}
        description={moveTarget?.kind === "suite" ? t("Choose a parent suite or move it to top level.") : t("Choose a suite or sub-suite from the tree.")}
        suites={suites ?? []}
        rootLabel={moveTarget?.kind === "suite" ? t("Top level (root suite)") : t("No suite")}
        currentSuiteId={moveTarget?.kind === "suite" ? moveTarget.node.parentId : moveTarget?.suiteId}
        disabledSuiteIds={moveTarget?.kind === "suite" ? new Set(flattenTree([moveTarget.node]).map((x) => x.id)) : undefined}
        accentColor={project.color}
        onConfirm={async (targetSuiteId) => {
          if (!moveTarget) return;
          try {
            if (moveTarget.kind === "suite") {
              await suitesApi.update(project.id, moveTarget.node.id, { parentId: targetSuiteId });
              toast.success(t("Moved suite “{0}”", { 0: moveTarget.node.name }));
            } else {
              await testCasesApi.update(project.id, moveTarget.id, { suiteId: targetSuiteId });
              toast.success(t("Test case moved"));
            }
            onChanged();
          } catch (e) {
            failed(t("Couldn't move"))(e);
          }
        }}
      />
    </div>
  );
}
