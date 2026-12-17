"use client";
import * as React from "react";
import Link from "next/link";
import { FolderGit2, Loader2, Sparkles, X, Zap } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/controls";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input, Label, Textarea } from "@/components/ui/input";
import { SearchInput } from "@/components/shared/primitives";
import { errorMessage, isApiError } from "@/lib/api/client";
import { scriptsApi, type RepoSummary } from "@/lib/api/scripts.api";
import { testCasesApi, type ApiTestCase } from "@/lib/api/test-management.api";
import { t } from "@/lib/i18n";

const MAX_CASES = 10;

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
    setPicked(initialCaseIds ?? []);
    setPickedMeta({});
    setPath("");
    setError("");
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
          pageSize: 50,
        })
        .then((res) => !stale && setCases(res.data))
        .catch((e) => !stale && setError(errorMessage(e)));
    }, 200);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [open, projectId, search]);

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
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{t("Generate Playwright script")}</DialogTitle>
          <DialogDescription>{t("AI writes one spec file from the test cases you pick. Review it before it goes to your repository.")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit}>
          <div className="grid gap-4 p-5">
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
              <SearchInput value={search} onChange={setSearch} placeholder={t("Search test cases")} />
              <div className="max-h-52 divide-y divide-border overflow-y-auto rounded-md border border-border">
                {cases === null ? (
                  <p className="px-3 py-4 text-center text-xs text-muted-foreground">{t("Loading…")}</p>
                ) : !cases.length ? (
                  <p className="px-3 py-4 text-center text-xs text-muted-foreground">{t("No test cases found.")}</p>
                ) : (
                  cases.map((c) => {
                    const isAutomated = c.automated;
                    const isChecked = picked.includes(c.id);
                    return (
                      <label
                        key={c.id}
                        onClick={(e) => {
                          if (!isAutomated) return;
                          e.preventDefault();
                          toast.info(t("This test case is already automated."));
                        }}
                        className={`flex items-center gap-3 px-3 py-2 text-sm ${
                          isAutomated
                            ? "cursor-not-allowed bg-elevated/30 opacity-60"
                            : "cursor-pointer hover:bg-hover"
                        }`}
                      >
                        <Checkbox
                          checked={isChecked}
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
                        <span className="shrink-0 font-mono text-xs text-muted-foreground">{c.code}</span>
                        <span className="min-w-0 flex-1 truncate">{c.title}</span>
                        {isAutomated && (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded bg-run/10 px-1.5 py-0.5 text-[11px] font-medium text-run">
                            <Zap className="size-3" />
                            {t("Automated")}
                          </span>
                        )}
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
              <Label htmlFor="script-hints">{t("Notes for the AI (optional)")}</Label>
              <Textarea
                id="script-hints"
                rows={4}
                maxLength={8000}
                value={hints}
                onChange={(e) => setHints(e.target.value)}
                placeholder={t("Page URLs, test ids, button labels, or paste an existing spec to follow. The AI cannot see your app.")}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="script-path">{t("File path (optional)")}</Label>
              <Input id="script-path" value={path} maxLength={200} onChange={(e) => setPath(e.target.value)} placeholder="tests/auth/logout.spec.ts" className="font-mono text-xs" />
            </div>
            {error && <p className="text-xs text-fail" role="alert">{error}</p>}
          </div>
          <DialogFooter>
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
