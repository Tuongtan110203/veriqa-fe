import { Bell, Building2, CreditCard, GitBranch, Globe, KeyRound, Link2, Plug, ShieldCheck, SlidersHorizontal, Tags, User } from "lucide-react";

export type SettingsPlanGate = "team" | "business";

export type SettingsSectionItem = {
  id: string;
  label: string;
  /** One line under the page title. */
  description: string;
  icon: typeof SlidersHorizontal;
  minPlan?: SettingsPlanGate;
};

/** Who a setting is for: you on every device, the whole workspace, or the project chosen in the sidebar. */
export const SECTION_GROUPS: { label: "Your account" | "Workspace" | "Project"; items: SettingsSectionItem[] }[] = [
  {
    label: "Your account",
    items: [
      { id: "general", label: "General", description: "Theme, language, time zone and table density.", icon: SlidersHorizontal },
      { id: "profile", label: "Profile", description: "Your name, photo and password.", icon: User },
      { id: "notifications", label: "Notifications", description: "What you are told about in this workspace, in the app and by email.", icon: Bell },
    ],
  },
  {
    label: "Workspace",
    items: [
      { id: "workspace", label: "Workspace & members", description: "Name and logo of the workspace, and who works in it.", icon: Building2 },
      { id: "roles", label: "Roles", description: "Every member has one role in the workspace. Higher roles can do everything lower roles can.", icon: ShieldCheck },
      { id: "api", label: "API & integrations", description: "Keys for CI and AI assistants, and the tools your team already uses.", icon: KeyRound },
      { id: "mcp", label: "MCP Server", description: "Let AI coding assistants (Claude Code, Cursor, VS Code…) use your test cases, runs and failure analyses.", icon: Plug, minPlan: "team" },
      { id: "billing", label: "Plan & billing", description: "Your plan, how much of it is used, and payments.", icon: CreditCard },
    ],
  },
  {
    label: "Project",
    items: [
      { id: "ci", label: "Continuous integration", description: "Connect GitHub Actions or CI pipelines to launch automated runs directly from Veriqa.", icon: GitBranch, minPlan: "team" },
      { id: "environments", label: "Environments", description: "Define target browser, OS, and base URL presets for test runs.", icon: Globe },
      { id: "issues", label: "Jira & Linear", description: "Push bugs directly from Veriqa to Jira or Linear and track linked issue keys.", icon: Link2, minPlan: "team" },
      { id: "statuses", label: "Custom statuses", description: "Extra labels a tester can give a result, on top of passed, failed and skipped.", icon: Tags },
    ],
  },
];

export const SECTIONS = SECTION_GROUPS.flatMap((g) => g.items);
export const sectionOf = (id: string | null) => SECTIONS.find((s) => s.id === id) ?? SECTIONS[0]!;
export const isProjectSection = (id: string) => SECTION_GROUPS.find((g) => g.label === "Project")!.items.some((s) => s.id === id);
