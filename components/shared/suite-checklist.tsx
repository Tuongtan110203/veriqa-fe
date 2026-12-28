"use client";
import * as React from "react";
import { ChevronDown, ChevronRight, FolderClosed, FolderOpen, ListTree } from "lucide-react";
import { Checkbox } from "@/components/ui/controls";
import { SearchInput } from "@/components/shared/primitives";
import type { SuiteNode } from "@/lib/test-cases/suite-tree";
import { t } from "@/lib/i18n";

/** The chosen suites that are not inside another chosen one, with how many test cases they hold together. */
export function pickedSuites(tree: SuiteNode[], picked: Set<string>): SuiteNode[] {
  return tree.flatMap((n) => (picked.has(n.id) ? [n] : pickedSuites(n.children, picked)));
}

/** Folders on the way to a chosen suite, so that it is in sight. */
function parentsOfPicked(tree: SuiteNode[], picked: Set<string>): string[] {
  return tree.flatMap((n) => {
    const below = parentsOfPicked(n.children, picked);
    return below.length || n.children.some((c) => picked.has(c.id)) ? [n.id, ...below] : [];
  });
}

const keep = (nodes: SuiteNode[], q: string): SuiteNode[] =>
  nodes.flatMap((n) => {
    if (n.name.toLowerCase().includes(q)) return [n];
    const children = keep(n.children, q);
    return children.length ? [{ ...n, children }] : [];
  });

/** Suites to tick. A chosen folder brings everything below it. */
export function SuiteChecklist({ tree, picked, onChange, empty }: { tree: SuiteNode[]; picked: Set<string>; onChange: (picked: Set<string>) => void; empty: string }) {
  const [q, setQ] = React.useState("");
  const [open, setOpen] = React.useState<Set<string>>(() => {
    // one folder at the top (as an import makes it) says nothing: show what is in it
    const start = new Set(parentsOfPicked(tree, picked));
    for (let level = tree; level.length === 1; level = level[0]!.children) start.add(level[0]!.id);
    return start;
  });
  const query = q.trim().toLowerCase();
  const shown = query ? keep(tree, query) : tree;

  const flip = (set: Set<string>, id: string) => {
    const next = new Set(set);
    if (!next.delete(id)) next.add(id);
    return next;
  };

  const row = (n: SuiteNode, depth: number, inherited: boolean): React.ReactNode => {
    const expanded = open.has(n.id) || !!query;
    const checked = inherited || picked.has(n.id);
    const some = !checked && pickedSuites(n.children, picked).length > 0;
    const Icon = n.kind !== "folder" ? ListTree : expanded ? FolderOpen : FolderClosed;
    return (
      <React.Fragment key={n.id}>
        <div className="flex items-center gap-1.5 rounded px-1.5 py-1 text-sm hover:bg-hover" style={{ paddingLeft: 6 + depth * 16 }}>
          {n.children.length ? (
            <button
              type="button"
              onClick={() => setOpen((s) => flip(s, n.id))}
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
              checked={checked ? true : some ? "indeterminate" : false}
              disabled={inherited}
              onCheckedChange={() => onChange(flip(picked, n.id))}
              aria-label={n.name}
            />
            <Icon className="size-3.5 shrink-0 text-muted-foreground" />
            <span className="truncate" title={n.name}>{n.name}</span>
          </label>
          <span className="shrink-0 font-mono text-2xs text-faint">{n.total}</span>
        </div>
        {expanded && n.children.map((c) => row(c, depth + 1, checked))}
      </React.Fragment>
    );
  };

  return (
    <div className="grid gap-2">
      <SearchInput value={q} onChange={setQ} placeholder={t("Filter suites by name…")} />
      <div className="h-64 overflow-y-auto rounded-md border border-border p-1">
        {shown.length ? shown.map((n) => row(n, 0, false)) : <p className="p-2 text-xs text-muted-foreground">{query ? t("No suite matches.") : empty}</p>}
      </div>
    </div>
  );
}
