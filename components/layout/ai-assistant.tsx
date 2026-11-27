"use client";
import * as React from "react";
import { usePathname } from "next/navigation";
import { ArrowUp, Bot, Copy, RotateCcw, Sparkles, ThumbsDown, ThumbsUp } from "lucide-react";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/shared/primitives";
import { currentUser } from "@/lib/mock-data";
import { cn } from "@/lib/utils";
import { titleFor } from "./nav";
import { useUI } from "./ui-store";

type Msg = { id: number; role: "user" | "ai"; text: string };

const canned: { match: RegExp; reply: string }[] = [
  {
    match: /fail|why|root|cause|2480/i,
    reply:
      "RUN-2480 has **3 failures sharing one root cause**: `POST /api/v2/risk/step-up` returns 500 (`RISK_RULE_NOT_FOUND`) since risk-service v4.2.0.\n\n• Evidence: 9/9 failing traces show the same 500\n• Payments ≤ 10M VND still pass\n• Suggested owner: Payments backend\n\nOpen **FA-318** for the full analysis and recommended fixes.",
  },
  {
    match: /flaky|flakiness|unstable/i,
    reply:
      "Top flaky tests this week:\n\n1. `TC-4019` Driver offline sync — 14 retries (backoff > timeout)\n2. `TC-1047` E-receipt within 3s — 6 retries (perf variance in WebKit)\n3. `TC-2256` Cart persists across devices — 4 retries\n\nMost share a pattern: real-time waits. Switching to `page.clock` and `waitForResponse` would remove ~70% of them.",
  },
  {
    match: /coverage|gap|requirement/i,
    reply:
      "Coverage is **84.6%** across 89 requirements. Biggest gaps:\n\n• `REQ-241` AC4 — tampered/expired QR payload (no negative test)\n• `REQ-236` AC2 — 5-min slot hold expiry\n• `REQ-230` AC4 — rate limit 429 handling\n\nI can draft 7 test cases to close these gaps in the AI Test Generator.",
  },
  {
    match: /summar|report|week|status/i,
    reply:
      "**This week at a glance**\n\n• 14,218 tests executed (+12% WoW)\n• Pass rate 92.4% (+1.3 pts)\n• 38 unique failures → 11 root causes\n• MTTR down from 6.1h to 4.3h\n\nRisk: FleetOps TMS pass rate is trending down (81.4%).",
  },
];

const fallback =
  "Here's what I can help with in this workspace:\n\n• Explain why a run or test failed\n• Find flaky tests and suggest stabilizations\n• Identify requirement coverage gaps\n• Draft test cases or Playwright scripts\n\nTry asking: *\"Why did RUN-2480 fail?\"*";

function renderRich(text: string) {
  return text.split("\n").map((line, i) => {
    const html = line
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/`(.+?)`/g, '<code class="rounded-[3px] bg-elevated px-1 py-px font-mono text-[11.5px]">$1</code>')
      .replace(/\*(.+?)\*/g, "<em>$1</em>");
    return line.trim() === "" ? <div key={i} className="h-2" /> : <p key={i} dangerouslySetInnerHTML={{ __html: html }} />;
  });
}

export function AIAssistant() {
  const { assistantOpen, closeAssistant, assistantSeed, clearSeed, openAssistant } = useUI();
  const pathname = usePathname();
  const [msgs, setMsgs] = React.useState<Msg[]>([]);
  const [input, setInput] = React.useState("");
  const [thinking, setThinking] = React.useState(false);
  const endRef = React.useRef<HTMLDivElement>(null);
  const idRef = React.useRef(0);

  const send = React.useCallback((text: string) => {
    if (!text.trim()) return;
    const uid = ++idRef.current;
    setMsgs((m) => [...m, { id: uid, role: "user", text }]);
    setInput("");
    setThinking(true);
    const reply = canned.find((c) => c.match.test(text))?.reply ?? fallback;
    setTimeout(() => {
      setThinking(false);
      setMsgs((m) => [...m, { id: ++idRef.current, role: "ai", text: reply }]);
    }, 1100);
  }, []);

  React.useEffect(() => {
    if (assistantOpen && assistantSeed) {
      send(assistantSeed);
      clearSeed();
    }
  }, [assistantOpen, assistantSeed, send, clearSeed]);

  React.useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs, thinking]);

  const suggestions = ["Why did RUN-2480 fail?", "Which tests are flaky this week?", "Where are our coverage gaps?", "Summarize this week's quality"];

  return (
    <Sheet open={assistantOpen} onOpenChange={(v) => (v ? openAssistant() : closeAssistant())}>
      <SheetContent className="sm:max-w-[440px]">
        <div className="flex items-center gap-2.5 border-b border-border px-4 py-3 pr-12">
          <span className="flex size-7 items-center justify-center rounded-md bg-ai-soft text-ai ring-1 ring-ai-border">
            <Sparkles className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <SheetTitle className="text-sm">Veriqa Assistant</SheetTitle>
            <SheetDescription className="text-2xs">
              Context: <span className="text-foreground">{titleFor(pathname)}</span> · Aurora Labs
            </SheetDescription>
          </div>
          {msgs.length > 0 && (
            <Button variant="ghost" size="icon-xs" onClick={() => setMsgs([])} aria-label="New chat">
              <RotateCcw />
            </Button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4">
          {msgs.length === 0 && (
            <div className="flex h-full flex-col justify-end">
              <div className="mb-6">
                <div className="mb-3 flex size-10 items-center justify-center rounded-lg bg-ai-soft text-ai ring-1 ring-ai-border">
                  <Bot className="size-5" />
                </div>
                <h3 className="text-base font-semibold">How can I help, Linh?</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Ask about failures, flakiness, coverage, or have me draft tests. Responses in this prototype are simulated.
                </p>
              </div>
              <div className="space-y-1.5">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    onClick={() => send(s)}
                    className="flex w-full items-center justify-between rounded-md border border-border px-3 py-2 text-left text-sm text-muted-foreground transition hover:border-border-strong hover:bg-hover hover:text-foreground"
                  >
                    {s}
                    <ArrowUp className="size-3.5 rotate-45 text-faint" />
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-5">
            {msgs.map((m) => (
              <div key={m.id} className={cn("flex gap-2.5", m.role === "user" && "flex-row-reverse")}>
                {m.role === "user" ? (
                  <Avatar name={currentUser.name} size={24} className="ring-0" />
                ) : (
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-ai-soft text-ai ring-1 ring-ai-border">
                    <Sparkles className="size-3.5" />
                  </span>
                )}
                <div className={cn("max-w-[85%] text-sm", m.role === "user" ? "rounded-lg rounded-tr-sm bg-elevated px-3 py-2" : "space-y-1 pt-0.5")}>
                  {m.role === "ai" ? renderRich(m.text) : m.text}
                  {m.role === "ai" && (
                    <div className="flex gap-0.5 pt-2 text-faint">
                      <Button variant="ghost" size="icon-xs" onClick={() => { navigator.clipboard?.writeText(m.text); toast.success("Copied to clipboard"); }} aria-label="Copy"><Copy /></Button>
                      <Button variant="ghost" size="icon-xs" onClick={() => toast("Thanks for the feedback")} aria-label="Helpful"><ThumbsUp /></Button>
                      <Button variant="ghost" size="icon-xs" onClick={() => toast("Feedback recorded", { description: "We'll use this to improve answers." })} aria-label="Not helpful"><ThumbsDown /></Button>
                    </div>
                  )}
                </div>
              </div>
            ))}
            {thinking && (
              <div className="flex gap-2.5">
                <span className="flex size-6 items-center justify-center rounded-md bg-ai-soft text-ai ring-1 ring-ai-border">
                  <Sparkles className="size-3.5 animate-pulse" />
                </span>
                <div className="flex items-center gap-1 pt-1.5">
                  {[0, 1, 2].map((i) => (
                    <span key={i} className="size-1.5 animate-pulse-dot rounded-full bg-ai" style={{ animationDelay: `${i * 0.15}s` }} />
                  ))}
                  <span className="ml-2 text-xs text-muted-foreground">Analyzing workspace data…</span>
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
          className="border-t border-border p-3"
        >
          <div className="flex items-end gap-2 rounded-lg border border-input bg-surface p-1.5 pl-3 transition focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send(input);
                }
              }}
              rows={1}
              placeholder="Ask about tests, failures, coverage…"
              className="max-h-32 min-h-7 flex-1 resize-none bg-transparent py-1 text-sm outline-none placeholder:text-faint"
            />
            <Button type="submit" size="icon-sm" variant="ai" disabled={!input.trim() || thinking} aria-label="Send">
              <ArrowUp className="size-4" />
            </Button>
          </div>
          <p className="mt-1.5 text-center text-2xs text-faint">AI responses may be inaccurate. Verify against evidence before acting.</p>
        </form>
      </SheetContent>
    </Sheet>
  );
}
