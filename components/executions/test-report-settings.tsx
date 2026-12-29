"use client";
import * as React from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Eye, Loader2, Hash, Send } from "lucide-react";
import { toast } from "sonner";
import { BranchPicker } from "@/components/shared/branch-picker";
import { ChoicePills } from "@/components/shared/choice-pills";
import { PlanLockedButton, usePlanAllows } from "@/components/shared/plan-lock";
import { Avatar, EmptyState, ListSkeleton } from "@/components/shared/primitives";
import { Button } from "@/components/ui/button";
import { Checkbox, Switch } from "@/components/ui/controls";
import { DialogFooter } from "@/components/ui/dialog";
import { Input, Label } from "@/components/ui/input";
import { errorMessage } from "@/lib/api/client";
import type { ApiCiConnection } from "@/lib/api/executions.api";
import { projectMembersApi, type ProjectMember } from "@/lib/api/projects.api";
import { type ApiReportTest, type ApiTestReport, type ApiTestReportSettings, testReportApi, type TestReportInput } from "@/lib/api/test-schedules.api";
import { timeUntil, WEEKDAYS } from "@/lib/executions/when";
import { effectiveTimeZone, formatDateTime, t } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { cn } from "@/lib/utils";
import { WhenFields } from "./when-fields";

/** Who gets the report of the automated tests, when, and what it would say now. */
export function TestReportSettings({ projectId, connection, canEdit }: { projectId: string; connection: ApiCiConnection | null; canEdit: boolean }) {
  const { user } = useSession();
  const allowed = usePlanAllows("team");
  const [saved, setSaved] = React.useState<ApiTestReportSettings | null>(null);
  const [members, setMembers] = React.useState<ProjectMember[]>([]);
  const [value, setValue] = React.useState<TestReportInput | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState<"save" | "test" | null>(null);
  const [preview, setPreview] = React.useState<ApiTestReport | "loading" | null>(null);

  const apply = React.useCallback(
    (s: ApiTestReportSettings) => {
      setSaved(s);
      setValue(
        s.report
          ? { enabled: s.report.enabled, atTime: s.report.atTime, timezone: s.report.timezone, days: s.report.days, branch: s.report.branch, recipients: s.report.recipients, slack: s.report.slack, onlyFailures: s.report.onlyFailures }
          : { enabled: false, atTime: "08:00", timezone: effectiveTimeZone(), days: WEEKDAYS, branch: null, recipients: user ? [user.id] : [], slack: s.slackConnected, onlyFailures: false },
      );
    },
    [user],
  );
  React.useEffect(() => {
    let stale = false;
    Promise.all([testReportApi.get(projectId), projectMembersApi.assignable(projectId)])
      .then(([s, people]) => {
        if (stale) return;
        setMembers(people);
        apply(s);
      })
      .catch((e) => !stale && setError(errorMessage(e)));
    return () => {
      stale = true;
    };
  }, [projectId, apply]);

  if (error) return <EmptyState icon={<AlertTriangle />} title={t("Couldn't load the report settings")} description={error} />;
  if (!value || !saved) return <ListSkeleton rows={4} className="px-2 py-2" />;

  const locked = !canEdit || !allowed;
  const set = (patch: Partial<TestReportInput>) => setValue((v) => v && { ...v, ...patch });
  const nobody = value.enabled && !value.recipients.length && !value.slack;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy("save");
    try {
      apply(await testReportApi.save(projectId, value));
      toast.success(value.enabled ? t("The test report is on") : t("The test report is off"));
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };
  const sendTest = async () => {
    setBusy("test");
    try {
      const { sentTo } = await testReportApi.sendTest(projectId);
      toast.success(t("Sent to {email}", { email: sentTo }));
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };
  const togglePreview = async () => {
    if (preview) return setPreview(null);
    setPreview("loading");
    try {
      setPreview(await testReportApi.preview(projectId));
    } catch (err) {
      setPreview(null);
      toast.error(errorMessage(err));
    }
  };

  return (
    <form onSubmit={(e) => void save(e)}>
      <div className="max-h-[min(35rem,62vh)] space-y-5 overflow-y-auto px-5 py-5">
        <div className="flex items-start gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium" id="report-on">{t("Send a report of the automated tests")}</p>
            <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
              {t("How many tests passed and failed since the last report, which failures are new, and what was fixed. Nothing is sent when no test ran.")}
            </p>
            {saved.report?.enabled && (
              <p className="mt-1 text-xs text-faint">
                {t("Next report {when}", { when: timeUntil(saved.report.nextSendAt) })}
                {saved.report.lastSentAt && <> · {t("last sent {when}", { when: formatDateTime(saved.report.lastSentAt) })}</>}
              </p>
            )}
          </div>
          <Switch checked={value.enabled} disabled={locked} onCheckedChange={(enabled) => set({ enabled })} aria-labelledby="report-on" />
        </div>

        <WhenFields id="report" value={value} disabled={locked} onChange={set} />

        <div className="grid gap-2">
          <span className="text-[0.8125rem] font-medium">{t("Send it")}</span>
          <ChoicePills
            label={t("Send it")}
            value={value.onlyFailures ? "failures" : "always"}
            disabled={locked}
            onChange={(v) => set({ onlyFailures: v === "failures" })}
            options={[
              { value: "always", label: t("Passed or failed") },
              { value: "failures", label: t("Only when something fails") },
            ]}
          />
          <p className="text-xs text-muted-foreground">
            {value.onlyFailures ? t("Sent when a test fails or a scheduled run did not work. No message when everything passed.") : t("Sent every time tests ran, also when everything passed.")}
          </p>
        </div>

        <div className="grid gap-1.5">
          <span className="text-[0.8125rem] font-medium">{t("By email to")}</span>
          {!saved.emailDelivers && <p className="text-xs text-flaky">{t("No mail server is set up on this Veriqa server, so emails do not arrive.")}</p>}
          <ul className="max-h-[12.9375rem] divide-y divide-border overflow-y-auto rounded-lg border border-border">
            {members.map((m) => {
              const on = value.recipients.includes(m.userId);
              return (
                <li key={m.userId}>
                  <label className={cn("flex items-center gap-3 px-3 py-2 transition-colors", !locked && "cursor-pointer hover:bg-hover/60")}>
                    <Checkbox
                      checked={on}
                      disabled={locked}
                      onCheckedChange={() => set({ recipients: on ? value.recipients.filter((id) => id !== m.userId) : [...value.recipients, m.userId] })}
                      aria-label={m.name}
                    />
                    <Avatar name={m.name} color={m.color} src={m.avatarUrl} size={24} />
                    <span className="min-w-0 flex-1 truncate text-sm">{m.name}</span>
                    <span className="min-w-0 truncate text-xs text-muted-foreground max-sm:hidden">{m.email}</span>
                  </label>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="flex items-center gap-3">
          <Hash className="size-4 shrink-0 text-muted-foreground" />
          <div className="min-w-0 flex-1">
            <p className="text-sm" id="report-slack">{t("Also post it to Slack")}</p>
            {!saved.slackConnected && (
              <p className="text-xs text-muted-foreground">
                {t("Slack is not connected yet.")}{" "}
                <Link href="/settings?tab=api" className="font-medium text-primary hover:underline dark:text-ring">{t("Connect it in Settings")}</Link>
              </p>
            )}
          </div>
          <Switch checked={value.slack} disabled={locked || (!saved.slackConnected && !value.slack)} onCheckedChange={(slack) => set({ slack })} aria-labelledby="report-slack" />
        </div>

        <div className="grid gap-1.5 sm:w-1/2 sm:pr-2">
          <Label htmlFor="report-branch">{t("Branch")}</Label>
          {connection ? (
            <BranchPicker id="report-branch" projectId={projectId} disabled={locked} value={value.branch ?? ""} defaultBranch={connection.defaultBranch} allLabel={t("All branches")} onChange={(branch) => set({ branch: branch || null })} />
          ) : (
            // results can also come from another CI, whose branches Veriqa cannot list
            <Input id="report-branch" maxLength={200} disabled={locked} value={value.branch ?? ""} placeholder={t("All branches")} onChange={(e) => set({ branch: e.target.value || null })} />
          )}
        </div>

        {nobody && <p role="alert" className="text-sm text-fail">{t("Choose at least one person or Slack to send the report to.")}</p>}

        <div className="border-t border-border pt-4">
          <Button type="button" size="sm" variant="secondary" onClick={() => void togglePreview()} aria-expanded={!!preview}>
            {preview === "loading" ? <Loader2 className="animate-spin" /> : <Eye />} {preview && preview !== "loading" ? t("Hide preview") : t("What would it say now?")}
          </Button>
          {preview && preview !== "loading" && <ReportPreview report={preview} onlyFailures={value.onlyFailures} />}
        </div>
      </div>
      {canEdit && (
        <DialogFooter className="justify-between">
          {allowed ? (
            <>
              <Button type="button" variant="ghost" onClick={() => void sendTest()} disabled={!!busy}>
                {busy === "test" ? <Loader2 className="animate-spin" /> : <Send />} {t("Send one to me now")}
              </Button>
              <Button type="submit" disabled={!!busy || nobody || !value.days.length || !value.atTime}>
                {busy === "save" && <Loader2 className="animate-spin" />} {t("Save")}
              </Button>
            </>
          ) : (
            <PlanLockedButton plan="team" className="ml-auto">{t("Save")}</PlanLockedButton>
          )}
        </DialogFooter>
      )}
    </form>
  );
}

function ReportPreview({ report, onlyFailures }: { report: ApiTestReport; onlyFailures: boolean }) {
  const { totals, newFailures, stillFailing, fixed, problems } = report;
  const lists = [
    { title: t("New failures"), tone: "bg-fail", ...newFailures },
    { title: t("Still failing"), tone: "bg-fail/50", ...stillFailing },
    { title: t("Fixed"), tone: "bg-pass", ...fixed },
  ].filter((l) => l.count);
  const badNews = totals.failed > 0 || problems.some((p) => p.kind === "not_started" || p.kind === "no_results");
  return (
    <div className="mt-3 rounded-xl border border-border bg-elevated/30 p-4">
      <p className="text-xs text-muted-foreground">
        {formatDateTime(report.from)} → {formatDateTime(report.to)} · {report.runs.count === 1 ? t("1 test run") : t("{n} test runs", { n: report.runs.count })}
      </p>
      {totals.tests ? (
        <dl className="mt-3 grid grid-cols-4 gap-3">
          {[
            { label: t("Tests"), value: totals.tests },
            { label: t("Pass rate"), value: totals.passRate === null ? "—" : `${totals.passRate}%` },
            { label: t("Failing"), value: totals.failed, bad: totals.failed > 0 },
            { label: t("Flaky"), value: totals.flaky },
          ].map((s) => (
            <div key={s.label} className="min-w-0">
              <dt className="truncate text-xs text-muted-foreground">{s.label}</dt>
              <dd className={cn("tabular text-lg font-semibold", s.bad && "text-fail")}>{s.value}</dd>
            </div>
          ))}
        </dl>
      ) : (
        !problems.length && <p className="mt-3 text-sm">{t("No automated test ran in this period, so nothing would be sent.")}</p>
      )}
      {totals.tests > 0 && !lists.length && (
        <p className="mt-3 flex items-center gap-1.5 text-sm text-pass"><CheckCircle2 className="size-4" /> {t("Everything passed")}</p>
      )}
      {onlyFailures && totals.tests > 0 && !badNews && <p className="mt-3 text-sm">{t("Nothing failed, so nothing would be sent.")}</p>}
      {problems.map((p) => (
        <p key={`${p.name}${p.at}`} className="mt-3 flex gap-1.5 text-sm text-flaky">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          <span className="min-w-0 break-words">
            {p.name}:{" "}
            {p.kind === "not_started"
              ? t("could not start: {reason}", { reason: p.reason ?? "" })
              : p.kind === "no_results"
                ? t("started, but no results arrived")
                : p.kind === "waiting"
                  ? t("waiting for the first results")
                  : t("still running")}
          </span>
        </p>
      ))}
      {lists.map((l) => (
        <div key={l.title} className="mt-4">
          <p className="flex items-center gap-2 text-[0.8125rem] font-medium"><span className={cn("size-2 rounded-full", l.tone)} /> {l.title} ({l.count})</p>
          <ul className="mt-1.5 space-y-1">
            {l.items.map((x) => <TestLine key={`${x.filePath}${x.suiteName}${x.title}`} test={x} />)}
          </ul>
          {l.count > l.items.length && <p className="mt-1 text-xs text-faint">{t("and {n} more", { n: l.count - l.items.length })}</p>}
        </div>
      ))}
    </div>
  );
}

function TestLine({ test }: { test: ApiReportTest }) {
  return (
    <li className="min-w-0 text-sm">
      <span className="block truncate" title={test.title}>{[test.code, test.title].filter(Boolean).join(" · ")}</span>
      <span className="block truncate text-xs text-faint">{[test.filePath ?? test.suiteName, test.browsers.join(", ")].filter(Boolean).join(" · ")}</span>
    </li>
  );
}
