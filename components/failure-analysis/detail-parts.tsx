"use client";
import * as React from "react";
import { UserMinus, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { WorkspaceMember } from "@/lib/api/workspaces.api";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { PersonAvatar } from "./person-avatar";

/**
 * Every section takes the whole width and splits inside, where cells stretch to the same height: sections of different
 * length never leave a hole beside each other. The split follows the width of the detail itself, which the divider
 * changes, not of the window.
 */
export const SPLIT = "grid @4xl:grid-cols-2";

export const copy = (text: string, done: string) => {
  void navigator.clipboard?.writeText(text);
  toast.success(done);
};

export const Dot = () => <span aria-hidden className="text-faint">·</span>;

export function Confidence({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-2", className)}>
      <span aria-hidden className="h-1.5 w-14 overflow-hidden rounded-full bg-ai/15">
        <span className="block h-full rounded-full bg-ai" style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
      </span>
      <span className="sr-only">{t("AI confidence")}</span>
      <span className="tabular min-w-8 text-right text-xs font-semibold text-ai">{value}%</span>
    </span>
  );
}

/** Hypothesis confidence arrives as 0–1 (older rows: 0–100). */
export const percent = (n: number) => Math.round(n <= 1 ? n * 100 : n);

export function CodeBlock({
  title,
  tone,
  action,
  flush,
  className,
  children,
}: {
  title: string;
  tone?: "fail";
  action?: React.ReactNode;
  /** fills a cell of its section from edge to edge instead of being a box of its own */
  flush?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col overflow-hidden", flush ? "bg-surface" : "rounded-lg border border-border", className)}>
      <div
        className={cn(
          "flex min-h-9 items-center justify-between gap-2 border-b py-1 text-2xs font-medium",
          flush ? "pl-5 pr-3" : "pl-3.5 pr-1.5",
          tone === "fail" ? "border-fail/20 bg-fail/[0.04] text-fail" : "border-border bg-elevated/50 text-muted-foreground",
        )}
      >
        {title}
        {action}
      </div>
      <div className="min-w-0 flex-1 bg-code">{children}</div>
    </div>
  );
}

/** Who takes care of it; the menu ends with "Unassign". */
export function AssignMenu({
  assignee,
  members,
  disabled,
  onAssign,
}: {
  assignee: { id: string; name: string } | null;
  members: WorkspaceMember[];
  disabled?: boolean;
  onAssign: (userId: string | null) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="secondary" size="sm" disabled={disabled}>
          {assignee ? <PersonAvatar id={assignee.id} name={assignee.name} members={members} /> : <UserPlus />}
          {assignee ? assignee.name : t("Assign")}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>{t("Assign to")}</DropdownMenuLabel>
        {/* a big team scrolls here, so "Unassign" stays in view below it (5.5rem = the rest of the menu) */}
        <div className="max-h-[min(18rem,calc(var(--radix-dropdown-menu-content-available-height)-5.5rem))] overflow-y-auto">
          {members.map((m) => (
            <DropdownMenuItem key={m.userId} textValue={m.name} onSelect={() => onAssign(m.userId)}>
              <PersonAvatar id={m.userId} name={m.name} members={members} /> {m.name}
            </DropdownMenuItem>
          ))}
        </div>
        {assignee && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => onAssign(null)}>
              {/* centred under the avatars */}
              <UserMinus className="mx-0.5" /> {t("Unassign")}
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
