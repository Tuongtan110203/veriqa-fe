"use client";
import * as React from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  Loader2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/input";
import { Progress } from "@/components/ui/controls";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { errorMessage, isApiError } from "@/lib/api/client";
import type { ApiProject } from "@/lib/api/projects.api";
import { type ApiSuite, suitesApi, type TestCaseInput, testCasesApi } from "@/lib/api/test-management.api";
import { guessField, IMPORT_FIELD_LABEL, IMPORT_FIELDS, isBlocking, mapImportRows, readSpreadsheet, type ImportField, type ImportRow } from "@/lib/test-cases/import-rows";
import { buildSuiteTree, flattenTree } from "@/lib/test-cases/suite-tree";
import { cn } from "@/lib/utils";
import { rem } from "@/lib/root-scale";
import { t } from "@/lib/i18n";
import { TestomatImportPanel } from "./testomat-import-panel";
import { usePlanAllows } from "@/components/shared/plan-lock";
import { PlanBadge } from "@/components/shared/plan-badge";
import Link from "next/link";

/* ───────── sources ───────── */

const MCP_SOURCES = [
  { id: "testomat", name: "Testomat.io", mark: "T", color: "#6e56cf", desc: "Suites, tests (classic & BDD), tags and automation status" },
  { id: "testrail", name: "TestRail", mark: "TR", color: "#65c179", desc: "Projects, sections, cases with custom fields" },
];
const CSV = { id: "csv", name: "CSV / Excel file", mark: "", color: "#199e70", desc: "An export from any tool, or our template" };
const MD = { id: "markdown", name: "Markdown (.md)", mark: "MD", color: "#3b82f6", desc: "Markdown headings or pipe table" };

function Mark({ s, size = 32 }: { s: { mark: string; color: string; id: string }; size?: number }) {
  return (
    <span className="flex shrink-0 items-center justify-center rounded-md font-bold text-white" style={{ background: s.color, width: rem(size), height: rem(size), fontSize: rem(size * 0.38) }}>
      {s.id === "csv" ? <FileSpreadsheet className="size-4" /> : s.id === "markdown" ? <FileText className="size-4" /> : s.mark}
    </span>
  );
}

const STEPS = ["Source", "Upload & map", "Review & import"];
const MAX_ROWS = 1000;
const NO_SUITE = "__none";
const FROM_FILE = "__file";

const TEMPLATE = [
  ["Title", "Suite", "Module", "Priority", "Type", "Status", "Preconditions", "Steps", "Expected", "Tags", "Automated"],
  [
    "Pay merchant via valid VietQR code",
    "Payments",
    "Payments",
    "Critical",
    "E2E",
    "Active",
    "User has 15,000,000 VND balance",
    "Open Scan QR\nScan merchant code\nConfirm with PIN",
    "Camera opens\nAmount pre-filled\nReceipt shown within 3s",
    "payments, smoke",
    "Yes",
  ],
];

function downloadTemplate() {
  const csv = TEMPLATE.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
  a.download = "veriqa-test-cases-template.csv";
  a.click();
  URL.revokeObjectURL(a.href);
}

function downloadMarkdownTemplate() {
  const md = [
    "## Payments",
    "",
    "### Pay merchant via valid VietQR code",
    "- **Priority:** Critical",
    "- **Type:** E2E",
    "- **Status:** Active",
    "- **Module:** Payments",
    "- **Tags:** payments, smoke",
    "- **Automated:** Yes",
    "- **Preconditions:** User has 15,000,000 VND balance",
    "",
    "1. Open Scan QR -> Camera opens",
    "2. Scan merchant code -> Amount pre-filled",
    "3. Confirm with PIN -> Receipt shown within 3s",
    "",
  ].join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([md], { type: "text/markdown;charset=utf-8" }));
  a.download = "veriqa-test-cases-template.md";
  a.click();
  URL.revokeObjectURL(a.href);
}

export function ImportTestsDialog({
  open,
  onOpenChange,
  project,
  suites,
  onImported,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  project: ApiProject;
  suites: ApiSuite[];
  onImported: () => void;
}) {
  const [step, setStep] = React.useState(0);
  const [sourceId, setSourceId] = React.useState("csv");
  // the Testomat.io connection is part of the Team plan (file imports work on every plan)
  const testomatAllowed = usePlanAllows("team");
  const [file, setFile] = React.useState<File | null>(null);
  const [table, setTable] = React.useState<string[][] | null>(null);
  const [fileErr, setFileErr] = React.useState("");
  const [reading, setReading] = React.useState(false);
  const [mapping, setMapping] = React.useState<ImportField[]>([]);
  const [suiteMode, setSuiteMode] = React.useState<string>(FROM_FILE);
  const [dupMode, setDupMode] = React.useState<"skip" | "copy">("skip");
  const [existing, setExisting] = React.useState<Set<string> | null>(null);
  const [progress, setProgress] = React.useState<number | null>(null);
  const [testomatBusy, setTestomatBusy] = React.useState(false);
  const [done, setDone] = React.useState<null | { imported: number; skipped: number; suitesCreated: number }>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const suiteOptions = flattenTree(buildSuiteTree(suites));

  React.useEffect(() => {
    if (!open) {
      setStep(0); setFile(null); setTable(null); setFileErr(""); setMapping([]); setProgress(null);
      setDone(null); setExisting(null); setSuiteMode(FROM_FILE); setDupMode("skip"); setTestomatBusy(false);
    }
  }, [open]);

  const readFile = async (f: File) => {
    setFile(f);
    setFileErr("");
    setTable(null);
    setReading(true);
    try {
      const rows = await readSpreadsheet(f);
      if (rows.length < 2) throw new Error("The file needs a header row and at least one test case.");
      if (rows.length - 1 > MAX_ROWS) throw new Error(`The file has ${rows.length - 1} rows; import at most ${MAX_ROWS} at a time.`);
      setTable(rows);
      const guessed = rows[0].map(guessField);
      // one column per field — later duplicates are ignored
      setMapping(guessed.map((g, i) => (g !== "ignore" && guessed.indexOf(g) !== i ? "ignore" : g)));
    } catch (e) {
      setFileErr(e instanceof Error ? e.message : t("Couldn't read that file."));
    } finally {
      setReading(false);
    }
  };

  const mapped: ImportRow[] = React.useMemo(() => (table ? mapImportRows(table, mapping) : []), [table, mapping]);
  const blocked = mapped.filter((r) => r.problems.some(isBlocking));
  const warnings = mapped.filter((r) => r.problems.length && !r.problems.some(isBlocking));
  const valid = mapped.filter((r) => !r.problems.some(isBlocking));
  const isDup = (r: ImportRow) => existing?.has(r.input.title.toLowerCase()) ?? false;
  const dups = valid.filter(isDup);
  const toImport = dupMode === "skip" ? valid.filter((r) => !isDup(r)) : valid;
  const hasSuiteCol = mapping.includes("suite");
  const fileSuites = [...new Set(toImport.map((r) => r.suite).filter((s): s is string => !!s))];
  const newSuites = fileSuites.filter((n) => !suites.some((s) => s.name.toLowerCase() === n.toLowerCase()));

  // Existing titles, for duplicate detection on the review step.
  React.useEffect(() => {
    if (step !== 2 || existing) return;
    let alive = true;
    (async () => {
      const titles = new Set<string>();
      for (let p = 1; p <= 25; p++) {
        const res = await testCasesApi.list(project.id, { page: p, pageSize: 200 });
        res.data.forEach((c) => titles.add(c.title.toLowerCase()));
        if (p * 200 >= res.meta.total) break;
      }
      if (alive) setExisting(titles);
    })().catch(() => alive && setExisting(new Set()));
    return () => {
      alive = false;
    };
  }, [step, existing, project.id]);

  const runImport = async () => {
    setProgress(5);
    try {
      // 1 · suites named in the file (created at top level when missing)
      const ids = new Map(suites.map((s) => [s.name.toLowerCase(), s.id]));
      let created = 0;
      if (suiteMode === FROM_FILE) {
        for (const name of newSuites) {
          const s = await suitesApi.create(project.id, { name: name.slice(0, 120) });
          ids.set(name.toLowerCase(), s.id);
          created++;
        }
      }
      setProgress(30);
      // 2 · rows (one transaction on the server)
      const cases: TestCaseInput[] = toImport.map((r) => ({
        ...r.input,
        title: dupMode === "copy" && isDup(r) ? `${r.input.title} (imported)`.slice(0, 300) : r.input.title,
        suiteId:
          suiteMode === FROM_FILE ? (r.suite ? (ids.get(r.suite.toLowerCase()) ?? null) : null) : suiteMode === NO_SUITE ? null : suiteMode,
        tags: [...new Set([...(r.input.tags ?? []), "imported"])].slice(0, 20),
      }));
      const res = await testCasesApi.import(project.id, cases);
      setProgress(100);
      setDone({ imported: res.created, skipped: valid.length - toImport.length + blocked.length, suitesCreated: created });
      onImported();
    } catch (e) {
      setProgress(null);
      if (isApiError(e, "VALIDATION_FAILED")) {
        const [field, msg] = Object.entries(e.fields)[0] ?? [];
        const row = field?.match(/^cases\.(\d+)/)?.[1];
        toast.error(t("Some rows are invalid — nothing was imported"), {
          description: row !== undefined ? t("Row {0}: {1}", { 0: String(toImport[Number(row)]?.line ?? "?"), 1: String(msg) }) : e.message,
        });
      } else toast.error(t("Import failed — nothing was imported"), { description: errorMessage(e) });
    }
  };

  const current = [...MCP_SOURCES, CSV, MD].find((s) => s.id === sourceId)!;
  const canContinue =
    step === 0
      ? sourceId === "csv" || sourceId === "markdown" || (sourceId === "testomat" && testomatAllowed)
      : step === 1
        ? !!table && mapping.includes("title")
        : true;
  const isTestomatFlow = sourceId === "testomat" && step > 0;
  const activeSteps = sourceId === "testomat" ? ["Source", "Connect & select suites"] : STEPS;

  return (
    <Dialog open={open} onOpenChange={(v) => progress === null && !testomatBusy && onOpenChange(v)}>
      <DialogContent className="max-w-[55rem]">
        <DialogHeader>
          <DialogTitle>{t("Import test cases")}</DialogTitle>
          <DialogDescription>
            {t("Into")}{" "}<span className="text-foreground">{project.name}</span>
            {sourceId === "testomat"
              ? t(". Connect to Testomat.io and select suites to import.")
              : t(". Upload a CSV or Excel export from any test management tool, or use our template.")}
          </DialogDescription>
        </DialogHeader>

        {/* Stepper */}
        <div className="flex items-center gap-2 border-b border-border px-5 py-2.5">
          {activeSteps.map((s, i) => (
            <React.Fragment key={s}>
              <div className={cn("flex items-center gap-1.5 text-xs", i === step ? "font-medium text-foreground" : i < step ? "text-muted-foreground" : "text-faint")}>
                <span className={cn("flex size-5 items-center justify-center rounded-full border text-2xs", i < step || done ? "border-pass bg-pass text-white" : i === step ? "border-foreground" : "border-border-strong")}>
                  {i < step || done ? <Check className="size-3" /> : i + 1}
                </span>
                <span className="hidden sm:inline">{t(s)}</span>
              </div>
              {i < activeSteps.length - 1 && <span className="h-px flex-1 bg-border" />}
            </React.Fragment>
          ))}
        </div>

        {isTestomatFlow ? (
          <TestomatImportPanel
            project={project}
            suites={suites}
            onBackToSource={() => setStep(0)}
            onClose={() => onOpenChange(false)}
            onImported={onImported}
            onBusyChange={setTestomatBusy}
          />
        ) : (
        <>
        <div className="min-h-[23.75rem]">
          {/* 1 · Source */}
          {step === 0 && (
            <div className="grid gap-4 p-5 md:grid-cols-[1fr_17.5rem]">
              <div className="grid gap-2 sm:grid-cols-2">
                {[CSV, MD, ...MCP_SOURCES].map((s) => (
                  <button
                    key={s.id}
                    onClick={() => setSourceId(s.id)}
                    className={cn("flex items-start gap-3 rounded-md border p-3 text-left transition", sourceId === s.id ? "border-foreground/60 bg-elevated" : "border-border hover:border-border-strong hover:bg-hover/40")}
                  >
                    <Mark s={s} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5 text-sm font-medium">
                        {t(s.name)}
                        {s.id === "testomat" && !testomatAllowed && <PlanBadge plan="team" />}
                      </span>
                      <span className="block text-xs text-muted-foreground">{t(s.desc)}</span>
                      {s.id !== "csv" && s.id !== "markdown" && (
                        <span className="mt-1 inline-block rounded-md bg-elevated px-1.5 py-px text-2xs text-muted-foreground">
                          {s.id === "testomat" ? t("Direct API") : t("Export CSV/XLSX")}
                        </span>
                      )}
                    </span>
                  </button>
                ))}
              </div>
              <div className="space-y-3 rounded-md border border-border bg-elevated/30 p-4">
                <div className="flex items-center gap-2"><Mark s={current} size={24} /><span className="text-sm font-semibold">{current.name}</span></div>
                {sourceId === "csv" ? (
                  <>
                    <p className="text-xs text-muted-foreground">
                      {t("Upload a .csv or .xlsx with one test case per row. Columns are matched by name (Title, Suite, Priority, Steps, Expected, Tags…) and you can adjust them in the next step.")}
                    </p>
                    <p className="text-xs text-muted-foreground">{t("Steps and expected results go one per line inside their cell. Up to")}{" "}{MAX_ROWS}{" "}{t("rows per import.")}</p>
                    <Button size="sm" variant="secondary" onClick={downloadTemplate}><Download />{" "}{t("Download template")}</Button>
                  </>
                ) : sourceId === "markdown" ? (
                  <>
                    <p className="text-xs text-muted-foreground">
                      {t("Upload a .md file using either a Markdown table (| Title | Suite | Priority | …) or structured headings (## Suite, ### Test Case Title, numbered steps with -> Expected).")}
                    </p>
                    <p className="text-xs text-muted-foreground">{t("Up to")}{" "}{MAX_ROWS}{" "}{t("test cases per import.")}</p>
                    <Button size="sm" variant="secondary" onClick={downloadMarkdownTemplate}><Download />{" "}{t("Download .md template")}</Button>
                  </>
                ) : sourceId === "testomat" && !testomatAllowed ? (
                  <div className="space-y-2 text-xs text-muted-foreground">
                    <p>{t("Importing straight from Testomat.io is part of the Team plan. On your plan, export the cases from Testomat.io to CSV and import the file.")}</p>
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" asChild>
                        <Link href="/settings?tab=billing">{t("See plans")}</Link>
                      </Button>
                      <Button size="sm" variant="secondary" onClick={() => setSourceId("csv")}>{t("Use CSV / Excel import")}</Button>
                    </div>
                  </div>
                ) : sourceId === "testomat" ? (
                  <div className="space-y-2 text-xs text-muted-foreground">
                    <p>
                      {t("Connect directly to Testomat.io with your API token and project ID, browse the suite tree, and pick which suites or folders to import.")}
                    </p>
                    <p>
                      {t("Preserves folder hierarchy, preconditions, steps, expected results, priorities, tags, and automation status.")}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2 text-xs text-muted-foreground">
                    <p>
                      {t("Export your cases from")}{" "}{current.name}{" "}{t("to CSV or Excel and import them here, or connect an AI assistant via the Veriqa MCP Server to create cases directly.")}
                    </p>
                    <Button size="sm" variant="secondary" onClick={() => setSourceId("csv")}>{t("Use CSV / Excel import")}</Button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 2 · Upload & map */}
          {step === 1 && (
            <div className="space-y-4 p-5">
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) void readFile(f); }}
                className="flex flex-col items-center justify-center rounded-md border border-dashed border-border-strong px-4 py-6 text-center"
              >
                <input
                  ref={inputRef}
                  type="file"
                  accept=".csv,.tsv,.txt,.xlsx,.md,.markdown,text/csv,text/markdown,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                  className="hidden"
                  onChange={(e) => { const f = e.target.files?.[0]; if (f) void readFile(f); e.target.value = ""; }}
                />
                {reading ? <Loader2 className="mb-2 size-5 animate-spin text-muted-foreground" /> : <Upload className="mb-2 size-5 text-muted-foreground" />}
                <div className="text-sm font-medium">{file ? file.name : t("Drop a CSV, Excel, or Markdown file here")}</div>
                <p className="mt-0.5 text-xs text-muted-foreground">{table ? t("{0} rows · {1} columns", { 0: String(table.length - 1), 1: String(table[0].length) }) : t(".csv, .xlsx, or .md")}</p>
                <Button size="sm" variant="secondary" className="mt-3" onClick={() => inputRef.current?.click()} disabled={reading}>
                  {file ? t("Choose another file") : t("Choose file")}
                </Button>
                {fileErr && <p className="mt-2 text-xs text-fail">{fileErr}</p>}
              </div>

              {table && (
                <div>
                  <div className="mb-2 text-xs font-medium">{t("Map columns to fields")}</div>
                  <div className="max-h-[14.375rem] overflow-auto rounded-md border border-border">
                    {table[0].map((h, i) => (
                      <div key={i} className="grid grid-cols-[minmax(0,1fr)_1.5rem_13.125rem] items-center gap-2 border-b border-border px-3 py-1.5 text-sm last:border-0">
                        <span className="min-w-0">
                          <span className="block truncate font-mono text-xs">{h || t("Column {0}", { 0: String(i + 1) })}</span>
                          <span className="block truncate text-2xs text-faint">{table[1]?.[i]?.replace(/\n/g, " ⏎ ") || "—"}</span>
                        </span>
                        <ArrowRight className="size-3.5 text-faint" />
                        <Select
                          value={mapping[i] ?? "ignore"}
                          onValueChange={(v) =>
                            setMapping((m) => m.map((x, j) => (j === i ? (v as ImportField) : x === v && v !== "ignore" ? "ignore" : x)))
                          }
                        >
                          <SelectTrigger className="h-7 text-xs" aria-label={t("Field for {0}", { 0: String(h) })}><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {[...IMPORT_FIELDS, "ignore" as const].map((f) => <SelectItem key={f} value={f}>{IMPORT_FIELD_LABEL[f]}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                    ))}
                  </div>
                  {!mapping.includes("title") && <p className="mt-2 text-xs text-fail">{t("Map one column to Title.")}</p>}
                </div>
              )}
            </div>
          )}

          {/* 3 · Review */}
          {step === 2 && (
            <div className="p-5">
              {done ? (
                <div className="flex flex-col items-center py-8 text-center">
                  <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-pass/10 text-pass"><CheckCircle2 className="size-6" /></div>
                  <div className="text-base font-semibold">{done.imported}{" "}{t("test cases imported into")}{" "}{project.name}</div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {done.suitesCreated > 0 && t("{0} suite{1} created · ", { 0: String(done.suitesCreated), 1: String(done.suitesCreated === 1 ? "" : "s") })}
                    {done.skipped > 0 && t("{0} row{1} skipped · ", { 0: String(done.skipped), 1: String(done.skipped === 1 ? "" : "s") })}
                    {t("Tagged")}{" "}<span className="font-mono">@imported</span>{t(", status as in the file (Draft when empty).")}
                  </p>
                </div>
              ) : (
                <div className="grid gap-5 lg:grid-cols-[1fr_17.5rem]">
                  <div>
                    <div className="grid grid-cols-2 gap-px overflow-hidden rounded-md border border-border bg-border sm:grid-cols-4">
                      {[
                        { l: t("Rows"), v: mapped.length },
                        { l: t("Will import"), v: toImport.length, tone: "text-foreground" },
                        { l: t("Duplicates"), v: existing ? dups.length : "…", tone: dups.length ? "text-flaky" : "", s: dupMode === "skip" ? "skipped" : "as copies" },
                        { l: t("Invalid"), v: blocked.length, tone: blocked.length ? "text-fail" : "", s: "skipped" },
                      ].map((k) => (
                        <div key={k.l} className="bg-surface px-4 py-3">
                          <div className="text-xs text-muted-foreground">{k.l}</div>
                          <div className={cn("tabular text-xl font-semibold", k.tone)}>{k.v}</div>
                          {k.s && <div className="text-2xs text-faint">{k.s}</div>}
                        </div>
                      ))}
                    </div>
                    <div className="mt-4 max-h-[13.75rem] space-y-1.5 overflow-y-auto">
                      {blocked.slice(0, 20).map((r) => (
                        <div key={r.line} className="flex items-start gap-2 rounded-md border border-fail/25 bg-fail/5 px-3 py-1.5 text-xs">
                          <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-fail" />
                          <span>{t("Row")}{" "}{r.line}: {r.problems.filter(isBlocking).join("; ")}</span>
                        </div>
                      ))}
                      {warnings.slice(0, 10).map((r) => (
                        <div key={r.line} className="flex items-start gap-2 rounded-md border border-border px-3 py-1.5 text-xs">
                          <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
                          <span>{t("Row")}{" "}{r.line}: {r.problems.join("; ")}</span>
                        </div>
                      ))}
                      {dups.length > 0 && (
                        <div className="flex items-start gap-2 rounded-md border border-flaky/25 bg-flaky/5 px-3 py-1.5 text-xs">
                          <Copy className="mt-0.5 size-3.5 shrink-0 text-flaky" />
                          <span>
                            {dups.slice(0, 5).map((d) => `“${d.input.title}”`).join(", ")}
                            {dups.length > 5 && t(" and {0} more", { 0: String(dups.length - 5) })}{" "}{t("already exist in")}{" "}{project.name}.
                          </span>
                        </div>
                      )}
                      {suiteMode === FROM_FILE && newSuites.length > 0 && (
                        <div className="flex items-start gap-2 rounded-md border border-border px-3 py-1.5 text-xs">
                          <FileSpreadsheet className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
                          <span>{t("New suites will be created:")}{" "}{newSuites.slice(0, 8).join(", ")}{newSuites.length > 8 && ` +${newSuites.length - 8}`}</span>
                        </div>
                      )}
                    </div>
                    {progress !== null && (
                      <div className="mt-5 space-y-1.5">
                        <div className="flex justify-between text-xs"><span className="flex items-center gap-1.5"><Loader2 className="size-3.5 animate-spin" />{" "}{t("Importing…")}</span><span className="tabular">{progress}%</span></div>
                        <Progress value={progress} />
                      </div>
                    )}
                  </div>
                  <div className="space-y-3">
                    <div className="grid gap-1.5">
                      <Label>{t("Suite")}</Label>
                      <Select value={suiteMode} onValueChange={setSuiteMode} disabled={progress !== null}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {hasSuiteCol && <SelectItem value={FROM_FILE}>{t("From the file’s Suite column")}</SelectItem>}
                          <SelectItem value={NO_SUITE}>{t("No suite")}</SelectItem>
                          {suiteOptions.map((s) => <SelectItem key={s.id} value={s.id}><span style={{ paddingLeft: s.depth * 12 }}>{t("All into “")}{s.name}”</span></SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid gap-1.5">
                      <Label>{t("Duplicates (same title)")}</Label>
                      <Select value={dupMode} onValueChange={(v) => setDupMode(v as "skip" | "copy")} disabled={progress !== null}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="skip">{t("Skip duplicates")}</SelectItem>
                          <SelectItem value="copy">{t("Import as copies")}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <p className="text-2xs text-faint">{t("All rows are saved in one go: if the server rejects one, nothing is imported.")}</p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          {step > 0 && !done && progress === null && (
            <Button variant="ghost" className="mr-auto" onClick={() => setStep((s) => s - 1)}><ArrowLeft />{" "}{t("Back")}</Button>
          )}
          {done ? (
            <Button onClick={() => onOpenChange(false)}>{t("Done")}</Button>
          ) : (
            <>
              <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={progress !== null}>{t("Cancel")}</Button>
              {step < 2 ? (
                <Button
                  onClick={() => {
                    if (step === 1 && !hasSuiteCol && suiteMode === FROM_FILE) setSuiteMode(NO_SUITE);
                    setStep((s) => s + 1);
                  }}
                  disabled={!canContinue}
                >
                  {t("Continue")}{" "}<ArrowRight />
                </Button>
              ) : (
                <Button onClick={() => void runImport()} disabled={progress !== null || !existing || !toImport.length}>
                  {progress !== null && <Loader2 className="animate-spin" />}{" "}{t("Import")}{" "}{toImport.length}{" "}{t("test")}{toImport.length === 1 ? "" : "s"}
                </Button>
              )}
            </>
          )}
        </DialogFooter>
        </>
        )}
      </DialogContent>
    </Dialog>
  );
}
