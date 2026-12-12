"use client";
import * as React from "react";
import { toast } from "sonner";
import { FileText, Loader2, Paperclip, Trash2, Video, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { bugsApi, type BugAttachment } from "@/lib/api/bugs.api";
import { errorMessage, isApiError } from "@/lib/api/client";
import { formatBytes } from "@/lib/executions/labels";
import { t } from "@/lib/i18n";
import { EVIDENCE_ACCEPT, MAX_EVIDENCE_BYTES } from "./labels";

/** Files too big are refused here, before they are sent. */
export function acceptable(files: FileList | File[] | null) {
  const out: File[] = [];
  for (const f of Array.from(files ?? [])) {
    if (f.size > MAX_EVIDENCE_BYTES) toast.error(t("{name} is over 25 MB", { name: f.name }));
    else out.push(f);
  }
  return out;
}

/** Upload one by one; stops at the first refusal and says why. Returns what was stored. */
export async function uploadEvidence(projectId: string, bugId: string, files: File[]) {
  const stored: BugAttachment[] = [];
  for (const file of files) {
    try {
      stored.push(await bugsApi.upload(projectId, bugId, file));
    } catch (e) {
      if (isApiError(e, "BUG_UNSUPPORTED_FILE"))
        toast.error(t("{name}: file type not allowed", { name: file.name }), { description: t("Images, videos, PDF, text/log, JSON/HAR or ZIP.") });
      else if (isApiError(e, "BUG_TOO_MANY_ATTACHMENTS")) toast.error(t("A bug can hold up to 20 files."));
      else if (isApiError(e, "PAYLOAD_TOO_LARGE")) toast.error(t("{name} is over 25 MB", { name: file.name }));
      else toast.error(errorMessage(e));
      break;
    }
  }
  return stored;
}

/** "Add files" button with a hidden file input. */
export function AddFilesButton({ onFiles, busy, disabled }: { onFiles: (files: File[]) => void; busy?: boolean; disabled?: boolean }) {
  const input = React.useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={input}
        type="file"
        multiple
        accept={EVIDENCE_ACCEPT}
        className="hidden"
        onChange={(e) => {
          onFiles(acceptable(e.target.files));
          e.target.value = "";
        }}
      />
      <Button type="button" size="xs" variant="secondary" disabled={disabled || busy} onClick={() => input.current?.click()}>
        {busy ? <Loader2 className="animate-spin" /> : <Paperclip />} {t("Add files")}
      </Button>
    </>
  );
}

/** Stored evidence of a bug: image thumbnails, other files as tiles. */
export function EvidenceGrid({
  projectId,
  bugId,
  files,
  canDelete,
  onDelete,
}: {
  projectId: string;
  bugId: string;
  files: BugAttachment[];
  canDelete: (a: BugAttachment) => boolean;
  onDelete: (a: BugAttachment) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {files.map((a) => {
        const url = bugsApi.fileUrl(projectId, bugId, a.id);
        return (
          <div key={a.id} className="group relative overflow-hidden rounded-lg border border-border bg-surface">
            <a href={url} target="_blank" rel="noreferrer" className="block">
              {a.contentType.startsWith("image/") ? (
                // eslint-disable-next-line @next/next/no-img-element -- served by the API with the session cookie
                <img src={url} alt={a.name} className="h-24 w-full bg-elevated object-cover" loading="lazy" />
              ) : (
                <div className="flex h-24 items-center justify-center bg-elevated/50 text-muted-foreground">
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
                className="reveal-on-hover absolute right-1 top-1 rounded-md bg-surface/90 p-1 text-muted-foreground shadow-sm hover:text-fail"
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

/** Files picked in a form, not uploaded yet. */
export function PendingFiles({ files, onRemove }: { files: File[]; onRemove: (i: number) => void }) {
  if (!files.length) return null;
  return (
    <ul className="grid gap-1">
      {files.map((f, i) => (
        <li key={`${f.name}-${i}`} className="flex items-center gap-2 rounded-md border border-border px-2.5 py-1.5 text-xs">
          <Paperclip className="size-3.5 shrink-0 text-faint" />
          <span className="min-w-0 flex-1 truncate">{f.name}</span>
          <span className="text-faint">{formatBytes(f.size)}</span>
          <button type="button" aria-label={t("Remove {name}", { name: f.name })} onClick={() => onRemove(i)} className="rounded p-1 text-muted-foreground hover:text-fail">
            <X className="size-3.5" />
          </button>
        </li>
      ))}
    </ul>
  );
}
