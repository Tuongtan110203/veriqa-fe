"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, Check, Copy, ExternalLink, Loader2, Paperclip, Trash2 } from "lucide-react";
import { PageContainer } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar } from "@/components/shared/primitives";
import { bugsApi, type BugDetail, type BugResolution, type BugSeverity, type BugStatus, type UpdateBugBody } from "@/lib/api/bugs.api";
import { projectMembersApi, projectQaApi } from "@/lib/api/projects.api";
import { errorMessage } from "@/lib/api/client";
import type { WorkspaceMember } from "@/lib/api/workspaces.api";
import { atLeast, useSession } from "@/lib/session";
import { formatDateTime, t, timeAgo } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useProjectRole } from "@/lib/projects/use-project-role";
import { useTestProject } from "@/lib/test-cases/use-test-project";
import { AddFilesButton, EvidenceGrid, PendingFiles, uploadEvidence } from "./bug-evidence";
import { PersonSelect } from "./create-bug-dialog";
import { ListTextarea } from "@/components/shared/list-textarea";
import { BUG_RESOLUTIONS, BUG_SEVERITIES, BUG_STATUSES, DONE_STATUSES, RESOLUTION_LABEL, SEVERITY_LABEL, STATUS_LABEL } from "./labels";

type TextKey = "title" | "stepsToReproduce" | "expectedResult" | "actualResult" | "description" | "environment" | "foundInVersion" | "fixedInVersion";
const TEXT_KEYS: TextKey[] = ["title", "stepsToReproduce", "expectedResult", "actualResult", "description", "environment", "foundInVersion", "fixedInVersion"];
const pick = (b: BugDetail) => Object.fromEntries(TEXT_KEYS.map((k) => [k, b[k]])) as Record<TextKey, string>;

export function BugDetailView({ bugId }: { bugId: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const { project } = useTestProject(params.get("project"));
  const projectId = params.get("project") ?? project?.id ?? "";
  const { user } = useSession();
  const role = useProjectRole(projectId);
  const canEdit = atLeast(role, "member");
  const isAdmin = atLeast(role, "admin");
  const meId = user?.id;

  const [bug, setBug] = React.useState<BugDetail | null>(null);
  const [text, setText] = React.useState<Record<TextKey, string> | null>(null);
  const [members, setMembers] = React.useState<WorkspaceMember[]>([]);
  const [comment, setComment] = React.useState("");
  const [commentFiles, setCommentFiles] = React.useState<File[]>([]);
  const [busy, setBusy] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);
  const [loadError, setLoadError] = React.useState("");

  const commentFileRef = React.useRef<HTMLInputElement>(null);

  const show = React.useCallback((b: BugDetail) => {
    setBug(b);
    setText(pick(b));
  }, []);

  React.useEffect(() => {
    if (!projectId) return;
    projectMembersApi.assignable(projectId).then(setMembers).catch(() => setMembers([]));
  }, [projectId]);

  React.useEffect(() => {
    if (!projectId || !bugId) return;
    let stale = false;
    setLoadError("");
    bugsApi
      .get(projectId, bugId)
      .then((b) => { if (!stale) show(b); })
      .catch((e) => { if (!stale) setLoadError(errorMessage(e)); });
    return () => { stale = true; };
  }, [projectId, bugId, show]);

  const run = async (work: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await work();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const patch = (body: UpdateBugBody) => run(async () => show(await bugsApi.update(projectId, bugId, body)));

  const save = (k: TextKey) => {
    if (!bug || !text) return;
    const next = text[k].trim();
    if (k === "title" && next.length < 3) return setText({ ...text, title: bug.title });
    if (next !== bug[k]) void patch({ [k]: next });
  };

  const textProps = (k: TextKey) => ({
    value: text?.[k] ?? "",
    disabled: !canEdit,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setText((cur) => (cur ? { ...cur, [k]: e.target.value } : cur)),
    onBlur: () => save(k),
  });

  const addFiles = async (files: File[]) => {
    if (!bug || !files.length) return;
    setUploading(true);
    const added = await uploadEvidence(projectId, bug.id, files);
    setUploading(false);
    if (added.length) {
      setBug((cur) => (cur ? { ...cur, attachments: [...cur.attachments, ...added] } : cur));
    }
  };

  const submitComment = async () => {
    if (!bug || (!comment.trim() && commentFiles.length === 0)) return;
    await run(async () => {
      let body = comment.trim();
      if (commentFiles.length > 0) {
        const added = await uploadEvidence(projectId, bug.id, commentFiles);
        if (added.length > 0) {
          const fileNote = added.map((a) => `📎 ${a.name}`).join("\n");
          body = body ? `${body}\n\n${fileNote}` : fileNote;
        }
      }
      if (body) {
        show(await bugsApi.comment(projectId, bug.id, body));
      } else {
        show(await bugsApi.get(projectId, bug.id));
      }
      setComment("");
      setCommentFiles([]);
    });
  };

  const backHref = projectId ? `/bugs?project=${projectId}` : "/bugs";

  const remove = () => {
    if (!bug || !window.confirm(t("Delete {code}? This cannot be undone.", { code: bug.code }))) return;
    void run(async () => {
      await bugsApi.remove(projectId, bug.id);
      router.push(backHref);
    });
  };

  if (loadError) {
    return (
      <PageContainer wide>
        <Link href={backHref} className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-3.5" /> {t("Back to bugs")}
        </Link>
        <div className="mt-6 rounded-xl border border-fail/30 bg-fail/10 p-6 text-sm text-fail">{loadError}</div>
      </PageContainer>
    );
  }

  if (!bug || !text) {
    return (
      <PageContainer wide>
        <div className="flex items-center gap-2 py-16 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> {t("Loading…")}
        </div>
      </PageContainer>
    );
  }

  const people = members.filter((m) => m.role !== "viewer");
  const done = DONE_STATUSES.includes(bug.status);

  return (
    <PageContainer wide>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <Link href={backHref} className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground">
            <ArrowLeft className="size-3.5" /> {t("Back to bugs")}
          </Link>
          <div className="flex items-center gap-2.5">
            <span className="rounded-md bg-elevated px-2 py-0.5 font-mono text-xs font-semibold text-muted-foreground">{bug.code}</span>
            <span className="text-xs text-muted-foreground">
              {t("Reported by {name} · {when}", { name: bug.reporter?.name ?? "—", when: formatDateTime(bug.createdAt) })}
            </span>
          </div>
        </div>
        {canEdit && (bug.reporter?.id === meId || isAdmin) && (
          <Button size="sm" variant="ghost" className="text-fail hover:text-fail" onClick={remove} disabled={busy}>
            <Trash2 /> {t("Delete bug")}
          </Button>
        )}
      </div>

      <div className="mb-5 space-y-2">
        <Label htmlFor="bug-page-title" className="sr-only">{t("Title")}</Label>
        <Textarea
          id="bug-page-title"
          rows={1}
          maxLength={300}
          className="min-h-0 resize-none overflow-hidden border-0 bg-transparent px-1 py-0.5 text-2xl font-bold leading-snug tracking-tight text-foreground shadow-none outline-none transition hover:bg-hover/50 focus:bg-surface focus:ring-2 focus:ring-ring"
          value={text.title}
          disabled={!canEdit}
          onChange={(e) => {
            setText((cur) => (cur ? { ...cur, title: e.target.value } : cur));
            e.target.style.height = "auto";
            e.target.style.height = `${e.target.scrollHeight}px`;
          }}
          onFocus={(e) => {
            e.target.style.height = "auto";
            e.target.style.height = `${e.target.scrollHeight}px`;
          }}
          onBlur={() => save("title")}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              (e.target as HTMLTextAreaElement).blur();
            }
          }}
        />
        {(bug.testCaseId || bug.runId || bug.failureClusterId) && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-1 text-xs text-muted-foreground">
            <span>{t("Found in")}</span>
            {bug.testCaseId && (
              <Link className="inline-flex items-center gap-1 text-primary hover:underline" href={`/test-cases?project=${projectId}&open=${bug.testCaseId}`}>
                {bug.testCaseCode} <ExternalLink className="size-3" />
              </Link>
            )}
            {bug.runId && (
              <Link className="inline-flex items-center gap-1 text-primary hover:underline" href={`/executions/${bug.runId}?project=${projectId}`}>
                {t("Run #{n}", { n: bug.runNumber ?? "" })} <ExternalLink className="size-3" />
              </Link>
            )}
            {bug.failureClusterId && (
              <Link className="inline-flex items-center gap-1 text-primary hover:underline" href={`/failure-analysis?project=${projectId}`}>
                {t("Failure analysis")} <ExternalLink className="size-3" />
              </Link>
            )}
          </div>
        )}
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0 space-y-6">

          <div className="divide-y divide-border rounded-xl border border-border bg-surface">
            <EditableSection
              id="bug-page-steps"
              title={t("Steps to reproduce")}
              value={text.stepsToReproduce}
              canEdit={canEdit}
              rows={5}
              maxLength={20000}
              placeholder={"1. …\n2. …"}
              onChange={(v) => setText((cur) => (cur ? { ...cur, stepsToReproduce: v } : cur))}
              onSave={() => save("stepsToReproduce")}
              renderView={(val) => {
                const lines = val
                  .split(/\r?\n/)
                  .map((l) => l.trim())
                  .filter(Boolean)
                  .map((l) => l.replace(/^(?:\d+[.)]\s*|[-*]\s*)/, ""));
                if (!lines.length) {
                  return <p className="text-xs text-faint">{t("No steps recorded yet")}</p>;
                }
                return (
                  <ol className="list-decimal space-y-1.5 pl-5 text-sm leading-relaxed">
                    {lines.map((step, i) => (
                      <li key={i} className="whitespace-pre-wrap wrap-anywhere">
                        {step}
                      </li>
                    ))}
                  </ol>
                );
              }}
            />

            <div className="grid divide-y divide-border sm:grid-cols-2 sm:divide-x sm:divide-y-0">
              <EditableSection
                id="bug-page-expected"
                title={t("Expected result")}
                value={text.expectedResult}
                canEdit={canEdit}
                rows={4}
                maxLength={5000}
                onChange={(v) => setText((cur) => (cur ? { ...cur, expectedResult: v } : cur))}
                onSave={() => save("expectedResult")}
                renderView={(val) =>
                  val.trim() ? (
                    <p className="whitespace-pre-wrap text-sm leading-relaxed wrap-anywhere">{val}</p>
                  ) : (
                    <p className="text-xs text-faint">{t("Not specified")}</p>
                  )
                }
              />
              <EditableSection
                id="bug-page-actual"
                title={t("Actual result")}
                value={text.actualResult}
                canEdit={canEdit}
                rows={4}
                maxLength={5000}
                onChange={(v) => setText((cur) => (cur ? { ...cur, actualResult: v } : cur))}
                onSave={() => save("actualResult")}
                renderView={(val) =>
                  val.trim() ? (
                    <p className="whitespace-pre-wrap text-sm leading-relaxed wrap-anywhere">{val}</p>
                  ) : (
                    <p className="text-xs text-faint">{t("Not specified")}</p>
                  )
                }
              />
            </div>

            <EditableSection
              id="bug-page-description"
              title={t("Error log & notes")}
              mono
              copyable
              value={text.description}
              canEdit={canEdit}
              rows={6}
              maxLength={20000}
              onChange={(v) => setText((cur) => (cur ? { ...cur, description: v } : cur))}
              onSave={() => save("description")}
              renderView={(val) =>
                val.trim() ? (
                  <pre className="max-h-72 overflow-auto whitespace-pre-wrap rounded-lg bg-elevated/60 p-3 font-mono text-xs leading-relaxed text-foreground wrap-anywhere">
                    {val}
                  </pre>
                ) : (
                  <p className="text-xs text-faint">{t("No error log or notes.")}</p>
                )
              }
            />

            <div className="p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {t("Evidence")} ({bug.attachments.length})
                </h3>
                {canEdit && <AddFilesButton busy={uploading} onFiles={(f) => void addFiles(f)} />}
              </div>
              {bug.attachments.length ? (
                <EvidenceGrid
                  projectId={projectId}
                  bugId={bug.id}
                  files={bug.attachments}
                  canDelete={(a) => canEdit && (a.uploadedBy?.id === meId || isAdmin)}
                  onDelete={(a) =>
                    void run(async () => {
                      await bugsApi.removeAttachment(projectId, bug.id, a.id);
                      setBug((cur) => (cur ? { ...cur, attachments: cur.attachments.filter((x) => x.id !== a.id) } : cur));
                    })
                  }
                />
              ) : (
                <p className="text-xs text-faint">
                  {t("No screenshots or logs yet.")}
                </p>
              )}
            </div>
          </div>

          <section className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
            <div className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {t("Comments")} ({bug.comments.length})
            </div>
            {bug.comments.map((c) => (
              <div key={c.id} className="flex items-start gap-3 px-4 py-3.5">
                <Avatar name={c.author?.name ?? "?"} size={26} />
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                    <div>
                      <span className="font-medium text-foreground">{c.author?.name ?? "—"}</span>
                      <span className="ml-2 text-faint">{timeAgo(c.createdAt)}</span>
                    </div>
                    {canEdit && (c.author?.id === meId || isAdmin) && (
                      <Button
                        size="icon-xs"
                        variant="ghost"
                        aria-label={t("Delete comment")}
                        onClick={() =>
                          void run(async () => {
                            await bugsApi.removeComment(projectId, bug.id, c.id);
                            show(await bugsApi.get(projectId, bug.id));
                          })
                        }
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    )}
                  </div>
                  <p className="whitespace-pre-wrap text-sm wrap-anywhere">{c.body}</p>
                </div>
              </div>
            ))}
            {canEdit && (
              <div className="space-y-2.5 bg-elevated/20 p-4">
                <Textarea
                  rows={2}
                  value={comment}
                  maxLength={5000}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder={t("Add a comment...")}
                  aria-label={t("Add a comment")}
                  className="bg-surface"
                />
                {commentFiles.length > 0 && (
                  <PendingFiles
                    files={commentFiles}
                    onRemove={(idx) => setCommentFiles((xs) => xs.filter((_, i) => i !== idx))}
                  />
                )}
                <div className="flex items-center justify-between">
                  <div>
                    <input
                      ref={commentFileRef}
                      type="file"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        const files = Array.from(e.target.files ?? []);
                        e.target.value = "";
                        if (files.length) setCommentFiles((prev) => [...prev, ...files]);
                      }}
                    />
                    <Button type="button" size="xs" variant="ghost" onClick={() => commentFileRef.current?.click()}>
                      <Paperclip className="size-3.5" /> {t("Attach files")}
                    </Button>
                  </div>
                  <Button
                    size="sm"
                    disabled={(!comment.trim() && commentFiles.length === 0) || busy}
                    onClick={() => void submitComment()}
                  >
                    {t("Comment")}
                  </Button>
                </div>
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-4">
          <section className="divide-y divide-border rounded-xl border border-border bg-surface">
            <div className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {t("Details")}
            </div>
            <div className="space-y-3 p-4">
              <Item label={t("Status")}>
                <Select
                  value={bug.status}
                  disabled={!canEdit || busy}
                  onValueChange={(v) => {
                    const status = v as BugStatus;
                    const toDone = DONE_STATUSES.includes(status) && !bug.resolution;
                    void patch(toDone ? { status, resolution: status === "rejected" ? "not_a_bug" : "fixed" } : { status });
                  }}
                >
                  <SelectTrigger className="h-8 text-xs" aria-label={t("Status")}><SelectValue /></SelectTrigger>
                  <SelectContent>{BUG_STATUSES.map((s) => <SelectItem key={s} value={s}>{t(STATUS_LABEL[s])}</SelectItem>)}</SelectContent>
                </Select>
              </Item>
              <Item label={t("Resolution")}>
                <Select value={bug.resolution ?? "none"} disabled={!canEdit || busy || !done} onValueChange={(v) => void patch({ resolution: v as BugResolution })}>
                  <SelectTrigger className="h-8 text-xs" aria-label={t("Resolution")}><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none" disabled>{done ? t("Not set") : t("Unresolved")}</SelectItem>
                    {BUG_RESOLUTIONS.map((r) => <SelectItem key={r} value={r}>{t(RESOLUTION_LABEL[r])}</SelectItem>)}
                  </SelectContent>
                </Select>
              </Item>
              <Item label={t("Severity")}>
                <Select value={bug.severity} disabled={!canEdit || busy} onValueChange={(v) => void patch({ severity: v as BugSeverity })}>
                  <SelectTrigger className="h-8 text-xs" aria-label={t("Severity")}><SelectValue /></SelectTrigger>
                  <SelectContent>{BUG_SEVERITIES.map((s) => <SelectItem key={s} value={s}>{t(SEVERITY_LABEL[s])}</SelectItem>)}</SelectContent>
                </Select>
              </Item>
              <Item label={t("Priority")}>
                <Select value={bug.priority} disabled={!canEdit || busy} onValueChange={(v) => void patch({ priority: v as BugSeverity })}>
                  <SelectTrigger className="h-8 text-xs" aria-label={t("Priority")}><SelectValue /></SelectTrigger>
                  <SelectContent>{BUG_SEVERITIES.map((s) => <SelectItem key={s} value={s}>{t(SEVERITY_LABEL[s])}</SelectItem>)}</SelectContent>
                </Select>
              </Item>
              <Item label={t("Developer")}>
                <PersonSelect label={t("Developer")} value={bug.assignee?.id ?? "none"} current={bug.assignee} people={people} meId={meId} disabled={!canEdit || busy} onChange={(v) => void patch({ assigneeId: v === "none" ? null : v })} />
              </Item>
              <Item label={t("QA")}>
                <PersonSelect label={t("QA")} value={bug.qaAssignee?.id ?? "none"} current={bug.qaAssignee} people={people} meId={meId} disabled={!canEdit || busy} onChange={(v) => void patch({ qaAssigneeId: v === "none" ? null : v })} />
              </Item>
              <Item label={t("Environment")} htmlFor="bug-page-env">
                <Input id="bug-page-env" className="h-8 text-xs" maxLength={80} placeholder="staging" {...textProps("environment")} />
              </Item>
              <Item label={t("Found in")} htmlFor="bug-page-found">
                <Input id="bug-page-found" className="h-8 text-xs" maxLength={80} placeholder="1.4.0" {...textProps("foundInVersion")} />
              </Item>
              <Item label={t("Fixed in")} htmlFor="bug-page-fixed">
                <Input id="bug-page-fixed" className="h-8 text-xs" maxLength={80} placeholder="1.4.1" {...textProps("fixedInVersion")} />
              </Item>
            </div>
          </section>

          {canEdit && (
            <section className="space-y-2.5 rounded-xl border border-border bg-surface p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {t("External Issue")}
              </h3>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  size="xs"
                  variant="outline"
                  disabled={busy}
                  onClick={() =>
                    void run(async () => {
                      const res = await projectQaApi.pushBugToIssue(projectId, bug.id, "jira");
                      toast.success(`Jira: ${res.externalIssueKey}`);
                    })
                  }
                >
                  {t("Push to Jira")}
                </Button>
                <Button
                  size="xs"
                  variant="outline"
                  disabled={busy}
                  onClick={() =>
                    void run(async () => {
                      const res = await projectQaApi.pushBugToIssue(projectId, bug.id, "linear");
                      toast.success(`Linear: ${res.externalIssueKey}`);
                    })
                  }
                >
                  {t("Push to Linear")}
                </Button>
              </div>
            </section>
          )}
        </aside>
      </div>
    </PageContainer>
  );
}

function Item({ label, htmlFor, children }: { label: string; htmlFor?: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[96px_1fr] items-center gap-2">
      <Label htmlFor={htmlFor} className="truncate text-xs text-muted-foreground">{label}</Label>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function EditableSection({
  id,
  title,
  mono,
  copyable,
  value,
  canEdit,
  rows,
  maxLength,
  placeholder,
  onChange,
  onSave,
  renderView,
}: {
  id: string;
  title: string;
  mono?: boolean;
  copyable?: boolean;
  value: string;
  canEdit: boolean;
  rows: number;
  maxLength: number;
  placeholder?: string;
  onChange: (value: string) => void;
  onSave: () => void;
  renderView: (value: string) => React.ReactNode;
}) {
  const [editing, setEditing] = React.useState(false);

  return (
    <section className="p-5">
      <div className="mb-2 flex items-center justify-between gap-2">
        <Label htmlFor={id} className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {title}
        </Label>
        <div className="flex items-center gap-1">
          {copyable && value.trim() && (
            <Button
              type="button"
              size="xs"
              variant="ghost"
              className="h-6 px-2 text-2xs text-muted-foreground"
              onClick={() => {
                void navigator.clipboard.writeText(value);
                toast.success(t("Copied"));
              }}
            >
              <Copy className="size-3" /> {t("Copy")}
            </Button>
          )}
          {canEdit && editing && (
            <Button
              type="button"
              size="xs"
              variant="ghost"
              className="h-6 px-2 text-2xs text-primary"
              onClick={() => {
                onSave();
                setEditing(false);
              }}
            >
              <Check className="size-3" /> {t("Done")}
            </Button>
          )}
        </div>
      </div>

      {editing ? (
        mono ? (
          <Textarea
            id={id}
            rows={rows}
            maxLength={maxLength}
            placeholder={placeholder}
            autoFocus
            className="font-mono text-xs"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onBlur={() => {
              onSave();
              setEditing(false);
            }}
          />
        ) : (
          <ListTextarea
            id={id}
            rows={rows}
            maxLength={maxLength}
            placeholder={placeholder}
            autoFocus
            value={value}
            onValueChange={onChange}
            onBlur={() => {
              onSave();
              setEditing(false);
            }}
          />
        )
      ) : (
        <div
          className={cn(canEdit && "cursor-text rounded-md py-0.5 transition-colors hover:bg-hover/40")}
          onClick={() => {
            if (canEdit) setEditing(true);
          }}
        >
          {renderView(value)}
        </div>
      )}
    </section>
  );
}
