"use client";
import * as React from "react";
import { ChevronDown, ChevronRight, FolderClosed, FolderOpen, ListTree, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox, Skeleton } from "@/components/ui/controls";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { SearchInput } from "@/components/shared/primitives";
import { ChoicePills } from "@/components/shared/choice-pills";
import { errorMessage } from "@/lib/api/client";
import { type ApiRunKind, runGroupsApi } from "@/lib/api/executions.api";
import { type ApiSuite, suitesApi } from "@/lib/api/test-management.api";
import { buildSuiteTree, flattenTree, type SuiteNode } from "@/lib/test-cases/suite-tree";
import { t } from "@/lib/i18n";

type Data = { suites: ApiSuite[]; grouped: Set<string> };

/**
 * Every folder with tests for this kind of run, or every folder when none has any. Folders that everything is in
 * ("automation", "e2e") say nothing and are left out.
 */
function startingPick(tree: SuiteNode[], grouped: Set<string>): Set<string> {
  const used = flattenTree(tree).some((n) => n.kind === "folder" && n.total > 0);
  const folders = (nodes: SuiteNode[]) => nodes.filter((n) => n.kind === "folder" && (!used || n.total > 0));
  const outer = new Set<string>();
  for (let level = folders(tree); level.length === 1 && folders(level[0]!.children).length; level = folders(level[0]!.children)) outer.add(level[0]!.id);
  return new Set(folders(flattenTree(tree)).filter((n) => !outer.has(n.id) && !grouped.has(n.id)).map((n) => n.id));
}

const matching = (nodes: SuiteNode[], q: string): SuiteNode[] =>
  nodes.flatMap((n) => {
    if (n.name.toLowerCase().includes(q)) return [n];
    const children = matching(n.children, q);
    return children.length ? [{ ...n, children }] : [];
  });

/** Makes run groups after the suites and folders of the test cases; it can be repeated, nothing is made twice. */
export function GroupsFromSuitesDialog({
  open,
  onOpenChange,
  projectId,
  kind: givenKind,
  onDone,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  /** Undefined where runs of both kinds are listed: the dialog asks. */
  kind?: ApiRunKind;
  onDone: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        {open && <Form projectId={projectId} givenKind={givenKind} onClose={() => onOpenChange(false)} onDone={onDone} />}
      </DialogContent>
    </Dialog>
  );
}

function Form({ projectId, givenKind, onClose, onDone }: { projectId: string; givenKind?: ApiRunKind; onClose: () => void; onDone: () => void }) {
  const [kind, setKind] = React.useState<ApiRunKind>(givenKind ?? "automated");
  const [data, setData] = React.useState<Data | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [picked, setPicked] = React.useState<Set<string>>(new Set());
  const [closed, setClosed] = React.useState<Set<string>>(new Set());
  const [sort, setSort] = React.useState(true);
  const [q, setQ] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const automated = kind === "automated";

  // the numbers are of the tests this kind of run takes
  const treeOf = (suites: ApiSuite[], k: ApiRunKind) => buildSuiteTree(k === "automated" ? suites.map((s) => ({ ...s, caseCount: s.automatedCount })) : suites);

  React.useEffect(() => {
    let alive = true;
    Promise.all([suitesApi.list(projectId), runGroupsApi.list(projectId, kind)]).then(
      ([suites, groups]) => {
        if (!alive) return;
        const grouped = new Set(groups.flatMap((g) => (g.suiteId ? [g.suiteId] : [])));
        const tree = treeOf(suites, kind);
        setData({ suites, grouped });
        setPicked(startingPick(tree, grouped));
        // suites are closed away unless there is nothing else
        setClosed(new Set(flattenTree(tree).filter((n) => n.children.length && n.children.every((c) => c.kind === "suite")).map((n) => n.id)));
        setError(null);
      },
      (e) => alive && setError(errorMessage(e)),
    );
    return () => {
      alive = false;
    };
  }, [projectId, kind]);

  const tree = React.useMemo(() => (data ? treeOf(data.suites, kind) : []), [data, kind]);
  const all = React.useMemo(() => flattenTree(tree), [tree]);
  const query = q.trim().toLowerCase();
  const shown = query ? matching(tree, query) : tree;
  const free = all.filter((n) => !data?.grouped.has(n.id));
  // nothing new to make, but earlier runs can still be sorted into the groups that are there
  const onlySort = !picked.size && automated && sort && !!data?.grouped.size;

  const flip = (set: Set<string>, id: string) => {
    const next = new Set(set);
    if (!next.delete(id)) next.add(id);
    return next;
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data) return;
    setSaving(true);
    setError(null);
    try {
      const suiteIds = onlySort ? [[...data.grouped][0]!] : [...picked];
      const out = await runGroupsApi.fromSuites(projectId, { kind, suiteIds, sortRuns: automated && sort });
      const said = [
        out.created ? t("{0} groups created", { 0: out.created }) : t("No new groups"),
        ...(automated && sort ? [t("{0} runs sorted", { 0: out.sortedRuns })] : []),
      ];
      toast.success(said.join(" · "));
      onDone();
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const row = (n: SuiteNode, depth: number): React.ReactNode => {
    const has = !!data?.grouped.has(n.id);
    const expanded = !!query || !closed.has(n.id);
    const Icon = n.kind !== "folder" ? ListTree : expanded && n.children.length ? FolderOpen : FolderClosed;
    return (
      <React.Fragment key={n.id}>
        <div className="flex items-center gap-1.5 rounded py-1 pr-1.5 text-sm hover:bg-hover" style={{ paddingLeft: `${0.375 + depth}rem` }}>
          {n.children.length ? (
            <button
              type="button"
              disabled={!!query}
              onClick={() => setClosed((s) => flip(s, n.id))}
              className="flex size-6 shrink-0 items-center justify-center rounded text-muted-foreground enabled:hover:bg-elevated enabled:hover:text-foreground"
              aria-expanded={expanded}
              aria-label={expanded ? t("Collapse {0}", { 0: n.name }) : t("Expand {0}", { 0: n.name })}
            >
              {expanded ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
            </button>
          ) : (
            <span className="size-6 shrink-0" />
          )}
          <label className={`flex min-w-0 flex-1 items-center gap-2 ${has ? "" : "cursor-pointer"}`}>
            <Checkbox checked={has || picked.has(n.id)} disabled={has || saving} onCheckedChange={() => setPicked((s) => flip(s, n.id))} aria-label={n.name} />
            <Icon className="size-3.5 shrink-0 text-muted-foreground" />
            <span className="truncate" title={n.name}>{n.name}</span>
          </label>
          {has && <span className="shrink-0 text-2xs text-muted-foreground">{t("Has a group")}</span>}
          <span className="shrink-0 font-mono text-2xs text-faint" title={t("{0} tests", { 0: n.total })}>{n.total}</span>
        </div>
        {expanded && n.children.map((c) => row(c, depth + 1))}
      </React.Fragment>
    );
  };

  return (
    <form onSubmit={(e) => void save(e)}>
      <DialogHeader>
        <DialogTitle>{t("Create groups from test suites")}</DialogTitle>
        <DialogDescription>
          {t("Every ticked folder or suite becomes a group, nested as in Test Cases. One left unticked is skipped: what is inside it moves up a level.")}
        </DialogDescription>
      </DialogHeader>
      <div className="grid gap-3 p-5">
        {!givenKind && (
          <ChoicePills
            label={t("Type")}
            value={kind}
            disabled={saving}
            options={[
              { value: "automated", label: t("Automated") },
              { value: "manual", label: t("Manual") },
            ]}
            onChange={(v) => {
              setData(null);
              setKind(v);
            }}
          />
        )}
        {!data ? (
          !error && <Skeleton className="h-72" />
        ) : !all.length ? (
          <p className="text-sm text-muted-foreground">{t("This project has no suites yet. Create them in Test Cases first.")}</p>
        ) : (
          <>
            <SearchInput value={q} onChange={setQ} placeholder={t("Filter suites by name…")} />
            <div className="flex flex-wrap items-center gap-1.5">
              <Button type="button" size="xs" variant="secondary" disabled={saving} onClick={() => setPicked(new Set(free.filter((n) => n.kind === "folder").map((n) => n.id)))}>{t("Folders only")}</Button>
              <Button type="button" size="xs" variant="secondary" disabled={saving} onClick={() => setPicked(new Set(free.map((n) => n.id)))}>{t("Folders and suites")}</Button>
              <Button type="button" size="xs" variant="ghost" disabled={saving || !picked.size} onClick={() => setPicked(new Set())}>{t("Clear")}</Button>
              <span className="ml-auto text-xs text-muted-foreground" aria-live="polite">{t("{0} selected", { 0: picked.size })}</span>
            </div>
            <div className="h-72 overflow-y-auto rounded-md border border-border p-1">
              {shown.map((n) => row(n, 0))}
              {!shown.length && <p className="p-2 text-xs text-muted-foreground">{t("No suite matches.")}</p>}
            </div>
            {automated && (
              <label className="flex cursor-pointer items-start gap-2 text-sm">
                <Checkbox className="mt-0.5" checked={sort} disabled={saving} onCheckedChange={(v) => setSort(v === true)} />
                <span>
                  {t("Sort the earlier runs that are in no group")}
                  <span className="block text-xs text-muted-foreground">{t("Runs you placed yourself stay where they are. New CI runs go to their group by themselves.")}</span>
                </span>
              </label>
            )}
          </>
        )}
      </div>
      <DialogFooter>
        {error && <p className="mr-auto min-w-0 text-xs text-fail" role="alert">{error}</p>}
        <Button type="button" variant="ghost" onClick={onClose}>{t("Cancel")}</Button>
        <Button type="submit" disabled={saving || !data || (!picked.size && !onlySort)}>
          {saving && <Loader2 className="animate-spin" />}
          {onlySort ? t("Sort runs") : t("Create groups")}
        </Button>
      </DialogFooter>
    </form>
  );
}
