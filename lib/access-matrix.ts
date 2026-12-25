/** What each workspace role and each plan may do — mirrors Veriqa-BE docs/RBAC.md. Update both together. */

export type Role = "viewer" | "member" | "admin" | "owner";
export const ROLES: Role[] = ["viewer", "member", "admin", "owner"];

/** `min` = lowest role that may do it; `note` adds a condition shown under the row. */
export type PermissionRow = { label: string; min: Role; note?: string };
export type PermissionGroup = { title: string; rows: PermissionRow[] };

export const PERMISSIONS: PermissionGroup[] = [
  {
    title: "Workspace",
    rows: [
      { label: "View workspace, members and open invitations", min: "viewer" },
      { label: "Rename, recolour, change logo", min: "admin" },
      { label: "Invite members", min: "admin", note: "Admins invite members and viewers; only the owner invites admins." },
      { label: "Change a member's role or remove a member", min: "admin", note: "Only people ranked below you, to a role below yours." },
      { label: "Leave the workspace", min: "viewer" },
      { label: "Delete the workspace", min: "owner" },
    ],
  },
  {
    title: "Billing",
    rows: [
      { label: "View plan, plan comparison and usage", min: "viewer" },
      { label: "Start the Business trial, upgrade, cancel an order", min: "admin" },
    ],
  },
  {
    title: "Projects",
    rows: [
      { label: "View projects, test plans, environments, statuses", min: "viewer" },
      { label: "Create, edit, archive and restore projects", min: "admin" },
      { label: "Delete a project permanently", min: "admin" },
      { label: "Set a member's role per project (or hide the project)", min: "admin", note: "Business plan." },
      { label: "Configure Jira / Linear", min: "admin" },
    ],
  },
  {
    title: "Test management",
    rows: [
      { label: "View, search and export test cases, suites, tags and edit history", min: "viewer" },
      { label: "Create, edit, delete, restore, import and bulk-edit test cases", min: "member" },
    ],
  },
  {
    title: "Requirements & AI test generation",
    rows: [
      { label: "View requirements and generated cases", min: "viewer" },
      { label: "Upload, analyse, generate and review cases; import from Notion", min: "member" },
      { label: "Connect or disconnect Notion for the workspace", min: "admin" },
    ],
  },
  {
    title: "Test execution",
    rows: [
      { label: "View runs, results, comments, activity log and reports", min: "viewer" },
      { label: "Create runs, mark results, upload evidence, comment, complete, reopen, rerun, share", min: "member" },
      { label: "Delete a run", min: "member", note: "Members delete only runs they started; admins delete any." },
      { label: "Trigger a GitHub workflow from Veriqa", min: "member" },
      { label: "Schedule test runs, set up the test report, import JUnit XML results", min: "member" },
      { label: "Connect CI (GitHub Actions) and the workspace GitHub account", min: "admin" },
    ],
  },
  {
    title: "Bugs",
    rows: [
      { label: "View bugs", min: "viewer" },
      { label: "Report, edit and comment on bugs", min: "member" },
    ],
  },
  {
    title: "AI",
    rows: [
      { label: "View failure clusters and flaky tests", min: "viewer" },
      { label: "Run failure analysis, quarantine tests", min: "member" },
      { label: "Chat with the AI assistant and rate answers", min: "member", note: "Uses the workspace's monthly AI budget." },
      { label: "See rated answers of the whole workspace", min: "admin" },
    ],
  },
  {
    title: "Automation",
    rows: [
      { label: "View scripts, healing suggestions, visual results, Explorer runs, pull requests", min: "viewer" },
      { label: "Generate, edit, approve and run scripts; open pull requests", min: "member" },
      { label: "PR Impact: sync, analyse, comment, set commit status", min: "member" },
      { label: "PR Impact: GitHub webhook", min: "admin" },
      { label: "Self-Healing: scan, approve, verify", min: "member" },
      { label: "Self-Healing: change the policy (off / suggest / auto-apply)", min: "admin" },
      { label: "Visual: capture, review baselines, ignore areas, site checks", min: "member" },
      { label: "Visual: test-account sign-in for the monitored site", min: "admin" },
      { label: "AI Explorer: run, stop, turn findings into bugs or cases", min: "member" },
    ],
  },
  {
    title: "Integrations & API",
    rows: [
      { label: "View Slack, MCP, GitHub and Notion status", min: "viewer" },
      { label: "Connect Slack, switch MCP on or off, read the MCP log", min: "admin" },
      { label: "List API tokens", min: "member" },
      { label: "Create or revoke API tokens", min: "admin" },
    ],
  },
  {
    title: "Dashboard & personal",
    rows: [
      { label: "Dashboard, analytics, notifications and preferences", min: "viewer" },
      { label: "Edit profile, change password, export data, delete account", min: "viewer", note: "An owner must hand over or delete their shared workspaces first." },
    ],
  },
];

export type PlanId = "free" | "team" | "business" | "enterprise";
export const PLAN_IDS: PlanId[] = ["free", "team", "business", "enterprise"];

export const PLAN_LIMITS: { label: string; values: Record<PlanId, string> }[] = [
  { label: "Price per month (whole workspace)", values: { free: "0 ₫", team: "29,000 ₫", business: "59,000 ₫", enterprise: "Contact us" } },
  { label: "Editors (member and above; viewers are free)", values: { free: "Up to 3", team: "Unlimited", business: "Unlimited", enterprise: "Unlimited" } },
  { label: "Projects", values: { free: "1", team: "10", business: "Unlimited", enterprise: "Unlimited" } },
  { label: "Test cases", values: { free: "300", team: "5,000", business: "Unlimited", enterprise: "Unlimited" } },
  { label: "AI turns / month", values: { free: "10 per workspace", team: "500 per workspace", business: "2,000 per workspace", enterprise: "Unlimited" } },
  { label: "Selectable AI models", values: { free: "Fast (1 model)", team: "Fast + Balanced (4)", business: "Fast + Balanced + Pro (7)", enterprise: "All models unlocked" } },
  { label: "Results kept", values: { free: "14 days", team: "90 days", business: "1 year", enterprise: "Custom" } },
  { label: "File storage", values: { free: "1 GB", team: "20 GB", business: "100 GB", enterprise: "Custom" } },
];

export const PLAN_FEATURES: { label: string; plans: PlanId[] }[] = [
  { label: "Test cases, suites, Archive, manual runs, bugs, CI reporter, JUnit XML import, API tokens, import / export", plans: ["free", "team", "business", "enterprise"] },
  { label: "AI test generation, failure analysis, AI assistant", plans: ["free", "team", "business", "enterprise"] },
  { label: "Fast AI model (Qwen 3.8 Flash)", plans: ["free", "team", "business", "enterprise"] },
  { label: "GitHub, Slack, Notion, Testomat.io, Jira & Linear, MCP Server", plans: ["team", "business", "enterprise"] },
  { label: "Scheduled test runs and the test report by email or Slack", plans: ["team", "business", "enterprise"] },
  { label: "Automation Scripts, PR Impact Analysis", plans: ["team", "business", "enterprise"] },
  { label: "Balanced AI models (Qwen 3.7 Plus, DeepSeek V4.1 Flash, Qwen 4 35B)", plans: ["team", "business", "enterprise"] },
  { label: "Self-Healing locators", plans: ["business", "enterprise"] },
  { label: "Visual Regression (CI & monitored websites)", plans: ["business", "enterprise"] },
  { label: "Autonomous AI Explorer", plans: ["business", "enterprise"] },
  { label: "Pro AI models (Qwen 3.8 Max, Qwen 4 Max, Kimi K3.1 Pro)", plans: ["business", "enterprise"] },
  { label: "Per-project roles and hidden projects", plans: ["business", "enterprise"] },
  { label: "All models incl. Claude Opus/Sonnet 5.5, GPT-6.2 Astra, Gemini 4 Argon", plans: ["enterprise"] },
  { label: "Enterprise SSO, invoicing and dedicated support", plans: ["enterprise"] },
];
