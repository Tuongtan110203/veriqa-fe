"use client";
import * as React from "react";
import { GripVertical, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { ListTextarea } from "@/components/shared/list-textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { errorMessage, isApiError } from "@/lib/api/client";
import { type ApiProject, type ApiSharedStep, projectQaApi } from "@/lib/api/projects.api";
import { type ApiPriority, type ApiSuite, type ApiTestCaseDetail, type ApiTestType, testCasesApi } from "@/lib/api/test-management.api";
import { PRIORITIES, PRIORITY_LABEL, TYPE_LABEL, TYPES } from "@/lib/test-cases/labels";
import { buildSuiteTree, flattenTree } from "@/lib/test-cases/suite-tree";
import { TagSelectDropdown } from "./tag-select-dropdown";
import { t } from "@/lib/i18n";

const NO_SUITE = "__none";
const blankStep = () => ({ action: "", data: "", expected: "" });

export function CreateCaseDialog({
  open,
  onOpenChange,
  project,
  suites,
  defaultSuiteId,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  project: ApiProject;
  suites: ApiSuite[];
  defaultSuiteId?: string | null;
  onCreated: (c: ApiTestCaseDetail) => void;
}) {
  const [title, setTitle] = React.useState("");
  const [suiteId, setSuiteId] = React.useState(NO_SUITE);
  const [module, setModule] = React.useState("");
  const [priority, setPriority] = React.useState<ApiPriority>("medium");
  const [type, setType] = React.useState<ApiTestType>("functional");
  const [pre, setPre] = React.useState("");
  const [tags, setTags] = React.useState<string[]>([]);
  const [steps, setSteps] = React.useState([blankStep()]);
  const [sharedSteps, setSharedSteps] = React.useState<ApiSharedStep[]>([]);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [saving, setSaving] = React.useState(false);
  const options = flattenTree(buildSuiteTree(suites));

  React.useEffect(() => {
    if (open) {
      setTitle(""); setModule(""); setPre(""); setTags([]); setSteps([blankStep()]); setErrors({});
      setPriority("medium"); setType("functional");
      setSuiteId(defaultSuiteId ?? NO_SUITE);
      projectQaApi.listSharedSteps(project.id, { pageSize: 100 }).then((r) => setSharedSteps(r.items)).catch(() => setSharedSteps([]));
    }
  }, [open, defaultSuiteId, project.id]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (title.trim().length < 3) err.title = "Describe the test in at least 3 characters.";
    if (title.trim().length > 300) err.title = "Keep the title under 300 characters.";
    const filled = steps.filter((s) => s.action.trim() || s.expected.trim() || s.data.trim());
    filled.forEach((s) => {
      if (!s.action.trim()) err[`a${steps.indexOf(s)}`] = "Required";
    });
    const tagList = tags.map((t) => t.replace(/^[#@]/, "").trim()).filter(Boolean);
    if (tagList.length > 20) err.tags = "Use at most 20 tags.";
    if (tagList.some((t) => t.length > 40)) err.tags = "Each tag must be 40 characters or fewer.";
    setErrors(err);
    if (Object.keys(err).length) return;

    setSaving(true);
    try {
      const created = await testCasesApi.create(project.id, {
        title: title.trim(),
        suiteId: suiteId === NO_SUITE ? null : suiteId,
        module: module.trim() || null,
        priority,
        type,
        preconditions: pre.trim(),
        tags: tagList,
        steps: filled.map((s) => ({ action: s.action.trim(), data: s.data.trim() || null, expected: s.expected.trim() })),
      });
      onCreated(created);
      onOpenChange(false);
    } catch (e) {
      if (isApiError(e, "VALIDATION_FAILED")) {
        const f = e.fields;
        setErrors({
          title: f.title ?? "",
          module: f.module ?? "",
          tags: Object.entries(f).find(([k]) => k.startsWith("tags"))?.[1] ?? "",
          steps: Object.entries(f).find(([k]) => k.startsWith("steps"))?.[1] ?? "",
        });
      } else if (isApiError(e, "SUITE_NOT_FOUND")) {
        setErrors({ suite: "That suite was deleted. Pick another one." });
      } else {
        toast.error(t("Couldn't create the test case"), { description: errorMessage(e) });
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !saving && onOpenChange(v)}>
      <DialogContent className="max-w-[42.5rem]">
        <form onSubmit={submit} noValidate>
          <DialogHeader>
            <DialogTitle>{t("Create test case")}</DialogTitle>
            <DialogDescription>
              {t("Added to")}{" "}<span className="text-foreground">{project.name}</span>{" "}{t("as")}{" "}<span className="font-mono text-foreground">{project.key}-…</span>{" "}{t("in Draft status.")}
            </DialogDescription>
          </DialogHeader>
          <div className="grid max-h-[65vh] gap-4 overflow-y-auto p-5">
            <div className="grid gap-1.5">
              <Label htmlFor="tc-title">{t("Title")}{" "}<span className="text-fail">*</span></Label>
              <Input id="tc-title" autoFocus value={title} onChange={(e) => setTitle(e.target.value)} aria-invalid={!!errors.title} placeholder={t("e.g. Transfer to bank account via NAPAS 247")} />
              {errors.title && <p className="text-xs text-fail">{errors.title}</p>}
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="col-span-2 grid gap-1.5">
                <Label>{t("Suite")}</Label>
                <Select value={suiteId} onValueChange={setSuiteId}>
                  <SelectTrigger aria-invalid={!!errors.suite}><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NO_SUITE}>{t("No suite")}</SelectItem>
                    {options.map((s) => (
                      <SelectItem key={s.id} value={s.id}><span style={{ paddingLeft: s.depth * 12 }}>{s.name}</span></SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.suite && <p className="text-xs text-fail">{errors.suite}</p>}
              </div>
              <div className="grid gap-1.5">
                <Label>{t("Priority")}</Label>
                <Select value={priority} onValueChange={(v) => setPriority(v as ApiPriority)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{PRIORITIES.map((p) => <SelectItem key={p} value={p}>{PRIORITY_LABEL[p]}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label>{t("Type")}</Label>
                <Select value={type} onValueChange={(v) => setType(v as ApiTestType)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{TYPES.map((t) => <SelectItem key={t} value={t}>{TYPE_LABEL[t]}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label htmlFor="tc-module">{t("Module")}</Label>
                <Input id="tc-module" value={module} onChange={(e) => setModule(e.target.value)} aria-invalid={!!errors.module} placeholder={t("Transfers")} maxLength={80} />
                {errors.module && <p className="text-xs text-fail">{errors.module}</p>}
              </div>
              <div className="grid gap-1.5">
                <Label>{t("Tags")}</Label>
                <TagSelectDropdown projectId={project.id} value={tags} onChange={setTags} invalid={!!errors.tags} />
                {errors.tags && <p className="text-xs text-fail">{errors.tags}</p>}
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="tc-pre">{t("Preconditions")}</Label>
              <ListTextarea id="tc-pre" value={pre} onValueChange={setPre} placeholder={t("User is logged in with a verified wallet…")} className="min-h-14" maxLength={5000} compact />
            </div>
            <div className="grid gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label>{t("Steps")}</Label>
                <div className="flex items-center gap-2">
                  {sharedSteps.length > 0 && (
                    <Select
                      value=""
                      onValueChange={(id) => {
                        const found = sharedSteps.find((s) => s.id === id);
                        if (!found) return;
                        const mapped = found.steps.map((s) => ({
                          action: s.action,
                          data: s.data ?? "",
                          expected: s.expected ?? "",
                        }));
                        setSteps((cur) => {
                          const hasOnlyBlank =
                            cur.length === 1 && !cur[0]!.action.trim() && !cur[0]!.expected.trim();
                          return hasOnlyBlank ? mapped : [...cur, ...mapped];
                        });
                      }}
                    >
                      <SelectTrigger className="h-7 w-44 text-xs">
                        <SelectValue placeholder={t("Insert shared step")} />
                      </SelectTrigger>
                      <SelectContent>
                        {sharedSteps.map((s) => (
                          <SelectItem key={s.id} value={s.id}>
                            {s.title} ({s.steps.length})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                  <Button type="button" size="xs" variant="ghost" onClick={() => setSteps((s) => [...s, blankStep()])} disabled={steps.length >= 100}>
                    <Plus />{" "}{t("Add step")}
                  </Button>
                </div>
              </div>
              <div className="space-y-2">
                {steps.map((s, i) => (
                  <div key={i} className="grid grid-cols-[1rem_1.25rem_1fr_1fr_1.75rem] items-start gap-2">
                    <GripVertical className="mt-2 size-4 text-faint" />
                    <span className="mt-1.5 font-mono text-xs text-faint">{i + 1}</span>
                    <div className="grid gap-1">
                      <ListTextarea
                        value={s.action}
                        onValueChange={(action) => setSteps((xs) => xs.map((x, j) => (j === i ? { ...x, action } : x)))}
                        placeholder={t("Action")}
                        className="min-h-9 py-1.5"
                        aria-invalid={!!errors[`a${i}`]}
                        aria-label={t("Step {0} action", { 0: String(i + 1) })}
                        compact
                      />
                      <Input
                        value={s.data}
                        onChange={(e) => setSteps((xs) => xs.map((x, j) => (j === i ? { ...x, data: e.target.value } : x)))}
                        placeholder={t("Test data (optional)")}
                        className="h-7 font-mono text-xs"
                        aria-label={t("Step {0} data", { 0: String(i + 1) })}
                      />
                    </div>
                    <ListTextarea
                      value={s.expected}
                      onValueChange={(expected) => setSteps((xs) => xs.map((x, j) => (j === i ? { ...x, expected } : x)))}
                      placeholder={t("Expected result")}
                      className="min-h-9 py-1.5"
                      aria-label={t("Step {0} expected result", { 0: String(i + 1) })}
                      compact
                    />
                    <Button type="button" variant="ghost" size="icon-sm" disabled={steps.length === 1} onClick={() => setSteps((xs) => xs.filter((_, j) => j !== i))} aria-label={t("Remove step")}>
                      <Trash2 />
                    </Button>
                  </div>
                ))}
              </div>
              {(Object.keys(errors).some((k) => /^a\d/.test(k)) || errors.steps) && (
                <p className="text-xs text-fail">{errors.steps || t("Every step needs an action.")}</p>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} disabled={saving}>{t("Cancel")}</Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="animate-spin" />}{" "}{t("Create test case")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
