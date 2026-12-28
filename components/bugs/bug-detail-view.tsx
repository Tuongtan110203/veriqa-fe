"use client";
import { confirmDelete } from "@/lib/confirm";
import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  Archive,
  ArrowLeft,
  Ban,
  Check,
  CheckCircle2,
  CircleDot,
  Clock3,
  Copy,
  ExternalLink,
  Flag,
  ImageIcon,
  Link2,
  ListOrdered,
  Loader2,
  MessageSquare,
  MoreHorizontal,
  Paperclip,
  Plus,
  RefreshCw,
  RotateCcw,
  Terminal,
  Trash2,
  XCircle,
} from "lucide-react";
import { PageContainer } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar } from "@/components/shared/primitives";
import { bugsApi, jiraImportApi, type BugDetail, type BugResolution, type BugSeverity, type BugStatus, type UpdateBugBody } from "@/lib/api/bugs.api";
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
import { BUG_RESOLUTIONS, BUG_SEVERITIES, BUG_STATUSES, DONE_STATUSES, RESOLUTION_LABEL, SEVERITY_CLASS, SEVERITY_LABEL, STATUS_CLASS, STATUS_LABEL } from "./labels";
import { PlanLockedButton, usePlanAllows } from "@/components/shared/plan-lock";

type TextKey = "title" | "stepsToReproduce" | "expectedResult" | "actualResult" | "description" | "environment" | "foundInVersion" | "fixedInVersion";
const TEXT_KEYS: TextKey[] = ["title", "stepsToReproduce", "expectedResult", "actualResult", "description", "environment", "foundInVersion", "fixedInVersion"];
/** The long text sections of a bug; empty ones are offered as "+ Add …" instead of an empty box. */
type DetailKey = "stepsToReproduce" | "expectedResult" | "actualResult" | "description";
const DETAIL_LABEL: Record<DetailKey, string> = {
  stepsToReproduce: "Steps to reproduce",
  expectedResult: "Expected result",
  actualResult: "Actual result",
  description: "Error log & notes",
};
const pick = (b: BugDetail) => Object.fromEntries(TEXT_KEYS.map((k) => [k, b[k]])) as Record<TextKey, string>;

type Icon = React.ComponentType<{ className?: string }>;

/** Status is always an icon plus a label, never colour alone. */
const STATUS_ICON: Record<BugStatus, Icon> = {
  open: CircleDot,
  in_progress: Clock3,
  resolved: CheckCircle2,
  closed: Archive,
  rejected: Ban,
};
const STATUS_TINT: Record<BugStatus, string> = {
  open: "bg-run/10",
  in_progress: "bg-flaky/10",
  resolved: "bg-pass/10",
  closed: "bg-elevated",
  rejected: "bg-elevated",
};
/** What usually comes next, as buttons beside the title; every status is still in the Details card. */
const NEXT_STEPS: Record<BugStatus, { to: BugStatus; label: string; icon: Icon; primary?: boolean }[]> = {
  open: [
    { to: "in_progress", label: "Start work", icon: Clock3 },
    { to: "resolved", label: "Mark resolved", icon: CheckCircle2, primary: true },
  ],
  in_progress: [{ to: "resolved", label: "Mark resolved", icon: CheckCircle2, primary: true }],
  resolved: [
    { to: "open", label: "Reopen", icon: RotateCcw },
    { to: "closed", label: "Close bug", icon: Archive, primary: true },
  ],
  closed: [{ to: "open", label: "Reopen", icon: RotateCcw }],
  rejected: [{ to: "open", label: "Reopen", icon: RotateCcw }],
};
const SEVERITY_TINT: Record<BugSeverity, string> = {
  critical: "bg-fail/10",
  high: "bg-fail/5",
  medium: "bg-flaky/10",
  low: "bg-elevated",
};

export function BugDetailView({ bugId }: { bugId: string }) {
  // pushing to Jira / Linear is part of the Team plan
  const issuesAllowed = usePlanAllows("team");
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
  // empty detail sections opened from the "+ Add" row (shown until the page is left)
  const [revealed, setRevealed] = React.useState<DetailKey[]>([]);
  const [members, setMembers] = React.useState<WorkspaceMember[]>([]);
  const [comment, setComment] = React.useState("");
  const [commentFiles, setCommentFiles] = React.useState<File[]>([]);
  const [busy, setBusy] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);
  const [loadError, setLoadError] = React.useState("");

  const commentFileRef = React.useRef<HTMLInputElement>(null);
  const titleRef = React.useRef<HTMLTextAreaElement>(null);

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

  // the title grows with its text, so a long one is never cut off
  React.useEffect(() => {
    const el = titleRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [bug, text?.title]);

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

  const remove = async () => {
    if (!bug || !(await confirmDelete(bug.code))) return;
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
        <div className="mt-6 rounded-xl border border-fail/30 bg-fail/10 p-6 text-sm text-fail" role="alert">{loadError}</div>
      </PageContainer>
    );
  }

  if (!bug || !text) {
    return (
      <PageContainer wide>
        <div className="space-y-6" aria-busy="true" aria-label={t("Loading…")}>
          <div className="space-y-3">
            <div className="skeleton h-4 w-24 rounded" />
            <div className="skeleton h-8 w-2/3 rounded-md" />
            <div className="skeleton h-4 w-1/3 rounded" />
          </div>
          <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
            <div className="space-y-4">
              <div className="skeleton h-44 rounded-xl" />
              <div className="grid gap-4 md:grid-cols-2">
                <div className="skeleton h-28 rounded-xl" />
                <div className="skeleton h-28 rounded-xl" />
              </div>
              <div className="skeleton h-40 rounded-xl" />
            </div>
            <div className="skeleton h-96 rounded-xl" />
          </div>
        </div>
      </PageContainer>
    );
  }
  const filled = (k: DetailKey) => !!text[k].trim();
  const visible = (k: DetailKey) => filled(k) || revealed.includes(k);
  const missing = (Object.keys(DETAIL_LABEL) as DetailKey[]).filter((k) => !visible(k));


  const people = members.filter((m) => m.role !== "viewer");
  const done = DONE_STATUSES.includes(bug.status);
  const StatusIcon = STATUS_ICON[bug.status];
  /** Ending the work also says how it ended; the resolution can be changed afterwards. */
  const setStatus = (status: BugStatus) => {
    const toDone = DONE_STATUSES.includes(status) && !bug.resolution;
    void patch(toDone ? { status, resolution: status === "rejected" ? "not_a_bug" : "fixed" } : { status });
  };
  const canDelete = canEdit && (bug.reporter?.id === meId || isAdmin);

  return (
    <PageContainer wide>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <Link href={backHref} className="inline-flex items-center gap-1.5 rounded-md text-sm text-muted-foreground transition hover:text-foreground">
          <ArrowLeft className="size-4" /> {t("Back to bugs")}
        </Link>
        <div className="flex items-center gap-2">
          {canEdit &&
            NEXT_STEPS[bug.status].map(({ to, label, icon: StepIcon, primary }) => (
              <Button key={to} size="sm" variant={primary ? "default" : "secondary"} disabled={busy} onClick={() => setStatus(to)}>
                <StepIcon /> {t(label)}
              </Button>
            ))}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="icon-sm" variant="secondary" aria-label={t("More actions")}>
                <MoreHorizontal />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onSelect={() => {
                  void navigator.clipboard?.writeText(window.location.href);
                  toast.success(t("Link copied"));
                }}
              >
                <Link2 /> {t("Copy link")}
              </DropdownMenuItem>
              {canEdit && !done && (
                <DropdownMenuItem disabled={busy} onSelect={() => setStatus("rejected")}>
                  <Ban /> {t("Reject")}
                </DropdownMenuItem>
              )}
              {canDelete && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem className="text-fail focus:text-fail" disabled={busy} onSelect={() => void remove()}>
                    <Trash2 /> {t("Delete bug")}
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* the details start beside the title, not below it */}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-4">
      <header className="pb-1">
        <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
          <span className="mr-1 font-mono text-xs text-muted-foreground">{bug.code}</span>
          <Pill icon={StatusIcon} className={cn(STATUS_CLASS[bug.status], STATUS_TINT[bug.status])}>
            {t(STATUS_LABEL[bug.status])}
          </Pill>
          <Pill icon={Flag} className={cn(SEVERITY_CLASS[bug.severity], SEVERITY_TINT[bug.severity])}>
            {t("{level} severity", { level: t(SEVERITY_LABEL[bug.severity]) })}
          </Pill>
          <Pill icon={Flag} className={cn("border-border text-muted-foreground", "bg-surface")}>
            {t("{level} priority", { level: t(SEVERITY_LABEL[bug.priority]) })}
          </Pill>
        </div>

        <Label htmlFor="bug-page-title" className="sr-only">{t("Title")}</Label>
        <Textarea
          ref={titleRef}
          id="bug-page-title"
          rows={1}
          maxLength={300}
          className="-ml-2 min-h-0 w-full resize-none overflow-hidden rounded-lg border-0 bg-transparent px-2 py-1 text-[1.375rem] font-semibold leading-8 tracking-[-0.02em] text-foreground shadow-none outline-none transition hover:bg-hover/50 focus:bg-surface focus:ring-2 focus:ring-ring"
          value={text.title}
          disabled={!canEdit}
          onChange={(e) => setText((cur) => (cur ? { ...cur, title: e.target.value } : cur))}
          onBlur={() => save("title")}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              (e.target as HTMLTextAreaElement).blur();
            }
          }}
        />

        <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-2">
            <Avatar name={bug.reporter?.name ?? "?"} size={20} />
            {t("Reported by {name} · {when}", { name: bug.reporter?.name ?? "—", when: formatDateTime(bug.createdAt) })}
          </span>
          {(bug.testCaseId || bug.runId || bug.failureClusterId) && (
            <span className="inline-flex flex-wrap items-center gap-2">
              <span>{t("Found in")}</span>
              {bug.testCaseId && (
                <SourceLink href={`/test-cases?project=${projectId}&open=${bug.testCaseId}`}>{bug.testCaseCode}</SourceLink>
              )}
              {bug.runId && (
                <SourceLink href={`/executions/${bug.runId}?project=${projectId}`}>{t("Run #{n}", { n: bug.runNumber ?? "" })}</SourceLink>
              )}
              {bug.failureClusterId && (
                <SourceLink href={`/failure-analysis?project=${projectId}`}>{t("Failure analysis")}</SourceLink>
              )}
            </span>
          )}
        </div>
      </header>

          {/* the report itself is one card; its parts are divided by lines */}
          <div className="divide-y divide-border rounded-xl border border-border bg-surface">
          {visible("stepsToReproduce") && (
          <EditableSection
            id="bug-page-steps"
            autoEdit={!text.stepsToReproduce.trim()}
            icon={ListOrdered}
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
              if (!lines.length) return <EmptyHint>{t("No steps recorded yet")}</EmptyHint>;
              return (
                <ol className="space-y-2">
                  {lines.map((step, i) => (
                    <li key={i} className="flex gap-3">
                      <span className="tabular mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-tag bg-elevated text-2xs font-medium text-muted-foreground">
                        {i + 1}
                      </span>
                      <span className="min-w-0 whitespace-pre-wrap text-sm leading-6 wrap-anywhere">{step}</span>
                    </li>
                  ))}
                </ol>
              );
            }}
          />
          )}

          {(visible("expectedResult") || visible("actualResult")) && (
          <div className={cn("grid divide-border", visible("expectedResult") && visible("actualResult") && "max-md:divide-y md:grid-cols-2 md:divide-x")}>
            {visible("expectedResult") && (
            <EditableSection
              id="bug-page-expected"
              autoEdit={!text.expectedResult.trim()}
              icon={CheckCircle2}
              iconClass="text-pass"
              title={t("Expected result")}
              value={text.expectedResult}
              canEdit={canEdit}
              rows={4}
              maxLength={5000}
              onChange={(v) => setText((cur) => (cur ? { ...cur, expectedResult: v } : cur))}
              onSave={() => save("expectedResult")}
              renderView={(val) =>
                val.trim() ? <p className="whitespace-pre-wrap text-sm leading-6 wrap-anywhere">{val}</p> : <EmptyHint>{t("Not specified")}</EmptyHint>
              }
            />
            )}
            {visible("actualResult") && (
            <EditableSection
              id="bug-page-actual"
              autoEdit={!text.actualResult.trim()}
              icon={XCircle}
              iconClass="text-fail"
              title={t("Actual result")}
              value={text.actualResult}
              canEdit={canEdit}
              rows={4}
              maxLength={5000}
              onChange={(v) => setText((cur) => (cur ? { ...cur, actualResult: v } : cur))}
              onSave={() => save("actualResult")}
              renderView={(val) =>
                val.trim() ? <p className="whitespace-pre-wrap text-sm leading-6 wrap-anywhere">{val}</p> : <EmptyHint>{t("Not specified")}</EmptyHint>
              }
            />
            )}
          </div>
          )}

          {visible("description") && (
          <EditableSection
            id="bug-page-description"
            autoEdit={!text.description.trim()}
            icon={Terminal}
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
                <pre className="max-h-72 overflow-auto whitespace-pre-wrap rounded-lg bg-elevated/70 p-3 font-mono text-[0.78125rem] leading-6 text-foreground wrap-anywhere">
                  {val}
                </pre>
              ) : (
                <EmptyHint>{t("No error log or notes.")}</EmptyHint>
              )
            }
          />
          )}

          {missing.length > 0 &&
            (canEdit ? (
              <div className="flex flex-wrap items-center gap-2 px-4 py-3">
                <span className="text-xs text-muted-foreground">{t("Add details")}</span>
                {missing.map((k) => (
                  <Button key={k} type="button" size="xs" variant="secondary" onClick={() => setRevealed((r) => [...r, k])}>
                    <Plus className="size-3.5" /> {t(DETAIL_LABEL[k])}
                  </Button>
                ))}
              </div>
            ) : (
              missing.length === 4 && <p className="px-4 py-3 text-[0.8125rem] text-muted-foreground">{t("No details recorded yet.")}</p>
            ))}
          </div>

          <SectionCard
            icon={ImageIcon}
            title={t("Evidence")}
            count={bug.attachments.length}
            actions={canEdit && <AddFilesButton busy={uploading} onFiles={(f) => void addFiles(f)} />}
          >
            {bug.attachments.length ? (
              <EvidenceGrid
                projectId={projectId}
                bugId={bug.id}
                files={bug.attachments}
                canDelete={(a) => canEdit && (a.uploadedBy?.id === meId || isAdmin)}
                onDelete={(a) =>
                  void run(async () => {
                    if (!(await confirmDelete(a.name))) return;
                    await bugsApi.removeAttachment(projectId, bug.id, a.id);
                    setBug((cur) => (cur ? { ...cur, attachments: cur.attachments.filter((x) => x.id !== a.id) } : cur));
                  })
                }
              />
            ) : (
              <div className="flex flex-col items-center gap-1 rounded-lg border border-dashed border-border px-6 py-8 text-center">
                <ImageIcon className="size-5 text-faint" />
                <p className="text-sm font-medium">{t("No evidence yet")}</p>
                <p className="max-w-sm text-xs leading-5 text-muted-foreground">
                  {canEdit ? t("Add screenshots, videos or logs that show the problem.") : t("No screenshots or logs yet.")}
                </p>
              </div>
            )}
          </SectionCard>

          <SectionCard icon={MessageSquare} title={t("Comments")} count={bug.comments.length}>
            {bug.comments.length === 0 && !canEdit && <EmptyHint>{t("No comments yet.")}</EmptyHint>}
            {bug.comments.length > 0 && (
              <ul className="space-y-4">
                {bug.comments.map((c) => (
                  <li key={c.id} className="flex items-start gap-3">
                    <Avatar name={c.author?.name ?? c.externalAuthor ?? "?"} size={28} />
                    <div className="min-w-0 flex-1 rounded-lg bg-elevated/60 px-3.5 py-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0 truncate">
                          <span className="font-medium text-foreground">{c.author?.name ?? c.externalAuthor ?? "—"}</span>
                          {c.externalAuthor && !c.author && <span className="ml-1.5 rounded-tag bg-run/10 px-1.5 py-0.5 text-2xs font-medium text-run">Jira</span>}
                          <span className="ml-2 text-faint">{timeAgo(c.createdAt)}</span>
                        </div>
                        {canEdit && (c.author?.id === meId || isAdmin) && (
                          <Button
                            size="icon-xs"
                            variant="ghost"
                            className="-mr-1.5 text-muted-foreground hover:text-fail"
                            aria-label={t("Delete comment")}
                            disabled={busy}
                            onClick={() =>
                              void run(async () => {
                                if (!(await confirmDelete(t("this comment")))) return;
                                await bugsApi.removeComment(projectId, bug.id, c.id);
                                show(await bugsApi.get(projectId, bug.id));
                              })
                            }
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        )}
                      </div>
                      <p className="mt-1 whitespace-pre-wrap text-sm leading-6 wrap-anywhere">{c.body}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {canEdit && (
              <div className={cn("flex items-start gap-3", bug.comments.length > 0 && "mt-5 border-t border-border pt-5")}>
                <Avatar name={user?.name ?? "?"} size={28} />
                <div className="min-w-0 flex-1 space-y-2.5">
                  <Textarea
                    rows={3}
                    value={comment}
                    maxLength={5000}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder={bug.comments.length ? t("Add a comment...") : t("Start the discussion…")}
                    aria-label={t("Add a comment")}
                    className="bg-surface"
                  />
                  {commentFiles.length > 0 && (
                    <PendingFiles files={commentFiles} onRemove={(idx) => setCommentFiles((xs) => xs.filter((_, i) => i !== idx))} />
                  )}
                  <div className="flex items-center justify-between gap-2">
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
                    <Button size="sm" disabled={(!comment.trim() && commentFiles.length === 0) || busy} onClick={() => void submitComment()}>
                      {busy && <Loader2 className="animate-spin" />} {t("Comment")}
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </SectionCard>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-4 lg:self-start">
          <section className="rounded-xl border border-border bg-surface">
            <h2 className="flex h-12 items-center border-b border-border px-4 text-sm font-semibold">{t("Details")}</h2>
            <div className="divide-y divide-border">
              <Group title={t("Workflow")}>
                <Item label={t("Status")}>
                  <Select
                    value={bug.status}
                    disabled={!canEdit || busy}
                    onValueChange={(v) => setStatus(v as BugStatus)}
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
              </Group>

              <Group title={t("Priority")}>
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
              </Group>

              <Group title={t("People")}>
                <Item label={t("Developer")}>
                  <PersonSelect label={t("Developer")} value={bug.assignee?.id ?? "none"} current={bug.assignee} people={people} meId={meId} disabled={!canEdit || busy} onChange={(v) => void patch({ assigneeId: v === "none" ? null : v })} />
                </Item>
                <Item label={t("QA")}>
                  <PersonSelect label={t("QA")} value={bug.qaAssignee?.id ?? "none"} current={bug.qaAssignee} people={people} meId={meId} disabled={!canEdit || busy} onChange={(v) => void patch({ qaAssigneeId: v === "none" ? null : v })} />
                </Item>
              </Group>

              <Group title={t("Context")}>
                <Item label={t("Environment")} htmlFor="bug-page-env">
                  <Input id="bug-page-env" className="h-8 text-xs" maxLength={80} placeholder="staging" {...textProps("environment")} />
                </Item>
                <Item label={t("Found in")} htmlFor="bug-page-found">
                  <Input id="bug-page-found" className="h-8 text-xs" maxLength={80} placeholder="1.4.0" {...textProps("foundInVersion")} />
                </Item>
                <Item label={t("Fixed in")} htmlFor="bug-page-fixed">
                  <Input id="bug-page-fixed" className="h-8 text-xs" maxLength={80} placeholder="1.4.1" {...textProps("fixedInVersion")} />
                </Item>
              </Group>
            </div>
          </section>

          {(canEdit || bug.externalIssueKey) && (
            <section className="rounded-xl border border-border bg-surface p-4">
              <h2 className="flex items-center gap-2 text-sm font-semibold">
                <Link2 className="size-4 text-muted-foreground" /> {t("External issue")}
              </h2>
              {bug.externalIssueKey ? (
                <div className="mt-3 space-y-2">
                  <a
                    href={bug.externalIssueUrl ?? undefined}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between gap-2 rounded-md border border-border px-3 py-2 text-sm hover:border-primary/40"
                  >
                    <span className="min-w-0 truncate">
                      <span className="text-xs text-muted-foreground">{bug.externalProvider === "linear" ? "Linear" : "Jira"} · </span>
                      <span className="font-mono font-medium">{bug.externalIssueKey}</span>
                      {bug.externalStatus && <span className="ml-2 text-xs text-muted-foreground">{bug.externalStatus}</span>}
                    </span>
                    <ExternalLink className="size-3.5 shrink-0 text-muted-foreground" />
                  </a>
                  {canEdit && bug.externalProvider === "jira" && issuesAllowed && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full"
                      disabled={busy}
                      onClick={() =>
                        void run(async () => {
                          const res = await jiraImportApi.sync(projectId, bug.id);
                          show(res.bug);
                          toast.success(t("Synced from Jira"), {
                            description: [
                              res.comments ? t("{0} new comments", { 0: String(res.comments) }) : "",
                              res.files ? t("{0} new files", { 0: String(res.files) }) : "",
                            ].filter(Boolean).join(" · ") || undefined,
                          });
                        })
                      }
                    >
                      <RefreshCw /> {t("Sync from Jira")}
                    </Button>
                  )}
                </div>
              ) : (
                canEdit && <p className="mt-1 text-xs leading-5 text-muted-foreground">{t("Create a matching issue in your tracker.")}</p>
              )}
              {/* a bug holds one link: pushing again would make a second issue and lose this one */}
              {canEdit && !bug.externalIssueKey && (
              <div className="mt-3 grid grid-cols-2 gap-2">
                {issuesAllowed ? (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() =>
                        void run(async () => {
                          const res = await projectQaApi.pushBugToIssue(projectId, bug.id, "jira");
                          toast.success(`Jira: ${res.externalIssueKey}`);
                          show(await bugsApi.get(projectId, bug.id));
                        })
                      }
                    >
                      {t("Push to Jira")}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() =>
                        void run(async () => {
                          const res = await projectQaApi.pushBugToIssue(projectId, bug.id, "linear");
                          toast.success(`Linear: ${res.externalIssueKey}`);
                          show(await bugsApi.get(projectId, bug.id));
                        })
                      }
                    >
                      {t("Push to Linear")}
                    </Button>
                  </>
                ) : (
                  <>
                    <PlanLockedButton plan="team" size="sm" variant="outline">
                      {t("Push to Jira")}
                    </PlanLockedButton>
                    <PlanLockedButton plan="team" size="sm" variant="outline">
                      {t("Push to Linear")}
                    </PlanLockedButton>
                  </>
                )}
              </div>
              )}
            </section>
          )}
        </aside>
      </div>
    </PageContainer>
  );
}

function Pill({ icon: IconC, className, children }: { icon: Icon; className?: string; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex h-[1.375rem] items-center gap-1 rounded-tag border px-1.5 text-2xs font-medium", className)}>
      <IconC className="size-3" />
      {children}
    </span>
  );
}

function SourceLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline dark:text-ring"
    >
      {children} <ExternalLink className="size-3" />
    </Link>
  );
}

function EmptyHint({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-faint">{children}</p>;
}

/** One card of the main column: icon, title, an optional count and actions. */
function SectionCard({
  icon: IconC,
  iconClass,
  bare,
  title,
  count,
  actions,
  children,
  className,
}: {
  icon: Icon;
  iconClass?: string;
  /** Inside a card that already has a border. */
  bare?: boolean;
  title: string;
  count?: number;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("min-w-0", !bare && "rounded-xl border border-border bg-surface", className)}>
      <header className={cn("flex items-center justify-between gap-3 px-4", bare ? "min-h-8 pt-3" : "min-h-12 border-b border-border py-2")}>
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <IconC className={cn("size-4", iconClass ?? "text-muted-foreground")} />
          {title}
          {count != null && <span className="tabular text-xs font-normal text-faint">{count}</span>}
        </h2>
        {actions && <div className="flex items-center gap-1">{actions}</div>}
      </header>
      <div className={cn("px-4", bare ? "pb-4 pt-1.5" : "py-4")}>{children}</div>
    </section>
  );
}

/** A group of rows in the Details card. */
function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2 px-4 py-3.5">
      <h3 className="pb-0.5 text-2xs font-medium text-faint">{title}</h3>
      {children}
    </div>
  );
}

function Item({ label, htmlFor, children }: { label: string; htmlFor?: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[5.25rem_minmax(0,1fr)] items-center gap-2">
      <Label htmlFor={htmlFor} className="truncate text-xs text-muted-foreground">{label}</Label>
      <div className="min-w-0 [&_button[role=combobox]]:h-8 [&_button[role=combobox]]:text-xs">{children}</div>
    </div>
  );
}

function EditableSection({
  id,
  icon,
  iconClass,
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
  autoEdit,
}: {
  id: string;
  /** start in edit mode (a section just opened from "+ Add …") */
  autoEdit?: boolean;
  icon: Icon;
  iconClass?: string;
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
  const [editing, setEditing] = React.useState(!!autoEdit);

  const actions = (
    <>
      {copyable && value.trim() && (
        <Button
          type="button"
          size="xs"
          variant="ghost"
          className="text-muted-foreground"
          onClick={() => {
            void navigator.clipboard.writeText(value);
            toast.success(t("Copied"));
          }}
        >
          <Copy className="size-3.5" /> {t("Copy")}
        </Button>
      )}
      {canEdit && editing && (
        <Button
          type="button"
          size="xs"
          variant="ghost"
          className="text-primary"
          onClick={() => {
            onSave();
            setEditing(false);
          }}
        >
          <Check className="size-3.5" /> {t("Done")}
        </Button>
      )}
    </>
  );

  return (
    <SectionCard bare icon={icon} iconClass={iconClass} title={title} actions={actions}>
      <Label htmlFor={id} className="sr-only">{title}</Label>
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
          className={cn(canEdit && "-mx-2 cursor-text rounded-lg px-2 py-1 transition-colors hover:bg-hover/50")}
          title={canEdit ? t("Click to edit") : undefined}
          onClick={() => {
            if (canEdit) setEditing(true);
          }}
        >
          {renderView(value)}
        </div>
      )}
    </SectionCard>
  );
}
