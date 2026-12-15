import {
  BarChart3,
  BookOpen,
  Bug,
  Microscope,
  Compass,
  Eye,
  Flag,
  FolderKanban,
  GitMerge,
  Layers,
  LayoutGrid,
  ListChecks,
  PlayCircle,
  ShieldCheck,
  Wand2,
  Zap,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  ai?: boolean;
  /** which live count of the inbox is shown next to it */
  counter?: { of: "runningRuns" | "newFailures"; tone: "fail" | "run" | "ai" };
};

export const navGroups: { label: string; items: NavItem[] }[] = [
  {
    label: "Project",
    items: [
      { href: "/dashboard", label: "Overview", icon: LayoutGrid },
    ],
  },
  {
    label: "Design",
    items: [
      { href: "/requirements", label: "Requirements", icon: BookOpen },
      { href: "/test-cases", label: "Test Cases", icon: ListChecks },
      { href: "/shared-steps", label: "Shared Steps", icon: Layers },
      { href: "/test-generator", label: "AI Test Generator", icon: Wand2, ai: true },
      { href: "/automation", label: "Automation Scripts", icon: Zap },
    ],
  },
  {
    label: "Run",
    items: [
      { href: "/executions", label: "Test Executions", icon: PlayCircle, counter: { of: "runningRuns", tone: "run" } },
      { href: "/test-plans", label: "Test Plans", icon: Flag },
      { href: "/bugs", label: "Bugs", icon: Bug },
      { href: "/pull-requests", label: "PR Impact Analysis", icon: GitMerge },
      { href: "/analytics", label: "Reports & Analytics", icon: BarChart3 },
    ],
  },
  {
    label: "AI Agents",
    items: [
      { href: "/ai-explorer", label: "AI Explorer", icon: Compass, ai: true },
      { href: "/self-healing", label: "Self-Healing", icon: ShieldCheck, ai: true },
      { href: "/failure-analysis", label: "AI Failure Analysis", icon: Microscope, ai: true, counter: { of: "newFailures", tone: "fail" } },
      { href: "/visual-regression", label: "Visual Regression AI", icon: Eye, ai: true },
    ],
  },
];

export const allNav = navGroups.flatMap((g) => g.items);

export const titleFor = (path: string) => {
  if (path.startsWith("/settings")) return "Settings";
  const hit = allNav.find((n) => path === n.href || path.startsWith(n.href + "/"));
  return hit?.label ?? "Overview";
};
