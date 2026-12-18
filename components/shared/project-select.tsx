"use client";
import * as React from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";

type Option = { id: string; name: string; key: string; color: string };

/**
 * One project picker for every screen. The closed control shows the colour dot and the name, cut with an
 * ellipsis when long; the key is listed in the open menu, where there is room for it.
 */
export function ProjectSelect({
  projects,
  value,
  onChange,
  disabled,
  loading,
  className,
}: {
  projects: Option[];
  value: string;
  onChange: (id: string) => void;
  disabled?: boolean;
  loading?: boolean;
  className?: string;
}) {
  const selected = projects.find((p) => p.id === value);
  return (
    <Select value={value} onValueChange={onChange} disabled={disabled || !projects.length}>
      <SelectTrigger className={cn("w-[220px]", className)} aria-label={t("Project")}>
        <SelectValue placeholder={loading ? t("Loading projects…") : t("No projects")}>
          {selected && (
            <span className="flex min-w-0 items-center gap-2">
              <span className="size-2 shrink-0 rounded-full" style={{ background: selected.color }} />
              <span className="truncate">{selected.name}</span>
            </span>
          )}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {projects.map((p) => (
          <SelectItem key={p.id} value={p.id}>
            <span className="inline-flex items-center gap-2">
              <span className="size-2 rounded-full" style={{ background: p.color }} />
              {p.name}
              <span className="font-mono text-2xs text-faint">{p.key}</span>
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
