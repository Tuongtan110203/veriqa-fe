"use client";
import * as React from "react";
import { ArrowUpRight, BookOpen, Code2, FileText, PlayCircle, Sparkles, Zap } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { SearchInput } from "@/components/shared/primitives";
import { useUI } from "./ui-store";

const docs = [
  { icon: Zap, title: "Quickstart: your first AI-generated suite", desc: "Upload a requirement and generate tests in 5 minutes.", cat: "Getting started" },
  { icon: FileText, title: "Writing requirements AI can analyze", desc: "Structure acceptance criteria for best results.", cat: "Requirements" },
  { icon: Sparkles, title: "Tuning AI test generation", desc: "Coverage levels, test types and negative paths.", cat: "AI" },
  { icon: Code2, title: "Playwright script conventions", desc: "Page objects, fixtures and naming rules.", cat: "Automation" },
  { icon: PlayCircle, title: "Connecting CI (GitHub Actions, GitLab)", desc: "Trigger executions from pipelines.", cat: "Executions" },
  { icon: BookOpen, title: "Understanding AI failure classification", desc: "Evidence vs hypothesis and confidence scores.", cat: "AI" },
];

export function DocsDialog() {
  const { docsOpen, setDocsOpen } = useUI();
  const [q, setQ] = React.useState("");
  const list = docs.filter((d) => (d.title + d.desc + d.cat).toLowerCase().includes(q.toLowerCase()));
  return (
    <Dialog open={docsOpen} onOpenChange={setDocsOpen}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Documentation</DialogTitle>
          <DialogDescription>Guides and references for Veriqa.</DialogDescription>
        </DialogHeader>
        <div className="p-4">
          <SearchInput value={q} onChange={setQ} placeholder="Search documentation…" className="mb-3" />
          <div className="space-y-1">
            {list.map((d) => (
              <button
                key={d.title}
                onClick={() => toast(`Opening “${d.title}”`, { description: "Docs site is out of scope for this prototype." })}
                className="group flex w-full items-start gap-3 rounded-md p-2.5 text-left transition hover:bg-hover"
              >
                <span className="mt-0.5 flex size-7 items-center justify-center rounded-md border border-border bg-elevated text-muted-foreground">
                  <d.icon className="size-3.5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{d.title}</span>
                  <span className="block text-xs text-muted-foreground">{d.desc}</span>
                </span>
                <span className="text-2xs text-faint">{d.cat}</span>
                <ArrowUpRight className="size-3.5 text-faint opacity-0 transition group-hover:opacity-100" />
              </button>
            ))}
            {list.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">No guides match “{q}”.</p>}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
