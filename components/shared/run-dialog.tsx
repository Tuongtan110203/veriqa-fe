"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Play } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/controls";
import { projects } from "@/lib/mock-data";

export function RunSuiteDialog({ open, onOpenChange, defaultProject }: { open: boolean; onOpenChange: (v: boolean) => void; defaultProject?: string }) {
  const router = useRouter();
  const [project, setProject] = React.useState(defaultProject ?? "p1");
  const [env, setEnv] = React.useState("Staging");
  const [suite, setSuite] = React.useState("smoke");
  const [browsers, setBrowsers] = React.useState<string[]>(["Chromium"]);
  const [submitting, setSubmitting] = React.useState(false);

  const toggleBrowser = (b: string) => setBrowsers((xs) => (xs.includes(b) ? xs.filter((x) => x !== b) : [...xs, b]));

  const submit = () => {
    if (!browsers.length) {
      toast.error("Select at least one browser");
      return;
    }
    setSubmitting(true);
    setTimeout(() => {
      setSubmitting(false);
      onOpenChange(false);
      toast.success("Execution RUN-2482 queued", {
        description: `${projects.find((p) => p.id === project)?.name} · ${env} · ${browsers.join(", ")}`,
        action: { label: "View", onClick: () => router.push("/executions") },
      });
    }, 900);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Run test suite</DialogTitle>
          <DialogDescription>Queue a Playwright execution on hosted runners (simulated).</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 p-5">
          <div className="grid gap-1.5">
            <Label>Project</Label>
            <Select value={project} onValueChange={setProject}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label>Suite</Label>
              <Select value={suite} onValueChange={setSuite}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="smoke">Smoke (52 tests)</SelectItem>
                  <SelectItem value="regression">Full regression (1,032)</SelectItem>
                  <SelectItem value="changed">Affected by last commit (38)</SelectItem>
                  <SelectItem value="failed">Re-run last failures (4)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label>Environment</Label>
              <Select value={env} onValueChange={setEnv}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["Development", "Staging", "UAT", "Production"].map((e) => <SelectItem key={e} value={e}>{e}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid gap-2">
            <Label>Browsers</Label>
            <div className="flex flex-wrap gap-2">
              {["Chromium", "Firefox", "WebKit", "Mobile Safari"].map((b) => (
                <label key={b} className="flex cursor-pointer items-center gap-2 rounded-md border border-border px-2.5 py-1.5 text-sm transition hover:bg-hover has-[[data-state=checked]]:border-border-strong has-[[data-state=checked]]:bg-elevated">
                  <Checkbox checked={browsers.includes(b)} onCheckedChange={() => toggleBrowser(b)} />
                  {b}
                </label>
              ))}
            </div>
          </div>
          {env === "Production" && (
            <p className="rounded-md border border-flaky/30 bg-flaky/10 px-3 py-2 text-xs text-flaky">
              Production runs use read-only smoke tests and synthetic accounts only.
            </p>
          )}
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={submit} disabled={submitting}>
            {submitting ? <Loader2 className="animate-spin" /> : <Play />}
            {submitting ? "Queuing…" : "Start run"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
