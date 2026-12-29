"use client";
import * as React from "react";
import { Check, ChevronsUpDown, Loader2, Tag, Type } from "lucide-react";
import { Command, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { type ApiCiTag, ciConnectionApi } from "@/lib/api/executions.api";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** One tag, with or without the @ (the API checks the same). */
const ONE_TAG = /^@?[\p{L}\p{N}_](?:[\p{L}\p{N}_.:/ -]{0,58}[\p{L}\p{N}_.:/-])?$/u;

/**
 * Tags to run in CI: those of the automated test cases and those used before; another one can be typed. The value is
 * "@smoke", or with `allowName` also a text to look for in the names of the tests.
 */
export function TagPicker({
  id,
  projectId,
  value,
  allowName,
  onChange,
}: {
  id: string;
  projectId: string;
  value: string;
  allowName?: boolean;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  // undefined: loading; when they cannot be read a tag is typed
  const [tags, setTags] = React.useState<ApiCiTag[]>();

  React.useEffect(() => {
    let alive = true;
    ciConnectionApi
      .tags(projectId)
      .then((list) => alive && setTags(list))
      .catch(() => alive && setTags([]));
    return () => {
      alive = false;
    };
  }, [projectId]);

  const typed = query.trim();
  const plain = typed.replace(/^@/, "").toLowerCase();
  const shown = (tags ?? []).filter((x) => x.name.toLowerCase().includes(plain));
  const newTag = ONE_TAG.test(typed) && !(tags ?? []).some((x) => x.name.toLowerCase() === plain);
  const byName = !!allowName && !!typed && !typed.startsWith("@");
  const same = (name: string) => value.toLowerCase() === `@${name}`.toLowerCase();

  const toggle = (next: boolean) => {
    setOpen(next);
    if (next) setQuery("");
  };
  const pick = (next: string) => {
    onChange(next);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={toggle}>
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-label={value ? `${t("Tag")}: ${value}` : t("Choose a tag")}
          className="flex h-9 w-full items-center gap-2 rounded-lg border border-input bg-surface px-3 text-left text-sm shadow-xs transition hover:border-border-strong"
        >
          <Tag className="size-4 shrink-0 text-muted-foreground" />
          <span className={cn("min-w-0 flex-1 truncate", !value && "text-muted-foreground")} title={value || undefined}>
            {value || t("Choose a tag")}
          </span>
          <ChevronsUpDown className="size-4 shrink-0 text-faint" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-(--radix-popover-trigger-width) p-0">
        <Command shouldFilter={false}>
          <CommandInput
            value={query}
            onValueChange={setQuery}
            maxLength={allowName ? 200 : 61}
            placeholder={allowName ? t("Search tags, or type a tag or a name") : t("Search tags, or type one")}
            aria-label={t("Search tags…")}
          />
          {/* inside a dialog the page behind is locked: the list scrolls by itself */}
          <CommandList className="max-h-60" onWheel={(e) => e.stopPropagation()} onTouchMove={(e) => e.stopPropagation()}>
            {!tags ? (
              <p className="flex items-center justify-center gap-2 py-8 text-xs text-muted-foreground">
                <Loader2 className="size-4 animate-spin" /> {t("Loading tags…")}
              </p>
            ) : shown.length || newTag || byName ? (
              <CommandGroup>
                {shown.map((x) => (
                  <CommandItem key={x.name} value={`tag:${x.name}`} onSelect={() => pick(`@${x.name}`)}>
                    <span className="min-w-0 flex-1 truncate" title={x.name}>@{x.name}</span>
                    <span className="shrink-0 text-muted-foreground">
                      {x.tests === null ? t("only in the code") : x.tests === 1 ? t("1 test case") : t("{0} test cases", { 0: x.tests })}
                    </span>
                    {same(x.name) && <Check className="shrink-0" />}
                  </CommandItem>
                ))}
                {newTag && (
                  <CommandItem value="new" onSelect={() => pick(`@${typed.replace(/^@/, "")}`)}>
                    <Tag className="shrink-0" />
                    <span className="min-w-0 flex-1 truncate">{t("Use the tag {0}", { 0: `@${typed.replace(/^@/, "")}` })}</span>
                  </CommandItem>
                )}
                {byName && (
                  <CommandItem value="name" onSelect={() => pick(typed)}>
                    <Type className="shrink-0" />
                    <span className="min-w-0 flex-1 truncate">{t("Tests with “{0}” in their name", { 0: typed })}</span>
                  </CommandItem>
                )}
              </CommandGroup>
            ) : (
              <p className="px-3 py-6 text-center text-xs text-muted-foreground">
                {typed ? t("Enter one tag, such as @smoke.") : t("No automated test case has a tag. Type one from your code.")}
              </p>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
