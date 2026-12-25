"use client";

import { confirmDelete } from "@/lib/confirm";
import * as React from "react";
import { Loader2, Plus, Tag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/controls";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input, Label } from "@/components/ui/input";
import { errorMessage } from "@/lib/api/client";
import { type ApiTag, tagsApi } from "@/lib/api/test-management.api";
import { cn } from "@/lib/utils";
import { t, t as tr } from "@/lib/i18n";

const TAG_COLORS = [
  "#6366f1",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#06b6d4",
  "#8b5cf6",
];

/** Manage project tags: create new tags, toggle whether they appear in dropdowns, or delete them. */
export function ManageTagsDialog({
  open,
  onOpenChange,
  projectId,
  projectName,
  onChanged,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  projectId: string;
  projectName: string;
  onChanged: () => void;
}) {
  const [tags, setTags] = React.useState<ApiTag[] | null>(null);
  const [name, setName] = React.useState("");
  const [color, setColor] = React.useState<string>(TAG_COLORS[0]!);
  const [creating, setCreating] = React.useState(false);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    if (!projectId) return;
    try {
      const list = await tagsApi.list(projectId);
      setTags(list);
    } catch (e) {
      setTags([]);
      toast.error(t("Couldn't load tags"), { description: errorMessage(e) });
    }
  }, [projectId]);

  React.useEffect(() => {
    if (open) {
      setName("");
      void load();
    }
  }, [open, load]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = name.trim().replace(/^[#@]+/, "");
    if (!clean) {
      toast.error(t("Enter a tag name"));
      return;
    }
    if (clean.length > 40) {
      toast.error(t("Tag name must be 40 characters or fewer"));
      return;
    }
    setCreating(true);
    try {
      const created = await tagsApi.create(projectId, { name: clean, color, enabled: true });
      setTags((prev) => [...(prev ?? []), created].sort((a, b) => a.name.localeCompare(b.name)));
      setName("");
      onChanged();
      toast.success(t("Tag #{0} created", { 0: String(created.name) }));
    } catch (err) {
      toast.error(t("Couldn't create tag"), { description: errorMessage(err) });
    } finally {
      setCreating(false);
    }
  };

  const toggleEnabled = async (tag: ApiTag, next: boolean) => {
    setBusyId(tag.id);
    setTags((prev) => prev?.map((t) => (t.id === tag.id ? { ...t, enabled: next } : t)) ?? null);
    try {
      const updated = await tagsApi.update(projectId, tag.id, { enabled: next });
      setTags((prev) => prev?.map((t) => (t.id === tag.id ? updated : t)) ?? null);
      onChanged();
    } catch (err) {
      setTags((prev) => prev?.map((t) => (t.id === tag.id ? { ...t, enabled: tag.enabled } : t)) ?? null);
      toast.error(t("Couldn't update tag"), { description: errorMessage(err) });
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (tag: ApiTag) => {
    if (!(await confirmDelete(tag.name, t("It is removed from every test case that has it.")))) return;
    setBusyId(tag.id);
    try {
      await tagsApi.remove(projectId, tag.id);
      setTags((prev) => prev?.filter((t) => t.id !== tag.id) ?? null);
      onChanged();
      toast.success(t("Deleted tag #{0}", { 0: String(tag.name) }));
    } catch (err) {
      toast.error(t("Couldn't delete tag"), { description: errorMessage(err) });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("Manage tags")}</DialogTitle>
          <DialogDescription>
            {t("Create tags for")}{" "}{projectName}{" "}{t("and toggle which tags appear in the dropdown when creating or editing test cases.")}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 px-6 pb-4">
          <form onSubmit={(e) => void create(e)} className="space-y-3 rounded-lg border border-border bg-elevated/40 p-3">
            <div className="flex items-end gap-2">
              <div className="grid flex-1 gap-1.5">
                <Label htmlFor="new-tag-name">{t("New tag")}</Label>
                <Input
                  id="new-tag-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t("e.g. smoke, regression, auth")}
                  maxLength={40}
                />
              </div>
              <Button type="submit" disabled={creating}>
                {creating ? <Loader2 className="animate-spin" /> : <Plus />}
                {t("Create")}
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">{t("Color:")}</span>
              <div className="flex items-center gap-1.5">
                {TAG_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={cn(
                      "size-5 rounded-full border-2 transition",
                      color === c ? "scale-110 border-foreground" : "border-transparent opacity-75 hover:opacity-100",
                    )}
                    style={{ background: c }}
                    aria-label={t("Select color {0}", { 0: String(c) })}
                  />
                ))}
              </div>
            </div>
          </form>

          <div className="max-h-64 divide-y divide-border overflow-y-auto rounded-md border border-border">
            {tags === null ? (
              <p className="p-4 text-center text-xs text-muted-foreground">{t("Loading tags…")}</p>
            ) : !tags.length ? (
              <div className="flex flex-col items-center gap-1.5 p-6 text-center">
                <Tag className="size-5 text-faint" />
                <p className="text-sm font-medium">{t("No tags yet")}</p>
                <p className="text-xs text-muted-foreground">{t("Create your first tag above to use it in test cases.")}</p>
              </div>
            ) : (
              tags.map((t) => (
                <div key={t.id} className="flex items-center gap-3 px-3 py-2.5">
                  <span
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ background: t.color ?? "#6366f1", opacity: t.enabled ? 1 : 0.4 }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className={cn("truncate text-sm font-medium", !t.enabled && "text-muted-foreground line-through")}>
                        #{t.name}
                      </span>
                      {!t.enabled && (
                        <span className="rounded bg-elevated px-1.5 py-px text-2xs text-faint">{tr("Disabled")}</span>
                      )}
                    </div>
                    <p className="text-2xs text-faint">{t.caseCount === 1 ? tr("1 case") : tr("{0} cases", { 0: t.caseCount })}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={t.enabled}
                      disabled={busyId === t.id}
                      onCheckedChange={(v) => void toggleEnabled(t, v)}
                      aria-label={tr("Toggle tag {0}", { 0: t.name })}
                    />
                    <Button
                      type="button"
                      size="icon-xs"
                      variant="ghost"
                      disabled={busyId === t.id}
                      onClick={() => void remove(t)}
                      aria-label={tr("Delete tag {0}", { 0: t.name })}
                      className="text-muted-foreground hover:text-fail"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
            {t("Done")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
