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
