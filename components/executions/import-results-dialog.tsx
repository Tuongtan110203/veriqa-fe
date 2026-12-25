"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FileCode2, KeyRound, Loader2, UploadCloud, X } from "lucide-react";
import { toast } from "sonner";
import { CopySnippet } from "@/components/shared/copy-snippet";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input, Label } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { API_URL, errorMessage, isApiError } from "@/lib/api/client";
import { runsApi } from "@/lib/api/executions.api";
import type { ApiEnvironment, ApiProject } from "@/lib/api/projects.api";
import { CI_SYSTEMS, type CiSystem, sendSnippet, TEST_TOOLS, type TestTool } from "@/lib/executions/junit-snippets";
import { formatBytes } from "@/lib/executions/labels";
import { t } from "@/lib/i18n";
import { ENV_LABEL } from "@/lib/projects/use-workspace-projects";
import { cn } from "@/lib/utils";

const MAX_BYTES = 20 * 1024 * 1024;
const MAX_FILES = 300;

/** Results of any test tool that writes JUnit XML: a file picked here, or one `curl` in a pipeline. */
export function ImportResultsDialog({
  open,
  onOpenChange,
  project,
  canManageKeys,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project: Pick<ApiProject, "id" | "key" | "defaultEnvironment">;
  canManageKeys: boolean;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("Import test results")}</DialogTitle>
          <DialogDescription>
            {t("Cypress, Jest, pytest, JUnit, Selenium… any tool that writes a JUnit XML file. Each import becomes one automated run.")}
          </DialogDescription>
        </DialogHeader>
        <Tabs defaultValue="upload">
          <TabsList className="px-6">
            <TabsTrigger value="upload"><UploadCloud /> {t("Upload a file")}</TabsTrigger>
            <TabsTrigger value="ci"><FileCode2 /> {t("Send from CI")}</TabsTrigger>
          </TabsList>
          <TabsContent value="upload">
            <UploadForm project={project} onDone={() => onOpenChange(false)} />
          </TabsContent>
          <TabsContent value="ci" className="space-y-5 px-6 py-5">
            <FromCi projectId={project.id} canManageKeys={canManageKeys} />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

function UploadForm({ project, onDone }: { project: Pick<ApiProject, "id" | "key" | "defaultEnvironment">; onDone: () => void }) {
  const router = useRouter();
  const input = React.useRef<HTMLInputElement>(null);
  const [files, setFiles] = React.useState<File[]>([]);
  const [over, setOver] = React.useState(false);
  const [name, setName] = React.useState("");
  const [branch, setBranch] = React.useState("");
  const [env, setEnv] = React.useState<ApiEnvironment>(project.defaultEnvironment);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const total = files.reduce((sum, f) => sum + f.size, 0);
  const problem = total > MAX_BYTES ? t("The files can be at most {0} together.", { 0: "20 MB" }) : files.length > MAX_FILES ? t("At most {0} files at a time.", { 0: MAX_FILES }) : null;

  const add = (list: FileList | null) => {
    const picked = [...(list ?? [])];
    const xml = picked.filter((f) => /\.xml$/i.test(f.name));
    setError(xml.length < picked.length ? t("Only .xml files can be imported.") : null);
    setFiles((cur) => [...cur, ...xml.filter((f) => !cur.some((c) => c.name === f.name && c.size === f.size))]);
  };

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!files.length || problem) return;
    setBusy(true);
    setError(null);
    try {
      const res = await runsApi.importJunit(project.id, files, { name: name.trim(), branch: branch.trim(), environment: env });
      toast.success(t("{n} test results imported", { n: res.tests }), {
        description: res.linkedToCases ? t("{n} linked to test cases", { n: res.linkedToCases }) : undefined,
      });
      onDone();
      router.push(`/executions/${res.run.id}?project=${project.id}`);
    } catch (err) {
      setError(
        isApiError(err, "JUNIT_INVALID")
          ? t("“{file}” is not a JUnit XML report.", { file: String(err.details.file ?? "") })
          : isApiError(err, "JUNIT_EMPTY")
            ? t("The file contains no tests. Did the tests run before it was written?")
            : errorMessage(err),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={(e) => void send(e)}>
      <div className="space-y-4 px-6 py-5">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            add(e.dataTransfer.files);
          }}
          className={cn(
            "flex flex-col items-center justify-center rounded-xl border border-dashed px-6 py-8 text-center transition-colors",
            over ? "border-primary bg-primary-soft/60" : "border-border-strong bg-elevated/30",
          )}
        >
          <span className="flex size-10 items-center justify-center rounded-xl bg-primary-soft text-primary dark:text-ring">
            <UploadCloud className="size-5" />
          </span>
          <p className="mt-3 text-sm font-medium">{t("Drop JUnit XML files here")}</p>
          <p className="mt-1 text-xs text-muted-foreground">{t("Several files become one run. Up to {0} together.", { 0: "20 MB" })}</p>
          <Button type="button" variant="secondary" size="sm" className="mt-3" onClick={() => input.current?.click()}>
            {t("Choose files")}
          </Button>
          <input
            ref={input}
            type="file"
            accept=".xml,text/xml,application/xml"
            multiple
            className="sr-only"
            tabIndex={-1}
            aria-label={t("Choose files")}
            onChange={(e) => {
              add(e.target.files);
              e.target.value = "";
            }}
          />
        </div>

        {files.length > 0 && (
          <ul className="max-h-36 divide-y divide-border overflow-y-auto rounded-lg border border-border">
            {files.map((f) => (
              <li key={`${f.name}:${f.size}`} className="flex items-center gap-2.5 px-3 py-2 text-sm">
                <FileCode2 className="size-4 shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1 truncate" title={f.name}>{f.name}</span>
                <span className="tabular shrink-0 text-xs text-faint">{formatBytes(f.size)}</span>
                <button
                  type="button"
                  onClick={() => setFiles((cur) => cur.filter((c) => c !== f))}
                  aria-label={t("Remove {0}", { 0: f.name })}
                  className="rounded-md p-1 text-faint hover:bg-hover hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
        {(problem ?? error) && <p role="alert" className="text-sm text-fail">{problem ?? error}</p>}

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="grid gap-1.5">
            <Label htmlFor="junit-name">{t("Run name")}</Label>
            <Input id="junit-name" className="h-10" value={name} maxLength={200} onChange={(e) => setName(e.target.value)} placeholder={t("From the file")} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="junit-branch">{t("Branch")}</Label>
            <Input id="junit-branch" className="h-10" value={branch} maxLength={200} onChange={(e) => setBranch(e.target.value)} placeholder={t("Optional")} />
          </div>
          <div className="grid gap-1.5">
            <Label>{t("Environment")}</Label>
            <Select value={env} onValueChange={(v) => setEnv(v as ApiEnvironment)}>
              <SelectTrigger aria-label={t("Environment")}><SelectValue /></SelectTrigger>
              <SelectContent>
                {(Object.keys(ENV_LABEL) as ApiEnvironment[]).map((e) => <SelectItem key={e} value={e}>{t(ENV_LABEL[e])}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          {t("A test whose name contains the code of a test case, such as {0}, is linked to it.", { 0: `${project.key}1234` })}
        </p>
      </div>
      <DialogFooter>
        <Button type="button" variant="ghost" onClick={onDone}>{t("Cancel")}</Button>
        <Button type="submit" disabled={busy || !files.length || !!problem}>
          {busy && <Loader2 className="animate-spin" />} {busy ? t("Importing…") : t("Import")}
        </Button>
      </DialogFooter>
    </form>
  );
}

function FromCi({ projectId, canManageKeys }: { projectId: string; canManageKeys: boolean }) {
  const [toolId, setTool] = React.useState<TestTool>("cypress");
  const [ci, setCi] = React.useState<CiSystem>("github");
  const tool = TEST_TOOLS.find((x) => x.id === toolId)!;
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label>{t("Test tool")}</Label>
          <Select value={toolId} onValueChange={(v) => setTool(v as TestTool)}>
            <SelectTrigger aria-label={t("Test tool")}><SelectValue /></SelectTrigger>
            <SelectContent>
              {TEST_TOOLS.map((x) => <SelectItem key={x.id} value={x.id}>{x.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-1.5">
          <Label>{t("CI system")}</Label>
          <Select value={ci} onValueChange={(v) => setCi(v as CiSystem)}>
            <SelectTrigger aria-label={t("CI system")}><SelectValue /></SelectTrigger>
            <SelectContent>
              {CI_SYSTEMS.map((x) => <SelectItem key={x.id} value={x.id}>{x.id === "other" ? t("Another one (curl)") : x.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>
      <CopySnippet label={t("1. Run the tests so that they write a JUnit XML file")} code={tool.command} />
      <CopySnippet label={t("2. Send the file to Veriqa after the tests")} code={sendSnippet(ci, API_URL, projectId, tool.files)} />
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border px-4 py-3">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium">{t("3. Add the secret VERIQA_API_TOKEN to your CI")}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {canManageKeys ? t("An API key with the permission to write results.") : t("Ask a workspace admin for an API key with the permission to write results.")}
          </p>
        </div>
        {canManageKeys && (
          <Button size="sm" variant="secondary" asChild>
            <Link href="/settings?tab=api"><KeyRound /> {t("Create key")}</Link>
          </Button>
        )}
      </div>
      {toolId === "playwright" && (
        <p className="text-xs text-muted-foreground">
          {t("For Playwright, the Veriqa reporter (Connect CI) also sends steps, screenshots and traces, which JUnit XML cannot hold.")}
        </p>
      )}
    </>
  );
}
