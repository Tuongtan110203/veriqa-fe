"use client";
import * as React from "react";
import Link from "next/link";
import { FolderGit2, Loader2, Sparkles, X, Zap } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/controls";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SearchInput } from "@/components/shared/primitives";
import { errorMessage, isApiError } from "@/lib/api/client";
import { scriptsApi, type RepoSummary } from "@/lib/api/scripts.api";
import { suitesApi, testCasesApi, type ApiSuite, type ApiTestCase } from "@/lib/api/test-management.api";
import { buildSuiteTree, flattenTree } from "@/lib/test-cases/suite-tree";
import { t } from "@/lib/i18n";

const MAX_CASES = 10;
const HINT_PRESETS = [
  {
    label: "+ Page URL",
    text: "Page URL: /login",
  },
  {
    label: "+ Credentials env",
    text: "Use process.env.TEST_USER_EMAIL and process.env.TEST_USER_PASSWORD",
  },
  {
    label: "+ Locators / test-ids",
    text: "Key locators: #email, #password, button 'Sign in'",
  },
] as const;

export function GenerateScriptDialog({
  open,
  onOpenChange,
  projectId,
  initialCaseIds,
  onStarted,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  initialCaseIds?: string[];
  onStarted: (jobId: string) => void;
}) {
  const [search, setSearch] = React.useState("");
  const [suiteId, setSuiteId] = React.useState<string>("all");
  const [suites, setSuites] = React.useState<ApiSuite[]>([]);
  const [cases, setCases] = React.useState<ApiTestCase[] | null>(null);
  const [picked, setPicked] = React.useState<string[]>([]);
  const [pickedMeta, setPickedMeta] = React.useState<Record<string, { code: string; title: string }>>({});
  const [hints, setHints] = React.useState("");
  const [path, setPath] = React.useState("");
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [repo, setRepo] = React.useState<RepoSummary | null>(null);
  const [repoError, setRepoError] = React.useState("");
  const [useRepo, setUseRepo] = React.useState(true);

  React.useEffect(() => {
    if (!open) return;
    let stale = false;
    setRepo(null);
    setRepoError("");
    setUseRepo(true);
    scriptsApi
      .repository(projectId)
      .then((r) => !stale && setRepo(r))
      .catch((e) => !stale && setRepoError(errorMessage(e)));
    return () => {
      stale = true;
    };
  }, [open, projectId]);

  React.useEffect(() => {
    if (!open) return;
    setSearch("");
    setSuiteId("all");
    setPicked(initialCaseIds ?? []);
    setPickedMeta({});
    setPath("");
    setError("");
    suitesApi
      .list(projectId)
      .then(setSuites)
      .catch(() => setSuites([]));
  }, [open, projectId, initialCaseIds]);

  React.useEffect(() => {
    if (!cases?.length) return;
    setPickedMeta((prev) => {
      const next = { ...prev };
      let changed = false;
      for (const c of cases) {
        if (picked.includes(c.id) && !next[c.id]) {
          next[c.id] = { code: c.code, title: c.title };
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [cases, picked]);

  React.useEffect(() => {
    if (!open) return;
    let stale = false;
    const timer = setTimeout(() => {
      testCasesApi
        .list(projectId, {
          q: search.trim() || undefined,
          suiteId: suiteId === "all" ? undefined : suiteId,
          pageSize: 50,
        })
        .then((res) => !stale && setCases(res.data))
        .catch((e) => !stale && setError(errorMessage(e)));
    }, 200);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [open, projectId, search, suiteId]);

  const flatSuites = React.useMemo(() => flattenTree(buildSuiteTree(suites)), [suites]);
  const pathPlaceholder = React.useMemo(() => {
    const dir = (repo?.connected ? repo.testDir : "")?.replace(/\/+$/, "") || "tests";
    return `${dir}/auth/login.spec.ts`;
  }, [repo]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!picked.length) return setError(t("Select at least one test case."));
    setBusy(true);
    setError("");
    try {
      const { jobId } = await scriptsApi.generate(projectId, {
        caseIds: picked,
        path: path.trim() || undefined,
        hints: hints.trim() || undefined,
        useRepo: repo?.connected ? useRepo : false,
      });
      onOpenChange(false);
      onStarted(jobId);
    } catch (err) {
      setError(isApiError(err) && err.fields.path ? err.fields.path : errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[calc(100vh-2rem)] max-w-2xl flex-col overflow-hidden p-0">
        <DialogHeader className="shrink-0 border-b border-border px-5 pb-3 pt-5">
          <DialogTitle>{t("Generate Playwright script")}</DialogTitle>
          <DialogDescription>{t("AI writes one spec file from the test cases you pick. Review it before it goes to your repository.")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
            <div className="grid gap-1.5">
              <div className="flex items-center justify-between">
                <Label>
                  {t("Test cases")} <span className="font-normal text-faint">({picked.length}/{MAX_CASES})</span>
                </Label>
                {picked.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setPicked([]);
                      setPickedMeta({});
                    }}
                    className="text-2xs text-muted-foreground hover:text-foreground hover:underline"
                  >
                    {t("Clear all")}
                  </button>
                )}
              </div>
              {picked.length > 0 && (
                <div className="flex flex-wrap gap-1.5 rounded-md border border-border bg-elevated/30 p-2">
                  {picked.map((id) => {
                    const meta = pickedMeta[id];
                    return (
                      <span
                        key={id}
                        title={meta ? `${meta.code} · ${meta.title}` : id}
                        className="inline-flex max-w-full items-center gap-1.5 rounded-md border border-primary/30 bg-primary/10 px-2 py-0.5 text-xs text-foreground"
                      >
                        <span className="font-mono font-medium text-primary">{meta?.code ?? id.slice(0, 8)}</span>
                        {meta?.title && <span className="max-w-44 truncate text-muted-foreground">{meta.title}</span>}
                        <button
                          type="button"
                          aria-label={t("Remove")}
                          onClick={() => setPicked((s) => s.filter((x) => x !== id))}
                          className="rounded-sm text-muted-foreground hover:text-foreground"
                        >
                          <X className="size-3" />
                        </button>
                      </span>
                    );
                  })}
                </div>
              )}
              <div className="grid gap-2 sm:grid-cols-[1fr_12.5rem]">
                <SearchInput value={search} onChange={setSearch} placeholder={t("Search test cases")} />
                <Select value={suiteId} onValueChange={setSuiteId}>
                  <SelectTrigger className="h-9 text-xs" aria-label={t("Suite")}>
                    <SelectValue placeholder={t("All suites")} />
                  </SelectTrigger>
                  <SelectContent className="min-w-[16.25rem] max-w-[23.75rem]">
                    <SelectItem value="all" className="whitespace-nowrap">{t("All suites")}</SelectItem>
                    <SelectItem value="none" className="whitespace-nowrap">{t("No suite")}</SelectItem>
                    {flatSuites.map((s) => (
                      <SelectItem key={s.id} value={s.id} className="whitespace-nowrap">
                        {"— ".repeat(s.depth)}{s.name} ({s.caseCount})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="max-h-52 divide-y divide-border overflow-y-auto rounded-md border border-border">
                {cases === null ? (
                  <p className="px-3 py-4 text-center text-xs text-muted-foreground">{t("Loading…")}</p>
                ) : !cases.length ? (
                  <p className="px-3 py-4 text-center text-xs text-muted-foreground">{t("No test cases found.")}</p>
                ) : (
                  cases.map((c) => {
                    const isAutomated = c.automated;
                    const isChecked = picked.includes(c.id);
                    const sName = c.suite?.name;
                    return (
                      <label
                        key={c.id}
                        onClick={(e) => {
                          if (!isAutomated) return;
                          e.preventDefault();
                          toast.info(t("This test case is already automated."));
                        }}
                        className={`flex items-start gap-3 px-3 py-2.5 text-sm ${
                          isAutomated
                            ? "cursor-not-allowed bg-elevated/30 opacity-60"
                            : "cursor-pointer hover:bg-hover"
                        }`}
                      >
                        <Checkbox
                          checked={isChecked}
                          className="mt-0.5"
                          disabled={isAutomated || (!isChecked && picked.length >= MAX_CASES)}
                          onCheckedChange={(v) => {
                            if (isAutomated) return;
                            if (v) {
                              setPicked((s) => (s.includes(c.id) ? s : [...s, c.id]));
                              setPickedMeta((m) => ({ ...m, [c.id]: { code: c.code, title: c.title } }));
                              if (search.trim()) setSearch("");
                            } else {
                              setPicked((s) => s.filter((x) => x !== c.id));
                            }
                          }}
                        />
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate font-medium text-foreground">{c.title}</span>
                            {isAutomated && (
                              <span className="inline-flex shrink-0 items-center gap-1 rounded bg-run/10 px-1.5 py-0.5 text-2xs font-medium text-run">
                                <Zap className="size-3" />
                                {t("Automated")}
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                            <span className="font-mono">{c.code}</span>
                            {suiteId === "all" && sName && (
                              <>
                                <span>·</span>
                                <span className="truncate">{sName}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </label>
                    );
                  })
                )}
              </div>
            </div>
            <div className="rounded-md border border-border bg-elevated/40 px-3 py-2.5 text-xs">
              {repoError ? (
                <p className="text-fail">{repoError}</p>
              ) : !repo ? (
                <p className="flex items-center gap-2 text-muted-foreground"><Loader2 className="size-3.5 animate-spin" /> {t("Looking at your repository…")}</p>
              ) : repo.connected ? (
                <label className="flex cursor-pointer items-start gap-2.5">
                  <Checkbox checked={useRepo} onCheckedChange={(v) => setUseRepo(!!v)} className="mt-0.5" />
                  <span>
                    <span className="flex items-center gap-1.5 text-sm font-medium">
                      <FolderGit2 className="size-3.5" /> {t("Follow {repo}", { repo: repo.repo })}
                    </span>
                    <span className="mt-0.5 block text-muted-foreground">
                      {t("{branch} · tests in {dir} · {specs} specs · {support} page objects and helpers", {
                        branch: repo.branch,
                        dir: repo.testDir || "./",
                        specs: repo.specs,
                        support: repo.supportFiles,
                      })}
                    </span>
                    <span className="mt-0.5 block text-faint">{t("Related code is sent to the AI provider. Environment files and sign-in state are never read; hard-coded passwords are masked.")}</span>
                  </span>
                </label>
              ) : (
                <p className="text-muted-foreground">
                  {t("No repository connected, so the AI cannot follow your page objects and conventions.")}{" "}
                  <Link href="/executions" className="font-medium text-primary hover:underline">{t("Connect CI")}</Link>
                </p>
              )}
            </div>
            <div className="grid gap-1.5">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <Label htmlFor="script-hints">{t("Notes for the AI (optional)")}</Label>
                <div className="flex flex-wrap gap-1">
                  {HINT_PRESETS.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() =>
                        setHints((cur) => (cur.trim() ? `${cur.trimEnd()}\n${p.text}` : p.text))
                      }
                      className="rounded border border-border bg-elevated/60 px-1.5 py-0.5 text-2xs text-muted-foreground transition hover:bg-hover hover:text-foreground"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
              <Textarea
                id="script-hints"
                rows={3}
                maxLength={8000}
                value={hints}
                onChange={(e) => setHints(e.target.value)}
                placeholder={t("Page URLs, test ids, button labels, or paste an existing spec to follow. The AI cannot see your app.")}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="script-path">{t("File path (optional)")}</Label>
              <Input
                id="script-path"
                value={path}
                maxLength={200}
                onChange={(e) => setPath(e.target.value)}
                placeholder={pathPlaceholder}
                className="font-mono text-xs"
              />
              <p className="text-2xs leading-relaxed text-muted-foreground">
                {t("Leave blank to create a new spec file automatically, or enter an existing path (e.g. {example}) to update that file.", { example: pathPlaceholder })}
              </p>
            </div>
          </div>
          <DialogFooter className="shrink-0">
            {error && <p className="mr-auto min-w-0 text-xs text-fail" role="alert">{error}</p>}
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>{t("Cancel")}</Button>
            <Button type="submit" variant="ai" disabled={busy || (!repo && !repoError)}>
              {busy ? <Loader2 className="animate-spin" /> : <Sparkles />} {t("Generate")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
