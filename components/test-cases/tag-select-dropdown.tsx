"use client";

import * as React from "react";
import { ChevronDown, Plus, Search, X } from "lucide-react";
import { toast } from "sonner";
import { Checkbox } from "@/components/ui/controls";
import { Input } from "@/components/ui/input";
import { errorMessage } from "@/lib/api/client";
import { type ApiTag, tagsApi } from "@/lib/api/test-management.api";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";

/** Multi-select dropdown showing enabled project tags (with quick inline tag creation). */
export function TagSelectDropdown({
  projectId,
  value,
  onChange,
  invalid,
}: {
  projectId: string;
  value: string[];
  onChange: (next: string[]) => void;
  invalid?: boolean;
}) {
  const [open, setOpen] = React.useState(false);
  const [tags, setTags] = React.useState<ApiTag[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [creating, setCreating] = React.useState(false);
  const rootRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!projectId) return;
    let alive = true;
    setLoading(true);
    tagsApi
      .list(projectId)
      .then((list) => alive && setTags(list))
      .catch(() => alive && setTags([]))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [projectId, open]);

  React.useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const activeTags = React.useMemo(() => tags.filter((t) => t.enabled !== false), [tags]);
  const cleanQuery = query.trim().replace(/^[#@]+/, "");
  const filtered = React.useMemo(
    () =>
      cleanQuery
        ? activeTags.filter((t) => t.name.toLowerCase().includes(cleanQuery.toLowerCase()))
        : activeTags,
    [activeTags, cleanQuery],
  );
  const exactExists = React.useMemo(
    () => tags.some((t) => t.name.toLowerCase() === cleanQuery.toLowerCase()),
    [tags, cleanQuery],
  );

  const toggle = (tagName: string) => {
    const exists = value.some((t) => t.toLowerCase() === tagName.toLowerCase());
    if (exists) {
      onChange(value.filter((t) => t.toLowerCase() !== tagName.toLowerCase()));
    } else {
      onChange([...value, tagName]);
    }
  };

  const quickCreate = async () => {
    if (!cleanQuery || creating) return;
    setCreating(true);
    try {
      const created = await tagsApi.create(projectId, { name: cleanQuery, enabled: true });
      setTags((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
      if (!value.some((t) => t.toLowerCase() === created.name.toLowerCase())) {
        onChange([...value, created.name]);
      }
      setQuery("");
    } catch (e) {
      toast.error(t("Couldn't create tag"), { description: errorMessage(e) });
    } finally {
      setCreating(false);
    }
  };

  return (
    <div ref={rootRef} className="relative">
      <div
        role="button"
        tabIndex={0}
        aria-expanded={open}
        aria-invalid={invalid}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setOpen((o) => !o);
          }
        }}
        className={cn(
          "flex min-h-9 w-full cursor-pointer flex-wrap items-center gap-1.5 rounded-md border bg-surface px-2.5 py-1.5 text-sm transition focus:outline-none focus:ring-2 focus:ring-ring",
          invalid ? "border-fail" : "border-border hover:border-border-strong",
        )}
      >
        {value.length ? (
          value.map((tagName) => {
            const meta = tags.find((t) => t.name.toLowerCase() === tagName.toLowerCase());
            return (
              <span
                key={tagName}
                className="inline-flex items-center gap-1 rounded bg-elevated px-1.5 py-0.5 text-xs text-foreground"
              >
                {meta?.color && (
                  <span className="size-1.5 rounded-full" style={{ background: meta.color }} />
                )}
                #{tagName}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggle(tagName);
                  }}
                  className="rounded-sm text-muted-foreground hover:text-foreground"
                  aria-label={t("Remove {0}", { 0: String(tagName) })}
                >
                  <X className="size-3" />
                </button>
              </span>
            );
          })
        ) : (
          <span className="text-muted-foreground">{t("Select tags…")}</span>
        )}
        <ChevronDown className="ml-auto size-4 shrink-0 text-muted-foreground" />
      </div>

      {open && (
        <div className="absolute left-0 right-0 z-50 mt-1 rounded-md border border-border bg-surface p-2 shadow-pop">
          <div className="relative mb-1.5">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-faint" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("Search or create tag…")}
              className="h-8 pl-8 text-xs"
              maxLength={40}
              autoFocus
            />
          </div>
          <div className="max-h-44 overflow-y-auto">
            {loading && !tags.length ? (
              <p className="p-2 text-xs text-muted-foreground">{t("Loading tags…")}</p>
            ) : filtered.length ? (
              filtered.map((t) => {
                const checked = value.some((v) => v.toLowerCase() === t.name.toLowerCase());
                return (
                  <label
                    key={t.id}
                    className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-hover"
                  >
                    <Checkbox checked={checked} onCheckedChange={() => toggle(t.name)} />
                    <span
                      className="size-2 shrink-0 rounded-full"
                      style={{ background: t.color ?? "#6366f1" }}
                    />
                    <span className="truncate">#{t.name}</span>
                    <span className="ml-auto text-2xs text-faint">{t.caseCount}</span>
                  </label>
                );
              })
            ) : (
              <p className="p-2 text-xs text-muted-foreground">
                {cleanQuery ? t("No matching active tags.") : t("No active tags yet.")}
              </p>
            )}
          </div>
          {cleanQuery && !exactExists && (
            <button
              type="button"
              disabled={creating}
              onClick={() => void quickCreate()}
              className="mt-1 flex w-full items-center gap-1.5 rounded border-t border-border px-2 pt-2 pb-1 text-left text-xs font-medium text-primary hover:bg-hover"
            >
              <Plus className="size-3.5" />
              {t("Create & select “#")}{cleanQuery}”
            </button>
          )}
        </div>
      )}
    </div>
  );
}
