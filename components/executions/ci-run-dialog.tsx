"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/input";
import { BranchPicker } from "@/components/shared/branch-picker";
import { ChoicePills } from "@/components/shared/choice-pills";
import { GitHubIcon } from "@/components/shared/github-icon";
import { SuiteChecklist } from "@/components/shared/suite-checklist";
import { TagPicker } from "@/components/shared/tag-picker";
import { errorMessage } from "@/lib/api/client";
import { type ApiCiConnection, ciConnectionApi } from "@/lib/api/executions.api";
import { suitesApi, testCasesApi } from "@/lib/api/test-management.api";
import { automatedTree, looseTests, NO_SUITE_ID, noSuiteNode, type PickedTests, pickedSuites, type SuiteNode } from "@/lib/test-cases/suite-tree";
import { t } from "@/lib/i18n";

/** The most test cases the API takes one by one. */
const MAX_TESTS = 200;

type Scope = "tag" | "test" | "suites" | "codeTag" | "workflow";

/** Start the project's GitHub workflow: for chosen suites, folders and tests, for a tag, or as it is. */
export function CiRunDialog({
  open,
  onOpenChange,
  ...props
}: { open: boolean; onOpenChange: (open: boolean) => void } & FormProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{t("Run on GitHub CI")}</DialogTitle>
          <DialogDescription>{t("Starts the Playwright workflow of the connected repository. Results arrive in Test Executions.")}</DialogDescription>
        </DialogHeader>
        {open && <CiRunForm {...props} onClose={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}

type FormProps = {
  projectId: string;
  /** Suites ticked to begin with. */
  suiteIds?: string[];
  /** Offer every automated test with this tag, chosen to begin with. */
  tag?: { name: string; automatedCount: number };
  /** Offer this one test, chosen to begin with. */
  test?: { id: string; code: string; title: string };
  onStarted?: () => void;
};

function CiRunForm({ projectId, suiteIds, tag, test, onStarted, onClose }: FormProps & { onClose: () => void }) {
  const router = useRouter();
  // undefined: loading; null: no repository connected
  const [connection, setConnection] = React.useState<ApiCiConnection | null>();
  const [tree, setTree] = React.useState<SuiteNode[]>([]);
  const [error, setError] = React.useState("");
  const [picked, setPicked] = React.useState(() => new Set(suiteIds));
  const [tests, setTests] = React.useState<PickedTests>(() => new Map());
  const [scope, setScope] = React.useState<Scope>(tag ? "tag" : test ? "test" : "suites");
  const [codeTag, setCodeTag] = React.useState("");
  const [branch, setBranch] = React.useState("");
  const [starting, setStarting] = React.useState(false);

  React.useEffect(() => {
    let alive = true;
    Promise.all([
      ciConnectionApi.get(projectId),
      suitesApi.list(projectId),
      testCasesApi.list(projectId, { suiteId: NO_SUITE_ID, automated: true, status: ["draft", "in_review", "active"], pageSize: 1 }),
    ])
      .then(([conn, suites, unsuited]) => {
        if (!alive) return;
        const automated = automatedTree(suites);
        if (unsuited.meta.total) automated.push(noSuiteNode(t("No suite"), unsuited.meta.total));
        setTree(automated);
        if (!automated.length) setScope((s) => (s === "suites" ? "workflow" : s));
        setConnection(conn);
      })
      .catch((e) => alive && setError(errorMessage(e)));
    return () => {
      alive = false;
    };
  }, [projectId]);

  const chosen = pickedSuites(tree, picked);
  const loose = looseTests(tree, picked, tests);
  const cases = chosen.reduce((n, s) => n + s.total, 0) + loose.length;
  const tooMany = loose.length > MAX_TESTS;

  const ready = !starting && (scope === "suites" ? cases > 0 && !tooMany : scope !== "codeTag" || !!codeTag);

  const start = async () => {
    setStarting(true);
    try {
      const res = await ciConnectionApi.trigger(projectId, {
        branch: branch.trim() || undefined,
        suiteIds: scope === "suites" ? chosen.map((s) => s.id) : undefined,
        testCaseIds: scope === "test" && test ? [test.id] : scope === "suites" ? loose : undefined,
        tags: scope === "tag" && tag ? [tag.name] : undefined,
        codeTag: scope === "codeTag" ? codeTag : undefined,
      });
      toast.success(t("GitHub Actions workflow dispatched"), {
        description: [
          res.tests !== undefined && t("{0} automated test(s)", { 0: res.tests }),
          !!res.manual && t("{0} manual test(s) left out", { 0: res.manual }),
          res.branch,
        ]
          .filter(Boolean)
          .join(" · "),
        action: { label: t("Open run"), onClick: () => router.push(`/executions/${res.runId}?project=${projectId}`) },
      });
      onClose();
      onStarted?.();
    } catch (e) {
      toast.error(t("Couldn't start the run"), { description: errorMessage(e) });
    } finally {
      setStarting(false);
    }
  };

  if (error || connection === null)
    return (
      <>
        <p className="p-5 text-sm text-muted-foreground">
          {error || t("Connect a GitHub repository first")}
        </p>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>{t("Close")}</Button>
          {!error && (
            <Button asChild>
              <Link href="/settings?tab=ci" onClick={onClose}>{t("Open settings")}</Link>
            </Button>
          )}
        </DialogFooter>
      </>
    );
  if (!connection)
    return (
      <p className="flex h-40 items-center justify-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" /> {t("Loading suites…")}
      </p>
    );

  return (
    <>
      <div className="grid max-h-[65vh] gap-4 overflow-y-auto p-5">
        <div className="grid gap-2">
          <ChoicePills<Scope>
            label={t("What to run")}
            value={scope}
            onChange={setScope}
            options={[...(tag ? [{ value: "tag" as const, label: `@${tag.name}` }] : []), ...(test ? [{ value: "test" as const, label: test.code }] : []), { value: "suites", label: t("Choose suites or tests") }, ...(tag || test ? [] : [{ value: "codeTag" as const, label: t("By tag") }]), { value: "workflow", label: t("Workflow default") }]}
          />
          {scope === "tag" && tag ? (
            <p className="text-xs text-muted-foreground">
              {tag.automatedCount === 1 ? t("1 automated test with this tag, in any suite.") : t("{0} automated tests with this tag, in any suite.", { 0: tag.automatedCount })}
            </p>
          ) : scope === "test" && test ? (
            <p className="text-xs text-muted-foreground">{t("Only this test: {0}", { 0: test.title })}</p>
          ) : scope === "suites" ? (
            <>
              <SuiteChecklist
                tree={tree}
                picked={picked}
                projectId={projectId}
                tests={tests}
                onChange={(nextPicked, nextTests) => {
                  setPicked(nextPicked);
                  setTests(nextTests);
                }}
                empty={t("No suite has automated test cases yet.")}
              />
              <p className={tooMany ? "text-xs text-fail" : "text-xs text-muted-foreground"} aria-live="polite">
                {tooMany
                  ? t("{0} single tests are chosen, {1} at most. Tick whole suites instead.", { 0: loose.length, 1: MAX_TESTS })
                  : cases
                    ? [
                        !!chosen.length && t("{0} suite(s)", { 0: chosen.length }),
                        !!loose.length && t("{0} single test(s)", { 0: loose.length }),
                        t("{0} automated test case(s)", { 0: cases }),
                      ]
                        .filter(Boolean)
                        .join(" · ")
                    : t("Pick at least one suite or test")}
              </p>
            </>
          ) : scope === "codeTag" ? (
            <>
              <TagPicker id="ci-run-tag" projectId={projectId} value={codeTag} onChange={setCodeTag} />
              <p className="text-xs text-muted-foreground">{t("Runs every test with this tag, in the code or on its test case. The run fails when no test has it.")}</p>
            </>
          ) : (
            <p className="text-xs text-muted-foreground">{t("Runs whatever {0} runs when nothing is chosen.", { 0: connection.workflowId })}</p>
          )}
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="ci-run-branch">{t("Branch")}</Label>
          <BranchPicker id="ci-run-branch" projectId={projectId} value={branch} defaultBranch={connection.defaultBranch} onChange={setBranch} />
          <p className="text-xs text-muted-foreground">{connection.repoOwner}/{connection.repoName}</p>
        </div>
      </div>
      <DialogFooter>
        <Button variant="ghost" onClick={onClose}>{t("Cancel")}</Button>
        <Button onClick={() => void start()} disabled={!ready}>
          {starting ? <Loader2 className="animate-spin" /> : <GitHubIcon />}
          {starting ? t("Starting…") : t("Start run")}
        </Button>
      </DialogFooter>
    </>
  );
}
