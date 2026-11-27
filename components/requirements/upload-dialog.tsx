"use client";
import * as React from "react";
import { AlertCircle, CheckCircle2, FileText, Loader2, UploadCloud, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/input";
import { Progress, Switch } from "@/components/ui/controls";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { projects } from "@/lib/mock-data";
import { cn } from "@/lib/utils";

type UploadItem = {
  id: string;
  name: string;
  size: number;
  ext: string;
  progress: number;
  state: "uploading" | "done" | "error";
  error?: string;
};

const ALLOWED = ["pdf", "docx", "txt", "md"];
const MAX = 20 * 1024 * 1024;

export function FormatIcon({ format, className }: { format: string; className?: string }) {
  const f = format.toUpperCase();
  if (f === "NOTION") {
    return (
      <span className={cn("flex h-8 w-7 shrink-0 items-center justify-center rounded-[4px] border border-border-strong bg-foreground", className)} title="Notion page">
        <span className="font-serif text-[13px] font-bold leading-none text-background">N</span>
      </span>
    );
  }
  const color = f === "PDF" ? "text-fail" : f === "DOCX" ? "text-run" : f === "MD" ? "text-ai" : "text-muted-foreground";
  return (
    <span className={cn("relative flex h-8 w-7 shrink-0 items-end justify-center rounded-[4px] border border-border-strong bg-elevated pb-1", className)}>
      <span className="absolute right-0 top-0 size-2 rounded-bl-[3px] border-b border-l border-border-strong bg-surface" />
      <span className={cn("font-mono text-[8px] font-bold", color)}>{f === "MD" ? "MD" : f}</span>
    </span>
  );
}

function fmtSize(b: number) {
  return b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`;
}

export function UploadDialog({
  open,
  onOpenChange,
  onUploaded,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onUploaded: (files: { name: string; ext: string; size: string; projectId: string; autoAnalyze: boolean }[]) => void;
}) {
  const [drag, setDrag] = React.useState(false);
  const [items, setItems] = React.useState<UploadItem[]>([]);
  const [project, setProject] = React.useState("p1");
  const [auto, setAuto] = React.useState(true);
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (!open) setItems([]);
  }, [open]);

  const addFiles = (files: { name: string; size: number }[]) => {
    const next: UploadItem[] = files.map((f) => {
      const ext = f.name.split(".").pop()?.toLowerCase() ?? "";
      const id = `${f.name}-${Math.random().toString(36).slice(2, 7)}`;
      if (!ALLOWED.includes(ext)) return { id, name: f.name, size: f.size, ext, progress: 0, state: "error", error: `.${ext || "?"} isn't supported. Use PDF, DOCX, TXT or Markdown.` };
      if (f.size > MAX) return { id, name: f.name, size: f.size, ext, progress: 0, state: "error", error: "File exceeds 20 MB limit." };
      return { id, name: f.name, size: f.size, ext, progress: 0, state: "uploading" };
    });
    setItems((xs) => [...xs, ...next]);
    next.filter((n) => n.state === "uploading").forEach((n) => {
      const tick = () =>
        setItems((xs) =>
          xs.map((x) => {
            if (x.id !== n.id || x.state !== "uploading") return x;
            const p = Math.min(100, x.progress + 8 + Math.random() * 22);
            return { ...x, progress: p, state: p >= 100 ? "done" : "uploading" };
          })
        );
      const iv = setInterval(tick, 220);
      setTimeout(() => clearInterval(iv), 3200);
    });
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDrag(false);
    addFiles(Array.from(e.dataTransfer.files).map((f) => ({ name: f.name, size: f.size })));
  };

  const ready = items.filter((i) => i.state === "done");
  const busy = items.some((i) => i.state === "uploading");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Upload requirement documents</DialogTitle>
          <DialogDescription>AI extracts features, acceptance criteria and risks, then links them to test cases.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 p-5">
          <div
            onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
            onDragLeave={() => setDrag(false)}
            onDrop={onDrop}
            onClick={() => inputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === "Enter" && inputRef.current?.click()}
            className={cn(
              "group relative flex cursor-pointer flex-col items-center justify-center overflow-hidden rounded-lg border border-dashed px-6 py-10 text-center transition-all",
              drag ? "scale-[1.01] border-ai bg-ai-soft" : "border-border-strong bg-elevated/30 hover:border-foreground/30 hover:bg-elevated/60"
            )}
          >
            <div className={cn("mb-3 flex size-11 items-center justify-center rounded-lg border bg-surface transition-all", drag ? "-translate-y-1 border-ai text-ai" : "border-border-strong text-muted-foreground group-hover:text-foreground")}>
              <UploadCloud className="size-5" />
            </div>
            <div className="text-sm font-medium">{drag ? "Drop to upload" : "Drag & drop files here, or click to browse"}</div>
            <div className="mt-1 text-xs text-muted-foreground">Up to 20 MB per file</div>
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
                addFiles(Array.from(e.target.files ?? []).map((f) => ({ name: f.name, size: f.size })));
                e.target.value = "";
              }}
            />
          </div>

          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>No files handy?</span>
            <div className="flex gap-1.5">
              <Button size="xs" variant="secondary" onClick={() => addFiles([{ name: "SRS_EVN_BillPay_v1.4.pdf", size: 2_310_000 }])}>Add sample PDF</Button>
              <Button size="xs" variant="secondary" onClick={() => addFiles([{ name: "user-stories-sprint-42.md", size: 18_000 }])}>Add sample MD</Button>
              <Button size="xs" variant="ghost" onClick={() => addFiles([{ name: "wireframes.fig", size: 12_000_000 }])}>Try invalid file</Button>
            </div>
          </div>

          {items.length > 0 && (
            <div className="divide-y divide-border rounded-md border border-border">
              {items.map((it) => (
                <div key={it.id} className="flex items-center gap-3 px-3 py-2.5">
                  <FormatIcon format={it.ext || "?"} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm">{it.name}</span>
                      <span className="shrink-0 text-2xs text-faint">{fmtSize(it.size)}</span>
                    </div>
                    {it.state === "error" ? (
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-fail"><AlertCircle className="size-3" /> {it.error}</p>
                    ) : it.state === "uploading" ? (
                      <Progress value={it.progress} className="mt-1.5 h-1" indicatorClassName="bg-ai" />
                    ) : (
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-pass"><CheckCircle2 className="size-3" /> Uploaded</p>
                    )}
                  </div>
                  <Button variant="ghost" size="icon-xs" onClick={() => setItems((xs) => xs.filter((x) => x.id !== it.id))} aria-label="Remove">
                    {it.state === "uploading" ? <Loader2 className="animate-spin" /> : <X />}
                  </Button>
                </div>
              ))}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label>Project</Label>
              <Select value={project} onValueChange={setProject}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <label className="flex cursor-pointer items-center justify-between gap-3 self-end rounded-md border border-border px-3 py-1.5">
              <span>
                <span className="block text-xs font-medium">Analyze with AI</span>
                <span className="block text-2xs text-faint">Start right after upload</span>
              </span>
              <Switch checked={auto} onCheckedChange={setAuto} />
            </label>
          </div>
        </div>
        <DialogFooter>
          <span className="mr-auto text-xs text-muted-foreground">
            {ready.length} ready{items.some((i) => i.state === "error") && <span className="text-fail"> · {items.filter((i) => i.state === "error").length} rejected</span>}
          </span>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button
            disabled={!ready.length || busy}
            onClick={() => {
              onUploaded(ready.map((r) => ({ name: r.name, ext: r.ext, size: fmtSize(r.size), projectId: project, autoAnalyze: auto })));
              onOpenChange(false);
            }}
          >
            <FileText /> Add {ready.length || ""} document{ready.length === 1 ? "" : "s"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
