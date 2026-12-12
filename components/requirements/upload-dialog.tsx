"use client";
import * as React from "react";
import { AlertCircle, CheckCircle2, Loader2, UploadCloud, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/input";
import { Switch } from "@/components/ui/controls";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { errorMessage } from "@/lib/api/client";
import type { ApiProject } from "@/lib/api/projects.api";
import {
  type ApiRequirementDetail,
  MAX_UPLOAD_BYTES,
  requirementsApi,
  UPLOAD_EXTENSIONS,
} from "@/lib/api/requirements.api";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";

type UploadItem = {
  id: string;
  file: File;
  ext: string;
  state: "ready" | "uploading" | "done" | "error";
  error?: string;
};

export function FormatIcon({ format, className }: { format: string; className?: string }) {
  const f = format.toUpperCase();
  if (f === "NOTION") {
    return (
      <span className={cn("flex h-8 w-7 shrink-0 items-center justify-center rounded-md border border-border-strong bg-foreground", className)} title={t("Notion page")}>
        <span className="font-serif text-[13px] font-bold leading-none text-background">N</span>
      </span>
    );
  }
  const color = f === "PDF" ? "text-fail" : f === "DOCX" ? "text-run" : f === "MD" ? "text-ai" : "text-muted-foreground";
  return (
    <span className={cn("relative flex h-8 w-7 shrink-0 items-end justify-center rounded-md border border-border-strong bg-elevated pb-1", className)} aria-label={t("{0} file", { 0: String(f) })}>
      <span className="absolute right-0 top-0 size-2 rounded-bl-md border-b border-l border-border-strong bg-surface" />
      <span className={cn("font-mono text-[8px] font-bold", color)}>{f}</span>
    </span>
  );
}

export function fmtSize(b: number) {
  return b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`;
}

const isAllowed = (ext: string): boolean => (UPLOAD_EXTENSIONS as readonly string[]).includes(ext);

export function UploadDialog({
  open,
  onOpenChange,
  projects,
  projectId,
  canAnalyze,
  onUploaded,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  projects: ApiProject[];
  projectId: string | null;
  /** AI is set up for the workspace; otherwise the switch explains why analysis won't start. */
  canAnalyze: boolean;
  onUploaded: (created: ApiRequirementDetail[]) => void;
}) {
  const [drag, setDrag] = React.useState(false);
  const [items, setItems] = React.useState<UploadItem[]>([]);
  const [project, setProject] = React.useState(projectId ?? "");
  const [auto, setAuto] = React.useState(true);
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (!open) return;
    setItems([]);
    setProject(projectId ?? projects[0]?.id ?? "");
  }, [open, projectId, projects]);

  const addFiles = (files: File[]) => {
    const next: UploadItem[] = files.map((file) => {
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
      const id = `${file.name}-${Math.random().toString(36).slice(2, 7)}`;
      if (!isAllowed(ext)) return { id, file, ext, state: "error", error: `.${ext || "?"} isn’t supported. Use PDF, DOCX, TXT or Markdown.` };
      if (file.size > MAX_UPLOAD_BYTES) return { id, file, ext, state: "error", error: "File is larger than 20 MB." };
      return { id, file, ext, state: "ready" };
    });
    setItems((xs) => [...xs, ...next]);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDrag(false);
    addFiles(Array.from(e.dataTransfer.files));
  };

  const ready = items.filter((i) => i.state === "ready");
  const busy = items.some((i) => i.state === "uploading");
  const failed = items.filter((i) => i.state === "error").length;

  /** One at a time: each upload extracts text on the server (and may start an AI job). */
  const upload = async () => {
    const created: ApiRequirementDetail[] = [];
    for (const it of ready) {
      setItems((xs) => xs.map((x) => (x.id === it.id ? { ...x, state: "uploading" } : x)));
      try {
        created.push(await requirementsApi.upload(project, it.file, { autoAnalyze: auto }));
        setItems((xs) => xs.map((x) => (x.id === it.id ? { ...x, state: "done" } : x)));
      } catch (e) {
        setItems((xs) => xs.map((x) => (x.id === it.id ? { ...x, state: "error", error: errorMessage(e) } : x)));
      }
    }
    if (created.length) onUploaded(created);
    if (created.length === ready.length) onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !busy && onOpenChange(v)}>
      <DialogContent className="max-w-[600px]">
        <DialogHeader>
          <DialogTitle>{t("Upload requirement documents")}</DialogTitle>
          <DialogDescription>{t("AI extracts acceptance criteria and risks, then helps you generate traceable test cases.")}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 p-5">
          <div
            onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
            onDragLeave={() => setDrag(false)}
            onDrop={onDrop}
            onClick={() => inputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && inputRef.current?.click()}
            className={cn(
              "group relative flex cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border border-dashed px-6 py-10 text-center transition-all",
              drag ? "scale-[1.01] border-ai bg-ai-soft" : "border-border-strong bg-elevated/30 hover:border-foreground/30 hover:bg-elevated/60"
            )}
          >
            <div className={cn("mb-3 flex size-11 items-center justify-center rounded-xl border bg-surface transition-all", drag ? "-translate-y-1 border-ai text-ai" : "border-border-strong text-muted-foreground group-hover:text-foreground")}>
              <UploadCloud className="size-5" />
            </div>
            <div className="text-sm font-medium">{drag ? t("Drop to add") : t("Drag & drop files here, or click to browse")}</div>
            <div className="mt-1 text-xs text-muted-foreground">{t("PDF, DOCX, TXT or Markdown · up to 20 MB each · scanned PDFs (images only) aren’t supported")}</div>
            <div className="mt-3 flex gap-1.5">
              {["PDF", "DOCX", "TXT", "MD"].map((f) => <FormatIcon key={f} format={f} className="h-7 w-6" />)}
            </div>
            <input
              ref={inputRef}
              type="file"
              multiple
              accept=".pdf,.docx,.txt,.md"
              className="hidden"
              onChange={(e) => {
                addFiles(Array.from(e.target.files ?? []));
                e.target.value = "";
              }}
            />
          </div>

          {items.length > 0 && (
            <div className="divide-y divide-border rounded-lg border border-border">
              {items.map((it) => (
                <div key={it.id} className="flex items-center gap-3 px-3 py-2.5">
                  <FormatIcon format={it.ext || "?"} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm">{it.file.name}</span>
                      <span className="shrink-0 text-2xs text-faint">{fmtSize(it.file.size)}</span>
                    </div>
                    {it.state === "error" ? (
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-fail"><AlertCircle className="size-3 shrink-0" /> {it.error}</p>
                    ) : it.state === "uploading" ? (
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground"><Loader2 className="size-3 animate-spin" />{" "}{t("Uploading and reading text…")}</p>
                    ) : it.state === "done" ? (
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-pass"><CheckCircle2 className="size-3" />{" "}{t("Uploaded")}</p>
                    ) : (
                      <p className="mt-0.5 text-xs text-faint">{t("Ready to upload")}</p>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    disabled={it.state === "uploading"}
                    onClick={() => setItems((xs) => xs.filter((x) => x.id !== it.id))}
                    aria-label={t("Remove {0}", { 0: String(it.file.name) })}
                  >
                    <X />
                  </Button>
                </div>
              ))}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="upload-project">{t("Project")}</Label>
              <Select value={project} onValueChange={setProject} disabled={busy}>
                <SelectTrigger id="upload-project"><SelectValue placeholder={t("Choose a project")} /></SelectTrigger>
                <SelectContent>{projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <label className="flex cursor-pointer items-center justify-between gap-3 self-end rounded-lg border border-border px-3 py-2">
              <span>
                <span className="block text-xs font-medium">{t("Analyze with AI")}</span>
                <span className="block text-2xs text-faint">{canAnalyze ? t("Start right after upload") : t("AI is coming soon")}</span>
              </span>
              <Switch checked={auto} disabled={busy} onCheckedChange={setAuto} aria-label={t("Analyze with AI after upload")} />
            </label>
          </div>
        </div>
        <DialogFooter>
          <span className="mr-auto text-xs text-muted-foreground">
            {ready.length}{" "}{t("ready")}{failed > 0 && <span className="text-fail"> · {failed}{" "}{t("not uploaded")}</span>}
          </span>
          <Button variant="ghost" disabled={busy} onClick={() => onOpenChange(false)}>{t("Cancel")}</Button>
          <Button disabled={!ready.length || busy || !project} onClick={upload}>
            {busy ? <Loader2 className="animate-spin" /> : <UploadCloud />}{" "}{t("Upload")}{" "}{ready.length || ""}{" "}{t("document")}{ready.length === 1 ? "" : "s"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
