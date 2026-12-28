"use client";
import * as React from "react";
import { Clock, Headset, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Avatar } from "@/components/shared/primitives";
import { assistantApi, type AssistantMessageItem, type SupportStatus } from "@/lib/api/failure-analysis.api";
import { errorMessage } from "@/lib/api/client";
import { timeAgo } from "@/lib/format";
import { atLeast, useSession } from "@/lib/session";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";
import { ChatBox, renderRich } from "./chat-parts";

/** How often an open conversation looks for the expert's answer. */
const LOOK_EVERY = 8000;

/** The side of the chat where only people of the Veriqa team answer: no AI, no AI budget. */
export function ExpertChat({
  conversationId,
  onConversation,
}: {
  /** undefined: the latest one; null: a new one */
  conversationId: string | null | undefined;
  onConversation: (id: string | null) => void;
}) {
  const { user, workspace } = useSession();
  const workspaceId = workspace?.id;
  const canWrite = atLeast(workspace?.role, "member");
  const [msgs, setMsgs] = React.useState<AssistantMessageItem[]>([]);
  const [status, setStatus] = React.useState<SupportStatus | null>(null);
  const [loadedId, setLoadedId] = React.useState<string | null>(null);
  const [text, setText] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const endRef = React.useRef<HTMLDivElement>(null);

  const latest = React.useRef(onConversation);
  React.useEffect(() => {
    latest.current = onConversation;
  });

  // go on with the last conversation instead of an empty box
  React.useEffect(() => {
    if (!workspaceId || conversationId !== undefined) return;
    let alive = true;
    assistantApi
      .listConversations(workspaceId, "expert")
      .then((l) => alive && latest.current(l[0]?.id ?? null))
      .catch(() => alive && latest.current(null));
    return () => {
      alive = false;
    };
  }, [workspaceId, conversationId]);

  React.useEffect(() => {
    if (!workspaceId || !conversationId) return;
    let alive = true;
    const look = (first: boolean) =>
      assistantApi
        .getConversation(workspaceId, conversationId)
        .then(({ conversation, messages }) => {
          if (!alive) return;
          setStatus(conversation.supportStatus ?? null);
          setLoadedId(conversationId);
          setMsgs((old) => (first || messages.length > old.length ? messages : old));
        })
        .catch((e) => {
          if (!alive || !first) return;
          latest.current(null);
          toast.error(errorMessage(e));
        });
    void look(true);
    const timer = window.setInterval(() => void look(false), LOOK_EVERY);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, [workspaceId, conversationId]);

  const shown = conversationId && loadedId === conversationId ? msgs : [];
  const loading = conversationId === undefined || (!!conversationId && loadedId !== conversationId);

  React.useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [shown.length]);

  const send = async () => {
    const message = text.trim();
    if (!message || !workspaceId) return;
    setSending(true);
    try {
      const res = await assistantApi.chat(workspaceId, { message, channel: "expert", conversationId: conversationId ?? undefined });
      setText("");
      setStatus(res.support?.status ?? "waiting");
      setMsgs([...shown, res.userMessage]);
      setLoadedId(res.conversationId);
      onConversation(res.conversationId);
    } catch (e) {
      // the text stays in the box, so nothing is lost
      toast.error(t("Couldn't send the message"), { description: errorMessage(e) });
    } finally {
      setSending(false);
    }
  };

  const expert = [...shown].reverse().find((m) => m.role === "agent")?.authorName;
  const firstName = user?.name?.split(" ")[0] ?? "";

  return (
    <>
      <div className="flex-1 overflow-y-auto px-4 py-4">
        <div className="mb-5 flex items-start gap-3 rounded-lg border border-border bg-elevated/50 p-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary dark:text-ring"><Headset className="size-4.5" /></span>
          <div className="min-w-0 text-sm">
            <p className="font-semibold">{t("The Veriqa team")}</p>
            <p className="text-xs text-muted-foreground">{t("People answer here, not the AI. You can close this window: we notify you when the answer is in.")}</p>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-8 text-faint" role="status" aria-label={t("Loading…")}><Loader2 className="size-4 animate-spin" /></div>
        ) : (
          <ol className="space-y-4">
            {!shown.length && (
              <li className="flex gap-2.5">
                <TeamMark />
                <p className="max-w-[85%] rounded-lg rounded-tl-sm border border-border bg-surface px-3 py-2 text-sm">
                  {canWrite ? t("Hi {0}, how can we help you with Veriqa?", { 0: firstName }) : t("Ask an admin for the member role to write to the Veriqa team.")}
                </p>
              </li>
            )}
            {shown.map((m) => (
              <li key={m.id} className={cn("flex gap-2.5", m.role === "user" && "flex-row-reverse")}>
                {m.role === "user" ? <Avatar name={user?.name ?? "User"} size={24} className="ring-0" /> : m.role === "agent" && m.authorName ? <Avatar name={m.authorName} size={24} className="ring-0" /> : <TeamMark ai={m.role === "assistant"} />}
                <div className={cn("flex max-w-[85%] flex-col gap-1", m.role === "user" && "items-end")}>
                  <div className={cn("rounded-lg border px-3 py-2 text-sm", m.role === "user" ? "rounded-tr-sm border-transparent bg-elevated" : m.role === "agent" ? "rounded-tl-sm border-primary/25 bg-primary-soft" : "rounded-tl-sm border-dashed border-border text-muted-foreground")}>
                    {m.role === "user" ? <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{m.content}</p> : renderRich(m.content)}
                  </div>
                  <p className="text-2xs text-muted-foreground">
                    {m.role === "agent" ? `${m.authorName ? `${m.authorName} · ` : ""}${t("Veriqa expert")} · ` : m.role === "assistant" ? `${t("AI answer")} · ` : ""}
                    {timeAgo(m.createdAt)}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        )}
        <div ref={endRef} />
      </div>

      {canWrite && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
          className="border-t border-border p-3"
        >
          {shown.length > 0 && status && (
            <p role="status" className="mb-2 flex items-center gap-1.5 text-xs text-muted-foreground">
              {status === "active" ? <Headset className="size-3.5 text-pass" /> : <Clock className="size-3.5" />}
              {status === "active"
                ? expert
                  ? t("{0} is with you in this chat.", { 0: expert })
                  : t("A Veriqa expert is with you in this chat.")
                : status === "waiting"
                  ? t("Sent. The team has been told and will answer here.")
                  : t("This conversation was closed. Write again to go on with it.")}
            </p>
          )}
          <ChatBox value={text} onChange={setText} onSend={() => void send()} placeholder={t("Write to the Veriqa team…")} disabled={sending || loading} />
          <p className="mt-1.5 text-center text-2xs text-faint">{t("Does not use AI turns.")}</p>
        </form>
      )}
    </>
  );
}

function TeamMark({ ai }: { ai?: boolean }) {
  return (
    <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full", ai ? "bg-elevated text-muted-foreground" : "bg-primary-soft text-primary dark:text-ring")} aria-hidden>
      {ai ? <span className="text-[0.625rem] font-semibold">AI</span> : <Headset className="size-3.5" />}
    </span>
  );
}
