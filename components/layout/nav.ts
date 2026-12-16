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

import type { Plan } from "@/lib/api/types";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  ai?: boolean;
  minPlan?: "team" | "business";
  /** which live count of the inbox is shown next to it */
  counter?: { of: "runningRuns" | "newFailures"; tone: "fail" | "run" | "ai" };
};

const PLAN_LEVEL: Record<Plan, number> = {
  free: 0,
  team: 1,
  business: 2,
  enterprise: 3,
};

export function isPlanAtLeast(plan: Plan | undefined, required?: "team" | "business") {
  if (!required) return true;
  return (PLAN_LEVEL[plan ?? "free"] ?? 0) >= PLAN_LEVEL[required];
}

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
      { href: "/automation", label: "Automation Scripts", icon: Zap, minPlan: "team" },
    ],
  },
  {
    label: "Run",
    items: [
      { href: "/executions", label: "Test Executions", icon: PlayCircle, counter: { of: "runningRuns", tone: "run" } },
      { href: "/test-plans", label: "Test Plans", icon: Flag },
      { href: "/bugs", label: "Bugs", icon: Bug },
      { href: "/pull-requests", label: "PR Impact Analysis", icon: GitMerge, minPlan: "team" },
      { href: "/analytics", label: "Reports & Analytics", icon: BarChart3 },
    ],
  },
  {
    label: "AI Agents",
    items: [
      { href: "/ai-explorer", label: "AI Explorer", icon: Compass, ai: true, minPlan: "business" },
      { href: "/self-healing", label: "Self-Healing", icon: ShieldCheck, ai: true, minPlan: "business" },
      { href: "/failure-analysis", label: "AI Failure Analysis", icon: Microscope, ai: true, counter: { of: "newFailures", tone: "fail" } },
      { href: "/visual-regression", label: "Visual Regression AI", icon: Eye, ai: true, minPlan: "business" },
    ],
  },
];

export const allNav = navGroups.flatMap((g) => g.items);

export function requiredPlanForPath(path: string): "team" | "business" | null {
  const hit = allNav.find((n) => path === n.href || path.startsWith(n.href + "/"));
  return hit?.minPlan ?? null;
}

export const titleFor = (path: string) => {
  if (path.startsWith("/settings")) return "Settings";
  const hit = allNav.find((n) => path === n.href || path.startsWith(n.href + "/"));
  return hit?.label ?? "Overview";
};
