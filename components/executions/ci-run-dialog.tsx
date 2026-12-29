"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { BranchPicker } from "@/components/shared/branch-picker";
import { ChoicePills } from "@/components/shared/choice-pills";
import { GitHubIcon } from "@/components/shared/github-icon";
import { pickedSuites, SuiteChecklist } from "@/components/shared/suite-checklist";
import { errorMessage } from "@/lib/api/client";
import { type ApiCiConnection, ciConnectionApi } from "@/lib/api/executions.api";
import { suitesApi } from "@/lib/api/test-management.api";
import { automatedTree, type SuiteNode } from "@/lib/test-cases/suite-tree";
import { t } from "@/lib/i18n";

type Scope = "tag" | "suites" | "codeTag" | "workflow";

/** One tag as it is written in the code, with or without the @ (the API checks the same). */
const CODE_TAG = /^@?[\p{L}\p{N}_][\p{L}\p{N}_.:/-]{0,59}$/u;

/** Start the project's GitHub workflow: for a tag, for chosen suites or folders, for a tag in the code, or as it is. */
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
  const [codeTag, setCodeTag] = React.useState("");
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
        setConnection(conn);
      })
      .catch((e) => alive && setError(errorMessage(e)));
    return () => {
      alive = false;
    };
  }, [projectId]);

  const chosen = pickedSuites(tree, picked);
  const cases = chosen.reduce((n, s) => n + s.total, 0);

  const typed = codeTag.trim();
  const tagOk = CODE_TAG.test(typed);
  // not while only the @ is there
  const badTag = !tagOk && typed.length > 1;
  const ready = !starting && (scope === "suites" ? chosen.length > 0 : scope !== "codeTag" || tagOk);

  const start = async () => {
    setStarting(true);
    try {
      const res = await ciConnectionApi.trigger(projectId, {
        branch: branch.trim() || undefined,
        suiteIds: scope === "suites" ? chosen.map((s) => s.id) : undefined,
        tags: scope === "tag" && tag ? [tag.name] : undefined,
        codeTag: scope === "codeTag" ? typed : undefined,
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
            options={[...(tag ? [{ value: "tag" as const, label: `@${tag.name}` }] : []), { value: "suites", label: t("Choose suites") }, ...(tag ? [] : [{ value: "codeTag" as const, label: t("By tag") }]), { value: "workflow", label: t("Workflow default") }]}
          />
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
          ) : scope === "codeTag" ? (
            <>
              <Input
                autoFocus
                aria-label={t("Tag in the code")}
                aria-describedby="ci-run-tag-hint"
                aria-invalid={badTag}
                maxLength={61}
                value={codeTag}
                placeholder="@smoke"
                onChange={(e) => setCodeTag(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && ready) void start();
                }}
              />
              <p id="ci-run-tag-hint" className={badTag ? "text-xs text-fail" : "text-xs text-muted-foreground"} aria-live="polite">
                {badTag
                  ? t("Enter one tag, such as @smoke.")
                  : t("Runs every test with this tag in the code, also those without a test case in Veriqa. The run fails when no test has it.")}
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
        <Button onClick={() => void start()} disabled={!ready}>
          {starting ? <Loader2 className="animate-spin" /> : <GitHubIcon />}
          {starting ? t("Starting…") : t("Start run")}
        </Button>
      </DialogFooter>
    </>
  );
}
