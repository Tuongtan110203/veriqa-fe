"use client";
import * as React from "react";
import { Loader2, Pencil, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Switch } from "@/components/ui/controls";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, Meta } from "@/components/shared/primitives";
import { errorMessage, isApiError } from "@/lib/api/client";
import type { WorkspaceMember } from "@/lib/api/workspaces.api";
import { type ApiSuite, type ApiTestCaseDetail, type ApiTestType, type TestCaseInput, testCasesApi } from "@/lib/api/test-management.api";
import { timeAgo } from "@/lib/format";
import { TYPE_LABEL, TYPES } from "@/lib/test-cases/labels";
import { buildSuiteTree, flattenTree } from "@/lib/test-cases/suite-tree";
import { TagSelectDropdown } from "./tag-select-dropdown";
import { t } from "@/lib/i18n";

const NONE = "__none";

/** Suite, type, module, owner, automation and tags of one case — read view, plus an edit form for members. */
export function CaseProperties({
  projectId,
  tc,
  suites,
  members,
  canEdit,
  onSaved,
}: {
  projectId: string;
  tc: ApiTestCaseDetail;
  suites: ApiSuite[];
  members: WorkspaceMember[];
  canEdit: boolean;
  onSaved: (c: ApiTestCaseDetail) => void;
}) {
  const [editing, setEditing] = React.useState(false);
  const [suiteId, setSuiteId] = React.useState(NONE);
  const [type, setType] = React.useState<ApiTestType>("functional");
  const [module, setModule] = React.useState("");
  const [ownerId, setOwnerId] = React.useState(NONE);
  const [automated, setAutomated] = React.useState(false);
  const [tags, setTags] = React.useState<string[]>([]);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [saving, setSaving] = React.useState(false);
  const options = flattenTree(buildSuiteTree(suites));

  const start = () => {
    setSuiteId(tc.suite?.id ?? NONE);
    setType(tc.type);
    setModule(tc.module ?? "");
    setOwnerId(tc.owner?.id ?? NONE);
    setAutomated(tc.automated);
    setTags(tc.tags);
    setErrors({});
    setEditing(true);
  };
  React.useEffect(() => setEditing(false), [tc.id]);

  const save = async () => {
    const tagList = [...new Set(tags.map((t) => t.replace(/^[#@]/, "").trim()).filter(Boolean))];
    const err: Record<string, string> = {};
    if (tagList.length > 20) err.tags = "Use at most 20 tags.";
    if (tagList.some((t) => t.length > 40)) err.tags = "Each tag must be 40 characters or fewer.";
    if (module.trim().length > 80) err.module = "Keep the module under 80 characters.";
    setErrors(err);
    if (Object.keys(err).length) return;

    // Send only what changed, so history records exactly that.
    const patch: Partial<TestCaseInput> = {};
    const nextSuite = suiteId === NONE ? null : suiteId;
    const nextOwner = ownerId === NONE ? null : ownerId;
    if (nextSuite !== (tc.suite?.id ?? null)) patch.suiteId = nextSuite;
    if (type !== tc.type) patch.type = type;
    if ((module.trim() || null) !== (tc.module || null)) patch.module = module.trim() || null;
    if (nextOwner !== (tc.owner?.id ?? null)) patch.ownerId = nextOwner;
    if (automated !== tc.automated) patch.automated = automated;
    const sorted = (xs: string[]) => [...xs].map((x) => x.toLowerCase()).sort().join("|");
    if (sorted(tagList) !== sorted(tc.tags)) patch.tags = tagList;
    if (!Object.keys(patch).length) {
      setEditing(false);
      return;
    }

    setSaving(true);
    try {
      const saved = await testCasesApi.update(projectId, tc.id, patch);
      onSaved(saved);
      setEditing(false);
      toast.success(t("{0} updated", { 0: String(saved.code) }));
    } catch (e) {
      if (isApiError(e, "OWNER_NOT_MEMBER")) setErrors({ owner: "That person is no longer in the workspace." });
      else if (isApiError(e, "SUITE_NOT_FOUND")) setErrors({ suite: "That suite was deleted. Pick another one." });
      else if (isApiError(e, "VALIDATION_FAILED")) {
        const f = e.fields;
        setErrors({ module: f.module ?? "", tags: Object.entries(f).find(([k]) => k.startsWith("tags"))?.[1] ?? "" });
      } else toast.error(t("Couldn't save"), { description: errorMessage(e) });
    } finally {
      setSaving(false);
    }
  };

  if (!editing)
    return (
      <div>
        <div className="mb-1 flex items-center justify-between">
          <h4 className="text-2xs font-medium text-faint">{t("Properties")}</h4>
          {canEdit && (
            <Button size="xs" variant="ghost" onClick={start}>
              <Pencil />{" "}{t("Edit")}
            </Button>
          )}
        </div>
        <div className="grid gap-x-8 sm:grid-cols-2">
          <div className="divide-y divide-border">
            <Meta label={t("Suite")}>{tc.suite?.name ?? t("No suite")}</Meta>
            <Meta label={t("Module")}>{tc.module || "—"}</Meta>
            <Meta label={t("Owner")}>
              <span className="inline-flex items-center gap-1.5">
                <Avatar name={tc.owner?.name ?? t("Unassigned")} size={18} /> {tc.owner?.name ?? t("Unassigned")}
              </span>
            </Meta>
          </div>
          <div className="divide-y divide-border">
            <Meta label={t("Type")}>{TYPE_LABEL[tc.type]}</Meta>
            <Meta label={t("Automation")}>{tc.automated ? t("Automated") : t("Manual")}</Meta>
            <Meta label={t("Updated")}><span suppressHydrationWarning>{timeAgo(tc.updatedAt)}</span></Meta>
          </div>
        </div>
        <div className="mt-2 flex flex-wrap gap-1">
          {tc.tags.length ? (
            tc.tags.map((t) => <span key={t} className="rounded-md bg-elevated px-1.5 py-px text-2xs text-muted-foreground">#{t}</span>)
          ) : (
            <span className="text-xs text-faint">{t("No tags")}</span>
          )}
        </div>
      </div>
    );

  return (
    <form
      onSubmit={(e) => { e.preventDefault(); void save(); }}
      className="space-y-3 rounded-md border border-border p-3"
      noValidate
    >
      <div className="flex items-center justify-between">
        <h4 className="text-2xs font-medium text-faint">{t("Edit properties")}</h4>
        <Button type="button" size="icon-xs" variant="ghost" onClick={() => setEditing(false)} aria-label={t("Cancel editing")} disabled={saving}><X /></Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label>{t("Suite")}</Label>
          <Select value={suiteId} onValueChange={setSuiteId}>
            <SelectTrigger aria-invalid={!!errors.suite} aria-label={t("Suite")}><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>{t("No suite")}</SelectItem>
              {options.map((s) => <SelectItem key={s.id} value={s.id}><span style={{ paddingLeft: s.depth * 12 }}>{s.name}</span></SelectItem>)}
            </SelectContent>
          </Select>
          {errors.suite && <p className="text-xs text-fail">{errors.suite}</p>}
        </div>
        <div className="grid gap-1.5">
          <Label>{t("Type")}</Label>
          <Select value={type} onValueChange={(v) => setType(v as ApiTestType)}>
            <SelectTrigger aria-label={t("Type")}><SelectValue /></SelectTrigger>
            <SelectContent>{TYPES.map((t) => <SelectItem key={t} value={t}>{TYPE_LABEL[t]}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="prop-module">{t("Module")}</Label>
          <Input id="prop-module" value={module} onChange={(e) => setModule(e.target.value)} maxLength={80} aria-invalid={!!errors.module} />
          {errors.module && <p className="text-xs text-fail">{errors.module}</p>}
        </div>
        <div className="grid gap-1.5">
          <Label>{t("Owner")}</Label>
          <Select value={ownerId} onValueChange={setOwnerId}>
            <SelectTrigger aria-invalid={!!errors.owner} aria-label={t("Owner")}><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>{t("Unassigned")}</SelectItem>
              {members.map((m) => <SelectItem key={m.userId} value={m.userId}>{m.name}</SelectItem>)}
            </SelectContent>
          </Select>
          {errors.owner && <p className="text-xs text-fail">{errors.owner}</p>}
        </div>
        <div className="grid gap-1.5 sm:col-span-2">
          <Label>{t("Tags")}</Label>
          <TagSelectDropdown projectId={projectId} value={tags} onChange={setTags} invalid={!!errors.tags} />
          {errors.tags && <p className="text-xs text-fail">{errors.tags}</p>}
        </div>
        <label className="flex items-center justify-between gap-3 rounded-md border border-border px-3 py-2 sm:col-span-2">
          <span className="text-sm">{t("Automated with Playwright")}</span>
          <Switch checked={automated} onCheckedChange={setAutomated} aria-label={t("Automated")} />
        </label>
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={() => setEditing(false)} disabled={saving}>{t("Cancel")}</Button>
        <Button type="submit" size="sm" disabled={saving}>{saving && <Loader2 className="animate-spin" />}{" "}{t("Save")}</Button>
      </div>
    </form>
  );
}
