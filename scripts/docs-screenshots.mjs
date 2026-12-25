/**
 * Regenerates the screenshots of the Documentation (public/docs/*.jpg) and the position of every
 * highlighted control (lib/docs/shots.ts). Run against a local stack with the seed data:
 *   BE :4000 on a seeded DB, FE :3000, then `node scripts/docs-screenshots.mjs`
 * Needs `playwright-core` with Chromium installed (Veriqa-BE has it: copy this file into Veriqa-BE and run it there with FE_ROOT=<path to Veriqa-FE>).
 */
import { chromium } from "playwright-core";
import fs from "node:fs";
import path from "node:path";

const API = process.env.API ?? "http://localhost:4000";
const APP = process.env.APP ?? "http://localhost:3000";
const ROOT = process.env.FE_ROOT ?? process.cwd();
const OUT = path.join(ROOT, "public/docs");
const W = 1440, H = 900;

async function login() {
  const r = await fetch(`${API}/auth/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: "linh.nguyen@auroralabs.io", password: "Veriqa@2026" }) });
  return r.headers.get("set-cookie").match(/veriqa_session=([^;]+)/)[1];
}
const tok = await login();
const api = async (method, url, body) => {
  const r = await fetch(API + url, { method, headers: { "content-type": "application/json", cookie: `veriqa_session=${tok}` }, body: body ? JSON.stringify(body) : undefined });
  const j = r.status === 204 ? {} : await r.json();
  if (!r.ok) throw new Error(`${method} ${url}: ${JSON.stringify(j)}`);
  return j.data;
};

// ---- demo data: a run with activity, an edited test case ----
const ws = (await api("GET", "/workspaces")).find((w) => w.name === "Aurora Labs");
const projects = await api("GET", `/workspaces/${ws.id}/projects`);
const pid = projects.find((p) => p.name.startsWith("ShopNow")).id;
const run = await api("POST", `/projects/${pid}/runs`, { name: "Release 2.4 · Regression", environment: "staging", all: true });
const results = await api("GET", `/projects/${pid}/runs/${run.id}/results`);
await api("PATCH", `/projects/${pid}/runs/${run.id}/results/${results[0].id}`, { status: "passed" });
await api("PATCH", `/projects/${pid}/runs/${run.id}/results/${results[1].id}`, { status: "failed", actualResult: "Voucher is applied twice on refresh" });
await api("POST", `/projects/${pid}/runs/${run.id}/results/${results[1].id}/comments`, { body: "Reproduced on Chrome and Safari." });
await api("PATCH", `/projects/${pid}/runs/${run.id}/results/${results[2].id}`, { status: "blocked" });
await api("POST", `/projects/${pid}/runs/${run.id}/complete`);
await api("POST", `/projects/${pid}/runs/${run.id}/reopen`);
await api("PATCH", `/projects/${pid}/runs/${run.id}/results/${results[2].id}`, { status: "passed" });
const caseId = results[0].testCaseId;
const tc = await api("GET", `/projects/${pid}/test-cases/${caseId}`);
await api("PATCH", `/projects/${pid}/test-cases/${caseId}`, {
  preconditions: (tc.preconditions || "Signed in as a customer") + " with a saved card",
  priority: "high",
});

// ---- screenshots ----
const shots = {};
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
await ctx.addCookies([{ name: "veriqa_session", value: tok, domain: "localhost", path: "/" }]);
const p = await ctx.newPage();
const settle = async () => { await p.waitForLoadState("networkidle").catch(() => {}); await p.waitForTimeout(1200); };

/** marks: { key: locator factory } — the box of each is stored as percentages of the screenshot. */
async function shot(name, { url, before, marks = {} }) {
  if (url) { await p.goto(APP + url); await settle(); }
  if (before) { await before(); await p.waitForTimeout(700); }
  const boxes = {};
  for (const [key, loc] of Object.entries(marks)) {
    try {
      const l = loc(p).first();
      await l.waitFor({ state: "visible", timeout: 3000 });
      const bb = await l.boundingBox();
      if (bb && bb.y < H && bb.y + bb.height > 0) {
        const pad = 4;
        boxes[key] = [ (bb.x - pad) / W * 100, (bb.y - pad) / H * 100, (bb.width + pad * 2) / W * 100, (bb.height + pad * 2) / H * 100 ].map((n) => Math.round(n * 100) / 100);
      } else console.warn(`  ! ${name}.${key} off screen`);
    } catch { console.warn(`  ! ${name}.${key} not found`); }
  }
  await p.screenshot({ path: path.join(OUT, `${name}.jpg`), type: "jpeg", quality: 82 });
  shots[name] = boxes;
  console.log(`✓ ${name}`, Object.keys(boxes).join(", "));
}
const btn = (name) => (pg) => pg.getByRole("button", { name, exact: false });
const link = (name) => (pg) => pg.getByRole("link", { name, exact: false });
const text = (s) => (pg) => pg.getByText(s, { exact: true });
const nav = (s) => (pg) => pg.locator("aside").getByText(s, { exact: true });

await shot("projects", { url: "/projects", marks: { create: btn("Create project"), switcher: btn("Workspace: Aurora Labs"), card: text("ShopNow Checkout") } });
await shot("dashboard", { url: "/dashboard", marks: { range: btn("30D"), quick: text("Generate tests") } });
await shot("requirements", { url: "/requirements", marks: { upload: btn("Upload document"), notion: btn("Import from Notion") } });
await shot("test-generator", { url: "/test-generator", marks: { kinds: btn("Boundary (BVA)"), depth: btn("Standard"), generate: btn("Generate test cases") } });
await shot("test-cases", { url: "/test-cases", marks: { create: btn("Create test case"), import: btn("Import"), suites: btn("New suite"), generate: btn("Generate") } });
await shot("case-history", {
  url: `/test-cases?project=${pid}&open=${caseId}`,
  before: async () => { await p.getByRole("tab", { name: "History" }).click(); },
  marks: { tab: (pg) => pg.getByRole("tab", { name: "History" }), diff: text("Preconditions") },
});
await shot("shared-steps", { url: "/shared-steps", marks: { create: btn("New Shared Step") } });
await shot("test-plans", { url: "/test-plans", marks: { create: btn("New Test Plan") } });
await shot("executions", { url: "/executions", marks: { create: btn("New test run"), ci: (pg) => pg.getByRole("button", { name: /^(Connect CI|CI Settings)$/ }) } });
await shot("run", { url: `/executions/${run.id}?project=${pid}`, marks: { activity: btn("Activity"), complete: btn("Complete run"), progress: text("Passed") } });
await shot("run-activity", {
  url: `/executions/${run.id}?project=${pid}`,
  before: async () => { await p.getByRole("button", { name: "Activity" }).click(); await p.waitForTimeout(1200); },
  marks: { reopen: text("reopened the run") },
});
await shot("bugs", { url: "/bugs", marks: { create: btn("Report bug") } });
await shot("failure-analysis", { url: "/failure-analysis", marks: { tabs: (pg) => pg.getByRole("tab", { name: "Flaky & Quarantine" }) } });
await shot("analytics", { url: "/analytics", marks: { range: btn("30D"), export: btn("Export CSV") } });
await shot("automation", { url: "/automation", marks: { generate: btn("Generate with AI") } });
await shot("pull-requests", { url: "/pull-requests", marks: { sync: btn("Sync pull requests") } });
// needs CI history that passes and fails in turns; the seed has none, so the shot is empty without it
await shot("flaky-tests", { url: "/failure-analysis?tab=flaky", marks: { assign: btn("Assign"), quarantine: btn("Quarantine") } });
await shot("self-healing", { url: "/self-healing", marks: { policy: btn("Policy"), scan: btn("Scan CI failures") } });
await shot("visual-regression", { url: "/visual-regression", marks: { explain: btn("Explain"), approve: (pg) => pg.getByRole("button", { name: "Approve", exact: true }), site: (pg) => pg.getByRole("tab", { name: "Monitored website" }) } });
await shot("ai-explorer", {
  url: "/ai-explorer",
  // with explorations in the project the form opens from the button; without any it is already there
  before: async () => { const b = p.getByRole("button", { name: "New exploration" }); if (await b.isEnabled().catch(() => false)) await b.click(); },
  marks: { start: btn("Start exploring") } });
await shot("assistant", {
  url: "/dashboard",
  before: async () => { await p.getByRole("button", { name: "Ask AI" }).click(); await p.waitForTimeout(800); },
  marks: { button: btn("Ask AI") },
});
for (const [tab, marks] of Object.entries({
  workspace: { invite: btn("Invite") },
  roles: { cards: text("Owner"), search: (pg) => pg.getByPlaceholder("Search permissions…") },
  billing: { upgrade: btn("Upgrade plan"), plans: text("Choose a plan") },
  api: { create: btn("Create") },
  ci: { repo: text("Repository") },
  environments: {},
  statuses: {},
  mcp: { toggle: (pg) => pg.getByRole("switch") },
  notifications: {},
})) {
  await shot(`settings-${tab}`, { url: `/settings?tab=${tab}`, marks });
}
await b.close();

const header = "/** Generated by scripts/docs-screenshots.mjs — boxes are [x, y, w, h] in % of a 1440×900 screenshot. Do not edit by hand. */\n";
fs.writeFileSync(path.join(ROOT, "lib/docs/shots.ts"), header + "export const SHOTS: Record<string, Record<string, [number, number, number, number]>> = " + JSON.stringify(shots, null, 2) + ";\n");
console.log("done:", Object.keys(shots).length, "screenshots");
