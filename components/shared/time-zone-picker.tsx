"use client";
import * as React from "react";
import { Check, ChevronsUpDown } from "lucide-react";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { browserTimeZone, t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** "(GMT+07:00) Asia/Ho Chi Minh" for a zone, with its current offset. */
export function zoneLabel(zone: string) {
  try {
    const off = new Intl.DateTimeFormat("en", { timeZone: zone, timeZoneName: "longOffset" }).formatToParts(new Date()).find((p) => p.type === "timeZoneName")?.value ?? "GMT";
    return `(${off === "GMT" ? "GMT+00:00" : off}) ${zone.replace(/_/g, " ")}`;
  } catch {
    return zone;
  }
}

function allZones(): string[] {
  try {
    return (Intl as unknown as { supportedValuesOf: (k: string) => string[] }).supportedValuesOf("timeZone");
  } catch {
    return ["UTC", "Asia/Ho_Chi_Minh", "Asia/Singapore", "Asia/Tokyo", "Europe/London", "America/New_York", "America/Los_Angeles"];
  }
}

/** Searchable time-zone picker: one line per zone, wide enough for long names. */
export function TimeZonePicker({
  value,
  disabled,
  automatic = false,
  onChange,
  className,
}: {
  value: string | null;
  disabled?: boolean;
  /** offers "Automatic" (the browser's zone): null */
  automatic?: boolean;
  onChange: (zone: string | null) => void;
  className?: string;
}) {
  const [open, setOpen] = React.useState(false);
  const zones = React.useMemo(() => {
    const list = allZones();
    if (value && !list.includes(value)) list.push(value);
    return list.map((z) => ({ z, label: zoneLabel(z) })).sort((a, b) => a.label.localeCompare(b.label));
  }, [value]);
  const auto = t("Automatic — {zone}", { zone: zoneLabel(browserTimeZone()) });
  const current = value ? zoneLabel(value) : auto;
  const pick = (z: string | null) => {
    setOpen(false);
    if (z !== value) onChange(z);
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={disabled}
          role="combobox"
          aria-expanded={open}
          aria-label={t("Time zone")}
          className={cn(
            "flex h-9 w-full items-center gap-2 rounded-lg border border-input bg-surface px-3 text-left text-sm shadow-xs transition hover:border-border-strong disabled:opacity-60",
            className,
          )}
        >
          <span className="min-w-0 flex-1 truncate" title={current}>{current}</span>
          <ChevronsUpDown className="size-4 shrink-0 text-faint" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[min(27.5rem,calc(100vw-2rem))] p-0">
        <Command>
          <CommandInput placeholder={t("Search a city or offset, e.g. Ho Chi Minh, +07:00")} />
          {/* inside a dialog the page behind is locked: the list scrolls by itself */}
          <CommandList className="max-h-72" onWheel={(e) => e.stopPropagation()}>
            <CommandEmpty>{t("No time zone matches.")}</CommandEmpty>
            <CommandGroup>
              {automatic && (
                <CommandItem value={t("auto {0}", { 0: String(auto) })} onSelect={() => pick(null)} className="whitespace-nowrap">
                  <span className="min-w-0 flex-1 truncate">{auto}</span>
                  {!value && <Check className="size-4 shrink-0" />}
                </CommandItem>
              )}
              {zones.map(({ z, label }) => (
                <CommandItem key={z} value={label} onSelect={() => pick(z)} className="whitespace-nowrap">
                  <span className="min-w-0 flex-1 truncate">{label}</span>
                  {value === z && <Check className="size-4 shrink-0" />}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
