"use client";
import * as React from "react";
import { ArrowUp, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ListSkeleton } from "@/components/shared/primitives";
import { type AssistantChannel, type AssistantConversationSummary, assistantApi, type SupportStatus } from "@/lib/api/failure-analysis.api";
import { errorMessage } from "@/lib/api/client";
import { confirmDelete } from "@/lib/confirm";
import { timeAgo } from "@/lib/format";
import { t } from "@/lib/i18n";

/** **bold**, `code` and *emphasis* of an answer. */
export function renderRich(text: string) {
  return text.split("\n").map((line, i) => {
    const html = line
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/`(.+?)`/g, '<code class="rounded-md bg-elevated px-1 py-px font-mono text-[0.75rem]">$1</code>')
      .replace(/\*(.+?)\*/g, "<em>$1</em>");
    return line.trim() === "" ? <div key={i} className="h-2" /> : <p key={i} dangerouslySetInnerHTML={{ __html: html }} />;
  });
}

const STATUS: Record<SupportStatus, string> = { waiting: "Waiting for an answer", active: "Expert answering", resolved: "Closed" };

/** The caller's own past conversations of one side of the chat, newest first. */
export function ConversationHistory({
  channel,
  workspaceId,
  onOpen,
  onDeleted,
}: {
  channel: AssistantChannel;
  workspaceId: string | undefined;
  onOpen: (id: string) => void;
  onDeleted: (id: string) => void;
}) {
  const [list, setList] = React.useState<AssistantConversationSummary[] | null>(null);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!workspaceId) return;
    let alive = true;
    assistantApi
      .listConversations(workspaceId, channel)
      .then((l) => alive && setList(l))
      .catch((e) => {
        if (!alive) return;
        setList([]);
        toast.error(errorMessage(e));
      });
    return () => {
      alive = false;
    };
  }, [workspaceId, channel]);

  const remove = async (id: string) => {
    if (!workspaceId || !(await confirmDelete(t("this conversation")))) return;
    setDeletingId(id);
    try {
      await assistantApi.deleteConversation(workspaceId, id);
      setList((l) => l?.filter((c) => c.id !== id) ?? l);
      onDeleted(id);
      toast.success(t("Conversation deleted"));
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setDeletingId(null);
    }
  };

  if (!list) return <ListSkeleton rows={4} />;
  if (!list.length) return <p className="text-sm text-muted-foreground">{t("No past conversations yet.")}</p>;
  return (
    <ul className="space-y-1.5">
      {list.map((c) => (
        <li key={c.id} className="flex items-center gap-1.5 rounded-md border border-border pr-2 transition hover:border-border-strong hover:bg-hover">
          <button type="button" onClick={() => onOpen(c.id)} disabled={deletingId === c.id} className="flex min-w-0 flex-1 items-center justify-between gap-3 px-3 py-2 text-left text-sm disabled:opacity-60">
            <span className="min-w-0 flex-1 truncate">{c.title || t("Untitled conversation")}</span>
            <span className="shrink-0 text-2xs text-muted-foreground">
              {channel === "expert" && c.supportStatus ? `${t(STATUS[c.supportStatus])} · ` : ""}
              {timeAgo(c.updatedAt)}
            </span>
          </button>
          <Button variant="ghost" size="icon-xs" className="shrink-0 text-faint hover:text-fail" disabled={deletingId !== null} onClick={() => void remove(c.id)} aria-label={t("Delete conversation")}>
            {deletingId === c.id ? <Loader2 className="animate-spin" /> : <Trash2 />}
          </Button>
        </li>
      ))}
    </ul>
  );
}

/** The message box of both sides. Enter sends, Shift+Enter starts a new line. */
export function ChatBox({ value, onChange, onSend, placeholder, disabled }: { value: string; onChange: (v: string) => void; onSend: () => void; placeholder: string; disabled: boolean }) {
  return (
    <div className="flex items-end gap-2 rounded-lg border border-input bg-surface p-1.5 pl-3 transition focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20">
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          // Enter also ends a word of an input method (Vietnamese, Japanese …)
          if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
          e.preventDefault();
          if (!disabled) onSend();
        }}
        rows={1}
        maxLength={4000}
        placeholder={placeholder}
        aria-label={placeholder}
        className="field-sizing-content max-h-32 min-h-7 flex-1 resize-none bg-transparent py-1 text-sm outline-none placeholder:text-faint"
      />
      <Button type="submit" size="icon-sm" variant="ai" disabled={disabled || !value.trim()} aria-label={t("Send")}>
        <ArrowUp className="size-4" />
      </Button>
    </div>
  );
}
