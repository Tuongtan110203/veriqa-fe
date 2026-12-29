"use client";
import * as React from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { ResultIcon } from "@/components/shared/status";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { analyticsApi, type LooseKind, type LooseTests } from "@/lib/api/analytics.api";
import { errorMessage } from "@/lib/api/client";
import { resultLabel } from "@/lib/executions/labels";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** The tests behind the results that belong to no suite: those without a test case, or the setup steps of CI. */
export function LooseTestsDialog({ projectId, days, kind, onClose }: { projectId: string; days: number; kind: LooseKind; onClose: () => void }) {
  const [data, setData] = React.useState<LooseTests | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [attempt, setAttempt] = React.useState(0);

  React.useEffect(() => {
    let active = true;
    setError(null);
    analyticsApi
      .looseTests(projectId, days, kind)
      .then((d) => active && setData(d))
      .catch((e: unknown) => active && setError(errorMessage(e)));
    return () => {
      active = false;
    };
  }, [projectId, days, kind, attempt]);

  const setup = kind === "setup";
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{setup ? t("Setup steps") : t("CI tests not in Test Cases")}</DialogTitle>
          <DialogDescription>
            {setup
              ? t("Steps CI runs before the tests, such as signing in (files named *.setup.ts). They are not counted in the pass rate, but one that fails can stop the tests after it.")
              : t("These tests ran in CI, but no test case matches them. Import them from Testomat.io, or put the code of a test case in the title of the test (@CODE). Imported ones are linked by themselves, earlier results too.")}
          </DialogDescription>
        </DialogHeader>
        {error ? (
          <div className="flex flex-col items-center gap-3 px-5 py-10 text-center text-sm text-muted-foreground" role="alert">
            {error}
            <Button size="sm" variant="secondary" onClick={() => setAttempt((n) => n + 1)}>{t("Try again")}</Button>
          </div>
        ) : !data ? (
          <div className="flex justify-center py-12" role="status" aria-label={t("Loading…")}>
            <Loader2 className="size-5 animate-spin text-muted-foreground" />
          </div>
        ) : data.tests.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-muted-foreground">{t("No results")}</p>
        ) : (
          <>
            <ul className="divide-y divide-border">
              {data.tests.map((test) => (
                <li key={`${test.filePath}\n${test.title}`}>
                  <Link href={`/executions/${test.lastRunId}?project=${projectId}`} className="flex items-center gap-3 px-5 py-2.5 text-sm transition-colors hover:bg-hover/60">
                    <ResultIcon result={resultLabel(test.lastStatus)} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium" title={test.title}>{test.title}</span>
                      <span className="block truncate text-2xs text-faint" title={test.filePath ?? undefined}>
                        {test.caseDeleted && <>{t("Its test case was deleted")}{test.filePath && " · "}</>}
                        <span className="font-mono">{test.filePath}</span>
                      </span>
                    </span>
                    <span className="tabular shrink-0 text-right text-xs text-muted-foreground">
                      <span className="block">
                        {t("{0} results", { 0: test.executed })}
                        {" · "}
                        <span className={cn(test.failed > 0 && "text-fail")}>{t("{0} failed", { 0: test.failed })}</span>
                      </span>
                      <span className="block text-2xs text-faint">{t("Last run: #{0}", { 0: test.lastRunNumber })}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            {data.total > data.tests.length && (
              <p className="border-t border-border px-5 py-3 text-xs text-muted-foreground">
                {t("Showing the first {0} of {1} tests", { 0: data.tests.length, 1: data.total })}
              </p>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
