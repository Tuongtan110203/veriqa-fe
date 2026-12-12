/** A case as Markdown or Gherkin text, and parsing the generated Markdown back into steps. */
import type { ApiStep, ApiTestCaseDetail } from "@/lib/api/test-management.api";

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
