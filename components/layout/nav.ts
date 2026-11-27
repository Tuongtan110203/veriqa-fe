import {
  Bandage,
  BarChart3,
  Bot,
  FileCode2,
  FileText,
  FolderKanban,
  GitPullRequest,
  LayoutGrid,
  ListChecks,
  PlayCircle,
  ScanEye,
  ScanSearch,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  ai?: boolean;
  badge?: { text: string; tone: "fail" | "run" | "ai" };
};

export const navGroups: { label: string; items: NavItem[] }[] = [
  {
    label: "Workspace",
    items: [
      { href: "/dashboard", label: "Overview", icon: LayoutGrid },
      { href: "/projects", label: "Projects", icon: FolderKanban },
    ],
  },
  {
    label: "Design",
    items: [
      { href: "/requirements", label: "Requirements", icon: FileText },
      { href: "/test-cases", label: "Test Cases", icon: ListChecks },
      { href: "/test-generator", label: "AI Test Generator", icon: Sparkles, ai: true },
      { href: "/automation", label: "Automation Scripts", icon: FileCode2, badge: { text: "2", tone: "ai" } },
    ],
  },
  {
    label: "Run",
    items: [
      { href: "/executions", label: "Test Executions", icon: PlayCircle, badge: { text: "1", tone: "run" } },
      { href: "/pull-requests", label: "PR Impact Analysis", icon: GitPullRequest, badge: { text: "4", tone: "run" } },
      { href: "/analytics", label: "Reports & Analytics", icon: BarChart3 },
    ],
  },
  {
    label: "AI Agents",
    items: [
      { href: "/ai-explorer", label: "AI Explorer", icon: Bot, ai: true },
      { href: "/self-healing", label: "Self-Healing", icon: Bandage, ai: true, badge: { text: "3", tone: "ai" } },
      { href: "/failure-analysis", label: "AI Failure Analysis", icon: ScanSearch, ai: true, badge: { text: "3", tone: "fail" } },
      { href: "/visual-regression", label: "Visual Regression AI", icon: ScanEye, ai: true, badge: { text: "4", tone: "ai" } },
    ],
  },
];

export const allNav = navGroups.flatMap((g) => g.items);

export const titleFor = (path: string) => {
  if (path.startsWith("/settings")) return "Settings";
  const hit = allNav.find((n) => path === n.href || path.startsWith(n.href + "/"));
  return hit?.label ?? "Overview";
};
