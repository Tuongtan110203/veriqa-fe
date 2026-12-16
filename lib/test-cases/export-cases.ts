import { API_URL } from "@/lib/api/client";
import type { ApiProject } from "@/lib/api/projects.api";
import type { CaseRow } from "./case-row";

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadCsv(project: ApiProject, rows: CaseRow[]) {
  const header = ["ID", "Title", "Suite", "Module", "Priority", "Type", "Status", "Last result", "Automated", "Owner", "Tags", "Updated"];
  const body = rows.map((r) => [
    r.code,
    r.title,
    r.suiteName ?? "",
    r.module,
    r.priority,
    r.type,
    r.status,
    r.lastResult,
    r.automated ? "Yes" : "No",
    r.owner,
    r.tags.join(", "),
    r.updatedAt,
  ]);
  const csv = [header, ...body].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
  triggerDownload(
    new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }),
    `veriqa-${project.key.toLowerCase()}-test-cases-${rows.length}.csv`,
  );
}

export function downloadMarkdown(project: ApiProject, rows: CaseRow[]) {
  const bySuite = new Map<string, CaseRow[]>();
  for (const r of rows) {
    const key = r.suiteName || "General";
    const list = bySuite.get(key) ?? [];
    list.push(r);
    bySuite.set(key, list);
  }

  const lines: string[] = [`# ${project.name} (${project.key}) — Test Cases`, ""];
  for (const [suite, list] of bySuite.entries()) {
    lines.push(`## ${suite}`, "");
    for (const r of list) {
      lines.push(`### [${r.code}] ${r.title}`);
      lines.push(`- **Priority:** ${r.priority}`);
      lines.push(`- **Type:** ${r.type}`);
      lines.push(`- **Status:** ${r.status}`);
      if (r.module) lines.push(`- **Module:** ${r.module}`);
      if (r.tags.length) lines.push(`- **Tags:** ${r.tags.join(", ")}`);
      lines.push(`- **Automated:** ${r.automated ? "Yes" : "No"}`);
      lines.push("");
    }
  }

  triggerDownload(
    new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" }),
    `veriqa-${project.key.toLowerCase()}-test-cases-${rows.length}.md`,
  );
}

export async function downloadExcel(project: ApiProject, rows: CaseRow[]) {
  const res = await fetch(`${API_URL}/projects/${project.id}/test-cases/export`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ids: rows.map((r) => r.id),
      projectKey: project.key,
    }),
  });
  if (!res.ok) throw new Error(`Export failed (${res.status})`);
  const blob = await res.blob();
  triggerDownload(blob, `veriqa-${project.key.toLowerCase()}-test-cases-${rows.length}.xlsx`);
}
