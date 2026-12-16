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

async function exportViaBackend(project: ApiProject, rows: CaseRow[], format: "csv" | "md" | "xlsx") {
  const res = await fetch(`${API_URL}/projects/${project.id}/test-cases/export`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ids: rows.map((r) => r.id),
      projectKey: project.key,
      format,
    }),
  });
  if (!res.ok) throw new Error(`Export failed (${res.status})`);
  const blob = await res.blob();
  const ext = format === "md" ? "md" : format === "csv" ? "csv" : "xlsx";
  triggerDownload(blob, `veriqa-${project.key.toLowerCase()}-test-cases-${rows.length}.${ext}`);
}

export function downloadCsv(project: ApiProject, rows: CaseRow[]) {
  return exportViaBackend(project, rows, "csv");
}

export function downloadMarkdown(project: ApiProject, rows: CaseRow[]) {
  return exportViaBackend(project, rows, "md");
}

export function downloadExcel(project: ApiProject, rows: CaseRow[]) {
  return exportViaBackend(project, rows, "xlsx");
}
