"use client";
/**
 * Phase 1 — shared helpers for the Test Cases screens: API enum ↔ UI label mapping, the row model the
 * tables render, the suite tree, Markdown/Gherkin text for a case, the selected project, and CSV/Excel parsing.
 */
import * as React from "react";
import type {
  ApiCaseStatus,
  ApiPriority,
  ApiProject,
  ApiRevision,
  ApiStep,
  ApiSuite,
  ApiTestCase,
  ApiTestCaseDetail,
  ApiTestResult,
  ApiTestType,
  TestCaseInput,
} from "@/lib/api/endpoints";
import { useSession } from "@/lib/session";
import { useWorkspaceProjects } from "@/lib/use-projects";
import type { CaseStatus, Priority, TestResult, TestType } from "@/lib/types";

/* ───────── enum ↔ label ───────── */

const invert = <K extends string, V extends string>(m: Record<K, V>) =>
  Object.fromEntries(Object.entries(m).map(([k, v]) => [v, k])) as Record<V, K>;

export const PRIORITY_LABEL: Record<ApiPriority, Priority> = { critical: "Critical", high: "High", medium: "Medium", low: "Low" };
export const TYPE_LABEL: Record<ApiTestType, TestType> = {
  functional: "Functional",
  regression: "Regression",
  smoke: "Smoke",
  api: "API",
  ui: "UI",
  e2e: "E2E",
  performance: "Performance",
  security: "Security",
};
export const STATUS_LABEL: Record<ApiCaseStatus, CaseStatus> = { draft: "Draft", in_review: "In Review", active: "Active", deprecated: "Deprecated" };
export const RESULT_LABEL: Record<ApiTestResult, TestResult> = { passed: "Passed", failed: "Failed", flaky: "Flaky", skipped: "Skipped", not_run: "Not run" };

export const PRIORITY_VALUE = invert(PRIORITY_LABEL);
export const TYPE_VALUE = invert(TYPE_LABEL);
export const STATUS_VALUE = invert(STATUS_LABEL);
export const RESULT_VALUE = invert(RESULT_LABEL);

export const PRIORITIES = Object.keys(PRIORITY_LABEL) as ApiPriority[];
export const TYPES = Object.keys(TYPE_LABEL) as ApiTestType[];
export const STATUSES: ApiCaseStatus[] = ["active", "draft", "in_review", "deprecated"];
export const RESULTS = Object.keys(RESULT_LABEL) as ApiTestResult[];

/* ───────── row model ───────── */

export type CaseRow = {
  id: string;
  code: string;
  title: string;
  module: string;
  suiteId: string | null;
  suiteName: string | null;
  priority: Priority;
  type: TestType;
  status: CaseStatus;
  lastResult: TestResult;
  automated: boolean;
  ownerId: string | null;
  owner: string;
  tags: string[];
  stepCount: number;
  updatedAt: string;
  api: ApiTestCase;
};

export function toRow(c: ApiTestCase): CaseRow {
  return {
    id: c.id,
    code: c.code,
    title: c.title,
    module: c.module ?? "",
    suiteId: c.suite?.id ?? null,
    suiteName: c.suite?.name ?? null,
    priority: PRIORITY_LABEL[c.priority],
    type: TYPE_LABEL[c.type],
    status: STATUS_LABEL[c.status],
    lastResult: RESULT_LABEL[c.lastResult],
    automated: c.automated,
    ownerId: c.owner?.id ?? null,
    owner: c.owner?.name ?? "Unassigned",
    tags: c.tags,
    stepCount: c.stepCount,
    updatedAt: c.updatedAt,
    api: c,
  };
}

/** "Just now", "5m ago", "3h ago", "2d ago", "4w ago", then a date. */
export function timeAgo(iso: string | null | undefined, now = Date.now()) {
  if (!iso) return "—";
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 45) return "Just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  if (d < 7) return `${d}d ago`;
  if (d < 35) return `${Math.round(d / 7)}w ago`;
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

/* ───────── suite tree ───────── */

export type SuiteNode = ApiSuite & { children: SuiteNode[]; depth: number; total: number };

/** Nested tree ordered by position; `total` = cases in the suite and all its sub-suites. */
export function buildSuiteTree(suites: ApiSuite[]): SuiteNode[] {
  const byParent = new Map<string | null, ApiSuite[]>();
  for (const s of suites) {
    const k = s.parentId && suites.some((x) => x.id === s.parentId) ? s.parentId : null;
    byParent.set(k, [...(byParent.get(k) ?? []), s]);
  }
  const make = (parent: string | null, depth: number): SuiteNode[] =>
    (byParent.get(parent) ?? [])
      .sort((a, b) => a.position - b.position || a.name.localeCompare(b.name))
      .map((s) => {
        const children = make(s.id, depth + 1);
        return { ...s, children, depth, total: s.caseCount + children.reduce((n, c) => n + c.total, 0) };
      });
  return make(null, 0);
}

export function flattenTree(nodes: SuiteNode[]): SuiteNode[] {
  return nodes.flatMap((n) => [n, ...flattenTree(n.children)]);
}

/* ───────── text formats ───────── */

type CaseText = { title: string; module: string | null; preconditions: string; steps: ApiStep[]; tags: string[] };

export function toMarkdown(t: CaseText) {
  const lines = [`### Preconditions`, `- ${t.preconditions || "—"}`, ``, `### Steps`];
  t.steps.forEach((s, i) => {
    lines.push(`${i + 1}. ${s.action}${s.data ? ` — data: \`${s.data}\`` : ""}`);
    lines.push(`   - *Expected:* ${s.expected}`);
  });
  return lines.join("\n");
}

export function toGherkin(t: CaseText) {
  const out = [`Feature: ${t.module || "Feature"}`, ``];
  if (t.tags.length) out.push(`  ${t.tags.map((x) => "@" + x).join(" ")}`);
  out.push(`  Scenario: ${t.title}`);
  if (t.preconditions) out.push(`    Given ${t.preconditions.replace(/\.$/, "")}`);
  t.steps.forEach((s, i) => out.push(`    ${i === 0 ? "When" : "And"} ${s.action.replace(/^\w/, (c) => c.toLowerCase())}${s.data ? ` "${s.data}"` : ""}`));
  t.steps.forEach((s, i) => s.expected && out.push(`    ${i === 0 ? "Then" : "And"} ${s.expected.replace(/^\w/, (c) => c.toLowerCase())}`));
  return out.join("\n");
}

/**
 * Reads back the Markdown that toMarkdown() writes (### Preconditions / ### Steps / "1. action — data: `x`" /
 * "- *Expected:* y"). Returns null when the text has another shape — then it is saved as free Markdown.
 */
export function parseMarkdownSteps(md: string): { preconditions: string; steps: ApiStep[] } | null {
  const lines = md.split("\n");
  let section: "pre" | "steps" | null = null;
  const pre: string[] = [];
  const steps: ApiStep[] = [];
  for (const raw of lines) {
    const l = raw.trimEnd();
    if (/^###\s+preconditions/i.test(l)) { section = "pre"; continue; }
    if (/^###\s+steps/i.test(l)) { section = "steps"; continue; }
    if (!l.trim()) continue;
    if (section === "pre") {
      pre.push(l.replace(/^-\s+/, "").trim());
      continue;
    }
    if (section !== "steps") return null;
    const num = l.match(/^\d+\.\s+(.*)$/);
    if (num) {
      const m = num[1].match(/^(.*?)\s+—\s+data:\s+`(.*)`\s*$/);
      steps.push({ action: (m ? m[1] : num[1]).trim(), data: m ? m[2] : null, expected: "" });
      continue;
    }
    const exp = l.match(/^\s+-\s+\*Expected:\*\s*(.*)$/i);
    if (exp && steps.length) {
      steps[steps.length - 1].expected = exp[1].trim();
      continue;
    }
    return null;
  }
  if (!steps.length) return null;
  const preconditions = pre.join(" ").trim();
  return { preconditions: preconditions === "—" ? "" : preconditions, steps };
}

/** The text shown for a case: its own body when it is written as Markdown/Gherkin, else generated from steps. */
export function caseText(c: ApiTestCaseDetail, view: "classic" | "bdd") {
  if (view === "bdd") return c.format === "gherkin" && c.body ? c.body : toGherkin(c);
  return c.format === "markdown" && c.body ? c.body : toMarkdown(c);
}

/* ───────── selected project ───────── */

const PROJECT_KEY = (ws: string) => `veriqa.testCases.project.${ws}`;

/** Projects of the workspace + the one the Test Cases screens work on (remembered per workspace). */
export function useTestProject(preferred?: string | null) {
  const { workspace } = useSession();
  const { projects, loading, error } = useWorkspaceProjects();
  const [chosen, setChosen] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!workspace || !projects?.length) return;
    let stored: string | null = null;
    try {
      stored = localStorage.getItem(PROJECT_KEY(workspace.id));
    } catch {
      /* storage blocked */
    }
    setChosen((cur) => {
      for (const id of [preferred, cur, stored])
        if (id && projects.some((p) => p.id === id)) return id;
      return projects[0]!.id;
    });
  }, [workspace, projects, preferred]);

  const select = React.useCallback(
    (id: string) => {
      setChosen(id);
      try {
        if (workspace) localStorage.setItem(PROJECT_KEY(workspace.id), id);
      } catch {
        /* storage blocked */
      }
    },
    [workspace],
  );

  const project: ApiProject | null = projects?.find((p) => p.id === chosen) ?? null;
  return { projects: projects ?? [], project, select, loading, error };
}

/* ───────── CSV / Excel import ───────── */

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
const splitLines = (s: string) =>
  s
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
        preconditions: get(r, "preconditions").slice(0, 5000) || undefined,
        automated: ["yes", "y", "true", "1", "automated", "x", "có"].includes(auto),
        tags: tags.map((t) => t.slice(0, 40)),
        steps: actions.slice(0, 100).map((a, k) => ({ action: a.slice(0, 2000), expected: (expected[k] ?? "").slice(0, 2000) })),
      },
    };
  });
}

/** Rows with blocking problems (title) can't be imported; priority problems are warnings. */
export const isBlocking = (p: string) => !p.startsWith("Unknown priority");

/* ───────── edit history ───────── */


export type RevisionChange = { label: string; from?: string; to?: string; note?: string };

const short = (s: unknown, n = 60) => {
  const t = typeof s === "string" ? s.trim() : "";
  if (!t) return "—";
  return t.length > n ? `${t.slice(0, n - 1)}…` : t;
};

/**
 * What changed in revision `r` compared with the version before it (`prev`, newest-first list → index + 1):
 * old → new values for simple fields, +/− for tags, step counts for steps. Ids are named through `names`.
 */
export function diffRevision(
  r: ApiRevision,
  prev: ApiRevision | undefined,
  names: { suite: (id: string) => string | undefined; user: (id: string) => string | undefined },
): RevisionChange[] {
  const a = (prev?.snapshot ?? {}) as Record<string, unknown>;
  const b = r.snapshot as unknown as Record<string, unknown>;
  const label = (map: Record<string, string>, v: unknown) => (typeof v === "string" ? (map[v] ?? v) : "—");
  const suite = (v: unknown) => (typeof v === "string" ? (names.suite(v) ?? "deleted suite") : "No suite");
  const user = (v: unknown) => (typeof v === "string" ? (names.user(v) ?? "former member") : "Unassigned");
  const out: RevisionChange[] = [];
  for (const f of r.changedFields) {
    if (f === "created" || f === "deleted" || f === "restored") continue;
    const from = a[f];
    const to = b[f];
    switch (f) {
      case "priority":
        out.push({ label: "Priority", from: label(PRIORITY_LABEL, from), to: label(PRIORITY_LABEL, to) });
        break;
      case "type":
        out.push({ label: "Type", from: label(TYPE_LABEL, from), to: label(TYPE_LABEL, to) });
        break;
      case "status":
        out.push({ label: "Status", from: label(STATUS_LABEL, from), to: label(STATUS_LABEL, to) });
        break;
      case "suiteId":
        out.push({ label: "Suite", from: suite(from), to: suite(to) });
        break;
      case "ownerId":
        out.push({ label: "Owner", from: user(from), to: user(to) });
        break;
      case "automated":
        out.push({ label: "Automation", from: from ? "Automated" : "Manual", to: to ? "Automated" : "Manual" });
        break;
      case "title":
      case "module":
        out.push({ label: f === "title" ? "Title" : "Module", from: short(from), to: short(to) });
        break;
      case "format":
        out.push({ label: "Format", from: String(from ?? "—"), to: String(to ?? "—") });
        break;
      case "tags": {
        const was = new Set((from as string[] | undefined) ?? []);
        const now = new Set((to as string[] | undefined) ?? []);
        const added = [...now].filter((t) => !was.has(t)).map((t) => `+${t}`);
        const removed = [...was].filter((t) => !now.has(t)).map((t) => `−${t}`);
        out.push({ label: "Tags", note: [...added, ...removed].join(" ") || "edited" });
        break;
      }
      case "steps": {
        const n0 = ((from as unknown[] | undefined) ?? []).length;
        const n1 = ((to as unknown[] | undefined) ?? []).length;
        out.push(prev && n0 !== n1 ? { label: "Steps", from: `${n0}`, to: `${n1} steps` } : { label: "Steps", note: "edited" });
        break;
      }
      case "preconditions":
        out.push({ label: "Preconditions", note: "edited" });
        break;
      case "body":
        out.push({ label: "Description", note: "edited" });
        break;
      default:
        out.push({ label: f, note: "changed" });
    }
  }
  return out;
}
