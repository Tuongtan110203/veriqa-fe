/** Builds the nested suite tree from the flat list the API returns. */
import type { ApiSuite } from "@/lib/api/test-management.api";

export type SuiteNode = ApiSuite & { children: SuiteNode[]; depth: number; total: number };

/** Nested tree ordered by position; `total` = cases in the suite and all its sub-suites. */
export function buildSuiteTree(suites: ApiSuite[]): SuiteNode[] {
  const byParent = new Map<string | null, ApiSuite[]>();
  for (const s of suites) {
    const k = s.parentId && suites.some((x) => x.id === s.parentId) ? s.parentId : null;
    byParent.set(k, [...(byParent.get(k) ?? []), s]);
  }
  const make = (parent: string | null, depth: number): SuiteNode[] =>
    (byParent.get(parent) ?? [])
      .sort((a, b) => a.position - b.position || a.name.localeCompare(b.name))
      .map((s) => {
        const children = make(s.id, depth + 1);
        return { ...s, children, depth, total: s.caseCount + children.reduce((n, c) => n + c.total, 0) };
      });
  return make(null, 0);
}

/** Suites with automated cases, in them or below; the counts are of automated cases only. */
export function automatedTree(suites: ApiSuite[]): SuiteNode[] {
  const keep = (nodes: SuiteNode[]): SuiteNode[] =>
    nodes.flatMap((n) => (n.total ? [{ ...n, children: keep(n.children) }] : []));
  return keep(buildSuiteTree(suites.map((s) => ({ ...s, caseCount: s.automatedCount }))));
}

export function flattenTree(nodes: SuiteNode[]): SuiteNode[] {
  return nodes.flatMap((n) => [n, ...flattenTree(n.children)]);
}

/** The chosen suites that are not inside another chosen one, with how many test cases they hold together. */
export function pickedSuites(tree: SuiteNode[], picked: Set<string>): SuiteNode[] {
  return tree.flatMap((n) => (picked.has(n.id) ? [n] : pickedSuites(n.children, picked)));
}

/** Stands for the tests that are in no suite where suites are chosen; also what the API calls them. */
export const NO_SUITE_ID = "none";

export const noSuiteNode = (name: string, count: number): SuiteNode => ({
  id: NO_SUITE_ID, parentId: null, kind: "folder", name, description: "", position: 0, caseCount: count, automatedCount: count, createdAt: "", updatedAt: "", children: [], depth: 0, total: count,
});

/** The suite and what it is in, from the top down; empty when it is not in the tree. */
export function wayTo(tree: SuiteNode[], id: string): SuiteNode[] {
  for (const n of tree) {
    if (n.id === id) return [n];
    const below = wayTo(n.children, id);
    if (below.length) return [n, ...below];
  }
  return [];
}

/** Test cases chosen one by one: the id of the case → the id of its suite. */
export type PickedTests = Map<string, string>;

/** The tests chosen one by one that no chosen suite brings along anyway. */
export function looseTests(tree: SuiteNode[], picked: Set<string>, tests: PickedTests): string[] {
  const covered = new Map<string, boolean>();
  return [...tests].flatMap(([id, suiteId]) => {
    if (!covered.has(suiteId)) covered.set(suiteId, wayTo(tree, suiteId).some((n) => picked.has(n.id)));
    return covered.get(suiteId) ? [] : [id];
  });
}

/**
 * Takes a suite, or one test of it, out of the chosen suite it is in: the rest is chosen piece by piece instead.
 * `need`: suites whose own tests have to be known for that; `apply` is given them.
 */
export function takeOut(tree: SuiteNode[], picked: Set<string>, tests: PickedTests, suiteId: string, testId?: string) {
  const way = wayTo(tree, suiteId);
  const from = way.slice(way.findIndex((n) => picked.has(n.id)));
  const split = testId ? from : from.slice(0, -1);
  return {
    need: split.filter((n) => n.caseCount > 0).map((n) => n.id),
    apply: (own: (suiteId: string) => string[]) => {
      const inside = new Set(flattenTree(from.slice(0, 1)).map((n) => n.id));
      const nextPicked = new Set([...picked].filter((id) => !inside.has(id)));
      const nextTests: PickedTests = new Map([...tests].filter(([, suite]) => !inside.has(suite)));
      split.forEach((n, i) => {
        for (const c of n.children) if (c.id !== from[i + 1]?.id) nextPicked.add(c.id);
        if (n.caseCount > 0) for (const id of own(n.id)) if (id !== testId) nextTests.set(id, n.id);
      });
      return { picked: nextPicked, tests: nextTests };
    },
  };
}

/** A suite as the test tree shows it: `own` = tests listed in it, `total` = with those of its sub-suites. */
export type ShownSuite = Omit<SuiteNode, "children"> & {
  children: ShownSuite[];
  own: number;
  /** All its tests are listed: nothing is filtered, or the search found the suite by its name. */
  whole: boolean;
};

/** The tree without a filter. */
export const wholeTree = (nodes: SuiteNode[]): ShownSuite[] =>
  nodes.map((n) => ({ ...n, own: n.caseCount, whole: true, children: wholeTree(n.children) }));

/**
 * What a filter leaves of the tree: suites that hold matching tests (`counts`, by suite id), counted as such, with
 * the folders on the way to them. A suite whose name has the `words` stays with everything in it.
 */
export function matchingTree(nodes: SuiteNode[], counts: Map<string, number>, words = ""): ShownSuite[] {
  const needle = words.trim().toLowerCase();
  return nodes.flatMap((n): ShownSuite[] => {
    if (needle && n.name.toLowerCase().includes(needle)) return wholeTree([n]);
    const children = matchingTree(n.children, counts, words);
    const own = counts.get(n.id) ?? 0;
    if (!own && !children.length) return [];
    return [{ ...n, children, own, whole: false, total: own + children.reduce((sum, c) => sum + c.total, 0) }];
  });
}
