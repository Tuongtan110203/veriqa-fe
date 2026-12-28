"use client";
import { confirmDisconnect } from "@/lib/confirm";
import * as React from "react";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Folder,
  FileText,
  Loader2,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox, Switch } from "@/components/ui/controls";
import { DialogFooter } from "@/components/ui/dialog";
import { Input, Label } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { errorMessage, isApiError } from "@/lib/api/client";
import type { ApiProject } from "@/lib/api/projects.api";
import {
  type ApiSuite,
  type TestomatImportResult,
  type TestomatProjectInfo,
  type TestomatSuiteNode,
  testomatApi,
} from "@/lib/api/test-management.api";
import { buildSuiteTree, flattenTree } from "@/lib/test-cases/suite-tree";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";

const ROOT_SUITE = "__root";

function filterTree(nodes: TestomatSuiteNode[], q: string): TestomatSuiteNode[] {
  const query = q.trim().toLowerCase();
  if (!query) return nodes;
  const out: TestomatSuiteNode[] = [];
  for (const node of nodes) {
    const children = filterTree(node.children, query);
    if (node.title.toLowerCase().includes(query) || children.length > 0) {
      out.push({ ...node, children });
    }
  }
  return out;
}

/** Every test of the suite (and of the suites below it) is in Veriqa already. */
const isImported = (n: TestomatSuiteNode) => n.testCount > 0 && n.importedCount >= n.testCount;

/** Everything there is still something to import from. */
function collectIds(nodes: TestomatSuiteNode[]): string[] {
  const ids: string[] = [];
  for (const n of nodes) {
    if (isImported(n)) continue;
    ids.push(n.id);
    if (n.children.length > 0) ids.push(...collectIds(n.children));
  }
  return ids;
}

function estimateSelectedTests(
  nodes: TestomatSuiteNode[],
  selected: Set<string>,
  includeChildren: boolean,
  parentSelected = false,
): number {
  let total = 0;
  for (const n of nodes) {
    const isSel = selected.has(n.id) || (includeChildren && parentSelected);
    if (n.children.length > 0) {
      total += estimateSelectedTests(n.children, selected, includeChildren, isSel);
      if (n.fileType === "file" && isSel) total += Math.max(0, n.testCount - n.importedCount);
    } else if (isSel) {
      total += n.testCount - n.importedCount;
    }
  }
  return total;
}

export function TestomatImportPanel({
  project,
  suites,
  onBackToSource,
  onClose,
  onImported,
  onBusyChange,
}: {
  project: ApiProject;
  suites: ApiSuite[];
  onBackToSource: () => void;
  onClose: () => void;
  onImported: () => void;
  onBusyChange: (busy: boolean) => void;
}) {
  const [apiToken, setApiToken] = React.useState("");
  const [testomatProjectId, setTestomatProjectId] = React.useState("");
  const [branch, setBranch] = React.useState("");
  const [baseUrl, setBaseUrl] = React.useState("");
  const [showAdvanced, setShowAdvanced] = React.useState(false);

  const [initializing, setInitializing] = React.useState(true);
  const [savedConnected, setSavedConnected] = React.useState(false);
  const [fetching, setFetching] = React.useState(false);
  const [importing, setImporting] = React.useState(false);
  const [fieldErrs, setFieldErrs] = React.useState<Record<string, string>>({});
  const [remoteProject, setRemoteProject] = React.useState<TestomatProjectInfo | null>(null);
  const [remoteSuites, setRemoteSuites] = React.useState<TestomatSuiteNode[] | null>(null);

  const [search, setSearch] = React.useState("");
  const [expanded, setExpanded] = React.useState<Set<string>>(new Set());
  const [selected, setSelected] = React.useState<Set<string>>(new Set());
  const [includeChildSuites, setIncludeChildSuites] = React.useState(true);
  const [preserveHierarchy, setPreserveHierarchy] = React.useState(true);
  const [targetSuiteId, setTargetSuiteId] = React.useState<string>(ROOT_SUITE);
  const [defaultStatus, setDefaultStatus] = React.useState<"draft" | "active">("draft");
  const [done, setDone] = React.useState<TestomatImportResult | null>(null);

  const suiteOptions = React.useMemo(() => flattenTree(buildSuiteTree(suites)), [suites]);
  const visibleSuites = React.useMemo(
    () => (remoteSuites ? filterTree(remoteSuites, search) : []),
    [remoteSuites, search],
  );
  const allSuiteIds = React.useMemo(
    () => (remoteSuites ? collectIds(remoteSuites) : []),
    [remoteSuites],
  );
  const importedTests = (remoteSuites ?? []).reduce((sum, n) => sum + n.importedCount, 0);
  const allImported = remoteSuites !== null && remoteSuites.length > 0 && remoteSuites.every(isImported);
  const estimatedTests = React.useMemo(
    () =>
      remoteSuites
        ? estimateSelectedTests(remoteSuites, selected, includeChildSuites)
        : 0,
    [remoteSuites, selected, includeChildSuites],
  );

  React.useEffect(() => {
    onBusyChange(initializing || fetching || importing);
  }, [initializing, fetching, importing, onBusyChange]);

  React.useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const conn = await testomatApi.getConnection(project.id);
        if (!alive) return;
        if (conn.connected) {
          setSavedConnected(true);
          if (conn.testomatProjectId) setTestomatProjectId(conn.testomatProjectId);
          if (conn.branch) setBranch(conn.branch);
          if (conn.baseUrl) setBaseUrl(conn.baseUrl);
          const res = await testomatApi.listSuites(project.id, {});
          if (!alive) return;
          setRemoteProject(res.project);
          setRemoteSuites(res.suites);
          setExpanded(new Set(res.suites.map((s) => s.id)));
        }
      } catch (err) {
        if (!alive) return;
        if (isApiError(err, "TESTOMAT_AUTH_FAILED")) {
          setSavedConnected(false);
        }
      } finally {
        if (alive) setInitializing(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [project.id]);

  const handleError = (e: unknown, fallbackTitle: string) => {
    if (isApiError(e, "VALIDATION_FAILED")) {
      setFieldErrs(e.fields);
      toast.error(fallbackTitle, { description: e.message });
      return;
    }
    if (isApiError(e, "TESTOMAT_AUTH_FAILED")) {
      toast.error(t("Testomat.io authentication failed"), {
        description: t("Check your API token and Testomat.io project ID."),
      });
      return;
    }
    if (isApiError(e, "TESTOMAT_INVALID_BASE_URL")) {
      toast.error(t("Invalid Testomat.io server URL"), {
        description: e.message,
      });
      return;
    }
    if (isApiError(e, "TESTOMAT_SUITE_NOT_FOUND")) {
      toast.error(t("Selected suites were not found in Testomat.io"), {
        description: e.message,
      });
      return;
    }
    toast.error(fallbackTitle, { description: errorMessage(e) });
  };

  const fetchSuites = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrs({});
    setFetching(true);
    try {
      const res = await testomatApi.listSuites(project.id, {
        apiToken: apiToken.trim(),
        testomatProjectId: testomatProjectId.trim(),
        ...(branch.trim() ? { branch: branch.trim() } : {}),
        ...(baseUrl.trim() ? { baseUrl: baseUrl.trim() } : {}),
      });
      setRemoteProject(res.project);
      setRemoteSuites(res.suites);
      setSavedConnected(true);
      setExpanded(new Set(res.suites.map((s) => s.id)));
      setSelected(new Set());
    } catch (err) {
      handleError(err, t("Could not load suites from Testomat.io"));
    } finally {
      setFetching(false);
    }
  };

  const disconnect = async () => {
    if (!(await confirmDisconnect("Testomat.io"))) return;
    setFetching(true);
    try {
      await testomatApi.disconnect(project.id);
      setSavedConnected(false);
      setRemoteSuites(null);
      setRemoteProject(null);
      setSelected(new Set());
      setApiToken("");
    } catch (err) {
      handleError(err, t("Could not disconnect Testomat.io"));
    } finally {
      setFetching(false);
    }
  };

  const toggleExpand = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const runImport = async () => {
    if (selected.size === 0) return;
    setImporting(true);
    try {
      const credentials =
        savedConnected && !apiToken.trim()
          ? {}
          : {
              apiToken: apiToken.trim(),
              testomatProjectId: testomatProjectId.trim(),
              ...(branch.trim() ? { branch: branch.trim() } : {}),
              ...(baseUrl.trim() ? { baseUrl: baseUrl.trim() } : {}),
            };
      const res = await testomatApi.importSuites(project.id, {
        ...credentials,
        suiteIds: Array.from(selected),
        includeChildSuites,
        preserveHierarchy,
        targetSuiteId: targetSuiteId === ROOT_SUITE ? null : targetSuiteId,
        defaultStatus,
      });
      setDone(res);
      onImported();
    } catch (err) {
      handleError(err, t("Import from Testomat.io failed"));
    } finally {
      setImporting(false);
    }
  };

  const renderNode = (node: TestomatSuiteNode, depth = 0, ancestorSelected = false) => {
    const hasChildren = node.children.length > 0;
    const isExpanded = expanded.has(node.id) || search.trim().length > 0;
    const isDirect = selected.has(node.id);
    const isInherited = !isDirect && includeChildSuites && ancestorSelected;
    const imported = isImported(node);
    const checked = imported || isDirect || isInherited;

    return (
      <React.Fragment key={node.id}>
        <div
          className={cn(
            "flex items-center gap-2 border-b border-border/60 px-3 py-1.5 text-sm last:border-0 hover:bg-hover/40",
            (isDirect || isInherited) && "bg-elevated/50",
          )}
          style={{ paddingLeft: 12 + depth * 18 }}
        >
          {hasChildren ? (
            <button
              type="button"
              onClick={() => toggleExpand(node.id)}
              className="flex size-5 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-hover hover:text-foreground"
              aria-label={isExpanded ? t("Collapse") : t("Expand")}
            >
              {isExpanded ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
            </button>
          ) : (
            <span className="size-5 shrink-0" />
          )}

          <Checkbox
            checked={checked || (node.importedCount > 0 ? "indeterminate" : false)}
            disabled={imported || isInherited || importing}
            className="disabled:opacity-50"
            onCheckedChange={() => toggleSelect(node.id)}
            aria-label={node.title}
          />

          {node.fileType === "folder" ? (
            <Folder className="size-3.5 shrink-0 text-muted-foreground" />
          ) : (
            <FileText className="size-3.5 shrink-0 text-muted-foreground" />
          )}

          <span className={cn("min-w-0 flex-1 truncate text-xs font-medium", imported && "text-muted-foreground")}>
            {node.title}
          </span>

          {node.importedCount > 0 && (
            <span className={cn("flex shrink-0 items-center gap-1 text-2xs", imported ? "text-pass" : "text-muted-foreground")}>
              {imported && <CheckCircle2 className="size-3" />}
              {imported ? t("Imported") : t("{0} imported", { 0: String(node.importedCount) })}
            </span>
          )}
          <span className="shrink-0 rounded bg-elevated px-1.5 py-0.5 font-mono text-2xs text-muted-foreground">
            {node.testCount}
          </span>
        </div>

        {hasChildren &&
          isExpanded &&
          node.children.map((child) =>
            renderNode(child, depth + 1, isDirect || isInherited),
          )}
      </React.Fragment>
    );
  };

  return (
    <>
      <div className="min-h-[23.75rem]">
        {initializing ? (
          <div className="flex min-h-[21.25rem] flex-col items-center justify-center gap-2 p-5 text-xs text-muted-foreground">
            <Loader2 className="size-5 animate-spin" />
            <span>{t("Loading saved Testomat.io connection…")}</span>
          </div>
        ) : done ? (
          <div className="flex flex-col items-center p-5 py-12 text-center">
            <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-pass/10 text-pass">
              <CheckCircle2 className="size-6" />
            </div>
            <div className="text-base font-semibold">
              {done.casesCreated} {t("test cases imported into")} {project.name}
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              {done.suitesCreated > 0 &&
                t("{0} suite{1} created · ", {
                  0: String(done.suitesCreated),
                  1: done.suitesCreated === 1 ? "" : "s",
                })}
              {done.casesSkipped > 0 && t("{0} already imported, skipped · ", { 0: String(done.casesSkipped) })}
              {t("Source:")} {remoteProject?.title ?? testomatProjectId}
            </p>
          </div>
        ) : !remoteSuites ? (
          <form id="testomat-connect-form" onSubmit={fetchSuites} className="space-y-4 p-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="testomat-project-id">{t("Testomat.io Project ID")}</Label>
                <Input
                  id="testomat-project-id"
                  placeholder="savoy-3e4f3"
                  value={testomatProjectId}
                  onChange={(e) => setTestomatProjectId(e.target.value)}
                  aria-invalid={Boolean(fieldErrs.testomatProjectId)}
                  required
                />
                {fieldErrs.testomatProjectId ? (
                  <p className="text-xs text-fail">{fieldErrs.testomatProjectId}</p>
                ) : (
                  <p className="text-2xs text-faint">
                    {t("Found in your Testomat.io project URL, e.g. app.testomat.io/projects/savoy-3e4f3")}
                  </p>
                )}
              </div>

              <div className="grid gap-1.5">
                <Label htmlFor="testomat-api-token">{t("API token")}</Label>
                <Input
                  id="testomat-api-token"
                  type="password"
                  placeholder="tstmt_..."
                  value={apiToken}
                  onChange={(e) => setApiToken(e.target.value)}
                  aria-invalid={Boolean(fieldErrs.apiToken)}
                  required
                />
                {fieldErrs.apiToken ? (
                  <p className="text-xs text-fail">{fieldErrs.apiToken}</p>
                ) : (
                  <p className="text-2xs text-faint">
                    {t("Saved encrypted for this project so you only need to enter it once.")}
                  </p>
                )}
              </div>
            </div>

            <div>
              <button
                type="button"
                onClick={() => setShowAdvanced((v) => !v)}
                className="text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                {showAdvanced ? t("Hide advanced options") : t("Advanced options (branch, custom URL)")}
              </button>
              {showAdvanced && (
                <div className="mt-3 grid gap-4 rounded-md border border-border bg-elevated/30 p-3 sm:grid-cols-2">
                  <div className="grid gap-1.5">
                    <Label htmlFor="testomat-branch">{t("Branch (optional)")}</Label>
                    <Input
                      id="testomat-branch"
                      placeholder="main"
                      value={branch}
                      onChange={(e) => setBranch(e.target.value)}
                    />
                  </div>
                  <div className="grid gap-1.5">
                    <Label htmlFor="testomat-base-url">{t("Server URL (optional)")}</Label>
                    <Input
                      id="testomat-base-url"
                      placeholder="https://app.testomat.io"
                      value={baseUrl}
                      onChange={(e) => setBaseUrl(e.target.value)}
                    />
                  </div>
                </div>
              )}
            </div>
          </form>
        ) : (
          <div className="grid gap-5 p-5 lg:grid-cols-[1fr_16.875rem]">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs text-muted-foreground">
                  <span className="font-semibold text-foreground">{remoteProject?.title}</span>
                  {remoteProject?.framework && ` · ${remoteProject.framework}`}
                  {" · "}
                  <button
                    type="button"
                    className="underline hover:text-foreground"
                    onClick={() => void disconnect()}
                    disabled={importing || fetching}
                  >
                    {t("Disconnect / change key")}
                  </button>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    className="text-muted-foreground hover:text-foreground"
                    onClick={() => setSelected(new Set(allSuiteIds))}
                    disabled={importing}
                  >
                    {t("Select all")}
                  </button>
                  <span className="text-border-strong">·</span>
                  <button
                    type="button"
                    className="text-muted-foreground hover:text-foreground"
                    onClick={() => setSelected(new Set())}
                    disabled={importing}
                  >
                    {t("Clear")}
                  </button>
                </div>
              </div>

              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 size-3.5 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t("Filter suites by name…")}
                  className="h-8 pl-8 text-xs"
                />
              </div>

              <div className="max-h-[16.25rem] overflow-y-auto rounded-md border border-border">
                {visibleSuites.length === 0 ? (
                  <div className="p-6 text-center text-xs text-muted-foreground">
                    {t("No suites match your filter.")}
                  </div>
                ) : (
                  visibleSuites.map((node) => renderNode(node))
                )}
              </div>

              <p className="text-2xs text-muted-foreground">
                {allImported
                  ? t("Every test case is already imported.")
                  : t("{0} new test case(s) to import · {1} already imported", {
                      0: String(estimatedTests),
                      1: String(importedTests),
                    })}
              </p>
            </div>

            <div className="space-y-3 rounded-md border border-border bg-elevated/30 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="tm-include-children" className="text-xs">
                  {t("Include child suites")}
                </Label>
                <Switch
                  id="tm-include-children"
                  checked={includeChildSuites}
                  onCheckedChange={setIncludeChildSuites}
                  disabled={importing}
                />
              </div>

              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="tm-preserve-hierarchy" className="text-xs">
                  {t("Preserve folder hierarchy")}
                </Label>
                <Switch
                  id="tm-preserve-hierarchy"
                  checked={preserveHierarchy}
                  onCheckedChange={setPreserveHierarchy}
                  disabled={importing}
                />
              </div>

              <div className="grid gap-1.5">
                <Label className="text-xs">{t("Target suite in Veriqa")}</Label>
                <Select
                  value={targetSuiteId}
                  onValueChange={setTargetSuiteId}
                  disabled={importing}
                >
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="max-h-60 max-w-[16.25rem]">
                    <SelectItem value={ROOT_SUITE}>{t("Project root")}</SelectItem>
                    {suiteOptions.map((s) => (
                      <SelectItem key={s.id} value={s.id} title={s.name}>
                        <span
                          className="block max-w-[13.125rem] truncate"
                          style={{ paddingLeft: Math.min(s.depth, 4) * 12 }}
                        >
                          {s.name}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-1.5">
                <Label className="text-xs">{t("Initial case status")}</Label>
                <Select
                  value={defaultStatus}
                  onValueChange={(v) => setDefaultStatus(v as "draft" | "active")}
                  disabled={importing}
                >
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">{t("Draft")}</SelectItem>
                    <SelectItem value="active">{t("Active")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        )}
      </div>

      <DialogFooter>
        {!done && !fetching && !importing && (
          <Button variant="ghost" className="mr-auto" onClick={onBackToSource}>
            <ArrowLeft /> {t("Back")}
          </Button>
        )}
        {done ? (
          <Button onClick={onClose}>{t("Done")}</Button>
        ) : !remoteSuites ? (
          <>
            <Button variant="ghost" onClick={onClose} disabled={fetching}>
              {t("Cancel")}
            </Button>
            <Button
              type="submit"
              form="testomat-connect-form"
              disabled={fetching || !apiToken.trim() || !testomatProjectId.trim()}
            >
              {fetching && <Loader2 className="animate-spin" />}
              {t("Connect & Fetch suites")}
            </Button>
          </>
        ) : (
          <>
            <Button variant="ghost" onClick={onClose} disabled={importing}>
              {t("Cancel")}
            </Button>
            <Button
              onClick={() => void runImport()}
              disabled={importing || selected.size === 0}
            >
              {importing && <Loader2 className="animate-spin" />}
              {estimatedTests > 0 ? t("Import {0} test case(s)", { 0: String(estimatedTests) }) : t("Import")}
            </Button>
          </>
        )}
      </DialogFooter>
    </>
  );
}
