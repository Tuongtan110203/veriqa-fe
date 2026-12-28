import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  CircleDashed,
  Clock,
  Loader2,
  MinusCircle,
  Sparkles,
  XCircle,
  Bug,
  Wrench,
  Server,
  Timer,
  Database,
  FileCheck2,
  Eye,
  PenLine,
  RotateCcw,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type {
  AnalysisStatus,
  CaseStatus,
  Environment,
  FailureClass,
  Priority,
  RunStatus,
  ScriptStatus,
  TestResult,
  TestType,
} from "@/lib/types";
import { t } from "@/lib/i18n";

export function ResultBadge({ result, className }: { result: TestResult; className?: string }) {
  const map = {
    Passed: { v: "pass", I: CheckCircle2 },
    Failed: { v: "fail", I: XCircle },
    Flaky: { v: "flaky", I: AlertTriangle },
    Skipped: { v: "skip", I: MinusCircle },
    Blocked: { v: "default", I: Ban },
    Retest: { v: "run", I: RotateCcw },
    "Not run": { v: "outline", I: CircleDashed },
  } as const;
  const { v, I } = map[result];
  return (
    <Badge variant={v} className={className}>
      <I />
      {t(result === "Not run" ? "Untested" : result)}
    </Badge>
  );
}

export function ResultIcon({ result, className }: { result: TestResult; className?: string }) {
  const cls = cn("size-3.5 shrink-0", className);
  switch (result) {
    case "Passed": return <CheckCircle2 className={cn(cls, "text-pass")} />;
    case "Failed": return <XCircle className={cn(cls, "text-fail")} />;
    case "Flaky": return <AlertTriangle className={cn(cls, "text-flaky")} />;
    case "Skipped": return <MinusCircle className={cn(cls, "text-skip")} />;
    case "Blocked": return <Ban className={cn(cls, "text-muted-foreground")} />;
    case "Retest": return <RotateCcw className={cn(cls, "text-run")} />;
    default: return <CircleDashed className={cn(cls, "text-faint")} />;
  }
}

export function RunStatusBadge({ status, className }: { status: RunStatus; className?: string }) {
  const map = {
    Passed: { v: "pass", I: CheckCircle2 },
    Failed: { v: "fail", I: XCircle },
    Running: { v: "run", I: Loader2 },
    Cancelled: { v: "skip", I: Ban },
    Queued: { v: "outline", I: Clock },
  } as const;
  const { v, I } = map[status];
  return (
    <Badge variant={v} className={className}>
      <I className={status === "Running" ? "animate-spin" : undefined} />
      {t(status)}
    </Badge>
  );
}

const priorityBars: Record<Priority, number> = { Critical: 4, High: 3, Medium: 2, Low: 1 };
const priorityColor: Record<Priority, string> = {
  Critical: "bg-fail",
  High: "bg-warn",
  Medium: "bg-chart-warn",
  Low: "bg-skip",
};

export function PriorityIndicator({ priority, showLabel = true }: { priority: Priority; showLabel?: boolean }) {
  const n = priorityBars[priority];
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs text-foreground" title={t("Priority: {0}", { 0: String(priority) })}>
      <span className="flex h-3 items-end gap-[2px]" aria-hidden>
        {[1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className={cn("w-[3px] rounded-[1px]", i <= n ? priorityColor[priority] : "bg-border-strong")}
            style={{ height: `${4 + i * 2}px` }}
          />
        ))}
      </span>
      {showLabel && t(priority)}
    </span>
  );
}

const typeDot: Record<TestType, string> = {
  Functional: "var(--chart-1)",
  Regression: "var(--chart-2)",
  Smoke: "var(--chart-4)",
  API: "var(--chart-3)",
  UI: "var(--chart-5)",
  E2E: "var(--chart-7)",
  Performance: "var(--chart-6)",
  Security: "var(--chart-8)",
};

export function TypeTag({ type }: { type: TestType }) {
  return (
    <span className="inline-flex h-[1.375rem] items-center gap-1.5 rounded-tag border border-border bg-surface px-1.5 text-2xs font-medium text-muted-foreground">
      <span className="size-1.5 rounded-full" style={{ background: typeDot[type] }} />
      {type}
    </span>
  );
}

export function CaseStatusBadge({ status }: { status: CaseStatus }) {
  const cls: Record<CaseStatus, string> = {
    Active: "text-foreground",
    Draft: "text-muted-foreground",
    "In Review": "text-run",
    Deprecated: "text-faint line-through",
  };
  const dot: Record<CaseStatus, string> = {
    Active: "bg-pass",
    Draft: "bg-skip",
    "In Review": "bg-run",
    Deprecated: "bg-faint",
  };
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs", cls[status])}>
      <span className={cn("size-1.5 rounded-full", dot[status])} />
      {status}
    </span>
  );
}

export function AnalysisStatusBadge({ status, progress }: { status: AnalysisStatus; progress?: number }) {
  switch (status) {
    case "Analyzed":
      return (
        <Badge variant="ai">
          <Sparkles />
          {t("Analyzed")}
        </Badge>
      );
    case "Analyzing":
      return (
        <Badge variant="run">
          <Loader2 className="animate-spin" />
          {t("Analyzing")} {progress ? `${progress}%` : ""}
        </Badge>
      );
    case "Pending":
      return (
        <Badge variant="outline">
          <Clock />
          {t("Pending")}
        </Badge>
      );
    case "Failed":
      return (
        <Badge variant="fail">
          <XCircle />
          {t("Failed")}
        </Badge>
      );
  }
}

export function ScriptStatusBadge({ status }: { status: ScriptStatus }) {
  const map = {
    Approved: { v: "pass", I: FileCheck2 },
    "In Review": { v: "run", I: Eye },
    Draft: { v: "outline", I: PenLine },
    "AI Generated": { v: "ai", I: Sparkles },
  } as const;
  const { v, I } = map[status];
  return (
    <Badge variant={v}>
      <I />
      {t(status)}
    </Badge>
  );
}

const envDot: Record<Environment, string> = {
  Production: "bg-fail",
  Staging: "bg-[var(--chart-warn)]",
  UAT: "bg-run",
  Development: "bg-faint",
};
export function EnvBadge({ env, className }: { env: Environment; className?: string }) {
  return (
    <span className={cn("inline-flex h-[1.375rem] items-center gap-1.5 whitespace-nowrap rounded-tag border border-border bg-surface px-1.5 text-2xs font-medium text-muted-foreground", className)}>
      <span aria-hidden className={cn("size-1.5 shrink-0 rounded-full", envDot[env])} />
      {env === "Development" ? t("Dev") : t(env)}
    </span>
  );
}

export function ClassificationBadge({ c }: { c: FailureClass }) {
  const map: Record<FailureClass, { I: typeof Bug; cls: string }> = {
    "Product Bug": { I: Bug, cls: "text-fail border-transparent bg-fail/10" },
    "Test Script Issue": { I: Wrench, cls: "text-run border-transparent bg-run/10" },
    Environment: { I: Server, cls: "text-warn border-transparent bg-warn/10" },
    "Flaky / Timing": { I: Timer, cls: "text-flaky border-transparent bg-flaky/10" },
    "Test Data": { I: Database, cls: "text-muted-foreground border-transparent bg-elevated" },
  };
  const { I, cls } = map[c];
  return (
    <span className={cn("inline-flex h-[1.375rem] max-w-full items-center gap-1 rounded-tag border px-1.5 text-2xs font-medium", cls)} title={t(c)}>
      <I className="size-3 shrink-0" />
      <span className="truncate">{t(c)}</span>
    </span>
  );
}
