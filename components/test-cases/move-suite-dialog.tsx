"use client";
import * as React from "react";
import { Check, ChevronDown, ChevronRight, FolderClosed, FolderInput, FolderOpen, Inbox, ListTree, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SearchInput } from "@/components/shared/primitives";
import type { ApiSuite } from "@/lib/api/test-management.api";
import { buildSuiteTree, type SuiteNode } from "@/lib/test-cases/suite-tree";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";

function collectMatches(nodes: SuiteNode[], q: string, out: Set<string>): boolean {
  let any = false;
  for (const n of nodes) {
    const childHit = collectMatches(n.children, q, out);
    const selfHit = n.name.toLowerCase().includes(q);
    if (selfHit || childHit) {
      out.add(n.id);
      any = true;
    }
  }
  return any;
}

export function MoveSuiteDialog({
  open,
  onOpenChange,
  title,
  description,
  suites,
  rootLabel = "No suite",
  currentSuiteId,
  disabledSuiteIds,
  accentColor,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  suites: ApiSuite[];
  rootLabel?: string;
  currentSuiteId?: string | null;
  disabledSuiteIds?: Set<string>;
  accentColor?: string;
  onConfirm: (targetSuiteId: string | null) => Promise<void>;
}) {
  const tree = React.useMemo(() => buildSuiteTree(suites), [suites]);
  const [q, setQ] = React.useState("");
  const [selected, setSelected] = React.useState<string | null>(currentSuiteId ?? null);
  const [expanded, setExpanded] = React.useState<Set<string>>(() => new Set(suites.map((s) => s.id)));
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    if (open) {
      setSelected(currentSuiteId ?? null);
      setQ("");
      setExpanded(new Set(suites.map((s) => s.id)));
    }
  }, [open, currentSuiteId, suites]);

  const query = q.trim().toLowerCase();
  const visibleIds = React.useMemo(() => {
    if (!query) return null;
    const set = new Set<string>();
    collectMatches(tree, query, set);
    return set;
  }, [tree, query]);

  const toggle = (id: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const submit = async () => {
    setSaving(true);
    try {
      await onConfirm(selected);
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  const renderNode = (n: SuiteNode): React.ReactNode => {
    if (visibleIds && !visibleIds.has(n.id)) return null;
    const isOpen = query ? true : expanded.has(n.id);
    const disabled = disabledSuiteIds?.has(n.id) ?? false;
    const isSelected = selected === n.id;

    return (
      <div key={n.id}>
        <div
          className={cn(
            "flex items-center gap-1 rounded-md py-1.5 pr-2.5 text-sm transition",
            disabled
              ? "cursor-not-allowed opacity-45"
              : isSelected
                ? "bg-primary-soft text-primary font-medium"
                : "cursor-pointer hover:bg-hover",
          )}
          style={{ paddingLeft: 8 + n.depth * 16 }}
          onClick={() => !disabled && setSelected(n.id)}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (n.children.length > 0) toggle(n.id);
            }}
            className={cn("flex size-5 shrink-0 items-center justify-center rounded-sm text-faint hover:bg-hover", !n.children.length && "invisible")}
            aria-label={isOpen ? t("Collapse") : t("Expand")}
          >
            {isOpen ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
          </button>
          {n.kind === "folder" ? (
            isOpen && n.children.length ? (
              <FolderOpen className="size-4 shrink-0" style={accentColor ? { color: accentColor } : undefined} />
            ) : (
              <FolderClosed className="size-4 shrink-0" style={accentColor ? { color: accentColor } : undefined} />
            )
          ) : (
            <ListTree className="size-4 shrink-0" style={accentColor ? { color: accentColor } : undefined} />
          )}
          <span className="min-w-0 flex-1 truncate pl-1">{n.name}</span>
          <span className="font-mono text-2xs text-faint">{n.total}</span>
          {isSelected && <Check className="ml-1.5 size-4 shrink-0 text-primary" />}
        </div>
        {isOpen && n.children.map(renderNode)}
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[27.5rem]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FolderInput className="size-4 text-primary" />
            {title}
          </DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>

        <div className="space-y-3">
          <SearchInput value={q} onChange={setQ} placeholder={t("Filter suites or sub-suites…")} />
          <div className="max-h-72 overflow-y-auto rounded-lg border border-border bg-surface p-1.5">
            {!query && (
              <div
                onClick={() => setSelected(null)}
                className={cn(
                  "mb-0.5 flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm transition",
                  selected === null ? "bg-primary-soft text-primary font-medium" : "hover:bg-hover",
                )}
              >
                <Inbox className="size-4 shrink-0 text-faint" />
                <span className="flex-1">{rootLabel}</span>
                {selected === null && <Check className="size-4 shrink-0 text-primary" />}
              </div>
            )}
            {tree.map(renderNode)}
            {visibleIds && visibleIds.size === 0 && (
              <p className="px-3 py-6 text-center text-xs text-muted-foreground">{t("No suites match “")}{q}”.</p>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={saving}>
            {t("Cancel")}
          </Button>
          <Button
            onClick={() => void submit()}
            disabled={saving || selected === (currentSuiteId ?? null)}
          >
            {saving && <Loader2 className="animate-spin" />}
            {t("Move here")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
