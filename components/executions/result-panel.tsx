"use client";
import { confirmDelete } from "@/lib/confirm";
import * as React from "react";
import { ReportBug } from "@/components/bugs/report-bug";
import Link from "next/link";
import { toast } from "sonner";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  Loader2,
  MessageSquare,
  Paperclip,
  Pencil,
  Trash2,
  Upload,
  Video,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/controls";
import { Tooltip } from "@/components/ui/tooltip";
import { Avatar } from "@/components/shared/primitives";
import { PriorityIndicator, ResultIcon } from "@/components/shared/status";
import { errorMessage, isApiError } from "@/lib/api/client";
import { type CustomStatusesMap, projectSettingsApi } from "@/lib/api/projects.api";
import {
  type ApiAttachment,
  type ApiManualResult,
  type ApiResultStep,
  type ApiRunResultDetail,
  runResultsApi,
  userOf,
} from "@/lib/api/executions.api";
import type { WorkspaceMember } from "@/lib/api/workspaces.api";
import { formatBytes, MANUAL_LABEL, MARKS, resultLabel } from "@/lib/executions/labels";
import { timeAgo } from "@/lib/format";
import { PRIORITY_LABEL } from "@/lib/test-cases/labels";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";

const MARK_STYLE: Record<ApiManualResult, string> = {
  passed: "data-[on=true]:border-pass data-[on=true]:bg-pass/10 data-[on=true]:text-pass",
  failed: "data-[on=true]:border-fail data-[on=true]:bg-fail/10 data-[on=true]:text-fail",
  blocked: "data-[on=true]:border-flaky data-[on=true]:bg-flaky/10 data-[on=true]:text-flaky",
  skipped: "data-[on=true]:border-border-strong data-[on=true]:bg-elevated data-[on=true]:text-foreground",
  retest: "data-[on=true]:border-run data-[on=true]:bg-run/10 data-[on=true]:text-run",
  not_run: "data-[on=true]:border-border-strong data-[on=true]:bg-elevated",
};
const MAX_UPLOAD = 25 * 1024 * 1024;
const ACCEPT = ".png,.jpg,.jpeg,.gif,.webp,.mp4,.webm,.mov,.pdf,.txt,.log,.csv,.md,.json,.har,.zip";

/** Status buttons for a test or a step. */
function MarkButtons({
  value,
  onMark,
  disabled,
  compact,
}: {
  value: string;
  onMark: (s: ApiManualResult) => void;
  disabled?: boolean;
  compact?: boolean;
}) {
  return (
    <div className={cn("flex flex-wrap gap-1", compact && "gap-0.5")} role="radiogroup">
      {MARKS.map((m, i) => (
        <Tooltip key={m} content={MANUAL_LABEL[m]} shortcut={compact ? undefined : String(i + 1)}>
          <button
            type="button"
            role="radio"
            aria-checked={value === m}
            aria-label={MANUAL_LABEL[m]}
            data-on={value === m}
            disabled={disabled}
            onClick={() => onMark(value === m ? "not_run" : m)}
            className={cn(
              "inline-flex items-center gap-1 rounded-md border border-border text-xs font-medium text-muted-foreground transition hover:bg-hover disabled:pointer-events-none disabled:opacity-50",
              compact ? "size-7 justify-center" : "h-8 px-2.5",
              MARK_STYLE[m],
            )}
          >
            <ResultIcon result={resultLabel(m)} className={value === m ? undefined : "text-current"} />
            {!compact && MANUAL_LABEL[m]}
          </button>
        </Tooltip>
      ))}
    </div>
  );
}

/** Saves on blur when the text changed. */
function BlurText({
  value,
  onSave,
  placeholder,
  disabled,
  rows = 2,
  className,
}: {
  value: string;
  onSave: (v: string) => Promise<unknown>;
  placeholder: string;
  disabled?: boolean;
  rows?: number;
  className?: string;
}) {
  const [text, setText] = React.useState(value);
  React.useEffect(() => setText(value), [value]);
  return (
    <Textarea
      value={text}
      rows={rows}
      disabled={disabled}
      placeholder={placeholder}
      className={className}
      onChange={(e) => setText(e.target.value)}
      onBlur={() => {
        if (text.trim() !== value) void onSave(text.trim());
      }}
    />
  );
}

export function ResultPanel({
  projectId,
  runId,
  resultId,
  editable,
  canComment,
  isAdmin,
  meId,
  members,
  position,
  onPrev,
  onNext,
  onChanged,
  onMarked,
}: {
  projectId: string;
  runId: string;
  resultId: string;
  /** run open and caller member+ */
  editable: boolean;
  canComment: boolean;
  isAdmin: boolean;
  meId: string;
  members: WorkspaceMember[];
  position: { index: number; total: number };
  onPrev?: () => void;
  onNext?: () => void;
  /** The test changed (status, assignee, counts) — refresh the list and run totals. */
  onChanged: (r: ApiRunResultDetail) => void;
  /** The tester set the test status by hand (auto-advance hook). */
  onMarked?: (status: ApiManualResult) => void;
}) {
  const [r, setR] = React.useState<ApiRunResultDetail | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [uploading, setUploading] = React.useState<string | null>(null);
  const [comment, setComment] = React.useState("");
  const [editing, setEditing] = React.useState<{ id: string; body: string } | null>(null);
  const [customStatuses, setCustomStatuses] = React.useState<CustomStatusesMap | null>(null);
  const fileInput = React.useRef<HTMLInputElement>(null);
  const uploadStep = React.useRef<string | undefined>(undefined);

  React.useEffect(() => {
    let alive = true;
    projectSettingsApi
      .getCustomStatuses(projectId)
      .then((res) => alive && setCustomStatuses(res))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [projectId]);

  React.useEffect(() => {
    let alive = true;
    setR(null);
    setError(null);
    runResultsApi
      .get(projectId, runId, resultId)
      .then((d) => alive && setR(d))
      .catch((e) => alive && setError(errorMessage(e)));
    return () => {
      alive = false;
    };
  }, [projectId, runId, resultId]);

  const apply = (d: ApiRunResultDetail) => {
    setR(d);
    onChanged(d);
  };
  const fail = (e: unknown) => {
    if (isApiError(e, "RUN_CLOSED")) toast.error(t("This run is completed"), { description: t("Reopen it to change results.") });
    else if (isApiError(e, "ASSIGNEE_NOT_MEMBER")) toast.error(t("That person is no longer in the workspace"));
    else toast.error(errorMessage(e));
  };

  const mark = React.useCallback(
    async (status: ApiManualResult) => {
      if (!r) return;
      setBusy(true);
      try {
        apply(await runResultsApi.update(projectId, runId, r.id, { status }));
        onMarked?.(status);
      } catch (e) {
        fail(e);
      } finally {
        setBusy(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- apply/fail only use stable setters + props
    [r, projectId, runId, onMarked],
  );

  // Keyboard: 1–5 mark the test, 0 = Untested (ignored while typing).
  React.useEffect(() => {
    if (!editable) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey || t.closest("input, textarea, select, [contenteditable=true], [role=dialog]")) return;
      const i = "12345".indexOf(e.key);
      if (i >= 0) void mark(MARKS[i]!);
      else if (e.key === "0") void mark("not_run");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editable, mark]);

  const patch = async (body: Parameters<typeof runResultsApi.update>[3]) => {
    if (!r) return;
    try {
      apply(await runResultsApi.update(projectId, runId, r.id, body));
    } catch (e) {
      fail(e);
    }
  };
  const markStep = async (step: ApiResultStep, body: { status?: ApiManualResult; actual?: string }) => {
    if (!r) return;
    try {
      apply(await runResultsApi.updateStep(projectId, runId, r.id, step.id, body));
    } catch (e) {
      fail(e);
    }
  };

  const pickFile = (stepId?: string) => {
    uploadStep.current = stepId;
    fileInput.current?.click();
  };
  const upload = async (files: FileList | null) => {
    if (!r || !files?.length) return;
    const stepId = uploadStep.current;
    for (const file of Array.from(files)) {
      if (file.size > MAX_UPLOAD) {
        toast.error(t("{name} is over 25 MB", { name: file.name }));
        continue;
      }
      setUploading(file.name);
      try {
        const a = await runResultsApi.upload(projectId, runId, r.id, file, stepId);
        setR((cur) => (cur ? { ...cur, attachments: [...cur.attachments, a], attachmentCount: cur.attachmentCount + 1 } : cur));
      } catch (e) {
        if (isApiError(e, "UNSUPPORTED_FILE")) toast.error(t("{name}: file type not allowed", { name: file.name }), { description: t("Images, videos, PDF, text/log, JSON/HAR or ZIP.") });
        else if (isApiError(e, "TOO_MANY_ATTACHMENTS")) toast.error(t("This test already has 20 files"));
        else if (isApiError(e, "PAYLOAD_TOO_LARGE")) toast.error(t("{name} is over 25 MB", { name: file.name }));
        else fail(e);
        break;
      } finally {
        setUploading(null);
      }
    }
    if (fileInput.current) fileInput.current.value = "";
  };
  const removeFile = async (a: ApiAttachment) => {
    if (!r) return;
    if (!(await confirmDelete(a.name))) return;
    try {
      await runResultsApi.removeAttachment(projectId, runId, r.id, a.id);
      setR((cur) => (cur ? { ...cur, attachments: cur.attachments.filter((x) => x.id !== a.id), attachmentCount: cur.attachmentCount - 1 } : cur));
    } catch (e) {
      if (isApiError(e, "NOT_YOUR_ATTACHMENT")) toast.error(t("Only the uploader or an admin can delete this file"));
      else fail(e);
    }
  };

  const addComment = async () => {
    if (!r || !comment.trim()) return;
    try {
      const c = await runResultsApi.addComment(projectId, runId, r.id, comment.trim());
      setR((cur) => (cur ? { ...cur, comments: [...cur.comments, c], commentCount: cur.commentCount + 1 } : cur));
      setComment("");
    } catch (e) {
      fail(e);
    }
  };
  const saveEdit = async () => {
    if (!r || !editing?.body.trim()) return;
    try {
      const c = await runResultsApi.editComment(projectId, runId, r.id, editing.id, editing.body.trim());
      setR((cur) => (cur ? { ...cur, comments: cur.comments.map((x) => (x.id === c.id ? c : x)) } : cur));
      setEditing(null);
    } catch (e) {
      fail(e);
    }
  };
  const removeComment = async (id: string) => {
    if (!r) return;
    if (!(await confirmDelete(t("this comment")))) return;
    try {
      await runResultsApi.removeComment(projectId, runId, r.id, id);
      setR((cur) => (cur ? { ...cur, comments: cur.comments.filter((x) => x.id !== id), commentCount: cur.commentCount - 1 } : cur));
    } catch (e) {
      fail(e);
    }
  };

  if (error) return <div className="p-6 text-sm text-fail">{t("Couldn't load this test: {error}", { error })}</div>;
  if (!r)
    return (
      <div className="grid gap-3 p-5">
        <Skeleton className="h-7 w-2/3" />
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    );

  const assignee = userOf(r.assignee);
  const executor = userOf(r.executedBy);
  const caseFiles = r.attachments.filter((a) => !a.stepId);
  const filesOf = (stepId: string) => r.attachments.filter((a) => a.stepId === stepId);

  return (
    <div className="flex min-h-0 flex-col">
      <input ref={fileInput} type="file" multiple accept={ACCEPT} className="hidden" onChange={(e) => void upload(e.target.files)} />

      {/* header */}
      <div className="flex items-start gap-3 border-b border-border px-5 py-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-faint">
            {r.caseCode && <span className="font-mono">{r.caseCode}</span>}
            {r.suiteName && <><span>·</span><span>{r.suiteName}</span></>}
            {r.priority && <><span>·</span><PriorityIndicator priority={PRIORITY_LABEL[r.priority]} /></>}
          </div>
          <h2 className="mt-1 text-base font-semibold leading-6 wrap-anywhere">{r.title}</h2>
          {r.testCaseId && (
            <Link href={`/test-cases?project=${projectId}&open=${r.testCaseId}`} className="mt-1 inline-flex items-center gap-1 text-2xs text-muted-foreground hover:text-foreground">
              {t("Open test case")} <ExternalLink className="size-3" />
            </Link>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <span className="tabular mr-1 text-xs text-faint">{position.index + 1} / {position.total}</span>
          <Tooltip content={t("Previous")} shortcut="K"><Button size="icon-xs" variant="ghost" onClick={onPrev} disabled={!onPrev} aria-label={t("Previous test")}><ChevronLeft /></Button></Tooltip>
          <Tooltip content={t("Next")} shortcut="J"><Button size="icon-xs" variant="ghost" onClick={onNext} disabled={!onNext} aria-label={t("Next test")}><ChevronRight /></Button></Tooltip>
        </div>
      </div>

      <div className="grid gap-5 overflow-y-auto px-5 py-4">
        {/* result */}
        <section className="grid gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <MarkButtons value={r.status} onMark={(s) => void mark(s)} disabled={!editable || busy} />
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">{t("Assignee")}</span>
              <Select
                value={assignee?.id ?? "none"}
                onValueChange={(v) => void patch({ assigneeId: v === "none" ? null : v })}
                disabled={!editable}
              >
                <SelectTrigger className="h-8 w-44 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">{t("Unassigned")}</SelectItem>
                  {assignee && !members.some((m) => m.userId === assignee.id) && <SelectItem value={assignee.id}>{assignee.name}</SelectItem>}
                  {members.filter((m) => m.role !== "viewer").map((m) => (
                    <SelectItem key={m.userId} value={m.userId}>{m.userId === meId ? t("{name} (me)", { name: m.name }) : m.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <p className="text-2xs text-faint">
            {r.status === "not_run"
              ? editable
                ? t("Untested — mark the steps below or the whole test (keys 1–5).")
                : t("Untested.")
              : (
                <>
                  {t("Marked")} <b className="font-medium text-muted-foreground">{MANUAL_LABEL[r.status as ApiManualResult] ?? r.status}</b>
                  {r.customStatus && <span className="ml-1.5 rounded-full bg-sky-500/15 px-2 py-0.5 text-2xs font-medium text-sky-600 dark:text-sky-400">{r.customStatus}</span>}
                  {executor && <> {t("by {name}", { name: executor.name })}</>} · {timeAgo(r.executedAt)}
                </>
              )}
          </p>
          {editable &&
            customStatuses &&
            (r.status === "passed" || r.status === "failed" || r.status === "skipped") &&
            customStatuses[r.status].length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <span className="text-xs font-medium text-muted-foreground">{t("Custom status")}:</span>
                {customStatuses[r.status].map((tag) => {
                  const active = r.customStatus === tag;
                  return (
                    <button
                      key={tag}
                      type="button"
                      disabled={busy}
                      onClick={() => void patch({ customStatus: active ? null : tag })}
                      className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                        active
                          ? "border-foreground bg-foreground text-background shadow-2xs"
                          : "border-border-strong bg-surface text-foreground hover:bg-hover"
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            )}
          {(r.status === "failed" || r.status === "blocked" || r.status === "retest") && (
            <ReportBug projectId={projectId} source={{ resultId }} defaultTitle={[r.caseCode, r.title].filter(Boolean).join(" ").slice(0, 300)} />
          )}
        </section>

        {r.preconditions && (
          <section>
            <h3 className="mb-1 text-xs font-medium text-muted-foreground">{t("Preconditions")}</h3>
            <p className="whitespace-pre-wrap wrap-anywhere rounded-md bg-elevated/50 px-3 py-2 text-sm">{r.preconditions}</p>
          </section>
        )}

        {/* steps */}
        {r.steps.length > 0 ? (
          <section>
            <h3 className="mb-2 text-xs font-medium text-muted-foreground">{t("Steps")}</h3>
            <ol className="grid gap-2">
              {r.steps.map((s) => {
                const files = filesOf(s.id);
                const showActual = s.actual || s.status === "failed" || s.status === "blocked";
                return (
                  <li key={s.id} className={cn("rounded-lg border border-border p-3", s.status === "failed" && "border-fail/40", s.status === "blocked" && "border-flaky/40")}>
                    <div className="flex items-start gap-3">
                      <span className="tabular mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-elevated text-2xs font-semibold">{s.position}</span>
                      <div className="min-w-0 flex-1">
                        <p className="whitespace-pre-wrap wrap-anywhere text-sm">{s.action}</p>
                        {s.data && <p className="mt-1 whitespace-pre-wrap wrap-anywhere font-mono text-xs text-muted-foreground">{s.data}</p>}
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <MarkButtons compact value={s.status} onMark={(st) => void markStep(s, { status: st })} disabled={!editable} />
                        {editable && (
                          <Tooltip content={t("Attach to this step")}>
                            <Button size="icon-xs" variant="ghost" onClick={() => pickFile(s.id)} aria-label={t("Attach to step")}><Paperclip /></Button>
                          </Tooltip>
                        )}
                      </div>
                    </div>
                    {(showActual || files.length > 0) && (
                      <div className="mt-2 grid gap-2 pl-9">
                        {showActual && (
                          <BlurText
                            value={s.actual}
                            rows={2}
                            disabled={!editable}
                            placeholder={t("What actually happened at this step?")}
                            className="text-sm"
                            onSave={(actual) => markStep(s, { actual })}
                          />
                        )}
                        {files.length > 0 && <Files files={files} projectId={projectId} runId={runId} resultId={r.id} canDelete={(a) => editable && (isAdmin || userOf(a.uploadedBy)?.id === meId)} onDelete={removeFile} />}
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
            <p className="mt-1.5 text-2xs text-faint">{t("A failed or blocked step marks the test too; when every step is done the test passes. You can still change the test status above.")}</p>
          </section>
        ) : r.body ? (
          <section>
            <h3 className="mb-1 text-xs font-medium text-muted-foreground">{r.format === "gherkin" ? t("Scenario") : t("Test")}</h3>
            <pre className="whitespace-pre-wrap wrap-anywhere rounded-md bg-elevated/50 px-3 py-2 font-sans text-sm">{r.body}</pre>
          </section>
        ) : (
          <p className="text-sm text-faint">{t("This test case has no steps.")}</p>
        )}

        {r.steps.some((s) => s.expected?.trim()) && (
          <section>
            <h3 className="mb-1.5 text-xs font-medium text-muted-foreground">{t("Expected result")}</h3>
            <ol className="space-y-1.5 rounded-md bg-elevated/50 px-3 py-2.5 text-sm">
              {r.steps.map((s) =>
                s.expected?.trim() ? (
                  <li key={s.id} className="flex items-start gap-2">
                    <span className="tabular shrink-0 font-mono text-xs text-faint">{s.position}.</span>
                    <span className="whitespace-pre-wrap wrap-anywhere">{s.expected}</span>
                  </li>
                ) : null,
              )}
            </ol>
          </section>
        )}

        <section>
          <h3 className="mb-1 text-xs font-medium text-muted-foreground">{t("Actual result")}</h3>
          <BlurText
            value={r.actualResult}
            rows={3}
            disabled={!editable}
            placeholder={editable ? t("What did you observe? Bug ids, data used…") : "—"}
            onSave={(actualResult) => patch({ actualResult })}
          />
        </section>

        {/* evidence */}
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-xs font-medium text-muted-foreground">{t("Evidence")} <span className="text-faint">({r.attachments.length})</span></h3>
            {editable && (
              <Button size="xs" variant="secondary" onClick={() => pickFile()} disabled={!!uploading}>
                {uploading ? <Loader2 className="animate-spin" /> : <Upload />}
                {uploading ? t("Uploading {name}…", { name: uploading.slice(0, 24) }) : t("Upload")}
              </Button>
            )}
          </div>
          {caseFiles.length ? (
            <Files files={caseFiles} projectId={projectId} runId={runId} resultId={r.id} canDelete={(a) => editable && (isAdmin || userOf(a.uploadedBy)?.id === meId)} onDelete={removeFile} />
          ) : (
            <button
              type="button"
              disabled={!editable}
              onClick={() => pickFile()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (editable) {
                  uploadStep.current = undefined;
                  void upload(e.dataTransfer.files);
                }
              }}
              className="flex w-full flex-col items-center gap-1 rounded-lg border border-dashed border-border px-4 py-5 text-xs text-muted-foreground transition hover:bg-hover disabled:pointer-events-none"
            >
              <Paperclip className="size-4" />
              {editable ? t("Drop screenshots, videos or logs here — up to 25 MB each") : t("No files")}
            </button>
          )}
        </section>

        {/* comments */}
        <section>
          <h3 className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><MessageSquare className="size-3.5" /> {t("Comments")} <span className="text-faint">({r.comments.length})</span></h3>
          <div className="grid gap-3">
            {r.comments.map((c) => {
              const author = userOf(c.author);
              const mine = author?.id === meId;
              return (
                <div key={c.id} className="group flex gap-2.5">
                  <Avatar name={author?.name ?? t("Deleted user")} color={author?.color} size={24} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-medium">{author?.name ?? t("Deleted user")}</span>
                      <span className="text-faint">{timeAgo(c.createdAt)}{c.updatedAt !== c.createdAt && ` · ${t("edited")}`}</span>
                      <span className="ml-auto flex gap-0.5 opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
                        {mine && canComment && (
                          <Button size="icon-xs" variant="ghost" aria-label={t("Edit comment")} onClick={() => setEditing({ id: c.id, body: c.body })}><Pencil /></Button>
                        )}
                        {(mine || isAdmin) && canComment && (
                          <Button size="icon-xs" variant="ghost" aria-label={t("Delete comment")} onClick={() => void removeComment(c.id)}><Trash2 /></Button>
                        )}
                      </span>
                    </div>
                    {editing?.id === c.id ? (
                      <div className="mt-1 grid gap-1.5">
                        <Textarea value={editing.body} rows={2} onChange={(e) => setEditing({ id: c.id, body: e.target.value })} />
                        <div className="flex gap-1.5">
                          <Button size="xs" onClick={() => void saveEdit()} disabled={!editing.body.trim()}>{t("Save")}</Button>
                          <Button size="xs" variant="ghost" onClick={() => setEditing(null)}>{t("Cancel")}</Button>
                        </div>
                      </div>
                    ) : (
                      <p className="mt-0.5 whitespace-pre-wrap wrap-anywhere text-sm">{c.body}</p>
                    )}
                  </div>
                </div>
              );
            })}
            {canComment && (
              <div className="grid gap-1.5">
                <Textarea
                  value={comment}
                  rows={2}
                  placeholder={t("Add a comment… (Ctrl+Enter to send)")}
                  onChange={(e) => setComment(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) void addComment();
                  }}
                />
                <div><Button size="xs" onClick={() => void addComment()} disabled={!comment.trim()}>{t("Comment")}</Button></div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

function Files({
  files,
  projectId,
  runId,
  resultId,
  canDelete,
  onDelete,
}: {
  files: ApiAttachment[];
  projectId: string;
  runId: string;
  resultId: string;
  canDelete: (a: ApiAttachment) => boolean;
  onDelete: (a: ApiAttachment) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {files.map((a) => {
        const url = runResultsApi.fileUrl(projectId, runId, resultId, a.id);
        const image = a.contentType.startsWith("image/");
        return (
          <div key={a.id} className="group relative w-36 overflow-hidden rounded-lg border border-border bg-surface">
            <a href={url} target="_blank" rel="noreferrer" className="block">
              {image ? (
                // eslint-disable-next-line @next/next/no-img-element -- served by the API with the session cookie
                <img src={url} alt={a.name} className="h-20 w-full bg-elevated object-cover" loading="lazy" />
              ) : (
                <div className="flex h-20 items-center justify-center bg-elevated/50 text-muted-foreground">
                  {a.kind === "video" ? <Video className="size-6" /> : <FileText className="size-6" />}
                </div>
              )}
              <div className="px-2 py-1">
                <p className="truncate text-2xs font-medium" title={a.name}>{a.name}</p>
                <p className="text-2xs text-faint">{formatBytes(a.size)}</p>
              </div>
            </a>
            {canDelete(a) && (
              <button
                type="button"
                aria-label={t("Delete {name}", { name: a.name })}
                onClick={() => onDelete(a)}
                className="absolute right-1 top-1 rounded-md bg-surface/90 p-1 text-muted-foreground opacity-0 shadow-sm transition hover:text-fail group-hover:opacity-100 focus:opacity-100"
              >
                <Trash2 className="size-3.5" />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
