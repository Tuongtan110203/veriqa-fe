"use client";
import * as React from "react";
import Link from "next/link";
import { AlertTriangle, CalendarClock, FolderClosed, GitBranch, Loader2, Mail, MoreHorizontal, Pencil, Play, Plug, Plus, Tag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { BranchPicker } from "@/components/shared/branch-picker";
import { ChoicePills } from "@/components/shared/choice-pills";
import { PlanLockedButton, usePlanAllows } from "@/components/shared/plan-lock";
import { EmptyState, ListSkeleton } from "@/components/shared/primitives";
import { RunStatusBadge } from "@/components/shared/status";
import { pickedSuites, SuiteChecklist } from "@/components/shared/suite-checklist";
import { TagPicker } from "@/components/shared/tag-picker";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/controls";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input, Label } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { errorMessage } from "@/lib/api/client";
import type { ApiCiConnection } from "@/lib/api/executions.api";
import { type ApiTestSchedule, type TestScheduleInput, testSchedulesApi } from "@/lib/api/test-schedules.api";
import { suitesApi } from "@/lib/api/test-management.api";
import { confirmDelete } from "@/lib/confirm";
import { RUN_STATUS_LABEL } from "@/lib/executions/labels";
import { describeWhen, EVERY_DAY, timeUntil } from "@/lib/executions/when";
import { effectiveTimeZone, formatDateTime, t } from "@/lib/i18n";
import { automatedTree, type SuiteNode } from "@/lib/test-cases/suite-tree";
import { cn } from "@/lib/utils";
import { TestReportSettings } from "./test-report-settings";
import { WhenFields } from "./when-fields";

const MAX_SCHEDULES = 10;
const SUITES_SHOWN = 2;

type Scope = "workflow" | "suites" | "tag";

/** Tests that start on their own, and the report of what they found. */
export function SchedulesDialog({
  open,
  onOpenChange,
  projectId,
  connection,
  canEdit,
  onConnectCi,
  onChanged,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  connection: ApiCiConnection | null;
  canEdit: boolean;
  /** undefined = this person may not connect a repository */
  onConnectCi?: () => void;
  onChanged: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("Schedules & report")}</DialogTitle>
          <DialogDescription>{t("Run the automated tests while everybody sleeps, and read in the morning what broke.")}</DialogDescription>
        </DialogHeader>
        <Tabs defaultValue="schedules">
          <TabsList className="px-5">
            <TabsTrigger value="schedules"><CalendarClock /> {t("Scheduled runs")}</TabsTrigger>
            <TabsTrigger value="report"><Mail /> {t("Test report")}</TabsTrigger>
          </TabsList>
          <TabsContent value="schedules">
            <Schedules projectId={projectId} connection={connection} canEdit={canEdit} onConnectCi={onConnectCi} onChanged={onChanged} />
          </TabsContent>
          <TabsContent value="report">
            <TestReportSettings projectId={projectId} connection={connection} canEdit={canEdit} />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

function Schedules({
  projectId,
  connection,
  canEdit,
  onConnectCi,
  onChanged,
}: Pick<React.ComponentProps<typeof SchedulesDialog>, "projectId" | "connection" | "canEdit" | "onConnectCi" | "onChanged">) {
  const allowed = usePlanAllows("team");
  const [list, setList] = React.useState<ApiTestSchedule[] | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [editing, setEditing] = React.useState<ApiTestSchedule | "new" | null>(null);
  const [busy, setBusy] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    try {
      setList(await testSchedulesApi.list(projectId));
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [projectId]);
  React.useEffect(() => void load(), [load]);

  const act = async (id: string, work: () => Promise<unknown>, done?: string) => {
    setBusy(id);
    try {
      await work();
      if (done) toast.success(done);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(null);
      await load();
      onChanged();
    }
  };

  const remove = async (s: ApiTestSchedule) => {
    if (await confirmDelete(s.name)) await act(s.id, () => testSchedulesApi.remove(projectId, s.id), t("Schedule deleted"));
  };

  if (error)
    return <EmptyState icon={<AlertTriangle />} title={t("Couldn't load the schedules")} description={error} action={<Button variant="secondary" onClick={() => void load()}>{t("Try again")}</Button>} />;
  if (!list) return <ListSkeleton rows={2} className="px-2 py-2" />;
  if (editing)
    return (
      <ScheduleForm
        projectId={projectId}
        schedule={editing === "new" ? null : editing}
        defaultBranch={connection?.defaultBranch ?? "main"}
        workflow={connection?.workflowId ?? t("the workflow")}
        onCancel={() => setEditing(null)}
        onSaved={async () => {
          setEditing(null);
          await load();
          onChanged();
        }}
      />
    );

  const add = !canEdit ? undefined : !allowed ? (
    <PlanLockedButton plan="team"><Plus /> {t("Add schedule")}</PlanLockedButton>
  ) : connection ? (
    <Button onClick={() => setEditing("new")} disabled={list.length >= MAX_SCHEDULES} title={list.length >= MAX_SCHEDULES ? t("At most {0} schedules per project", { 0: MAX_SCHEDULES }) : undefined}>
      <Plus /> {t("Add schedule")}
    </Button>
  ) : onConnectCi ? (
    <Button onClick={onConnectCi}><Plug /> {t("Connect CI")}</Button>
  ) : undefined;

  if (!list.length)
    return (
      <EmptyState
        className="py-12"
        icon={<CalendarClock />}
        title={connection ? t("No scheduled runs yet") : t("Connect a GitHub repository first")}
        description={
          connection
            ? t("Choose a time, for example every night at 01:00, and Veriqa starts your GitHub workflow then.")
            : t("Veriqa starts the workflow of the connected repository at the time you choose.")
        }
        action={add}
      />
    );

  return (
    <>
      <ul className="max-h-[min(26.25rem,55vh)] divide-y divide-border overflow-y-auto">
        {list.map((s) => (
          <li key={s.id} className="flex items-start gap-3 px-5 py-4">
            <Switch
              className="mt-0.5"
              checked={s.enabled}
              disabled={!canEdit || !allowed || busy === s.id}
              onCheckedChange={(enabled) => void act(s.id, () => testSchedulesApi.update(projectId, s.id, { enabled }))}
              aria-label={s.name}
            />
            <div className={cn("min-w-0 flex-1", !s.enabled && "opacity-65")}>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="truncate text-sm font-medium">{s.name}</span>
                {s.lastRun && (
                  <Link href={`/executions/${s.lastRun.id}?project=${projectId}`} className="rounded-md" title={t("Last run #{n}", { n: s.lastRun.number })}>
                    <RunStatusBadge status={RUN_STATUS_LABEL[s.lastRun.status]} />
                  </Link>
                )}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                <span>{describeWhen(s)}</span>
                <span className="inline-flex items-center gap-1 font-mono"><GitBranch className="size-3" /> {s.branch ?? connection?.defaultBranch ?? t("default branch")}</span>
                {s.grep && <span className="inline-flex items-center gap-1 font-mono"><Tag className="size-3" /> {s.grep}</span>}
                {s.suites.length > 0 && (
                  <span className="inline-flex min-w-0 items-center gap-1" title={s.suites.map((x) => x.name).join(", ")}>
                    <FolderClosed className="size-3 shrink-0" />
                    <span className="truncate">{s.suites.slice(0, SUITES_SHOWN).map((x) => x.name).join(", ")}</span>
                    {s.suites.length > SUITES_SHOWN && <span className="shrink-0">+{s.suites.length - SUITES_SHOWN}</span>}
                  </span>
                )}
                {s.suiteIds.length > 0 && !s.suites.length && (
                  <span className="inline-flex items-center gap-1 text-fail"><AlertTriangle className="size-3" /> {t("The chosen suites were deleted")}</span>
                )}
              </div>
              <p className="mt-1 text-xs text-faint" title={s.enabled ? formatDateTime(s.nextRunAt) : undefined}>
                {s.enabled ? t("Next run {when}", { when: timeUntil(s.nextRunAt) }) : t("Switched off")}
                {s.lastRunAt && <> · {t("last started {when}", { when: formatDateTime(s.lastRunAt) })}</>}
              </p>
              {s.lastError && (
                <p className="mt-2 flex gap-1.5 rounded-lg bg-fail/8 px-2.5 py-2 text-xs text-fail">
                  <AlertTriangle className="mt-px size-3.5 shrink-0" />
                  <span className="min-w-0 break-words">{t("The last run could not start: {reason}", { reason: s.lastError })}</span>
                </p>
              )}
            </div>
            {canEdit && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button size="icon-sm" variant="ghost" aria-label={t("Actions for {0}", { 0: s.name })}>
                    {busy === s.id ? <Loader2 className="animate-spin" /> : <MoreHorizontal />}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem disabled={!allowed || !connection} onSelect={() => void act(s.id, () => testSchedulesApi.runNow(projectId, s.id), t("GitHub Actions workflow dispatched"))}>
                    <Play /> {t("Run now")}
                  </DropdownMenuItem>
                  <DropdownMenuItem disabled={!allowed} onSelect={() => setEditing(s)}><Pencil /> {t("Edit")}</DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    onSelect={() => void remove(s)}
                  >
                    <Trash2 /> {t("Delete")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </li>
        ))}
      </ul>
      {add && <DialogFooter>{add}</DialogFooter>}
    </>
  );
}

function ScheduleForm({
  projectId,
  schedule,
  defaultBranch,
  workflow,
  onCancel,
  onSaved,
}: {
  projectId: string;
  schedule: ApiTestSchedule | null;
  defaultBranch: string;
  workflow: string;
  onCancel: () => void;
  onSaved: () => Promise<void>;
}) {
  const [value, setValue] = React.useState<TestScheduleInput>(() =>
    schedule
      ? { name: schedule.name, enabled: schedule.enabled, atTime: schedule.atTime, timezone: schedule.timezone, days: schedule.days, branch: schedule.branch, grep: schedule.grep, suiteIds: schedule.suiteIds }
      : { name: t("Nightly regression"), enabled: true, atTime: "01:00", timezone: effectiveTimeZone(), days: EVERY_DAY, branch: null, grep: null, suiteIds: [] },
  );
  const [saving, setSaving] = React.useState(false);
  const [scope, setScope] = React.useState<Scope>(schedule?.suiteIds.length ? "suites" : schedule?.grep ? "tag" : "workflow");
  const [picked, setPicked] = React.useState(() => new Set(schedule?.suiteIds));
  const [tree, setTree] = React.useState<SuiteNode[] | null>(null);
  const [treeError, setTreeError] = React.useState("");
  React.useEffect(() => {
    let alive = true;
    suitesApi
      .list(projectId)
      .then((suites) => alive && setTree(automatedTree(suites)))
      .catch((e) => alive && setTreeError(errorMessage(e)));
    return () => {
      alive = false;
    };
  }, [projectId]);
  const chosen = tree ? pickedSuites(tree, picked) : [];
  const set = (patch: Partial<TestScheduleInput>) => setValue((v) => ({ ...v, ...patch }));
  const chose = scope === "workflow" || (scope === "suites" ? chosen.length > 0 : !!value.grep?.trim());
  const valid = value.name.trim() && value.atTime && value.days.length && chose;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    setSaving(true);
    const body = { ...value, grep: scope === "tag" ? value.grep : null, suiteIds: scope === "suites" ? chosen.map((s) => s.id) : [] };
    try {
      if (schedule) await testSchedulesApi.update(projectId, schedule.id, body);
      else await testSchedulesApi.create(projectId, body);
      toast.success(t("Schedule saved"));
      await onSaved();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={(e) => void save(e)}>
      <div className="max-h-[min(35rem,62vh)] space-y-4 overflow-y-auto px-5 py-5">
        <div className="grid gap-1.5">
          <Label htmlFor="schedule-name">{t("Name")}</Label>
          <Input id="schedule-name" autoFocus required maxLength={80} value={value.name} onChange={(e) => set({ name: e.target.value })} />
        </div>
        <WhenFields id="schedule" value={value} onChange={set} />
        <div className="grid gap-1.5 sm:w-1/2 sm:pr-2">
          <Label htmlFor="schedule-branch">{t("Branch")}</Label>
          <BranchPicker id="schedule-branch" projectId={projectId} value={value.branch ?? ""} defaultBranch={defaultBranch} onChange={(branch) => set({ branch: branch || null })} />
        </div>
        <div className="grid gap-2">
          <span className="text-[0.8125rem] font-medium">{t("What to run")}</span>
          <ChoicePills<Scope>
            label={t("What to run")}
            value={scope}
            onChange={setScope}
            options={[
              { value: "workflow", label: t("Workflow default") },
              { value: "suites", label: t("Suites and folders") },
              { value: "tag", label: t("Tag or name") },
            ]}
          />
          {scope === "workflow" ? (
            <p className="text-xs text-muted-foreground">{t("Runs whatever {0} runs when nothing is chosen.", { 0: workflow })}</p>
          ) : scope === "tag" ? (
            <>
              <TagPicker id="schedule-tag" projectId={projectId} value={value.grep ?? ""} allowName onChange={(grep) => set({ grep })} />
              <p className="text-xs text-muted-foreground">{t("Runs every test with this tag, in the code or on its test case.")} {t("Needs the grep input in your workflow; the one Veriqa sets up has it.")}</p>
            </>
          ) : treeError ? (
            <p role="alert" className="text-xs text-fail">{treeError}</p>
          ) : !tree ? (
            <p className="flex h-24 items-center justify-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> {t("Loading suites…")}</p>
          ) : (
            <>
              <SuiteChecklist tree={tree} picked={picked} onChange={setPicked} empty={t("No suite has automated test cases yet.")} />
              <p className="text-xs text-muted-foreground" aria-live="polite">
                {chosen.length ? t("{0} suite(s) · {1} automated test case(s)", { 0: chosen.length, 1: chosen.reduce((n, s) => n + s.total, 0) }) : t("Pick at least one suite")}
              </p>
              <p className="text-xs text-muted-foreground">{t("Tests added to them later run too.")} {t("Needs the grep input in your workflow; the one Veriqa sets up has it.")}</p>
            </>
          )}
        </div>
      </div>
      <DialogFooter>
        <Button type="button" variant="ghost" onClick={onCancel}>{t("Cancel")}</Button>
        <Button type="submit" disabled={!valid || saving}>
          {saving && <Loader2 className="animate-spin" />} {t("Save schedule")}
        </Button>
      </DialogFooter>
    </form>
  );
}
