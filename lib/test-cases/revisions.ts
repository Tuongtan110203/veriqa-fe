/** Edit history: what changed between two revisions of a case. */
import type { ApiRevision } from "@/lib/api/test-management.api";
import { PRIORITY_LABEL, STATUS_LABEL, TYPE_LABEL } from "./labels";

export type RevisionChange = { label: string; from?: string; to?: string; note?: string; lines?: string[] };

type StepLike = { action?: string; data?: string | null; expected?: string };

/** One line per step that was added, removed or edited — with the old and new text. */
function diffSteps(from: StepLike[], to: StepLike[]): string[] {
  const out: string[] = [];
  const n = Math.max(from.length, to.length);
  for (let i = 0; i < n; i++) {
    const a = from[i];
    const b = to[i];
    if (!a && b) out.push(`+ Step ${i + 1}: ${short(b.action, 80)}`);
    else if (a && !b) out.push(`− Step ${i + 1}: ${short(a.action, 80)}`);
    else if (a && b) {
      for (const [k, name] of [["action", "action"], ["data", "data"], ["expected", "expected"]] as const) {
        const x = (a[k] ?? "").trim();
        const y = (b[k] ?? "").trim();
        if (x !== y) out.push(`Step ${i + 1} ${name}: ${short(x, 70)} → ${short(y, 70)}`);
      }
    }
  }
  return out;
}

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
        out.push({ label: "Tags", note: [...added, ...removed].join(" ") || "reordered" });
        break;
      }
      case "steps": {
        const lines = diffSteps((from as StepLike[] | undefined) ?? [], (to as StepLike[] | undefined) ?? []);
        out.push({ label: "Steps", lines: lines.length ? lines : undefined, note: lines.length ? undefined : "no visible change" });
        break;
      }
      case "preconditions":
        out.push({ label: "Preconditions", from: short(from, 160), to: short(to, 160) });
        break;
      case "body":
        out.push({ label: "Description", from: short(from, 160), to: short(to, 160) });
        break;
      default:
        out.push({ label: f, note: "changed" });
    }
  }
  return out;
}
