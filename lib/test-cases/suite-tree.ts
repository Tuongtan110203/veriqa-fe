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
