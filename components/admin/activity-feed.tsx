"use client";

import * as React from "react";
import { ChevronDown, Eye, KeyRound, Monitor, ShieldAlert } from "lucide-react";
import { Avatar, FilterSelect, Pager, Pill, type PillColor, RowLink, SearchBox, Toolbar, fmtAgo, fmtDate, useAdminList } from "@/components/admin/ui";
import { type ActivityRow, adminApi } from "@/lib/api/admin.api";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** Kinds of thing, grouped as an admin thinks of them (values are the log's entity types). */
export const ACTIVITY_GROUPS: { key: string; label: string; types: string[] }[] = [
  { key: "account", label: "Sign-in & account", types: ["auth", "me", "password", "avatar", "preferences", "verify-email", "oauth", "consent", "impersonation"] },
  { key: "workspace", label: "Workspace & members", types: ["workspaces", "members", "invitations", "logo", "api-tokens", "custom-statuses", "ai-model", "mcp", "settings"] },
  { key: "integrations", label: "Integrations", types: ["slack", "github", "notion", "connection", "ci-connection", "issue-integrations", "testomat", "webhook", "token", "setup-workflow"] },
  { key: "billing", label: "Billing", types: ["billing", "orders", "checkout", "trial"] },
  { key: "projects", label: "Projects", types: ["projects", "environments", "services", "dependencies", "policy", "schedule"] },
  { key: "tests", label: "Test cases & requirements", types: ["test-cases", "suites", "tags", "shared-steps", "test-plans", "requirements", "criteria", "revisions", "generations", "cases"] },
  { key: "runs", label: "Test runs", types: ["runs", "results", "steps", "run-groups", "test-schedules", "test-report"] },
  { key: "bugs", label: "Bugs & failures", types: ["bugs", "bug", "comments", "attachments", "failures", "flaky-tests"] },
  { key: "ai", label: "AI & automation", types: ["scripts", "healing", "visual", "targets", "masks", "site", "login", "explorer", "findings", "pull-requests", "proposed", "change-set", "assistant", "conversations", "feedback", "actions"] },
];

const NOUN: Record<string, string> = {
  projects: "project", "test-cases": "test case", suites: "suite", tags: "tag", bugs: "bug", bug: "bug", comments: "comment", attachments: "file",
  requirements: "requirement", criteria: "acceptance criterion", members: "member", invitations: "invitation", workspaces: "workspace",
  "api-tokens": "API key", scripts: "script", "pull-requests": "pull request", services: "repository", dependencies: "dependency",
  environments: "environment", "shared-steps": "shared step", "test-plans": "test plan", "run-groups": "run group", runs: "test run",
  results: "test result", steps: "test step", generations: "AI generation", conversations: "conversation", assistant: "AI assistant",
  password: "password", logo: "workspace logo", avatar: "avatar", slack: "Slack", github: "GitHub", notion: "Notion",
  "ci-connection": "CI connection", "issue-integrations": "issue tracker", testomat: "Testomat", visual: "visual check",
  targets: "watched page", masks: "ignored area", healing: "self-healing fix", explorer: "AI exploration", findings: "finding",
  failures: "failure", "flaky-tests": "flaky tests", proposed: "proposed test", "change-set": "change set", billing: "plan",
  orders: "order", preferences: "notification settings", me: "account", "custom-statuses": "custom statuses", mcp: "MCP server",
  settings: "settings", policy: "healing policy", schedule: "schedule", "test-schedules": "test schedule", "test-report": "test report", revisions: "test case version", feedback: "answer rating",
  actions: "assistant action", cases: "generated cases", webhook: "webhook", oauth: "MCP client", consent: "MCP access",
  impersonation: "view as user", "verify-email": "verification email", connection: "connection", token: "GitHub token",
  site: "site login", login: "test login", "ai-model": "AI model", checkout: "payment", trial: "trial",
};
const VERB: Record<string, string> = {
  create: "created", update: "updated", delete: "deleted", restore: "restored", archive: "archived", permanent: "permanently deleted",
  bulk: "bulk-edited", "bulk-delete": "deleted several", "bulk-restore": "restored several", import: "imported", export: "exported",
  login: "signed in", logout: "signed out", register: "signed up", "verify-email": "verified their email", "forgot-password": "asked for a password reset",
  "reset-password": "reset their password", run: "ran", sync: "synced", analyze: "analyzed", approve: "approved", reject: "rejected",
  accept: "accepted", "accept-all": "accepted all", complete: "completed", reopen: "reopened", rerun: "re-ran", star: "starred",
  share: "shared", trigger: "triggered", test: "tested", generate: "generated", comment: "commented on", status: "marked on GitHub",
  quarantine: "quarantined", scan: "scanned", verify: "verified", stop: "stopped", cancel: "cancelled", confirm: "confirmed",
  chat: "chatted with", checkout: "started a payment for", end: "ended", resend: "resent", read: "read", recompute: "recomputed",
  "import-notion": "imported from Notion", "sync-notion": "synced from Notion", "analyze-failures": "analyzed failures of", finish: "finished",
  "pull-request": "opened a pull request for", "approve-new": "approved the new baseline of", apply: "applied", dismiss: "dismissed",
  "push-issue": "pushed to the tracker", review: "reviewed", preview: "previewed", reindex: "reindexed", "setup-workflow": "set up the workflow for",
  trial: "started a trial", check: "checked", "import-junit": "imported results into", "send-test": "sent a test of",
};
const ACCOUNT_ONLY = new Set(["auth.login", "auth.logout", "auth.register", "auth.verify-email", "auth.forgot-password", "auth.reset-password"]);

/** "created test case", "signed in", "deleted bug (failed)" and a colour for it. */
export function describeActivity(row: { action: string | null; entityType: string | null }): { verb: string; noun: string; color: PillColor; failed: boolean } {
  // lines written before the log covered everything may lack an entity type (MCP calls, older features)
  const a = { action: row.action ?? "", entityType: row.entityType ?? (row.action ?? "").split(".")[0] ?? "" };
  const failed = a.action.endsWith(".failed");
  const action = failed ? a.action.slice(0, -".failed".length) : a.action;
  const verbKey = action.slice(action.indexOf(".") + 1);
  const verb = t(VERB[verbKey] ?? verbKey.replace(/[-_]/g, " "));
  const noun = ACCOUNT_ONLY.has(action) ? "" : t(NOUN[a.entityType] ?? a.entityType.replace(/[-_]/g, " "));
  const color: PillColor = failed ? "red" : /delete|permanent|revoke|reject|cancel|archive/.test(verbKey) ? "red" : verbKey === "create" || verbKey === "register" ? "green" : verbKey === "update" || verbKey.startsWith("bulk") ? "blue" : "gray";
  return { verb, noun, color, failed };
}

/** A short, readable name of the browser and system from a user agent. */
function device(ua: string | null | undefined) {
  if (!ua) return null;
  const browser = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : ua.split(/[\s/]/)[0];
  const os = /Windows/.test(ua) ? "Windows" : /Mac OS X/.test(ua) ? "macOS" : /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Linux/.test(ua) ? "Linux" : "";
  return os ? `${browser} · ${os}` : browser;
}

const str = (v: unknown) => (typeof v === "string" && v ? v : null);

/** Only values of the expected kind: older lines (MCP calls, manual runs) carry other metadata. */
function normalize(a: ActivityRow) {
  const raw = (a.metadata && typeof a.metadata === "object" && !Array.isArray(a.metadata) ? a.metadata : {}) as Record<string, unknown>;
  const file = raw.file && typeof raw.file === "object" ? (raw.file as { name?: string; size?: number }) : null;
  return {
    raw,
    m: {
      method: str(raw.method),
      path: str(raw.path),
      status: typeof raw.status === "number" ? raw.status : null,
      error: str(raw.error),
      label: str(raw.label) ?? str(raw.detail),
      ip: str(raw.ip),
      userAgent: str(raw.userAgent),
      impersonatedBy: str(raw.impersonatedBy),
      apiToken: str(raw.apiToken) ?? str(raw.tokenName),
      client: str(raw.client),
      failedCall: raw.ok === false,
      file,
      body: "body" in raw ? raw.body : undefined,
    },
  };
}

function Row({ a, showWorkspace }: { a: ActivityRow; showWorkspace: boolean }) {
  const [open, setOpen] = React.useState(false);
  const d = describeActivity(a);
  const { m, raw } = normalize(a);
  const who = a.actorName || a.actorEmail || (a.actorType === "api_token" ? t("API key {name}", { name: String(m.apiToken ?? "") }) : a.actorType === "system" ? t("Veriqa (automatic)") : t("Someone not signed in"));
  return (
    <li className={cn("border-b border-border/60 last:border-0", open && "bg-primary/[0.025]")}>
      <button onClick={() => setOpen((v) => !v)} aria-expanded={open} className="flex w-full items-start gap-3 px-5 py-3 text-left transition-colors hover:bg-primary/[0.03]">
        {a.actorType === "api_token" ? (
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-amber-50 text-amber-600 dark:bg-amber-500/15"><KeyRound className="size-4" /></span>
        ) : a.actorType === "anonymous" ? (
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-rose-50 text-rose-600 dark:bg-rose-500/15"><ShieldAlert className="size-4" /></span>
        ) : (
          <Avatar name={who} />
        )}
        <div className="min-w-0 flex-1">
          <p className="text-sm leading-6">
            <span className="font-semibold">{who}</span> <span className="text-muted-foreground">{d.verb}</span>
            {d.noun && <span className="font-medium"> {d.noun}</span>}
            {m.label && <span className="text-foreground"> “{m.label}”</span>}
            {(d.failed || m.failedCall) && (
              <span className="ml-2 align-middle">
                <Pill color="red">{t("Failed")}{m.error ? ` · ${m.error}` : ""}</Pill>
              </span>
            )}
            {a.actorType === "mcp" && (
              <span className="ml-2 align-middle">
                <Pill color="violet">{t("via MCP")}{m.client ? ` · ${m.client}` : ""}</Pill>
              </span>
            )}
            {m.impersonatedBy && (
              <span className="ml-2 align-middle">
                <Pill color="amber">
                  <Eye className="size-3" /> {t("by an admin viewing as them")}
                </Pill>
              </span>
            )}
          </p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
            <span title={fmtDate(a.createdAt)}>{fmtAgo(a.createdAt)}</span>
            {showWorkspace && a.workspaceName && <span>{a.workspaceName}</span>}
            {m.ip && <span className="font-mono">{m.ip}</span>}
            {device(m.userAgent) && (
              <span className="inline-flex items-center gap-1">
                <Monitor className="size-3" /> {device(m.userAgent)}
              </span>
            )}
          </p>
        </div>
        <Pill color={d.color} dot={false}>
          <span className="font-mono">{a.action ?? "—"}</span>
        </Pill>
        <ChevronDown className={cn("mt-1 size-4 shrink-0 text-faint transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="grid gap-3 px-5 pb-4 pl-[4.25rem] text-xs">
          <dl className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2 lg:grid-cols-3">
            {(
              [
                [t("When"), fmtDate(a.createdAt)],
                [t("Who"), a.actorEmail ?? "—"],
                [t("Workspace"), a.workspaceId ? <RowLink key="w" href={`/admin/workspaces/${a.workspaceId}`}>{a.workspaceName ?? a.workspaceId}</RowLink> : (a.workspaceName ?? "—")],
                [t("Request"), <span key="r" className="font-mono">{`${m.method ?? ""} ${m.path ?? ""}`}</span>],
                [t("Answer"), m.status === null ? "—" : String(m.status)],
                [t("Thing"), a.entityId ? <span key="e" className="font-mono">{a.entityId}</span> : "—"],
                [t("IP address"), m.ip ?? "—"],
                [t("Browser"), m.userAgent ?? "—"],
                ...(m.file ? [[t("File"), `${m.file.name ?? ""} · ${Math.round(Number(m.file.size ?? 0) / 1024)} KB`] as [string, React.ReactNode]] : []),
              ] as [string, React.ReactNode][]
            ).map(([k, v]) => (
              <div key={k} className="min-w-0">
                <dt className="text-faint">{k}</dt>
                <dd className="truncate font-medium text-foreground">{v}</dd>
              </div>
            ))}
          </dl>
          {(() => {
            // what was sent; an older line has no body: show all it kept instead
            const shown = m.body !== undefined ? m.body : raw;
            const text = JSON.stringify(shown ?? null, null, 2);
            if (!text || text === "{}" || text === "null") return null;
            return (
              <div>
                <p className="mb-1 text-faint">{m.body !== undefined ? t("What was sent (secrets hidden)") : t("Details")}</p>
                <pre className="max-h-64 overflow-auto rounded-xl border border-border bg-elevated/60 p-3 font-mono text-[0.6875rem] leading-5 text-foreground">{text}</pre>
              </div>
            );
          })()}
        </div>
      )}
    </li>
  );
}

/**
 * The activity log, filterable. With `workspaceId` or `actorUserId` it shows one workspace or one person
 * (used on their detail pages).
 */
export function ActivityFeed({ workspaceId, actorUserId, pageSize }: { workspaceId?: string; actorUserId?: string; pageSize?: number }) {
  // "group" lives only here: the API gets the entity types it stands for
  const list = useAdminList<ActivityRow>(
    ({ group: _group, ...q }) => adminApi.activity({ ...q, workspaceId, actorUserId }),
    { group: "", types: "", days: "30", failed: "" },
    pageSize ?? 10,
  );
  const group = ACTIVITY_GROUPS.find((g) => g.key === list.filters.group);
  React.useEffect(() => {
    // the API filters by entity types: keep them in step with the chosen group
    const types = group ? group.types.join(",") : "";
    if (list.filters.types !== types) list.set("types", types);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list.filters.group]);

  return (
    <>
      <Toolbar>
        <SearchBox value={list.filters.q} onChange={(v) => list.set("q", v)} placeholder={t("Search by action, email, name or IP")} />
        <FilterSelect label={t("Kind")} value={list.filters.group} onChange={(v) => list.set("group", v)} options={[["", t("Everything")], ...ACTIVITY_GROUPS.map((g): [string, string] => [g.key, t(g.label)])]} />
        <FilterSelect label={t("Period")} value={list.filters.days} onChange={(v) => list.set("days", v)} options={[["1", t("Last 24 hours")], ["7", t("Last 7 days")], ["30", t("Last 30 days")], ["90", t("Last 90 days")], ["0", t("All time")]]} />
        <label
          className="ml-auto inline-flex cursor-pointer items-center gap-2 text-[0.8125rem] font-medium text-muted-foreground"
          title={t("Wrong passwords and changes the server refused: no permission, invalid input, a limit reached")}
        >
          <input type="checkbox" className="size-4 accent-[var(--primary)]" checked={list.filters.failed === "true"} onChange={(e) => list.set("failed", e.target.checked ? "true" : "")} />
          {t("Only refused attempts")}
        </label>
      </Toolbar>
      {list.error ? (
        <p className="px-5 py-10 text-center text-sm text-fail">{list.error}</p>
      ) : !list.rows ? (
        <div className="grid gap-2 px-5 py-4">{[0, 1, 2, 3, 4].map((i) => <div key={i} className="h-12 animate-pulse rounded-lg bg-elevated/70" />)}</div>
      ) : list.rows.length === 0 ? (
        <p className="px-5 py-12 text-center text-sm text-muted-foreground">{t("Nothing here.")}</p>
      ) : (
        <ul aria-busy={list.loading} className={cn("transition-opacity", list.loading && "opacity-50")}>
          {list.rows.map((a) => (
            <Row key={a.id} a={a} showWorkspace={!workspaceId} />
          ))}
        </ul>
      )}
      <Pager page={list.page} pageSize={list.pageSize} total={list.total} more={list.more} loading={list.loading} onPage={list.setPage} onPageSize={list.setPageSize} />
    </>
  );
}
