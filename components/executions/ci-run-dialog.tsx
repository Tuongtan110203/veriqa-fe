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
import { GitHubIcon } from "@/components/shared/github-icon";
import { pickedSuites, SuiteChecklist } from "@/components/shared/suite-checklist";
import { errorMessage } from "@/lib/api/client";
import { type ApiCiConnection, ciConnectionApi } from "@/lib/api/executions.api";
import { suitesApi } from "@/lib/api/test-management.api";
import { automatedTree, type SuiteNode } from "@/lib/test-cases/suite-tree";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";

type Scope = "tag" | "suites" | "workflow";

/** Start the project's GitHub workflow: for a tag, for chosen suites or folders, or as it is. */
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
  onStarted?: () => void;
};

function CiRunForm({ projectId, suiteIds, tag, onStarted, onClose }: FormProps & { onClose: () => void }) {
  const router = useRouter();
  // undefined: loading; null: no repository connected
  const [connection, setConnection] = React.useState<ApiCiConnection | null>();
  const [tree, setTree] = React.useState<SuiteNode[]>([]);
  const [error, setError] = React.useState("");
  const [picked, setPicked] = React.useState(() => new Set(suiteIds));
  const [scope, setScope] = React.useState<Scope>(tag ? "tag" : "suites");
  const [branch, setBranch] = React.useState("");
  const [starting, setStarting] = React.useState(false);

  React.useEffect(() => {
    let alive = true;
    Promise.all([ciConnectionApi.get(projectId), suitesApi.list(projectId)])
      .then(([conn, suites]) => {
        if (!alive) return;
        const automated = automatedTree(suites);
        setTree(automated);
        if (!automated.length) setScope((s) => (s === "suites" ? "workflow" : s));
        setBranch(conn?.defaultBranch ?? "");
        setConnection(conn);
      })
      .catch((e) => alive && setError(errorMessage(e)));
    return () => {
      alive = false;
    };
  }, [projectId]);

  const chosen = pickedSuites(tree, picked);
  const cases = chosen.reduce((n, s) => n + s.total, 0);

  const start = async () => {
    setStarting(true);
    try {
      const res = await ciConnectionApi.trigger(projectId, {
        branch: branch.trim() || undefined,
        suiteIds: scope === "suites" ? chosen.map((s) => s.id) : undefined,
        tags: scope === "tag" && tag ? [tag.name] : undefined,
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
        <div className="grid gap-2" role="radiogroup" aria-label={t("What to run")}>
          <div className="flex flex-wrap gap-2">
            {([...(tag ? [["tag", `@${tag.name}`]] : []), ["suites", t("Choose suites")], ["workflow", t("Workflow default")]] as [Scope, string][]).map(([v, label]) => (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={scope === v}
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
          {scope === "tag" && tag ? (
            <p className="text-xs text-muted-foreground">
              {tag.automatedCount === 1 ? t("1 automated test with this tag, in any suite.") : t("{0} automated tests with this tag, in any suite.", { 0: tag.automatedCount })}
            </p>
          ) : scope === "suites" ? (
            <>
              <SuiteChecklist tree={tree} picked={picked} onChange={setPicked} empty={t("No suite has automated test cases yet.")} />
              <p className="text-xs text-muted-foreground" aria-live="polite">
                {chosen.length ? t("{0} suite(s) · {1} automated test case(s)", { 0: chosen.length, 1: cases }) : t("Pick at least one suite")}
              </p>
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
        <Button onClick={() => void start()} disabled={starting || (scope === "suites" && !chosen.length)}>
          {starting ? <Loader2 className="animate-spin" /> : <GitHubIcon />}
          {starting ? t("Starting…") : t("Start run")}
        </Button>
      </DialogFooter>
    </>
  );
}
