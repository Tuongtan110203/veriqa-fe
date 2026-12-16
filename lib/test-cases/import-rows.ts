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

/** Parse Markdown tables OR structured heading-based Markdown test cases into header + data rows. */
export function parseMarkdownTestCases(text: string): string[][] {
  const src = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").trim();
  const lines = src.split("\n");

  // 1. Check if it's a Markdown pipe table (first non-empty line starts with |)
  const firstNonEmpty = lines.find((l) => l.trim() !== "")?.trim() ?? "";
  if (firstNonEmpty.startsWith("|")) {
    const tableLines = lines.filter((l) => l.trim().startsWith("|"));
    const splitRow = (line: string) =>
      line
        .trim()
        .replace(/^\|/, "")
        .replace(/\|$/, "")
        .split("|")
        .map((c) => c.replace(/<br\s*\/?>/gi, "\n").trim());
    const rows = tableLines
      .filter((l) => !/^\|[\s:|-]+\|$/.test(l.trim()))
      .map(splitRow)
      .filter((r) => r.some((c) => c !== ""));
    if (rows.length >= 2) return rows;
  }

  // 2. Structured Markdown: ## Suite -> ### Test Case Title + bullet metadata + numbered steps
  const HEADER = ["Title", "Suite", "Module", "Priority", "Type", "Status", "Preconditions", "Steps", "Expected", "Tags", "Automated"];
  const out: string[][] = [HEADER];

  type Draft = {
    title: string;
    suite: string;
    module: string;
    priority: string;
    type: string;
    status: string;
    preconditions: string;
    steps: string[];
    expected: string[];
    tags: string;
    automated: string;
  };

  let currentSuite = "";
  let cur: Draft | null = null;
  let section: "none" | "preconditions" | "steps" | "expected" = "none";

  const flush = () => {
    if (!cur || !cur.title.trim()) return;
    out.push([
      cur.title.trim(),
      cur.suite,
      cur.module,
      cur.priority,
      cur.type,
      cur.status,
      cur.preconditions.trim(),
      cur.steps.join("\n"),
      cur.expected.join("\n"),
      cur.tags,
      cur.automated,
    ]);
    cur = null;
    section = "none";
  };

  const newDraft = (title: string): Draft => ({
    title,
    suite: currentSuite,
    module: "",
    priority: "",
    type: "",
    status: "",
    preconditions: "",
    steps: [],
    expected: [],
    tags: "",
    automated: "",
  });

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;

    // Suite heading: ## Suite: Name  or ## Name (when followed by ### cases)
    const h2 = /^##\s+(.+)$/.exec(line);
    if (h2 && !line.startsWith("###")) {
      flush();
      currentSuite = h2[1].replace(/^Suite:\s*/i, "").trim();
      continue;
    }

    // Test case heading: ### Title (strip optional [CODE] prefix)
    const h3 = /^###\s+(.+)$/.exec(line);
    if (h3) {
      flush();
      const title = h3[1].replace(/^\[[^\]]+\]\s*/, "").trim();
      cur = newDraft(title);
      continue;
    }

    // Sub-section inside a test case: #### Steps / #### Expected / #### Preconditions
    const h4 = /^####\s+(.+)$/.exec(line);
    if (h4 && cur) {
      const s = h4[1].toLowerCase();
      if (s.includes("precondition")) section = "preconditions";
      else if (s.includes("step")) section = "steps";
      else if (s.includes("expect")) section = "expected";
      continue;
    }

    if (!cur) continue;

    // Bullet metadata: - **Priority:** High  or  - Priority: High
    const meta = /^[-*]\s+\*{0,2}([A-Za-z ]+?)\*{0,2}:\*{0,2}\s*(.+)$/.exec(line);
    if (meta) {
      const k = meta[1].trim().toLowerCase();
      const v = meta[2].trim();
      if (k === "suite") cur.suite = v;
      else if (k === "module") cur.module = v;
      else if (k === "priority") cur.priority = v;
      else if (k === "type") cur.type = v;
      else if (k === "status") cur.status = v;
      else if (k === "preconditions" || k === "precondition") cur.preconditions = v;
      else if (k === "tags" || k === "tag") cur.tags = v;
      else if (k === "automated") cur.automated = v;
      continue;
    }

    // Numbered step: "1. Action -> Expected" or "1. Action | Expected"
    const stepLine = /^\d+\.\s+(.+)$/.exec(line);
    if (stepLine) {
      const content = stepLine[1].trim();
      if (section === "expected") {
        cur.expected.push(content);
      } else {
        const parts = content.split(/\s*(?:->|=>|→|\|)\s*/);
        cur.steps.push(parts[0]?.trim() ?? content);
        if (parts[1]) cur.expected.push(parts[1].trim());
      }
      continue;
    }

    if (section === "preconditions") {
      cur.preconditions = cur.preconditions ? `${cur.preconditions}\n${line}` : line;
    }
  }
  flush();

  if (out.length < 2) {
    throw new Error("Could not find test cases in Markdown. Use a Markdown table or ### headings for each test case.");
  }
  return out;
}

/** First sheet of a .xlsx, or a .csv/.tsv/.md/.markdown, as rows of trimmed strings. */
export async function readSpreadsheet(file: File): Promise<string[][]> {
  if (/\.(md|markdown)$/i.test(file.name)) return parseMarkdownTestCases(await file.text());
  if (/\.(csv|tsv|txt)$/i.test(file.name)) return parseCsv(await file.text());
  if (!/\.xlsx$/i.test(file.name)) throw new Error("Use a .csv, .xlsx, or .md file (old .xls files: save as .xlsx first).");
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
