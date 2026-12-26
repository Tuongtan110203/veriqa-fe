"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Paperclip } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/controls";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { bugsApi, type BugDetail, type BugDraft, type BugSeverity, type CreateBugBody } from "@/lib/api/bugs.api";
import { errorMessage, isApiError } from "@/lib/api/client";
import type { WorkspaceMember } from "@/lib/api/workspaces.api";
import { projectMembersApi } from "@/lib/api/projects.api";
import { formatBytes } from "@/lib/executions/labels";
import { useSession } from "@/lib/session";
import { t } from "@/lib/i18n";
import { AddFilesButton, PendingFiles, uploadEvidence } from "./bug-evidence";
import { ListTextarea } from "@/components/shared/list-textarea";
import { BUG_SEVERITIES, SEVERITY_LABEL } from "./labels";

export type BugSource = Pick<CreateBugBody, "resultId" | "clusterId" | "snapshotId" | "testCaseId">;

const EMPTY = { title: "", steps: "", expected: "", actual: "", details: "", environment: "", version: "" };

export function CreateBugDialog({
  open,
  onOpenChange,
  projectId,
  source,
  defaultTitle = "",
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  /** a failed test, a failure cluster or a screenshot the bug comes from */
  source?: BugSource;
  defaultTitle?: string;
  onCreated?: (bug: BugDetail) => void;
}) {
  const router = useRouter();
  const { user } = useSession();
  const [form, setForm] = React.useState(EMPTY);
  const [severity, setSeverity] = React.useState<BugSeverity>("medium");
  const [priority, setPriority] = React.useState<BugSeverity>("medium");
  const [developer, setDeveloper] = React.useState("none");
  const [qa, setQa] = React.useState("none");
  const [members, setMembers] = React.useState<WorkspaceMember[]>([]);
  const [draft, setDraft] = React.useState<BugDraft | null>(null);
  const [loadingDraft, setLoadingDraft] = React.useState(false);
  const [copyEvidence, setCopyEvidence] = React.useState(true);
  const [files, setFiles] = React.useState<File[]>([]);
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const linked = !!(source?.resultId || source?.clusterId || source?.snapshotId || source?.testCaseId);
  const set = (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  // Reset only when the dialog opens: the callers' props change while it is closed.
  React.useEffect(() => {
    if (!open) return;
    setForm({ ...EMPTY, title: defaultTitle });
    setSeverity("medium");
    setPriority("medium");
    setDeveloper("none");
    setQa(user?.id ?? "none"); // the reporter verifies the fix by default
    setDraft(null);
    setCopyEvidence(true);
    setFiles([]);
    setError("");
    if (projectId) projectMembersApi.assignable(projectId).then(setMembers).catch(() => setMembers([]));
    if (!linked) return;
    let stale = false;
    setLoadingDraft(true);
    bugsApi
      .draft(projectId, {
        resultId: source?.resultId,
        clusterId: source?.clusterId,
        snapshotId: source?.snapshotId,
        testCaseId: source?.testCaseId,
      })
      .then((d) => {
        if (stale) return;
        setDraft(d);
        setForm((f) => ({
          ...f,
          title: f.title || d.title,
          steps: d.stepsToReproduce,
          expected: d.expectedResult,
          actual: d.actualResult,
          details: d.description,
          environment: d.environment,
        }));
      })
      .catch(() => undefined) // the form still works without the draft
      .finally(() => !stale && setLoadingDraft(false));
    return () => {
      stale = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = form.title.trim();
    if (title.length < 3 && !(linked && !title)) {
      setError(t("The title needs at least 3 characters."));
      return;
    }
    // Empty fields are sent so clearing a pre-filled one sticks; without a draft the server fills them.
    const text = (v: string) => (linked && !draft ? v.trim() || undefined : v.trim());
    setBusy(true);
    setError("");
    try {
      const bug = await bugsApi.create(projectId, {
        ...source,
        title: title || undefined,
        stepsToReproduce: text(form.steps),
        expectedResult: text(form.expected),
        actualResult: text(form.actual),
        description: text(form.details),
        environment: text(form.environment),
        foundInVersion: form.version.trim(),
        severity,
        priority,
        assigneeId: developer === "none" ? null : developer,
        qaAssigneeId: qa === "none" ? null : qa,
        copyEvidence,
      });
      const added = files.length ? await uploadEvidence(projectId, bug.id, files) : [];
      onOpenChange(false);
      onCreated?.({ ...bug, attachments: [...bug.attachments, ...added] });
      toast.success(t("{code} created", { code: bug.code }), {
        action: { label: t("Open"), onClick: () => router.push(`/bugs?project=${projectId}&bug=${bug.id}`) },
      });
    } catch (err) {
      setError(isApiError(err) && err.fields.title ? err.fields.title : errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const people = members.filter((m) => m.role !== "viewer");
  const evidence = draft?.evidence ?? [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("Report a bug")}</DialogTitle>
          <DialogDescription>
            {loadingDraft
              ? source?.snapshotId ? t("Filling in from the screenshot…") : t("Filling in from the failed test…")
              : linked
                ? source?.snapshotId
                  ? t("Filled in from the screenshot — check it before you send. Creating the bug also rejects the screenshot.")
                  : t("Filled in from the failed test — check it before you send.")
                : t("Describe what went wrong and how to reproduce it.")}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit}>
          <div className="grid gap-4 p-5">
            <Field id="bug-title" label={t("Title")}>
              <Input id="bug-title" value={form.title} maxLength={300} onChange={set("title")} autoFocus placeholder={t("What is broken, where")} />
            </Field>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={t("Severity")} hint={t("How bad the impact is")}>
                <Select value={severity} onValueChange={(v) => setSeverity(v as BugSeverity)}>
                  <SelectTrigger aria-label={t("Severity")}><SelectValue /></SelectTrigger>
                  <SelectContent>{BUG_SEVERITIES.map((s) => <SelectItem key={s} value={s}>{t(SEVERITY_LABEL[s])}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
              <Field label={t("Priority")} hint={t("How soon it must be fixed")}>
                <Select value={priority} onValueChange={(v) => setPriority(v as BugSeverity)}>
                  <SelectTrigger aria-label={t("Priority")}><SelectValue /></SelectTrigger>
                  <SelectContent>{BUG_SEVERITIES.map((s) => <SelectItem key={s} value={s}>{t(SEVERITY_LABEL[s])}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
              <Field label={t("Developer")} hint={t("Fixes the bug")}>
                <PersonSelect label={t("Developer")} value={developer} onChange={setDeveloper} people={people} meId={user?.id} />
              </Field>
              <Field label={t("QA")} hint={t("Verifies the fix")}>
                <PersonSelect label={t("QA")} value={qa} onChange={setQa} people={people} meId={user?.id} />
              </Field>
              <Field id="bug-environment" label={t("Environment")}>
                <Input id="bug-environment" value={form.environment} maxLength={80} onChange={set("environment")} placeholder="staging" />
              </Field>
              <Field id="bug-version" label={t("Found in version")}>
                <Input id="bug-version" value={form.version} maxLength={80} onChange={set("version")} placeholder="1.4.0" />
              </Field>
            </div>

            <Field id="bug-steps" label={t("Steps to reproduce")}>
              <ListTextarea
                id="bug-steps"
                rows={5}
                value={form.steps}
                maxLength={20000}
                onValueChange={(steps) => setForm((f) => ({ ...f, steps }))}
                placeholder={"1. …\n2. …"}
              />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field id="bug-expected" label={t("Expected result")}>
                <ListTextarea
                  id="bug-expected"
                  rows={3}
                  value={form.expected}
                  maxLength={5000}
                  onValueChange={(expected) => setForm((f) => ({ ...f, expected }))}
                />
              </Field>
              <Field id="bug-actual" label={t("Actual result")}>
                <ListTextarea
                  id="bug-actual"
                  rows={3}
                  value={form.actual}
                  maxLength={5000}
                  onValueChange={(actual) => setForm((f) => ({ ...f, actual }))}
                />
              </Field>
            </div>

            <section className="grid gap-2">
              <div className="flex items-center justify-between gap-2">
                <Label>{t("Evidence")}</Label>
                <AddFilesButton onFiles={(f) => setFiles((cur) => [...cur, ...f])} />
              </div>
              {evidence.length > 0 && (
                <label className="flex cursor-pointer items-start gap-2.5 rounded-md border border-border bg-elevated/40 px-3 py-2 text-xs">
                  <Checkbox checked={copyEvidence} onCheckedChange={(v) => setCopyEvidence(!!v)} className="mt-0.5" />
                  <span>
                    {source?.snapshotId ? t("Attach the screenshots ({n})", { n: evidence.length }) : t("Attach files from the failed test ({n})", { n: evidence.length })}
                    <span className="mt-0.5 block text-faint">
                      {evidence.slice(0, 3).map((f) => `${f.name} (${formatBytes(f.size)})`).join(" · ")}
                      {evidence.length > 3 && " …"}
                    </span>
                  </span>
                </label>
              )}
              <PendingFiles files={files} onRemove={(i) => setFiles((cur) => cur.filter((_, j) => j !== i))} />
              {!evidence.length && !files.length && (
                <p className="flex items-center gap-1.5 text-xs text-faint"><Paperclip className="size-3.5" /> {t("Screenshots, videos, logs or HAR files, up to 25 MB each.")}</p>
              )}
            </section>

            <Field id="bug-details" label={t("Error log & notes")}>
              <Textarea id="bug-details" rows={4} value={form.details} maxLength={20000} onChange={set("details")} className="font-mono text-xs" placeholder={t("Stack trace, console errors, anything else that helps")} />
            </Field>

          </div>
          <DialogFooter>
            {/* in the footer, so it is seen wherever the long form is scrolled to */}
            {error && <p className="mr-auto min-w-0 text-xs text-fail" role="alert">{error}</p>}
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>{t("Cancel")}</Button>
            <Button type="submit" disabled={busy || loadingDraft}>{busy && <Loader2 className="animate-spin" />} {t("Create bug")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Field({ id, label, hint, children }: { id?: string; label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>
        {label} {hint && <span className="font-normal text-faint">· {hint}</span>}
      </Label>
      {children}
    </div>
  );
}

export function PersonSelect({
  label,
  value,
  onChange,
  people,
  meId,
  current,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (id: string) => void;
  people: WorkspaceMember[];
  meId?: string;
  /** someone who is no longer a member but still holds the bug */
  current?: { id: string; name: string } | null;
  disabled?: boolean;
}) {
  return (
    <Select value={value} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger aria-label={label}><SelectValue /></SelectTrigger>
      <SelectContent>
        <SelectItem value="none">{t("Unassigned")}</SelectItem>
        {current && !people.some((m) => m.userId === current.id) && <SelectItem value={current.id}>{current.name}</SelectItem>}
        {people.map((m) => (
          <SelectItem key={m.userId} value={m.userId}>{m.userId === meId ? t("{name} (me)", { name: m.name }) : m.name}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
