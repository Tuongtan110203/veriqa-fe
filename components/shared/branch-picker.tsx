"use client";
import * as React from "react";
import { Check, ChevronsUpDown, GitBranch, Loader2 } from "lucide-react";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ciConnectionApi } from "@/lib/api/executions.api";
import { t } from "@/lib/i18n";

/** Searchable list of the branches of the project's repository. When GitHub cannot list them, the name is typed. */
export function BranchPicker({
  id,
  projectId,
  value,
  defaultBranch,
  onChange,
}: {
  id: string;
  projectId: string;
  value: string;
  defaultBranch: string;
  onChange: (branch: string) => void;
}) {
  const [open, setOpen] = React.useState(false);
  // undefined: loading; empty: could not be read
  const [branches, setBranches] = React.useState<string[]>();

  React.useEffect(() => {
    let alive = true;
    ciConnectionApi
      .branches(projectId)
      .then((list) => alive && setBranches(list.map((b) => b.name)))
      .catch(() => alive && setBranches([]));
    return () => {
      alive = false;
    };
  }, [projectId]);

  if (branches && !branches.length)
    return (
      <>
        <Input id={id} value={value} maxLength={100} placeholder={defaultBranch} onChange={(e) => onChange(e.target.value)} />
        <p className="text-xs text-muted-foreground">{t("The branches could not be loaded from GitHub. Type the name.")}</p>
      </>
    );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          role="combobox"
          aria-expanded={open}
          className="flex h-9 w-full items-center gap-2 rounded-lg border border-input bg-surface px-3 text-left text-sm shadow-xs transition hover:border-border-strong"
        >
          <GitBranch className="size-4 shrink-0 text-muted-foreground" />
          <span className="min-w-0 flex-1 truncate" title={value}>{value}</span>
          <ChevronsUpDown className="size-4 shrink-0 text-faint" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-(--radix-popover-trigger-width) p-0">
        <Command>
          <CommandInput placeholder={t("Search branches")} aria-label={t("Search branches")} />
          {/* inside a dialog the page behind is locked: the list scrolls by itself */}
          <CommandList className="max-h-60" onWheel={(e) => e.stopPropagation()} onTouchMove={(e) => e.stopPropagation()}>
            {branches ? (
              <>
                <CommandEmpty>{t("No branch matches.")}</CommandEmpty>
                <CommandGroup>
                  {branches.map((name) => (
                    <CommandItem
                      key={name}
                      value={name}
                      onSelect={() => {
                        onChange(name);
                        setOpen(false);
                      }}
                    >
                      <span className="min-w-0 flex-1 truncate" title={name}>{name}</span>
                      {name === defaultBranch && <span className="shrink-0 text-muted-foreground">{t("default branch")}</span>}
                      {name === value && <Check className="shrink-0" />}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </>
            ) : (
              <p className="flex items-center justify-center gap-2 py-8 text-xs text-muted-foreground">
                <Loader2 className="size-4 animate-spin" /> {t("Loading branches…")}
              </p>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
