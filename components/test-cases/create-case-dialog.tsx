"use client";
import * as React from "react";
import { GripVertical, Plus, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { projects } from "@/lib/mock-data";
import type { Priority, TestCase, TestType } from "@/lib/types";

const PRI: Priority[] = ["Critical", "High", "Medium", "Low"];
const TYPES: TestType[] = ["Functional", "Regression", "Smoke", "API", "UI", "E2E", "Performance", "Security"];

export function CreateCaseDialog({ open, onOpenChange, nextId, onCreate }: { open: boolean; onOpenChange: (v: boolean) => void; nextId: string; onCreate: (t: TestCase) => void }) {
  const [title, setTitle] = React.useState("");
  const [project, setProject] = React.useState("p1");
  const [module, setModule] = React.useState("");
  const [priority, setPriority] = React.useState<Priority>("Medium");
  const [type, setType] = React.useState<TestType>("Functional");
  const [pre, setPre] = React.useState("");
  const [steps, setSteps] = React.useState([{ action: "", expected: "" }]);
  const [errors, setErrors] = React.useState<Record<string, string>>({});

  React.useEffect(() => {
    if (!open) {
      setTitle(""); setModule(""); setPre(""); setSteps([{ action: "", expected: "" }]); setErrors({}); setPriority("Medium"); setType("Functional");
    }
  }, [open]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (title.trim().length < 8) err.title = "Describe the test in at least 8 characters.";
    if (!module.trim()) err.module = "Module is required.";
    steps.forEach((s, i) => {
      if (!s.action.trim()) err[`a${i}`] = "Required";
      if (!s.expected.trim()) err[`e${i}`] = "Required";
    });
    setErrors(err);
    if (Object.keys(err).length) return;
    onCreate({
      id: nextId,
      title: title.trim(),
      projectId: project,
      module: module.trim(),
      priority,
      type,
      status: "Draft",
      lastResult: "Not run",
      automated: false,
      owner: "Linh Nguyen",
      updated: "Just now",
      preconditions: pre || "—",
      steps,
      tags: [type.toLowerCase()],
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[640px]">
        <form onSubmit={submit} noValidate>
          <DialogHeader>
            <DialogTitle>Create test case</DialogTitle>
            <DialogDescription>
              Will be created as <span className="font-mono text-foreground">{nextId}</span> in Draft status.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 p-5">
            <div className="grid gap-1.5">
              <Label>Title <span className="text-fail">*</span></Label>
              <Input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} aria-invalid={!!errors.title} placeholder="e.g. Transfer to bank account via NAPAS 247" />
              {errors.title && <p className="text-xs text-fail">{errors.title}</p>}
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="col-span-2 grid gap-1.5">
                <Label>Project</Label>
                <Select value={project} onValueChange={setProject}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label>Priority</Label>
                <Select value={priority} onValueChange={(v) => setPriority(v as Priority)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{PRI.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label>Type</Label>
                <Select value={type} onValueChange={(v) => setType(v as TestType)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{TYPES.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label>Module <span className="text-fail">*</span></Label>
                <Input value={module} onChange={(e) => setModule(e.target.value)} aria-invalid={!!errors.module} placeholder="Transfers" />
                {errors.module && <p className="text-xs text-fail">{errors.module}</p>}
              </div>
              <div className="grid gap-1.5">
                <Label>Preconditions</Label>
                <Input value={pre} onChange={(e) => setPre(e.target.value)} placeholder="User logged in…" />
              </div>
            </div>
            <div className="grid gap-2">
              <div className="flex items-center justify-between">
                <Label>Steps <span className="text-fail">*</span></Label>
                <Button type="button" size="xs" variant="ghost" onClick={() => setSteps((s) => [...s, { action: "", expected: "" }])}>
                  <Plus /> Add step
                </Button>
              </div>
              <div className="space-y-2">
                {steps.map((s, i) => (
                  <div key={i} className="grid grid-cols-[16px_20px_1fr_1fr_28px] items-start gap-2">
                    <GripVertical className="mt-2 size-4 text-faint" />
                    <span className="mt-1.5 font-mono text-xs text-faint">{i + 1}</span>
                    <Textarea
                      value={s.action}
                      onChange={(e) => setSteps((xs) => xs.map((x, j) => (j === i ? { ...x, action: e.target.value } : x)))}
                      placeholder="Action"
                      className="min-h-9 py-1.5"
                      aria-invalid={!!errors[`a${i}`]}
                    />
                    <Textarea
                      value={s.expected}
                      onChange={(e) => setSteps((xs) => xs.map((x, j) => (j === i ? { ...x, expected: e.target.value } : x)))}
                      placeholder="Expected result"
                      className="min-h-9 py-1.5"
                      aria-invalid={!!errors[`e${i}`]}
                    />
                    <Button type="button" variant="ghost" size="icon-sm" disabled={steps.length === 1} onClick={() => setSteps((xs) => xs.filter((_, j) => j !== i))} aria-label="Remove step">
                      <Trash2 />
                    </Button>
                  </div>
                ))}
              </div>
              {Object.keys(errors).some((k) => /^[ae]\d/.test(k)) && <p className="text-xs text-fail">Every step needs an action and an expected result.</p>}
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit">Create test case</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
