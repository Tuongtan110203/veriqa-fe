"use client";
import * as React from "react";
import { ChevronDown, ChevronRight, FolderClosed, FolderOpen, FolderX, ListTree, Loader2 } from "lucide-react";
import { Checkbox } from "@/components/ui/controls";
import { SearchInput } from "@/components/shared/primitives";
import { errorMessage } from "@/lib/api/client";
import { type ApiCaseStatus, testCasesApi } from "@/lib/api/test-management.api";
import { flattenTree, looseTests, NO_SUITE_ID, type PickedTests, pickedSuites, type SuiteNode, takeOut, wayTo } from "@/lib/test-cases/suite-tree";
import { t } from "@/lib/i18n";

/** Deprecated tests are never run, so they are not offered. */
const RUNNABLE: ApiCaseStatus[] = ["draft", "in_review", "active"];
/** The most the API gives at once. */
const PAGE = 200;

type Test = { id: string; code: string; title: string; suiteId: string };

/** Folders on the way to a chosen suite, so that it is in sight. */
function parentsOfPicked(tree: SuiteNode[], picked: Set<string>): string[] {
  return tree.flatMap((n) => {
    const below = parentsOfPicked(n.children, picked);
    return below.length || n.children.some((c) => picked.has(c.id)) ? [n.id, ...below] : [];
  });
}

/** Suites whose name matches, with all that is in them, and the way to those `holding` a match. */
const keep = (nodes: SuiteNode[], q: string, holding: Set<string>): SuiteNode[] =>
  nodes.flatMap((n) => {
    if (n.name.toLowerCase().includes(q)) return [n];
    const children = keep(n.children, q, holding);
    return children.length || holding.has(n.id) ? [{ ...n, children }] : [];
  });

async function automatedTests(projectId: string, query: { suiteId?: string; direct?: boolean; q?: string }, all: boolean) {
  const page = (n: number) => testCasesApi.list(projectId, { ...query, automated: true, status: RUNNABLE, sort: "number", page: n, pageSize: PAGE });
  const first = await page(1);
  const pages = all ? Math.ceil(first.meta.total / PAGE) : 1;
  const rest = await Promise.all(Array.from({ length: Math.max(0, pages - 1) }, (_, i) => page(i + 2)));
  const tests = [first, ...rest].flatMap((r) => r.data.map((c): Test => ({ id: c.id, code: c.code, title: c.title, suiteId: c.suite?.id ?? NO_SUITE_ID })));
  return { tests, total: first.meta.total };
}

type Props = {
  tree: SuiteNode[];
  picked: Set<string>;
  empty: string;
} & (
  | { projectId?: undefined; tests?: undefined; onChange: (picked: Set<string>) => void }
  /** With a project the automated tests of each suite can be chosen one by one too. */
  | { projectId: string; tests: PickedTests; onChange: (picked: Set<string>, tests: PickedTests) => void }
);

const NO_TESTS: PickedTests = new Map();

/** Suites to tick. A chosen folder brings everything below it. */
export function SuiteChecklist({ tree, picked, tests = NO_TESTS, projectId, onChange, empty }: Props) {
  const [q, setQ] = React.useState("");
  const [open, setOpen] = React.useState<Set<string>>(() => {
    // one folder at the top (as an import makes it) says nothing: show what is in it
    const start = new Set(parentsOfPicked(tree, picked));
    for (let level = tree.filter((n) => n.id !== NO_SUITE_ID); level.length === 1 && level[0]!.children.length; level = level[0]!.children) start.add(level[0]!.id);
    return start;
  });
  const query = q.trim().toLowerCase();

  // tests of the suites that were opened
  const [lists, setLists] = React.useState<Map<string, Test[] | { error: string }>>(new Map());
  const asked = React.useRef(new Map<string, Promise<Test[]>>());
  const [busy, setBusy] = React.useState(false);
  const load = React.useCallback(
    (suiteId: string) => {
      const known = asked.current.get(suiteId);
      if (known || !projectId) return known ?? Promise.resolve([]);
      const list = automatedTests(projectId, { suiteId, direct: suiteId === NO_SUITE_ID ? undefined : true }, true).then((r) => r.tests);
      asked.current.set(suiteId, list);
      list.then(
        (rows) => setLists((m) => new Map(m).set(suiteId, rows)),
        (e) => {
          asked.current.delete(suiteId); // asked again when the suite is opened again
          setLists((m) => new Map(m).set(suiteId, { error: errorMessage(e) }));
        },
      );
      return list;
    },
    [projectId],
  );
  const listOf = (suiteId: string) => {
    const list = lists.get(suiteId);
    return Array.isArray(list) ? list : undefined;
  };

  // tests that match the words, wherever they are
  const [found, setFound] = React.useState<{ query: string; tests: Test[]; total: number; error?: string } | null>(null);
  React.useEffect(() => {
    if (!projectId || !query) return;
    let alive = true;
    const timer = setTimeout(() => {
      automatedTests(projectId, { q: query.slice(0, 100) }, false).then(
        (r) => alive && setFound({ query, ...r }),
        (e) => alive && setFound({ query, tests: [], total: 0, error: errorMessage(e) }),
      );
    }, 300);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [projectId, query]);
  const matches = query && found?.query === query ? found : null;
  const searching = !!projectId && !!query && !matches;
  const matchesIn = new Map<string, Test[]>();
  for (const test of matches?.tests ?? []) matchesIn.set(test.suiteId, [...(matchesIn.get(test.suiteId) ?? []), test]);

  /** Suites opened or closed by hand among the matches. */
  const [flipped, setFlipped] = React.useState<{ query: string; open: Map<string, boolean> }>({ query: "", open: new Map() });
  const shown = query ? keep(tree, query, new Set(matchesIn.keys())) : tree;

  // suites that hold a test chosen on its own, and the folders they are in
  const partly = new Set(looseTests(tree, picked, tests).flatMap((id) => wayTo(tree, tests.get(id)!).map((n) => n.id)));

  const change = (nextPicked: Set<string>, nextTests: PickedTests) => (projectId ? onChange(nextPicked, nextTests) : (onChange as (p: Set<string>) => void)(nextPicked));
  const flip = (set: Set<string>, id: string) => {
    const next = new Set(set);
    if (!next.delete(id)) next.add(id);
    return next;
  };

  /** Hands over the tests of these suites, at once when they are known. */
  const withTests = async (need: string[], then: (own: (suiteId: string) => string[]) => void) => {
    const ids = (rows?: Test[]) => (rows ?? []).map((x) => x.id);
    if (need.every(listOf)) return then((id) => ids(listOf(id)));
    setBusy(true);
    try {
      const rows = new Map(await Promise.all(need.map(async (id) => [id, await load(id)] as const)));
      then((id) => ids(rows.get(id)));
    } catch {
      setOpen((s) => new Set([...s, ...need])); // the row of the suite says what went wrong
    } finally {
      setBusy(false);
    }
  };
  const exclude = (suiteId: string, testId?: string) => {
    const { need, apply } = takeOut(tree, picked, tests, suiteId, testId);
    void withTests(need, (own) => {
      const next = apply(own);
      change(next.picked, next.tests);
    });
  };

  const pickSuite = (n: SuiteNode, inherited: boolean) => {
    if (inherited) return exclude(n.id);
    if (n.id !== NO_SUITE_ID) {
      const next = flip(picked, n.id);
      if (!projectId) return change(next, tests);
      // what was chosen in it before must not come back when it is unticked
      const inside = new Set(flattenTree([n]).map((x) => x.id));
      return change(new Set([...next].filter((id) => id === n.id || !inside.has(id))), new Map([...tests].filter(([, suite]) => !inside.has(suite))));
    }
    // no suite to send: its tests are chosen one by one
    void withTests([n.id], (own) => {
      const ids = own(n.id);
      const all = ids.every((id) => tests.has(id));
      const next = new Map(tests);
      for (const id of ids) if (all) next.delete(id); else next.set(id, n.id);
      change(picked, next);
    });
  };
  const pickTest = (n: SuiteNode, id: string, covered: boolean) => {
    if (covered) return exclude(n.id, id);
    const next = new Map(tests);
    if (!next.delete(id)) next.set(id, n.id);
    // the last one of a suite: that is the suite
    const own = listOf(n.id);
    const whole = n.id !== NO_SUITE_ID && !!own && own.every((x) => next.has(x.id)) && wayTo(tree, n.id).at(-1)!.children.every((c) => picked.has(c.id));
    if (whole) for (const x of own) next.delete(x.id);
    change(whole ? new Set(picked).add(n.id) : picked, next);
  };

  const row = (n: SuiteNode, depth: number, inherited: boolean): React.ReactNode => {
    const hasTests = !!projectId && n.caseCount > 0;
    // a suite found by its name shows everything in it, once it is opened
    const byName = !!query && n.name.toLowerCase().includes(query);
    const byHand = flipped.query === query ? flipped.open.get(n.id) : undefined;
    const expanded = query ? (byHand ?? (!byName || n.children.length > 0)) : open.has(n.id);
    const checked = inherited || picked.has(n.id);
    const all = n.id === NO_SUITE_ID && !!listOf(n.id)?.length && listOf(n.id)!.every((x) => tests.has(x.id));
    const some = !checked && !all && (partly.has(n.id) || pickedSuites(n.children, picked).length > 0);
    const Icon = n.id === NO_SUITE_ID ? FolderX : n.kind !== "folder" ? ListTree : expanded ? FolderOpen : FolderClosed;
    return (
      <React.Fragment key={n.id}>
        <div className="flex items-center gap-1.5 rounded px-1.5 py-1 text-sm hover:bg-hover" style={{ paddingLeft: `${0.375 + depth}rem` }}>
          {n.children.length || hasTests ? (
            <button
              type="button"
              onClick={() =>
                query
                  ? setFlipped((f) => ({ query, open: new Map(f.query === query ? f.open : []).set(n.id, !expanded) }))
                  : setOpen((s) => flip(s, n.id))
              }
              className="flex size-5 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-elevated hover:text-foreground"
              aria-expanded={expanded}
              aria-label={expanded ? t("Collapse {0}", { 0: n.name }) : t("Expand {0}", { 0: n.name })}
            >
              {expanded ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
            </button>
          ) : (
            <span className="size-5 shrink-0" />
          )}
          <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2">
            <Checkbox
              checked={checked || all ? true : some ? "indeterminate" : false}
              disabled={busy || (inherited && !projectId)}
              onCheckedChange={() => pickSuite(n, inherited)}
              aria-label={n.name}
            />
            <Icon className="size-3.5 shrink-0 text-muted-foreground" />
            <span className="truncate" title={n.name}>{n.name}</span>
          </label>
          <span className="shrink-0 font-mono text-2xs text-faint">{n.total}</span>
        </div>
        {expanded && n.children.map((c) => row(c, depth + 1, checked))}
        {expanded && hasTests && (
          <SuiteTests
            suiteId={n.id}
            given={query && !byName ? (matchesIn.get(n.id) ?? []) : undefined}
            list={lists.get(n.id)}
            load={load}
            depth={depth + 1}
            isPicked={(id) => checked || tests.has(id)}
            disabled={busy}
            onPick={(id) => pickTest(n, id, checked)}
          />
        )}
      </React.Fragment>
    );
  };

  return (
    <div className="grid gap-2">
      <SearchInput value={q} onChange={setQ} placeholder={projectId ? t("Filter suites and tests…") : t("Filter suites by name…")} />
      <div className="h-64 overflow-y-auto rounded-md border border-border p-1" aria-busy={busy || searching}>
        {shown.map((n) => row(n, 0, false))}
        {searching ? (
          <p className="flex items-center gap-2 p-2 text-xs text-muted-foreground"><Loader2 className="size-3.5 animate-spin" /> {t("Searching tests…")}</p>
        ) : matches?.error ? (
          <p className="p-2 text-xs text-fail" role="alert">{t("Couldn't load test cases")}: {matches.error}</p>
        ) : !shown.length ? (
          <p className="p-2 text-xs text-muted-foreground">{!query ? empty : projectId ? t("No suite or test matches.") : t("No suite matches.")}</p>
        ) : matches && matches.total > matches.tests.length ? (
          <p className="p-2 text-xs text-muted-foreground">{t("The first {0} of {1} matching tests are shown. Type more to narrow it down.", { 0: matches.tests.length, 1: matches.total })}</p>
        ) : null}
      </div>
    </div>
  );
}

/** The tests of an open suite, asked for when it is opened; `given` = only those the search found. */
function SuiteTests({
  suiteId,
  given,
  list,
  load,
  depth,
  isPicked,
  disabled,
  onPick,
}: {
  suiteId: string;
  given?: Test[];
  list?: Test[] | { error: string };
  load: (suiteId: string) => Promise<Test[]>;
  depth: number;
  isPicked: (id: string) => boolean;
  disabled: boolean;
  onPick: (id: string) => void;
}) {
  const wanted = !given;
  React.useEffect(() => {
    if (wanted) load(suiteId).catch(() => undefined); // shown through `list`
  }, [wanted, load, suiteId]);

  const rows = given ?? list;
  const indent = { paddingLeft: `${2 + depth}rem` };
  if (!rows) return <p className="flex items-center gap-2 py-1 text-xs text-muted-foreground" style={indent}><Loader2 className="size-3.5 animate-spin" /> {t("Loading tests…")}</p>;
  if (!Array.isArray(rows)) return <p className="py-1 text-xs text-fail" style={indent} role="alert">{t("Couldn't load test cases")}: {rows.error}</p>;
  return rows.map((test) => (
    <label key={test.id} className="flex cursor-pointer items-center gap-2 rounded py-1 pr-1.5 text-sm hover:bg-hover" style={indent}>
      <Checkbox checked={isPicked(test.id)} disabled={disabled} onCheckedChange={() => onPick(test.id)} aria-label={`${test.code} ${test.title}`} />
      <span className="min-w-0 flex-1 truncate" title={test.title}>{test.title}</span>
      <span className="shrink-0 font-mono text-2xs text-faint">{test.code}</span>
    </label>
  ));
}
