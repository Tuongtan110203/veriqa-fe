/**
 * Run report as a real PDF, built in the browser with @react-pdf/renderer (loaded on demand):
 * selectable text, Vietnamese via the bundled Be Vietnam Pro font, evidence images embedded.
 */
import type { ApiRunReport } from "@/lib/api/executions.api";
import { runResultsApi, runsApi } from "@/lib/api/executions.api";
import type { ApiTestResult } from "@/lib/api/test-management.api";
import { formatMs } from "@/lib/executions/labels";
import { formatDateTime, t } from "@/lib/i18n";
import { ENV_LABEL } from "@/lib/projects/use-workspace-projects";
import { PRIORITY_LABEL } from "@/lib/test-cases/labels";

const STATUS: Record<ApiTestResult, { label: string; fg: string; bg: string }> = {
  passed: { label: "Passed", fg: "#15803d", bg: "#dcfce7" },
  failed: { label: "Failed", fg: "#b91c1c", bg: "#fee2e2" },
  blocked: { label: "Blocked", fg: "#b45309", bg: "#fef3c7" },
  retest: { label: "Retest", fg: "#1d4ed8", bg: "#dbeafe" },
  skipped: { label: "Skipped", fg: "#475569", bg: "#f1f5f9" },
  flaky: { label: "Flaky", fg: "#b45309", bg: "#fef3c7" },
  not_run: { label: "Untested", fg: "#64748b", bg: "#f8fafc" },
};
const ORDER: ApiTestResult[] = ["passed", "failed", "blocked", "retest", "skipped", "not_run"];
const PROBLEMS: ApiTestResult[] = ["failed", "blocked", "retest"];
const MAX_IMAGES = 40;
const MAX_IMAGE_BYTES = 6 * 1024 * 1024;

const fmt = (iso: string | null | undefined) => formatDateTime(iso);

export function reportFileName(r: Pick<ApiRunReport, "project" | "run">, ext: string) {
  const slug =
    r.run.name
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/đ/gi, "d")
      .replace(/[^a-z0-9]+/gi, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 50) || "run";
  return `${r.project?.key ?? "run"}-run-${r.run.number}-${slug}.${ext}`;
}

/** Evidence image → data URL the PDF can embed (PNG/JPEG as is, other formats redrawn as PNG). */
async function imageData(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, { credentials: "include" });
    if (!res.ok) return null;
    const blob = await res.blob();
    if (blob.size > MAX_IMAGE_BYTES) return null;
    if (blob.type === "image/png" || blob.type === "image/jpeg")
      return await new Promise<string>((ok, bad) => {
        const fr = new FileReader();
        fr.onload = () => ok(fr.result as string);
        fr.onerror = bad;
        fr.readAsDataURL(blob);
      });
    const bmp = await createImageBitmap(blob);
    const canvas = document.createElement("canvas");
    canvas.width = bmp.width;
    canvas.height = bmp.height;
    canvas.getContext("2d")!.drawImage(bmp, 0, 0);
    return canvas.toDataURL("image/png");
  } catch {
    return null;
  }
}

export async function downloadRunPdf(projectId: string, runId: string) {
  const [data, pdf] = await Promise.all([runsApi.report(projectId, runId), import("@react-pdf/renderer")]);
  const { Document, Page, Text, View, Image, Font, StyleSheet, pdf: render } = pdf;

  // react-pdf fetches fonts itself and needs absolute URLs.
  const font = (file: string) => `${window.location.origin}/fonts/${file}`;
  Font.register({
    family: "BeVietnamPro",
    fonts: [
      { src: font("BeVietnamPro-Regular.ttf") },
      { src: font("BeVietnamPro-SemiBold.ttf"), fontWeight: 600 },
      { src: font("BeVietnamPro-Bold.ttf"), fontWeight: 700 },
    ],
  });
  // Long unbroken strings (URLs, ids, "aaaa…") must wrap: let the layout break them anywhere.
  Font.registerHyphenationCallback((word) => (word.length > 18 ? Array.from(word) : [word]));

  const { run, project, summary, results } = data;
  const problems = results.filter((r) => PROBLEMS.includes(r.status));

  // embed evidence images of the problem tests (bounded)
  const images = new Map<string, { name: string; src: string }[]>();
  let budget = MAX_IMAGES;
  for (const r of problems) {
    const list: { name: string; src: string }[] = [];
    for (const a of r.attachments.filter((x) => x.contentType.startsWith("image/"))) {
      if (budget <= 0) break;
      const src = await imageData(runResultsApi.fileUrl(projectId, run.id, r.id, a.id));
      if (src) {
        list.push({ name: a.name, src });
        budget--;
      }
    }
    images.set(r.id, list);
  }

  const s = StyleSheet.create({
    page: { fontFamily: "BeVietnamPro", fontSize: 9, color: "#18181b", paddingTop: 32, paddingBottom: 40, paddingHorizontal: 34, lineHeight: 1.4 },
    eyebrow: { fontSize: 7.5, fontWeight: 700, color: "#6366f1", letterSpacing: 0.8 },
    h1: { fontSize: 17, fontWeight: 700, marginTop: 3, lineHeight: 1.3 },
    muted: { color: "#71717a" },
    faint: { color: "#a1a1aa" },
    h2: { fontSize: 11.5, fontWeight: 700, marginBottom: 8 },
    section: { borderTopWidth: 1, borderTopColor: "#e4e4e7", paddingTop: 12, marginTop: 12 },
    grid3: { flexDirection: "row", flexWrap: "wrap", marginTop: 10 },
    cell3: { width: "33.3%", marginBottom: 6 },
    tile: { flex: 1, borderWidth: 1, borderColor: "#e4e4e7", borderRadius: 6, padding: 7, marginRight: 6 },
    card: { borderWidth: 1, borderColor: "#e4e4e7", borderRadius: 6, padding: 10, marginBottom: 10 },
    row: { flexDirection: "row" },
    th: { fontSize: 7.5, color: "#a1a1aa", paddingVertical: 3, borderBottomWidth: 1, borderBottomColor: "#e4e4e7" },
    td: { paddingVertical: 4, borderBottomWidth: 1, borderBottomColor: "#f4f4f5", paddingRight: 6 },
    footer: { position: "absolute", bottom: 16, fontSize: 7, color: "#a1a1aa", lineHeight: 1 },
  });

  const Pill = ({ status }: { status: ApiTestResult }) => (
    <Text style={{ alignSelf: "flex-start", fontSize: 7.5, fontWeight: 600, color: STATUS[status].fg, backgroundColor: STATUS[status].bg, paddingHorizontal: 5, paddingVertical: 1.5, borderRadius: 8 }}>
      {STATUS[status].label}
    </Text>
  );
  const runLabel = run.status === "running" || run.status === "queued" ? "In progress" : run.status === "passed" ? "Passed" : run.status === "failed" ? "Failed" : "Cancelled";
  const runColor = run.status === "failed" ? STATUS.failed : run.status === "passed" ? STATUS.passed : STATUS.retest;
  const counts: Record<string, number> = { passed: run.passed, failed: run.failed, blocked: run.blocked, retest: run.retest, skipped: run.skipped, not_run: run.untested };
  const generated = fmt(new Date().toISOString());

  const doc = (
    <Document title={`Run #${run.number} — ${run.name}`} author="Veriqa" creator="Veriqa">
      <Page size="A4" style={s.page} wrap>
        {/* repeated on every page (fixed elements go first so they are laid out on each page) */}
        {/* Static footer: react-pdf 4.9's `render` (page numbers) draws nothing with our custom font. */}
        <Text style={[s.footer, { left: 34, right: 34 }]} fixed>{`Veriqa · Run #${run.number} · ${project?.key ?? ""} · generated ${generated}`}</Text>
        {/* header */}
        <View style={[s.row, { justifyContent: "space-between" }]}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={s.eyebrow}>VERIQA · TEST RUN REPORT</Text>
            <Text style={s.h1}>{`#${run.number}  ${run.name}`}</Text>
            {project && <Text style={[s.muted, { marginTop: 2 }]}>{`${project.name} (${project.key})`}</Text>}
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={{ fontSize: 8.5, fontWeight: 700, color: runColor.fg, backgroundColor: runColor.bg, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 9 }}>{runLabel}</Text>
            <Text style={[s.faint, { fontSize: 7, marginTop: 3 }]}>Generated {generated}</Text>
          </View>
        </View>
        <View style={s.grid3}>
          {[
            ["Environment", ENV_LABEL[run.environment]],
            ["Build", run.build ?? "—"],
            ["Started by", run.createdBy?.name ?? "—"],
            ["Started", fmt(run.startedAt ?? run.createdAt)],
            ["Finished", fmt(run.finishedAt)],
            ["Duration", formatMs(run.durationMs)],
          ].map(([k, v]) => (
            <View key={k} style={s.cell3}>
              <Text style={[s.faint, { fontSize: 7.5 }]}>{k}</Text>
              <Text style={{ fontWeight: 600 }}>{v}</Text>
            </View>
          ))}
        </View>
        {run.description ? (
          <Text style={{ backgroundColor: "#fafafa", padding: 7, borderRadius: 4, color: "#3f3f46" }}>{run.description}</Text>
        ) : null}

        {/* summary */}
        <View style={s.section} wrap={false}>
          <Text style={s.h2}>Summary</Text>
          <View style={s.row}>
            {[
              ["Tests", String(run.total)],
              ["Executed", `${summary.executed} (${run.progress ?? 0}%)`],
              ["Pass rate", summary.passRate === null ? "—" : `${summary.passRate}%`],
              ["Problems", String(run.failed + run.blocked + run.retest)],
            ].map(([k, v]) => (
              <View key={k} style={s.tile}>
                <Text style={[s.faint, { fontSize: 7.5 }]}>{k}</Text>
                <Text style={{ fontSize: 14, fontWeight: 700 }}>{v}</Text>
              </View>
            ))}
          </View>
          <View style={[s.row, { height: 7, marginTop: 10, borderRadius: 4, overflow: "hidden", backgroundColor: "#e4e4e7" }]}>
            {ORDER.filter((k) => counts[k]).map((k) => (
              <View key={k} style={{ width: `${(100 * counts[k]!) / Math.max(1, run.total)}%`, backgroundColor: k === "not_run" ? "#e4e4e7" : STATUS[k].fg }} />
            ))}
          </View>
          <View style={[s.row, { flexWrap: "wrap", marginTop: 5 }]}>
            {ORDER.map((k) => (
              <View key={k} style={[s.row, { alignItems: "center", marginRight: 12 }]}>
                <View style={{ width: 6, height: 6, borderRadius: 1, marginRight: 3, backgroundColor: k === "not_run" ? "#d4d4d8" : STATUS[k].fg }} />
                <Text>
                  {STATUS[k].label} <Text style={{ fontWeight: 700 }}>{counts[k]}</Text>
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* problems */}
        {problems.length > 0 && (
          <View style={s.section}>
            <Text style={s.h2} minPresenceAhead={80}>Failed, blocked &amp; retest ({problems.length})</Text>
            {problems.map((r) => {
              const imgs = images.get(r.id) ?? [];
              const others = r.attachments.filter((a) => !a.contentType.startsWith("image/"));
              return (
                <View key={r.id} style={s.card}>
                  <View style={[s.row, { justifyContent: "space-between" }]} wrap={false} minPresenceAhead={60}>
                    <View style={{ flex: 1, paddingRight: 8 }}>
                      <Text style={[s.faint, { fontSize: 7.5 }]}>
                        {[r.caseCode, r.suiteName, r.priority && PRIORITY_LABEL[r.priority]].filter(Boolean).join(" · ")}
                      </Text>
                      <Text style={{ fontWeight: 700 }}>{r.title}</Text>
                      <Text style={[s.muted, { fontSize: 7.5 }]}>
                        {r.executedBy ? `${r.executedBy} · ${fmt(r.executedAt)}` : "Not executed"}
                        {r.assignee ? ` · assigned to ${r.assignee}` : ""}
                      </Text>
                    </View>
                    <Pill status={r.status} />
                  </View>
                  {r.actualResult ? (
                    <Text style={{ marginTop: 6, backgroundColor: "#fef2f2", color: "#7f1d1d", padding: 6, borderRadius: 4 }}>
                      <Text style={{ fontWeight: 700 }}>Actual result: </Text>
                      {r.actualResult}
                    </Text>
                  ) : null}
                  {r.steps.length > 0 && (
                    <View style={{ marginTop: 6 }}>
                      <View style={s.row}>
                        <Text style={[s.th, { width: 18 }]}>#</Text>
                        <Text style={[s.th, { flex: 1 }]}>Action</Text>
                        <Text style={[s.th, { flex: 1 }]}>Expected</Text>
                        <Text style={[s.th, { width: 52 }]}>Status</Text>
                      </View>
                      {r.steps.map((st) => (
                        <View key={st.position} style={s.row} wrap={false}>
                          <Text style={[s.td, s.faint, { width: 18 }]}>{st.position}</Text>
                          <View style={[s.td, { flex: 1 }]}>
                            <Text>{st.action}</Text>
                            {st.data ? <Text style={[s.muted, { fontSize: 7.5 }]}>{st.data}</Text> : null}
                            {st.actual ? <Text style={{ fontSize: 7.5, color: STATUS[st.status].fg }}>Actual: {st.actual}</Text> : null}
                          </View>
                          <Text style={[s.td, s.muted, { flex: 1 }]}>{st.expected || "—"}</Text>
                          <View style={[s.td, { width: 52 }]}>
                            <Pill status={st.status} />
                          </View>
                        </View>
                      ))}
                    </View>
                  )}
                  {imgs.length > 0 && (
                    <View style={[s.row, { flexWrap: "wrap", marginTop: 6 }]}>
                      {imgs.map((im, i) => (
                        <View key={i} style={{ width: "49%", marginRight: i % 2 === 0 ? "2%" : 0, marginBottom: 4 }} wrap={false}>
                          <Image src={im.src} style={{ maxHeight: 190, objectFit: "contain", borderWidth: 1, borderColor: "#e4e4e7", borderRadius: 3 }} />
                          <Text style={[s.faint, { fontSize: 6.5 }]}>{im.name}</Text>
                        </View>
                      ))}
                    </View>
                  )}
                  {others.length > 0 && <Text style={[s.muted, { fontSize: 7.5, marginTop: 4 }]}>Files: {others.map((a) => a.name).join(", ")}</Text>}
                  {r.comments.length > 0 && (
                    <View style={{ marginTop: 6, borderTopWidth: 1, borderTopColor: "#f4f4f5", paddingTop: 4 }}>
                      {r.comments.map((c, i) => (
                        <Text key={i}>
                          <Text style={{ fontWeight: 700 }}>{c.author ?? "Deleted user"}</Text>
                          <Text style={s.faint}> {fmt(c.createdAt)} — </Text>
                          {c.body}
                        </Text>
                      ))}
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        )}

        {/* all tests */}
        <View style={s.section}>
          <Text style={s.h2} minPresenceAhead={60}>All tests ({results.length})</Text>
          <View style={s.row} fixed={false}>
            <Text style={[s.th, { width: 18 }]}>#</Text>
            <Text style={[s.th, { width: 56 }]}>Case</Text>
            <Text style={[s.th, { flex: 1 }]}>Title</Text>
            <Text style={[s.th, { width: 70 }]}>Suite</Text>
            <Text style={[s.th, { width: 52 }]}>Status</Text>
            <Text style={[s.th, { width: 110 }]}>Executed</Text>
          </View>
          {results.map((r) => (
            <View key={r.id} style={s.row} wrap={false}>
              <Text style={[s.td, s.faint, { width: 18 }]}>{r.position}</Text>
              <Text style={[s.td, { width: 56 }]}>{r.caseCode ?? ""}</Text>
              <Text style={[s.td, { flex: 1 }]}>{r.title}</Text>
              <Text style={[s.td, s.muted, { width: 70 }]}>{r.suiteName ?? "—"}</Text>
              <View style={[s.td, { width: 52 }]}>
                <Pill status={r.status} />
              </View>
              <Text style={[s.td, s.muted, { width: 110, fontSize: 7.5 }]}>{r.executedBy ? `${r.executedBy}, ${fmt(r.executedAt)}` : "—"}</Text>
            </View>
          ))}
        </View>
      </Page>
    </Document>
  );

  const blob = await render(doc).toBlob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = reportFileName(data, "pdf");
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
