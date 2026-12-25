import * as React from "react";
import { Drama, Plug } from "lucide-react";
import { cn } from "@/lib/utils";

/* Marks of the tools Veriqa works with (landing page and sign-in panel). Only list integrations that really exist. */

export function GitHubMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" className={className} aria-hidden>
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}

function SlackMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" strokeWidth="3.4" strokeLinecap="round" className={className} aria-hidden>
      <path d="M9 3.5v6.2" stroke="#36c5f0" />
      <path d="M20.5 9h-6.2" stroke="#2eb67d" />
      <path d="M15 20.5v-6.2" stroke="#ecb22e" />
      <path d="M3.5 15h6.2" stroke="#e01e5a" />
    </svg>
  );
}

function PlaywrightMark({ className }: { className?: string }) {
  return <Drama className={cn("text-[#2d8a4e] dark:text-[#4fbf78]", className)} aria-hidden />;
}

function McpMark({ className }: { className?: string }) {
  return <Plug className={cn("text-primary dark:text-ring", className)} aria-hidden />;
}

/** Tools without a simple mark of their own get a small tile with their initials. */
function tile(letters: string, color: string) {
  return function Tile({ className }: { className?: string }) {
    return (
      <svg viewBox="0 0 20 20" className={className} aria-hidden>
        <rect width="20" height="20" rx="5" fill={color} />
        <text x="10" y="10.6" textAnchor="middle" dominantBaseline="middle" fill="#fff" fontSize={letters.length > 1 ? 9 : 11.5} fontWeight="700" fontFamily="inherit">
          {letters}
        </text>
      </svg>
    );
  };
}

export type Brand = { name: string; Mark: React.ComponentType<{ className?: string }> };

export const BRANDS = {
  playwright: { name: "Playwright", Mark: PlaywrightMark },
  cypress: { name: "Cypress", Mark: tile("cy", "#0f766e") },
  jest: { name: "Jest", Mark: tile("J", "#b91c3c") },
  pytest: { name: "pytest", Mark: tile("py", "#0b7fb0") },
  junit: { name: "JUnit", Mark: tile("JU", "#1f8a50") },
  github: { name: "GitHub", Mark: GitHubMark },
  slack: { name: "Slack", Mark: SlackMark },
  notion: { name: "Notion", Mark: tile("N", "#3f3f46") },
  jira: { name: "Jira", Mark: tile("J", "#1d63d8") },
  linear: { name: "Linear", Mark: tile("L", "#5e6ad2") },
  excel: { name: "Excel / CSV", Mark: tile("X", "#1d7044") },
  mcp: { name: "MCP", Mark: McpMark },
} satisfies Record<string, Brand>;
