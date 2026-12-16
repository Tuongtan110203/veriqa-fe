"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ChevronDown, ChevronRight, ClipboardCheck, FolderClosed, FolderOpen, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/controls";
import { errorMessage, isApiError } from "@/lib/api/client";
import { type ApiRunGroup, runGroupsApi, runsApi } from "@/lib/api/executions.api";
import type { ApiEnvironment, ApiProjectEnvironment } from "@/lib/api/projects.api";
import { type ApiSuite, type ApiTestCase, suitesApi, testCasesApi } from "@/lib/api/test-management.api";
import type { WorkspaceMember } from "@/lib/api/workspaces.api";
import { ENV_LABEL, useWorkspaceProjects } from "@/lib/projects/use-workspace-projects";
import { projectMembersApi, projectQaApi } from "@/lib/api/projects.api";
import { buildSuiteTree, type SuiteNode } from "@/lib/test-cases/suite-tree";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";

type Scope = "all" | "suites" | "selected";
const ENVS = Object.keys(ENV_LABEL) as ApiEnvironment[];
const today = () => new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short" });

/**
 * Start a manual test run: pick the project, which cases (all / some suites / the cases passed in),
 * environment, build and who tests them. Opens the runner when created.
 */
export function RunSuiteDialog({
  open,
  onOpenChange,
  defaultProject,
  caseIds,
  defaultName,
  defaultGroupId,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  defaultProject?: string;
  /** Cases picked on the Test Cases screen ("Run selected"). */
  caseIds?: string[];
  /** Name the run starts with (e.g. the pull request it checks). */
  defaultName?: string;
  /** Pre-selected run group / subgroup when starting a run from a group folder. */
  defaultGroupId?: string | null;
}) {
  const router = useRouter();
  const { projects, loading, error } = useWorkspaceProjects(open);
  const [project, setProject] = React.useState(defaultProject ?? "");
  const [env, setEnv] = React.useState<ApiEnvironment>("staging");
  const [name, setName] = React.useState("");
  const [build, setBuild] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [scope, setScope] = React.useState<Scope>(caseIds?.length ? "selected" : "all");
  const [suites, setSuites] = React.useState<ApiSuite[] | null>(null);
  const [picked, setPicked] = React.useState<string[]>([]);
  const [pickedCases, setPickedCases] = React.useState<string[]>([]);
  const [expanded, setExpanded] = React.useState<Record<string, boolean>>({});
  const [casesBySuite, setCasesBySuite] = React.useState<Record<string, ApiTestCase[]>>({});
  const [loadingSuite, setLoadingSuite] = React.useState<Record<string, boolean>>({});
  const [members, setMembers] = React.useState<WorkspaceMember[]>([]);
  const [envPresets, setEnvPresets] = React.useState<ApiProjectEnvironment[]>([]);
  const [selectedPreset, setSelectedPreset] = React.useState<string>("custom");
  const [assignee, setAssignee] = React.useState("none");
  const [runGroups, setRunGroups] = React.useState<ApiRunGroup[]>([]);
  const [runGroupId, setRunGroupId] = React.useState<string>("none");
  const [submitting, setSubmitting] = React.useState(false);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});

  React.useEffect(() => {
    if (open) {
      setScope(caseIds?.length ? "selected" : "all");
      setFieldErrors({});
      setName(defaultName ?? "");
      setRunGroupId(defaultGroupId ?? "none");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reset when opened, not when the parent passes a new array
  }, [open, defaultGroupId]);

  // Once the real list arrives, fall back to the first project when the chosen one isn't in it.
  React.useEffect(() => {
    if (!projects?.length || projects.some((p) => p.id === project)) return;
    const first = projects.find((p) => p.id === defaultProject) ?? projects[0]!;
    setProject(first.id);
    setEnv(first.defaultEnvironment);
  }, [projects, project, defaultProject]);

  React.useEffect(() => {
    if (!open || !project) return;
    let alive = true;
    setSuites(null);
    setPicked([]);
    setPickedCases([]);
    setExpanded({});
    setCasesBySuite({});
    setLoadingSuite({});
    setSelectedPreset("custom");
    projectQaApi.listEnvironments(project).then((list) => alive && setEnvPresets(list)).catch(() => alive && setEnvPresets([]));
    runGroupsApi.list(project, "manual").then((list) => alive && setRunGroups(list)).catch(() => alive && setRunGroups([]));
    suitesApi
      .list(project)
      .then((s) => alive && setSuites(s))
      .catch(() => alive && setSuites([]));
    return () => {
      alive = false;
    };
  }, [open, project]);

  React.useEffect(() => {
    if (!open || !project || scope !== "suites") return;
    let alive = true;
    testCasesApi
      .list(project, { suiteId: "none", sort: "number", pageSize: 200 })
      .then((res) => {
        if (!alive) return;
        const active = res.data.filter((c) => !c.suite && c.status !== "deprecated");
        setCasesBySuite((prev) => ({ ...prev, none: active }));
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [open, project, scope]);

  React.useEffect(() => {
    if (!open || !project) return;
    projectMembersApi.assignable(project).then(setMembers).catch(() => setMembers([]));
  }, [open, project]);

  const pickProject = (id: string) => {
    setProject(id);
    const p = projects?.find((x) => x.id === id);
    if (p) setEnv(p.defaultEnvironment);
  };
  const noProjects = !loading && !projects?.length;
  const tree = React.useMemo(() => buildSuiteTree(suites ?? []), [suites]);

  const loadSuiteCases = React.useCallback(
    async (suiteId: string) => {
      if (!project || casesBySuite[suiteId] || loadingSuite[suiteId]) return;
      setLoadingSuite((prev) => ({ ...prev, [suiteId]: true }));
      try {
        const res = await testCasesApi.list(project, { suiteId, sort: "number", pageSize: 200 });
        const direct = res.data.filter((c) => (c.suite?.id ?? null) === suiteId && c.status !== "deprecated");
        setCasesBySuite((prev) => ({ ...prev, [suiteId]: direct }));
      } catch {
        setCasesBySuite((prev) => ({ ...prev, [suiteId]: [] }));
      } finally {
        setLoadingSuite((prev) => ({ ...prev, [suiteId]: false }));
      }
    },
    [project, casesBySuite, loadingSuite],
  );

  const toggleExpand = (suiteId: string) => {
    const next = !expanded[suiteId];
    setExpanded((prev) => ({ ...prev, [suiteId]: next }));
    if (next && suiteId !== "none") void loadSuiteCases(suiteId);
  };

  const togglePick = (id: string) => {
    const removing = picked.includes(id);
    setPicked((xs) => (removing ? xs.filter((x) => x !== id) : [...xs, id]));
    const loadedIds = new Set((casesBySuite[id] ?? []).map((c) => c.id));
    if (loadedIds.size) {
      setPickedCases((prev) => prev.filter((cid) => !loadedIds.has(cid)));
    }
  };

  const toggleCaseInSuite = (suiteId: string | null, caseId: string) => {
    if (suiteId && picked.includes(suiteId)) {
      const siblingIds = (casesBySuite[suiteId] ?? []).map((c) => c.id).filter((id) => id !== caseId);
      setPicked((xs) => xs.filter((x) => x !== suiteId));
      setPickedCases((prev) => Array.from(new Set([...prev, ...siblingIds])));
      return;
    }
    setPickedCases((xs) => (xs.includes(caseId) ? xs.filter((x) => x !== caseId) : [...xs, caseId]));
  };

  const renderSuiteNode = (node: SuiteNode, depth = 0): React.ReactNode => {
    const isOpen = !!expanded[node.id];
    const suiteChecked = picked.includes(node.id);
    const directCases = casesBySuite[node.id];
    const isLoading = !!loadingSuite[node.id];
    const someCaseChecked = !suiteChecked && !!directCases?.some((c) => pickedCases.includes(c.id));

    return (
      <div key={node.id}>
        <div className="flex items-center gap-1.5 rounded px-1.5 py-1 text-sm hover:bg-hover" style={{ paddingLeft: 6 + depth * 16 }}>
          <button
            type="button"
            onClick={() => toggleExpand(node.id)}
            className="flex size-5 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-elevated hover:text-foreground"
            aria-label={isOpen ? t("Collapse {0}", { 0: String(node.name) }) : t("Expand {0}", { 0: String(node.name) })}
          >
            {isOpen ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
          </button>
          <Checkbox
            checked={suiteChecked ? true : someCaseChecked ? "indeterminate" : false}
            onCheckedChange={() => togglePick(node.id)}
          />
          <button
            type="button"
            onClick={() => toggleExpand(node.id)}
            className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
          >
            {isOpen ? <FolderOpen className="size-3.5 shrink-0 text-muted-foreground" /> : <FolderClosed className="size-3.5 shrink-0 text-muted-foreground" />}
            <span className="truncate">{node.name}</span>
          </button>
          <span className="ml-auto shrink-0 text-2xs text-faint">{node.total}</span>
        </div>
        {isOpen && (
          <div>
            {node.children.map((child) => renderSuiteNode(child, depth + 1))}
            {isLoading ? (
              <p className="py-1 text-xs text-muted-foreground" style={{ paddingLeft: 28 + (depth + 1) * 16 }}>
                {t("Loading cases…")}
              </p>
            ) : directCases?.length ? (
              directCases.map((c) => {
                const checked = suiteChecked || pickedCases.includes(c.id);
                return (
                  <label
                    key={c.id}
                    className="flex cursor-pointer items-center gap-2 rounded py-1 pr-2 text-xs hover:bg-hover"
                    style={{ paddingLeft: 26 + (depth + 1) * 16 }}
                  >
                    <Checkbox checked={checked} onCheckedChange={() => toggleCaseInSuite(node.id, c.id)} />
                    <span className="shrink-0 font-mono text-2xs text-muted-foreground">{c.code}</span>
                    <span className="min-w-0 flex-1 truncate">{c.title}</span>
                  </label>
                );
              })
            ) : !node.children.length ? (
              <p className="py-1 text-xs text-faint" style={{ paddingLeft: 28 + (depth + 1) * 16 }}>
                {t("No active cases in this suite.")}
              </p>
            ) : null}
          </div>
        )}
      </div>
    );
  };

  const submit = async () => {
    if (scope === "suites" && !picked.length && !pickedCases.length) {
      toast.error(t("Pick at least one suite or test case"));
      return;
    }
    setSubmitting(true);
    setFieldErrors({});
    try {
      const run = await runsApi.create(project, {
        name: name.trim() || t("Test run {date}", { date: today() }),
        description: description.trim() || undefined,
        environment: env,
        build: build.trim() || null,
        all: scope === "all" || undefined,
        suiteIds: scope === "suites" && picked.length ? picked : undefined,
        caseIds: scope === "selected" ? caseIds : scope === "suites" && pickedCases.length ? pickedCases : undefined,
        assigneeId: assignee === "none" ? null : assignee,
        runGroupId: runGroupId === "none" ? null : runGroupId,
      });
      onOpenChange(false);
      setName("");
      setBuild("");
      setDescription("");
      toast.success(t("Run #{n} started", { n: run.number }), { description: t("{n} test(s) to execute", { n: run.total }) });
      router.push(`/executions/${run.id}?project=${project}`);
    } catch (e) {
      if (isApiError(e, "VALIDATION_FAILED")) setFieldErrors(e.fields);
      else if (isApiError(e, "RUN_HAS_NO_CASES"))
        toast.error(t("No test cases to run"), { description: t("The chosen scope has no active cases. Deprecated and deleted cases are left out.") });
      else toast.error(errorMessage(e));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>{t("Start a test run")}</DialogTitle>
          <DialogDescription>{t("Copy test cases into a run, then mark each step Passed, Failed, Blocked… as you test.")}</DialogDescription>
        </DialogHeader>
        <div className="grid max-h-[65vh] gap-4 overflow-y-auto p-5">
          <div className="grid gap-1.5">
            <Label>{t("Project")}</Label>
            <Select value={project} onValueChange={pickProject} disabled={loading || noProjects}>
              <SelectTrigger>
                <SelectValue placeholder={loading ? t("Loading projects…") : t("No projects yet")} />
              </SelectTrigger>
              <SelectContent>
                {projects?.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
              </SelectContent>
            </Select>
            {error ? (
              <p className="text-xs text-fail">{t("Couldn't load projects: {error}", { error })}</p>
            ) : noProjects ? (
              <p className="text-xs text-muted-foreground">{t("Create a project first to run its test cases.")}</p>
            ) : null}
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="run-name">{t("Name")}</Label>
            <Input id="run-name" value={name} onChange={(e) => setName(e.target.value)} placeholder={t("Test run {date}", { date: today() })} maxLength={200} />
            {fieldErrors.name && <p className="text-xs text-fail">{fieldErrors.name}</p>}
          </div>

          {envPresets.length > 0 && (
            <div className="grid gap-1.5">
              <Label>{t("Environment preset")}</Label>
              <Select
                value={selectedPreset}
                onValueChange={(id) => {
                  setSelectedPreset(id);
                  const preset = envPresets.find((p) => p.id === id);
                  if (preset) {
                    setEnv(preset.environment);
                    if (!name.trim()) setName(`${preset.name} · ${today()}`);
                  }
                }}
              >
                <SelectTrigger><SelectValue placeholder={t("Custom environment")} /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="custom">{t("Custom environment")}</SelectItem>
                  {envPresets.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name} ({p.browser} · {p.os})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label>{t("Environment")}</Label>
              <Select value={env} onValueChange={(v) => setEnv(v as ApiEnvironment)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {ENVS.map((e) => <SelectItem key={e} value={e}>{t(ENV_LABEL[e])}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="run-build">{t("Build / version")}</Label>
              <Input id="run-build" value={build} onChange={(e) => setBuild(e.target.value)} placeholder="2.3.0-rc.1" maxLength={100} />
            </div>
          </div>

          {runGroups.length > 0 && (
            <div className="grid gap-1.5">
              <Label>{t("Run group")}</Label>
              <Select value={runGroupId} onValueChange={setRunGroupId}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">{t("Ungrouped")}</SelectItem>
                  {(() => {
                    const byId = new Map(runGroups.map((g) => [g.id, g]));
                    const labelOf = (g: ApiRunGroup) => {
                      const parts: string[] = [g.name];
                      let cur = g.parentId ? byId.get(g.parentId) : undefined;
                      const seen = new Set<string>([g.id]);
                      while (cur && !seen.has(cur.id)) {
                        seen.add(cur.id);
                        parts.unshift(cur.name);
                        cur = cur.parentId ? byId.get(cur.parentId) : undefined;
                      }
                      return parts.join(" / ");
                    };
                    return runGroups.map((g) => (
                      <SelectItem key={g.id} value={g.id}>{labelOf(g)}</SelectItem>
                    ));
                  })()}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="grid gap-2">
            <Label>{t("Test cases")}</Label>
            <div className="flex flex-wrap gap-2">
              {([
                ["all", t("All active cases")],
                ["suites", t("Choose suites")],
                ...(caseIds?.length ? [["selected", t("{n} selected case(s)", { n: caseIds.length })]] : []),
              ] as [Scope, string][]).map(([v, label]) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setScope(v)}
                  className={cn(
                    "rounded-md border px-2.5 py-1.5 text-sm transition hover:bg-hover",
                    scope === v ? "border-primary bg-primary/10 text-foreground" : "border-border text-muted-foreground",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
            {scope === "suites" && (
              <div className="max-h-72 overflow-y-auto rounded-md border border-border p-1">
                {suites === null ? (
                  <p className="p-2 text-xs text-muted-foreground">{t("Loading suites…")}</p>
                ) : !tree.length && !casesBySuite.none?.length ? (
                  <p className="p-2 text-xs text-muted-foreground">{t("This project has no suites yet.")}</p>
                ) : (
                  <>
                    {tree.map((node) => renderSuiteNode(node, 0))}
                    {!!casesBySuite.none?.length && (
                      <div>
                        <div className="flex items-center gap-1.5 rounded px-1.5 py-1 text-sm hover:bg-hover">
                          <button
                            type="button"
                            onClick={() => toggleExpand("none")}
                            className="flex size-5 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-elevated hover:text-foreground"
                            aria-label={expanded.none ? t("Collapse No suite") : t("Expand No suite")}
                          >
                            {expanded.none ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleExpand("none")}
                            className="flex min-w-0 flex-1 items-center gap-1.5 text-left text-muted-foreground"
                          >
                            <FolderClosed className="size-3.5 shrink-0" />
                            <span className="truncate">{t("No suite")}</span>
                          </button>
                          <span className="ml-auto shrink-0 text-2xs text-faint">{casesBySuite.none.length}</span>
                        </div>
                        {expanded.none &&
                          casesBySuite.none.map((c) => (
                            <label
                              key={c.id}
                              className="flex cursor-pointer items-center gap-2 rounded py-1 pr-2 text-xs hover:bg-hover"
                              style={{ paddingLeft: 42 }}
                            >
                              <Checkbox checked={pickedCases.includes(c.id)} onCheckedChange={() => toggleCaseInSuite(null, c.id)} />
                              <span className="shrink-0 font-mono text-2xs text-muted-foreground">{c.code}</span>
                              <span className="min-w-0 flex-1 truncate">{c.title}</span>
                            </label>
                          ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
            <p className="text-2xs text-faint">{t("Sub-suites are included. Deprecated and deleted cases are left out.")}</p>
          </div>

          <div className="grid gap-1.5">
            <Label>{t("Assign to")}</Label>
            <Select value={assignee} onValueChange={setAssignee}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">{t("Nobody yet")}</SelectItem>
                {members.filter((m) => m.role !== "viewer").map((m) => (
                  <SelectItem key={m.userId} value={m.userId}>{m.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="run-desc">{t("Notes")}</Label>
            <Textarea id="run-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t("Scope, test data, known issues…")} rows={2} maxLength={5000} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>{t("Cancel")}</Button>
          <Button onClick={submit} disabled={submitting || !project || noProjects}>
            {submitting ? <Loader2 className="animate-spin" /> : <ClipboardCheck />}
            {submitting ? t("Starting…") : t("Start run")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
