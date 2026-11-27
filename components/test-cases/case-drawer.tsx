"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Bot, Code2, Copy, FileText, Link2, MessageSquare, Play, Trash2, Send } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip } from "@/components/ui/tooltip";
import { Textarea } from "@/components/ui/input";
import { Avatar, Meta } from "@/components/shared/primitives";
import { CaseStatusBadge, PriorityIndicator, ResultBadge, ResultIcon, TypeTag } from "@/components/shared/status";
import { projectById, requirements, scripts, executions } from "@/lib/mock-data";
import type { TestCase, TestResult } from "@/lib/types";
import { cn } from "@/lib/utils";

const history: TestResult[] = ["Passed", "Passed", "Passed", "Flaky", "Passed", "Passed", "Failed", "Passed", "Passed", "Passed", "Passed", "Passed", "Failed", "Passed"];

export function CaseDrawer({ tc, onOpenChange, onDelete }: { tc: TestCase | null; onOpenChange: (v: boolean) => void; onDelete: (id: string) => void }) {
  const router = useRouter();
  const [comment, setComment] = React.useState("");
  const [comments, setComments] = React.useState([
    { who: "Bao Tran", when: "2h ago", text: "OTP mock gateway was flaky last sprint — we pinned it to v2.1 in staging." },
    { who: "Ha Le", when: "1d ago", text: "Added Vietnamese error copy check to step 3." },
  ]);
  if (!tc) return <Sheet open={false} onOpenChange={onOpenChange} />;
  const req = requirements.find((r) => r.id === tc.requirementId);
  const script = scripts.find((s) => s.linkedCases.includes(tc.id));
  const hist = tc.lastResult === "Failed" ? [...history.slice(1), "Failed" as TestResult] : history;

  return (
    <Sheet open={!!tc} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-[620px]">
        <div className="border-b border-border px-5 pb-4 pt-4 pr-12">
          <div className="mb-2 flex items-center gap-2 text-xs text-muted-foreground">
            <span className="font-mono">{tc.id}</span>
            <span className="text-faint">·</span>
            <span>{projectById(tc.projectId).name}</span>
            <span className="text-faint">·</span>
            <span>{tc.module}</span>
          </div>
          <SheetTitle className="text-lg leading-6">{tc.title}</SheetTitle>
          <SheetDescription className="sr-only">Test case details</SheetDescription>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <CaseStatusBadge status={tc.status} />
            <span className="h-3 w-px bg-border" />
            <PriorityIndicator priority={tc.priority} />
            <TypeTag type={tc.type} />
            <ResultBadge result={tc.lastResult} />
            {tc.automated && (
              <span className="inline-flex h-5 items-center gap-1 rounded-sm border border-border px-1.5 text-2xs text-muted-foreground">
                <Code2 className="size-3" /> Automated
              </span>
            )}
          </div>
          <div className="mt-4 flex flex-wrap gap-1.5">
            <Button size="sm" onClick={() => toast.success(`Queued ${tc.id} on Staging`, { description: "Single-test run · Chromium" })}>
              <Play /> Run
            </Button>
            {script ? (
              <Button size="sm" variant="secondary" onClick={() => router.push(`/automation?file=${script.id}`)}>
                <Code2 /> View script
              </Button>
            ) : (
              <Button size="sm" variant="secondary" className="text-ai" onClick={() => router.push("/automation")}>
                <Bot /> Automate with AI
              </Button>
            )}
            <Button size="sm" variant="ghost" onClick={() => toast.success(`Duplicated as ${tc.id}-copy`)}>
              <Copy /> Duplicate
            </Button>
            <Button size="sm" variant="ghost" className="ml-auto text-fail hover:text-fail" onClick={() => onDelete(tc.id)}>
              <Trash2 /> Delete
            </Button>
          </div>
        </div>

        <Tabs defaultValue="details" className="flex min-h-0 flex-1 flex-col">
          <div className="px-5">
            <TabsList>
              <TabsTrigger value="details">Details</TabsTrigger>
              <TabsTrigger value="history">History</TabsTrigger>
              <TabsTrigger value="links">Traceability</TabsTrigger>
              <TabsTrigger value="activity">Activity <span className="text-faint">{comments.length}</span></TabsTrigger>
            </TabsList>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <TabsContent value="details" className="space-y-5 p-5">
              <div>
                <h4 className="mb-1.5 text-2xs font-medium uppercase tracking-wide text-faint">Preconditions</h4>
                <p className="text-sm text-muted-foreground">{tc.preconditions}</p>
              </div>
              <div>
                <h4 className="mb-2 text-2xs font-medium uppercase tracking-wide text-faint">Steps</h4>
                <div className="overflow-hidden rounded-md border border-border">
                  <table className="w-full text-sm">
                    <thead className="bg-elevated/50">
                      <tr className="text-left text-2xs uppercase tracking-wide text-faint">
                        <th className="w-8 px-3 py-2 font-medium">#</th>
                        <th className="px-3 py-2 font-medium">Action</th>
                        <th className="px-3 py-2 font-medium">Expected result</th>
                      </tr>
                    </thead>
                    <tbody>
                      {tc.steps.map((s, i) => (
                        <tr key={i} className="border-t border-border align-top">
                          <td className="px-3 py-2.5 font-mono text-xs text-faint">{i + 1}</td>
                          <td className="px-3 py-2.5">
                            {s.action}
                            {s.data && <div className="mt-1 font-mono text-2xs text-muted-foreground">{s.data}</div>}
                          </td>
                          <td className="px-3 py-2.5 text-muted-foreground">{s.expected}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              <div className="grid gap-x-8 sm:grid-cols-2">
                <div className="divide-y divide-border">
                  <Meta label="Owner"><span className="inline-flex items-center gap-1.5"><Avatar name={tc.owner} size={18} /> {tc.owner}</span></Meta>
                  <Meta label="Updated">{tc.updated}</Meta>
                </div>
                <div className="divide-y divide-border">
                  <Meta label="Module">{tc.module}</Meta>
                  <Meta label="Tags">
                    <span className="inline-flex flex-wrap justify-end gap-1">
                      {tc.tags.map((t) => <span key={t} className="rounded-[3px] bg-elevated px-1.5 py-px text-2xs text-muted-foreground">#{t}</span>)}
                    </span>
                  </Meta>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="history" className="space-y-5 p-5">
              <div>
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Last 14 runs</span>
                  <span className="tabular">
                    {Math.round((hist.filter((h) => h === "Passed").length / hist.length) * 100)}% stable
                  </span>
                </div>
                <div className="flex gap-1">
                  {hist.map((h, i) => (
                    <Tooltip key={i} content={`RUN-${2468 + i} · ${h}`}>
                      <span className={cn("h-7 flex-1 rounded-[3px]", h === "Passed" ? "bg-pass/70" : h === "Failed" ? "bg-fail" : "bg-flaky")} />
                    </Tooltip>
                  ))}
                </div>
              </div>
              <div className="divide-y divide-border rounded-md border border-border">
                {executions.slice(0, 5).map((e, i) => {
                  const r = i === 0 ? tc.lastResult : hist[hist.length - 1 - i];
                  return (
                    <button key={e.id} onClick={() => router.push(`/executions/${e.id}`)} className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm transition hover:bg-hover/60">
                      <ResultIcon result={r} />
                      <span className="font-mono text-xs text-muted-foreground">{e.id}</span>
                      <span className="flex-1 truncate">{e.name}</span>
                      <span className="text-xs text-faint">{e.startedAt}</span>
                    </button>
                  );
                })}
              </div>
            </TabsContent>

            <TabsContent value="links" className="space-y-3 p-5">
              {[
                { icon: FileText, label: "Requirement", value: req ? `${req.id} · ${req.title}` : "Not linked", href: "/requirements" },
                { icon: Code2, label: "Automation script", value: script?.path ?? "No script yet", href: script ? `/automation?file=${script.id}` : "/automation" },
                { icon: Link2, label: "Jira issue", value: tc.lastResult === "Failed" ? "VPW-2291 · OTP not shown for high value payment" : "—", href: "" },
              ].map((l) => (
                <button
                  key={l.label}
                  onClick={() => (l.href ? router.push(l.href) : toast("Jira integration is visual-only in this prototype"))}
                  className="flex w-full items-center gap-3 rounded-md border border-border p-3 text-left transition hover:border-border-strong hover:bg-hover/40"
                >
                  <span className="flex size-8 items-center justify-center rounded-md bg-elevated text-muted-foreground"><l.icon className="size-4" /></span>
                  <span className="min-w-0">
                    <span className="block text-2xs uppercase tracking-wide text-faint">{l.label}</span>
                    <span className="block truncate text-sm">{l.value}</span>
                  </span>
                </button>
              ))}
            </TabsContent>

            <TabsContent value="activity" className="space-y-4 p-5">
              {comments.map((c, i) => (
                <div key={i} className="flex gap-2.5">
                  <Avatar name={c.who} size={24} />
                  <div className="min-w-0 flex-1 rounded-md border border-border p-2.5">
                    <div className="mb-0.5 flex items-center gap-2 text-xs">
                      <span className="font-medium">{c.who}</span>
                      <span className="text-faint">{c.when}</span>
                    </div>
                    <p className="text-sm text-muted-foreground">{c.text}</p>
                  </div>
                </div>
              ))}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!comment.trim()) return;
                  setComments((cs) => [...cs, { who: "Linh Nguyen", when: "Just now", text: comment.trim() }]);
                  setComment("");
                }}
                className="flex items-end gap-2"
              >
                <Textarea value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Leave a comment… use @ to mention" className="min-h-14" />
                <Button type="submit" size="icon" disabled={!comment.trim()} aria-label="Send comment"><Send /></Button>
              </form>
              <p className="flex items-center gap-1 text-2xs text-faint"><MessageSquare className="size-3" /> Comments are stored locally in this prototype.</p>
            </TabsContent>
          </div>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
}
