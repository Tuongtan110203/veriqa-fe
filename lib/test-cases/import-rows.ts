/** CSV / Excel import: read the file, guess column → field, map rows to API inputs with per-row problems. */
import type { ApiCaseStatus, ApiPriority, ApiTestType, TestCaseInput } from "@/lib/api/test-management.api";
import { TYPE_LABEL, TYPES } from "./labels";

/** RFC 4180-ish: quotes, "" escapes, commas/semicolons/tabs, CRLF. Delimiter is guessed from the header line. */
export function parseCsv(text: string): string[][] {
  const src = text.replace(/^﻿/, "");
  const head = src.slice(0, src.indexOf("\n") === -1 ? undefined : src.indexOf("\n"));
  const delim = [",", ";", "\t"].map((d) => [d, head.split(d).length] as const).sort((a, b) => b[1] - a[1])[0][0];
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"' && cell === "") quoted = true;
    else if (ch === delim) { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += ch;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

/** First sheet of a .xlsx, or a .csv/.tsv, as rows of trimmed strings. */
export async function readSpreadsheet(file: File): Promise<string[][]> {
  if (/\.(csv|tsv|txt)$/i.test(file.name)) return parseCsv(await file.text());
  if (!/\.xlsx$/i.test(file.name)) throw new Error("Use a .csv or .xlsx file (old .xls files: save as .xlsx first).");
  const { readSheet } = await import("read-excel-file/browser");
  const data = await readSheet(file);
  return data
    .map((r) => r.map((c) => (c === null || c === undefined ? "" : c instanceof Date ? c.toISOString().slice(0, 10) : String(c)).trim()))
    .filter((r) => r.some((c) => c !== ""));
}

export const IMPORT_FIELDS = [
  "title",
  "suite",
  "module",
  "priority",
  "type",
  "status",
  "preconditions",
  "steps",
  "expected",
  "tags",
  "automated",
] as const;
export type ImportField = (typeof IMPORT_FIELDS)[number] | "ignore";
export const IMPORT_FIELD_LABEL: Record<ImportField, string> = {
  title: "Title",
  suite: "Suite",
  module: "Module",
  priority: "Priority",
  type: "Type",
  status: "Status",
  preconditions: "Preconditions",
  steps: "Steps (one per line)",
  expected: "Expected results (one per line)",
  tags: "Tags",
  automated: "Automated",
  ignore: "— Ignore —",
};

/** Header → field, by common names in Veriqa/Testomat/Jira/TestRail exports (EN + VI). */
export function guessField(header: string): ImportField {
  const h = header.toLowerCase().replace(/[^a-z0-9à-ỹ]+/g, " ").trim();
  const rules: [ImportField, RegExp][] = [
    ["title", /^(title|summary|name|test name|test case|tiêu đề|tên)/],
    ["suite", /(suite|folder|section|path|thư mục)/],
    ["module", /^(module|component|area|feature|chức năng)/],
    ["priority", /(priority|severity|ưu tiên)/],
    ["type", /^(type|test type|loại)/],
    ["status", /^(status|state|trạng thái)/],
    ["preconditions", /(precondition|pre condition|prerequisite|điều kiện)/],
    ["expected", /(expected|kết quả)/],
    ["steps", /(step|action|bước)/],
    ["tags", /(tag|label)/],
    ["automated", /(automat|tự động)/],
  ];
  return rules.find(([, re]) => re.test(h))?.[0] ?? "ignore";
}

const pick = <T extends string>(raw: string, map: Record<string, T>): T | undefined => {
  const k = raw.trim().toLowerCase();
  return map[k];
};
const PRIORITY_IN: Record<string, ApiPriority> = {
  critical: "critical", highest: "critical", blocker: "critical", "4 - must test": "critical", p0: "critical", "1": "critical",
  high: "high", major: "high", "3 - high": "high", p1: "high", "2": "high",
  medium: "medium", normal: "medium", "2 - medium": "medium", p2: "medium", "3": "medium",
  low: "low", minor: "low", lowest: "low", trivial: "low", "1 - low": "low", p3: "low", "4": "low",
};
const TYPE_IN: Record<string, ApiTestType> = Object.fromEntries(
  TYPES.flatMap((t) => [[t, t], [TYPE_LABEL[t].toLowerCase(), t]]),
);
const STATUS_IN: Record<string, ApiCaseStatus> = {
  draft: "draft", new: "draft", "in review": "in_review", in_review: "in_review", review: "in_review",
  active: "active", ready: "active", approved: "active", deprecated: "deprecated", obsolete: "deprecated",
};
const unescapeNewlines = (s: string) => s.replace(/\\r\\n|\\n|\\r/g, "\n");
const splitLines = (s: string) =>
  unescapeNewlines(s)
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*(\d+[.)]|[-*•])\s*/, "").trim())
    .filter(Boolean);

export type ImportRow = { input: TestCaseInput; suite: string | null; line: number; problems: string[] };

/** Spreadsheet rows (first = header) → API inputs, with per-row problems the user must fix or skip. */
export function mapImportRows(rows: string[][], mapping: ImportField[]): ImportRow[] {
  const col = (f: ImportField) => mapping.indexOf(f);
  const get = (r: string[], f: ImportField) => (col(f) >= 0 ? (r[col(f)] ?? "").trim() : "");
  return rows.slice(1).map((r, i) => {
    const problems: string[] = [];
    const title = get(r, "title");
    if (title.length < 3) problems.push("Title needs at least 3 characters");
    if (title.length > 300) problems.push("Title is longer than 300 characters");
    const actions = splitLines(get(r, "steps"));
    const expected = splitLines(get(r, "expected"));
    if (actions.length > 100) problems.push("More than 100 steps");
    const rawPriority = get(r, "priority");
    const priority = rawPriority ? pick(rawPriority, PRIORITY_IN) : undefined;
    if (rawPriority && !priority) problems.push(`Unknown priority “${rawPriority}” (set to Medium)`);
    const rawType = get(r, "type");
    const type = rawType ? pick(rawType, TYPE_IN) : undefined;
    const rawStatus = get(r, "status");
    const status = rawStatus ? pick(rawStatus, STATUS_IN) : undefined;
    const tags = [...new Set(get(r, "tags").split(/[,;|\s]+/).map((t) => t.replace(/^[#@]/, "").trim()).filter(Boolean))].slice(0, 20);
    const auto = get(r, "automated").toLowerCase();
    const module = get(r, "module");
    return {
      line: i + 2,
      suite: get(r, "suite").split(/\s*[/>]\s*/).filter(Boolean).pop() ?? null,
      problems,
      input: {
        title: title.slice(0, 300),
        module: module ? module.slice(0, 80) : undefined,
        priority: priority ?? "medium",
        type: type ?? "functional",
        status: status ?? "draft",
        preconditions: unescapeNewlines(get(r, "preconditions")).slice(0, 5000) || undefined,
        automated: ["yes", "y", "true", "1", "automated", "x", "có"].includes(auto),
        tags: tags.map((t) => t.slice(0, 40)),
        steps: actions.slice(0, 100).map((a, k) => ({ action: a.slice(0, 2000), expected: (expected[k] ?? "").slice(0, 2000) })),
      },
    };
  });
}

/** Rows with blocking problems (title) can't be imported; priority problems are warnings. */
export const isBlocking = (p: string) => !p.startsWith("Unknown priority");
