"use client";

import { confirmDelete } from "@/lib/confirm";
import * as React from "react";
import { EyeOff, Eye, Hand, Loader2, MoreHorizontal, Play, Plus, Tag, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { GitHubIcon } from "@/components/shared/github-icon";
import { usePlanAllows } from "@/components/shared/plan-lock";
import { EmptyState, ListSkeleton, SearchInput } from "@/components/shared/primitives";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { errorMessage } from "@/lib/api/client";
import { type ApiTag, tagsApi } from "@/lib/api/test-management.api";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";

const TAG_COLORS: { value: string; name: string }[] = [
  { value: "#6366f1", name: "Indigo" },
  { value: "#10b981", name: "Green" },
  { value: "#f59e0b", name: "Amber" },
  { value: "#ef4444", name: "Red" },
  { value: "#06b6d4", name: "Cyan" },
  { value: "#64748b", name: "Slate" },
];

/** By hand: a run people work through. On CI: the project's GitHub workflow with the automated tests only. */
export type TagRun = { tag: ApiTag; how: "manual" | "ci" };

/** All tags of a project: find the tests with one, run them, and keep the list tidy. */
export function TagsPanel({
  open,
  onOpenChange,
  projectId,
  canEdit,
  version,
  selected,
  onSelect,
  onRun,
  onChanged,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  projectId: string;
  canEdit: boolean;
  version: number;
  /** The tag the tests are filtered by. */
  selected: string | null;
  onSelect: (tag: string | null) => void;
  onRun: (run: TagRun) => void;
  onChanged: () => void;
}) {
  const [tags, setTags] = React.useState<ApiTag[] | null>(null);
  const [q, setQ] = React.useState("");
  const [adding, setAdding] = React.useState(false);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open) return;
    let alive = true;
    tagsApi
      .list(projectId)
      .then((list) => alive && setTags(list))
      .catch((e) => {
        if (!alive) return;
        setTags([]);
        toast.error(t("Couldn't load tags"), { description: errorMessage(e) });
      });
    return () => {
      alive = false;
    };
  }, [open, projectId, version]);

  const words = q.trim().replace(/^[@#]+/, "").toLowerCase();
  const shown = (tags ?? []).filter((x) => x.name.toLowerCase().includes(words)).sort((a, b) => b.caseCount - a.caseCount || a.name.localeCompare(b.name));

  const setEnabled = async (tag: ApiTag, enabled: boolean) => {
    setBusyId(tag.id);
    try {
      await tagsApi.update(projectId, tag.id, { enabled });
      onChanged();
    } catch (e) {
      toast.error(t("Couldn't update tag"), { description: errorMessage(e) });
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (tag: ApiTag) => {
    if (!(await confirmDelete(tag.name, t("It is removed from every test case that has it.")))) return;
    setBusyId(tag.id);
    try {
      await tagsApi.remove(projectId, tag.id);
      if (selected === tag.name) onSelect(null);
      onChanged();
      toast.success(t("Deleted tag #{0}", { 0: tag.name }));
    } catch (e) {
      toast.error(t("Couldn't delete tag"), { description: errorMessage(e) });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{t("Tags")}</SheetTitle>
          <SheetDescription>{canEdit ? t("Pick a tag to see its tests, or run all of them at once.") : t("Pick a tag to see its tests.")}</SheetDescription>
        </SheetHeader>
        <div className="flex shrink-0 items-center gap-2 border-b border-border px-5 py-3">
          <SearchInput value={q} onChange={setQ} placeholder={t("Search tags…")} className="min-w-0 flex-1" />
          {canEdit && (
            <Button variant="secondary" aria-expanded={adding} onClick={() => setAdding((v) => !v)}>
              {adding ? <X /> : <Plus />} {adding ? t("Cancel") : t("New tag")}
            </Button>
          )}
        </div>
        {adding && (
          <NewTagForm
            projectId={projectId}
            onCreated={() => {
              setAdding(false);
              onChanged();
            }}
          />
        )}

        <div className="relative min-h-0 flex-1 overflow-y-auto p-2">
          {tags === null ? (
            <ListSkeleton rows={6} />
          ) : !shown.length ? (
            <EmptyState
              icon={<Tag />}
              title={tags.length ? t("No tag matches") : t("No tags yet")}
              description={tags.length ? t("Try another name.") : t("Tags put tests of different suites together, such as smoke or payments.")}
            />
          ) : (
            <ul>
              {shown.map((tag) => (
                <TagRow
                  key={tag.id}
                  tag={tag}
                  canEdit={canEdit}
                  busy={busyId === tag.id}
                  selected={selected === tag.name}
                  onSelect={() => onSelect(selected === tag.name ? null : tag.name)}
                  onRun={(how) => onRun({ tag, how })}
                  onEnabled={(enabled) => void setEnabled(tag, enabled)}
                  onRemove={() => void remove(tag)}
                />
              ))}
            </ul>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function TagRow({
  tag,
  canEdit,
  busy,
  selected,
  onSelect,
  onRun,
  onEnabled,
  onRemove,
}: {
  tag: ApiTag;
  canEdit: boolean;
  busy: boolean;
  selected: boolean;
  onSelect: () => void;
  onRun: (how: TagRun["how"]) => void;
  onEnabled: (enabled: boolean) => void;
  onRemove: () => void;
}) {
  const ci = usePlanAllows("team") && tag.automatedCount > 0;
  const run = (
    <Button size="xs" variant="secondary" className={cn("reveal-on-hover data-[state=open]:opacity-100", tag.caseCount === 0 && "invisible")} onClick={ci ? undefined : () => onRun("manual")} aria-label={t("Run the tests with tag {0}", { 0: tag.name })}>
      <Play /> {t("Run")}
    </Button>
  );
  return (
    <li className={cn("group flex h-10 items-center gap-1 rounded-md pr-1 transition-colors", selected ? "bg-primary-soft" : "hover:bg-hover")}>
      <button type="button" aria-pressed={selected} onClick={onSelect} className="flex min-w-0 flex-1 items-center gap-2.5 self-stretch pl-3 text-left text-sm">
        <span aria-hidden className="size-2 shrink-0 rounded-full bg-faint" style={tag.color ? { background: tag.color } : undefined} />
        <span className={cn("truncate font-medium", !tag.enabled && "text-muted-foreground")} title={tag.name}>@{tag.name}</span>
        {!tag.enabled && <span className="shrink-0 rounded-tag bg-elevated px-1.5 text-2xs leading-5 text-muted-foreground">{t("Not suggested")}</span>}
        <span className="tabular ml-auto shrink-0 pl-2 text-xs text-muted-foreground">{tag.caseCount === 1 ? t("1 test") : t("{0} tests", { 0: tag.caseCount })}</span>
      </button>
      {canEdit && (
        <>
          {/* without tests the button only keeps its place, so the numbers stay in one column */}
          {ci ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>{run}</DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onSelect={() => onRun("manual")}><Hand /> {t("Manual run")}<span className="ml-auto pl-4 text-xs text-muted-foreground">{tag.caseCount}</span></DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => onRun("ci")}><GitHubIcon /> {t("Run on GitHub CI")}<span className="ml-auto pl-4 text-xs text-muted-foreground">{tag.automatedCount}</span></DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              run
            )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="icon-xs" variant="ghost" disabled={busy} className="reveal-on-hover data-[state=open]:opacity-100" aria-label={t("Actions for {0}", { 0: tag.name })}>
                {busy ? <Loader2 className="animate-spin" /> : <MoreHorizontal />}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => onEnabled(!tag.enabled)}>
                {tag.enabled ? <EyeOff /> : <Eye />} {tag.enabled ? t("Stop suggesting it for tests") : t("Suggest it for tests again")}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={onRemove}><Trash2 /> {t("Delete…")}</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </>
      )}
    </li>
  );
}

function NewTagForm({ projectId, onCreated }: { projectId: string; onCreated: () => void }) {
  const [name, setName] = React.useState("");
  const [color, setColor] = React.useState(TAG_COLORS[0].value);
  const [creating, setCreating] = React.useState(false);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = name.trim().replace(/^[#@]+/, "");
    if (!clean) return void toast.error(t("Enter a tag name"));
    setCreating(true);
    try {
      const made = await tagsApi.create(projectId, { name: clean, color, enabled: true });
      toast.success(t("Tag @{0} created", { 0: made.name }));
      onCreated();
    } catch (err) {
      toast.error(t("Couldn't create tag"), { description: errorMessage(err) });
      setCreating(false);
    }
  };

  return (
    <form onSubmit={(e) => void create(e)} className="shrink-0 space-y-3 border-b border-border bg-elevated/40 px-5 py-3">
      <div className="flex items-center gap-2">
        <Input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder={t("e.g. smoke, regression, auth")} maxLength={40} aria-label={t("Tag name")} />
        <Button type="submit" disabled={creating}>{creating ? <Loader2 className="animate-spin" /> : <Plus />} {t("Create")}</Button>
      </div>
      <div className="flex items-center gap-1.5" role="radiogroup" aria-label={t("Color")}>
        {TAG_COLORS.map((c) => (
          <button
            key={c.value}
            type="button"
            role="radio"
            aria-checked={color === c.value}
            aria-label={t(c.name)}
            onClick={() => setColor(c.value)}
            className={cn("size-6 rounded-full border-2 transition", color === c.value ? "border-foreground" : "border-transparent hover:border-border-strong")}
            style={{ background: c.value }}
          />
        ))}
      </div>
    </form>
  );
}
