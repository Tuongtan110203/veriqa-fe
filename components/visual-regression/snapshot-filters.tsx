"use client";
import * as React from "react";
import { SlidersHorizontal } from "lucide-react";
import { SearchInput } from "@/components/shared/primitives";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { SnapshotOptions, SnapshotSort } from "@/lib/api/visual.api";
import { t } from "@/lib/i18n";
import { formatRunTitle } from "@/lib/executions/labels";
import { cn } from "@/lib/utils";

const FIELD = "h-9 px-3 text-xs [&>span]:truncate";
/** a long run name is cut instead of widening the menu */
const LONG_ITEM = "[&>span:first-child]:min-w-0 [&>span:first-child]:truncate";

export interface SnapshotFilters {
  /** "all", "ci", "website" or the id of a run */
  from: string;
  browser: string;
  viewport: string;
  sort: SnapshotSort;
}
export const NO_FILTERS: SnapshotFilters = { from: "all", browser: "all", viewport: "all", sort: "newest" };

/** Filters that hide something; the order of the list is not one. */
export const filtersOn = (f: SnapshotFilters) => [f.from, f.browser, f.viewport].filter((v) => v !== "all").length;

export const browserName = (b: string) => b.charAt(0).toUpperCase() + b.slice(1);

/** Search box and the filters behind a button, over the list of screenshots. */
export function SnapshotFilterBar({
  search,
  onSearch,
  value,
  onChange,
  options,
}: {
  search: string;
  onSearch: (q: string) => void;
  value: SnapshotFilters;
  onChange: (next: SnapshotFilters) => void;
  /** null: not loaded */
  options: SnapshotOptions | null;
}) {
  const on = filtersOn(value);
  const field = (key: keyof SnapshotFilters, label: string, items: [value: string, label: string][]) => (
    <div className="grid gap-1.5">
      <Label htmlFor={`vr-${key}`}>{label}</Label>
      <Select value={value[key]} onValueChange={(v) => onChange({ ...value, [key]: v })}>
        <SelectTrigger id={`vr-${key}`} className={FIELD}><SelectValue /></SelectTrigger>
        <SelectContent className="w-72 max-w-[85vw]">
          {items.map(([v, l]) => <SelectItem key={v} value={v} className={LONG_ITEM}>{l}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  );

  return (
    <div className="flex gap-2">
      <SearchInput
        value={search}
        onChange={onSearch}
        placeholder={t("Name, test or #run")}
        className="min-w-0 flex-1 [&_input]:sm:text-[0.8125rem]"
      />
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="secondary" className={cn("px-3", on > 0 && "border-primary/40 text-primary dark:text-ring")} aria-label={on ? t("Filters ({n} on)", { n: on }) : t("Filters")}>
            <SlidersHorizontal /> {on > 0 && <span className="tabular">{on}</span>}
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" className="grid w-72 gap-3.5 p-4">
          {field("from", t("Taken by"), [
            ["all", t("Every run and check")],
            ...(options?.hasWebsite ? ([["ci", t("CI runs")], ["website", t("Website checks")]] as [string, string][]) : []),
            ...(options?.runs ?? []).map((r): [string, string] => [r.id, `#${r.number} · ${formatRunTitle(r)} (${r.screenshots})`]),
          ])}
          {field("browser", t("Browser"), [["all", t("All browsers")], ...(options?.browsers ?? []).map((b): [string, string] => [b, browserName(b)])])}
          {field("viewport", t("Screen width"), [["all", t("All widths")], ...(options?.viewports ?? []).map((v): [string, string] => [v, `${v}px`])])}
          {field("sort", t("Sort by"), [["newest", t("Newest first")], ["name", t("Name")], ["difference", t("Largest change first")]])}
          {on > 0 && (
            <Button variant="ghost" size="sm" onClick={() => onChange({ ...NO_FILTERS, sort: value.sort })}>{t("Clear filters")}</Button>
          )}
        </PopoverContent>
      </Popover>
    </div>
  );
}
