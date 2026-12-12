"use client";
import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ExternalLink, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Avatar } from "@/components/shared/primitives";
import { bugsApi, type BugDetail, type BugResolution, type BugSeverity, type BugStatus, type UpdateBugBody } from "@/lib/api/bugs.api";
import { errorMessage } from "@/lib/api/client";
import type { WorkspaceMember } from "@/lib/api/workspaces.api";
import { atLeast, useSession } from "@/lib/session";
import { formatDateTime, t, timeAgo } from "@/lib/i18n";
import { AddFilesButton, EvidenceGrid, uploadEvidence } from "./bug-evidence";
import { PersonSelect } from "./create-bug-dialog";
import { BUG_RESOLUTIONS, BUG_SEVERITIES, BUG_STATUSES, DONE_STATUSES, RESOLUTION_LABEL, SEVERITY_LABEL, STATUS_LABEL } from "./labels";

/** Text fields saved on blur. */
type TextKey = "title" | "stepsToReproduce" | "expectedResult" | "actualResult" | "description" | "environment" | "foundInVersion" | "fixedInVersion";
const TEXT_KEYS: TextKey[] = ["title", "stepsToReproduce", "expectedResult", "actualResult", "description", "environment", "foundInVersion", "fixedInVersion"];
const pick = (b: BugDetail) => Object.fromEntries(TEXT_KEYS.map((k) => [k, b[k]])) as Record<TextKey, string>;

export function BugDrawer({
  projectId,
  bugId,
  members,
  onClose,
  onChanged,
}: {
  projectId: string;
  bugId: string | null;
  members: WorkspaceMember[];
  onClose: () => void;
  onChanged: () => void;
}) {
  const { workspace, user } = useSession();
  const canEdit = atLeast(workspace?.role, "member");
  const isAdmin = atLeast(workspace?.role, "admin");
  const meId = user?.id;
  const [bug, setBug] = React.useState<BugDetail | null>(null);
  const [text, setText] = React.useState<Record<TextKey, string> | null>(null);
  const [comment, setComment] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);

  const show = React.useCallback((b: BugDetail) => {
    setBug(b);
    setText(pick(b));
  }, []);

  React.useEffect(() => {
    setBug(null);
    setText(null);
    setComment("");
    if (!bugId) return;
    let stale = false;
    bugsApi
      .get(projectId, bugId)
      .then((b) => {
        if (!stale) show(b);
      })
      .catch((e) => {
        if (stale) return;
        toast.error(errorMessage(e));
        onClose();
      });
    return () => {
      stale = true;
    };
    // onClose is a new function on every render of the list
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, bugId, show]);

  const run = async (work: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await work();
      onChanged();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const patch = (body: UpdateBugBody) => run(async () => show(await bugsApi.update(projectId, bugId!, body)));

  /** Save a text field when it loses focus; a title under 3 characters goes back to the saved one. */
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
      onChanged();
    }
  };

  const remove = () => {
    if (!bug || !window.confirm(t("Delete {code}? This cannot be undone.", { code: bug.code }))) return;
    void run(async () => {
      await bugsApi.remove(projectId, bug.id);
      onClose();
    });
  };

  const people = members.filter((m) => m.role !== "viewer");
  const done = !!bug && DONE_STATUSES.includes(bug.status);

  return (
    <Sheet open={!!bugId} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="sm:max-w-3xl">
        <SheetHeader>
          <SheetTitle>{bug ? bug.code : t("Loading…")}</SheetTitle>
          <SheetDescription>
            {bug ? t("Reported by {name} · {when}", { name: bug.reporter?.name ?? "—", when: formatDateTime(bug.createdAt) }) : ""}
          </SheetDescription>
        </SheetHeader>
        {bug && text && (
          <div className="grid gap-5 overflow-y-auto px-6 pb-6">
            <div className="grid gap-1.5">
              <Label htmlFor="bug-drawer-title">{t("Title")}</Label>
              <Input id="bug-drawer-title" maxLength={300} {...textProps("title")} />
            </div>

            {/* details */}
            <section className="grid gap-3 rounded-xl border border-border p-4 sm:grid-cols-3">
              <Item label={t("Status")}>
                <Select
                  value={bug.status}
                  disabled={!canEdit || busy}
                  // finishing as Fixed is the common case; Rejected means it was not a bug
                  onValueChange={(v) => {
                    const status = v as BugStatus;
                    const toDone = DONE_STATUSES.includes(status) && !bug.resolution;
                    void patch(toDone ? { status, resolution: status === "rejected" ? "not_a_bug" : "fixed" } : { status });
                  }}
                >
                  <SelectTrigger aria-label={t("Status")}><SelectValue /></SelectTrigger>
                  <SelectContent>{BUG_STATUSES.map((s) => <SelectItem key={s} value={s}>{t(STATUS_LABEL[s])}</SelectItem>)}</SelectContent>
                </Select>
              </Item>
              <Item label={t("Resolution")}>
                <Select value={bug.resolution ?? "none"} disabled={!canEdit || busy || !done} onValueChange={(v) => void patch({ resolution: v as BugResolution })}>
                  <SelectTrigger aria-label={t("Resolution")}><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none" disabled>{done ? t("Not set") : t("Unresolved")}</SelectItem>
                    {BUG_RESOLUTIONS.map((r) => <SelectItem key={r} value={r}>{t(RESOLUTION_LABEL[r])}</SelectItem>)}
                  </SelectContent>
                </Select>
              </Item>
              <Item label={t("Severity")}>
                <Select value={bug.severity} disabled={!canEdit || busy} onValueChange={(v) => void patch({ severity: v as BugSeverity })}>
                  <SelectTrigger aria-label={t("Severity")}><SelectValue /></SelectTrigger>
                  <SelectContent>{BUG_SEVERITIES.map((s) => <SelectItem key={s} value={s}>{t(SEVERITY_LABEL[s])}</SelectItem>)}</SelectContent>
                </Select>
              </Item>
              <Item label={t("Priority")}>
                <Select value={bug.priority} disabled={!canEdit || busy} onValueChange={(v) => void patch({ priority: v as BugSeverity })}>
                  <SelectTrigger aria-label={t("Priority")}><SelectValue /></SelectTrigger>
                  <SelectContent>{BUG_SEVERITIES.map((s) => <SelectItem key={s} value={s}>{t(SEVERITY_LABEL[s])}</SelectItem>)}</SelectContent>
                </Select>
              </Item>
              <Item label={t("Developer")}>
                <PersonSelect label={t("Developer")} value={bug.assignee?.id ?? "none"} current={bug.assignee} people={people} meId={meId} disabled={!canEdit || busy} onChange={(v) => void patch({ assigneeId: v === "none" ? null : v })} />
              </Item>
              <Item label={t("QA")}>
                <PersonSelect label={t("QA")} value={bug.qaAssignee?.id ?? "none"} current={bug.qaAssignee} people={people} meId={meId} disabled={!canEdit || busy} onChange={(v) => void patch({ qaAssigneeId: v === "none" ? null : v })} />
              </Item>
              <Item label={t("Environment")} htmlFor="bug-env">
                <Input id="bug-env" maxLength={80} placeholder="staging" {...textProps("environment")} />
              </Item>
              <Item label={t("Found in version")} htmlFor="bug-found">
                <Input id="bug-found" maxLength={80} placeholder="1.4.0" {...textProps("foundInVersion")} />
              </Item>
              <Item label={t("Fixed in version")} htmlFor="bug-fixed">
                <Input id="bug-fixed" maxLength={80} placeholder="1.4.1" {...textProps("fixedInVersion")} />
              </Item>
            </section>

            {(bug.testCaseId || bug.runId || bug.failureClusterId) && (
              <div className="-mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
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

            {/* reproduction */}
            <div className="grid gap-1.5">
              <Label htmlFor="bug-drawer-steps">{t("Steps to reproduce")}</Label>
              <Textarea id="bug-drawer-steps" rows={6} maxLength={20000} placeholder={"1. …\n2. …"} {...textProps("stepsToReproduce")} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="bug-drawer-expected">{t("Expected result")}</Label>
                <Textarea id="bug-drawer-expected" rows={3} maxLength={5000} {...textProps("expectedResult")} />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="bug-drawer-actual">{t("Actual result")}</Label>
                <Textarea id="bug-drawer-actual" rows={3} maxLength={5000} className="border-fail/30" {...textProps("actualResult")} />
              </div>
            </div>

            {/* evidence */}
            <section className="grid gap-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">
                  {t("Evidence")} <span className="font-normal text-faint">({bug.attachments.length})</span>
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
                <p className="rounded-lg border border-dashed border-border px-3 py-4 text-center text-xs text-faint">
                  {t("No screenshots or logs yet. A bug with evidence gets fixed faster.")}
                </p>
              )}
            </section>

            <div className="grid gap-1.5">
              <Label htmlFor="bug-drawer-description">{t("Error log & notes")}</Label>
              <Textarea id="bug-drawer-description" rows={6} maxLength={20000} className="font-mono text-xs" {...textProps("description")} />
            </div>

            <section className="grid gap-3">
              <h3 className="text-sm font-semibold">{t("Comments")}</h3>
              {bug.comments.map((c) => (
                <div key={c.id} className="flex items-start gap-2.5">
                  <Avatar name={c.author?.name ?? "?"} size={24} />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs">
                      <span className="font-medium">{c.author?.name ?? "—"}</span> <span className="text-faint">{timeAgo(c.createdAt)}</span>
                    </div>
                    <p className="whitespace-pre-wrap text-sm wrap-anywhere">{c.body}</p>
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
                      <Trash2 />
                    </Button>
                  )}
                </div>
              ))}
              {canEdit && (
                <div className="grid gap-2">
                  <Textarea rows={2} value={comment} maxLength={5000} onChange={(e) => setComment(e.target.value)} placeholder={t("Add a comment")} aria-label={t("Add a comment")} />
                  <div>
                    <Button
                      size="xs"
                      disabled={!comment.trim() || busy}
                      onClick={() =>
                        void run(async () => {
                          show(await bugsApi.comment(projectId, bug.id, comment.trim()));
                          setComment("");
                        })
                      }
                    >
                      {t("Comment")}
                    </Button>
                  </div>
                </div>
              )}
            </section>

            {canEdit && (bug.reporter?.id === meId || isAdmin) && (
              <div className="border-t border-border pt-3">
                <Button size="sm" variant="ghost" className="text-fail hover:text-fail" onClick={remove} disabled={busy}>
                  <Trash2 /> {t("Delete bug")}
                </Button>
              </div>
            )}
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

function Item({ label, htmlFor, children }: { label: string; htmlFor?: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={htmlFor} className="text-xs text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}
