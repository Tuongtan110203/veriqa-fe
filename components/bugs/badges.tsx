import { Ban, CheckCircle2, CircleDot, CircleSlash, Clock } from "lucide-react";
import type { BugSeverity, BugStatus } from "@/lib/api/bugs.api";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { SEVERITY_CLASS, SEVERITY_LABEL, STATUS_CLASS, STATUS_LABEL } from "./labels";

const PILL = "inline-flex h-[1.375rem] items-center gap-1 whitespace-nowrap rounded-tag border px-1.5 align-middle text-2xs font-medium";
const STATUS_ICON: Record<BugStatus, typeof Clock> = { open: CircleDot, in_progress: Clock, resolved: CheckCircle2, closed: CircleSlash, rejected: Ban };

export function BugStatusBadge({ status, className }: { status: BugStatus; className?: string }) {
  const Icon = STATUS_ICON[status];
  return (
    <span className={cn(PILL, STATUS_CLASS[status], className)}>
      <Icon className="size-3 shrink-0" />
      {t(STATUS_LABEL[status])}
    </span>
  );
}

export function SeverityBadge({ severity, className }: { severity: BugSeverity; className?: string }) {
  return (
    <span className={cn(PILL, SEVERITY_CLASS[severity], className)}>
      <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-current" />
      {t(SEVERITY_LABEL[severity])}
    </span>
  );
}
