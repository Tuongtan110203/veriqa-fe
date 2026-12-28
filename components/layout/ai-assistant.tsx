"use client";
import { confirmDelete } from "@/lib/confirm";
import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertTriangle,
  ArrowUp,
  Bug,
  Check,
  Compass,
  Copy,
  ExternalLink,
  FilePlus2,
  Headset,
  History,
  Loader2,
  RotateCcw,
  Sparkles,
  Tag,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/shared/primitives";
import {
  type AssistantActionItem,
  type AssistantConversationSummary,
  type AssistantFeedbackReason,
  assistantApi,
  type SupportStatus,
} from "@/lib/api/failure-analysis.api";
import { ApiError, errorMessage } from "@/lib/api/client";
import { timeAgo } from "@/lib/format";
import { atLeast, useSession } from "@/lib/session";
import { cn } from "@/lib/utils";
import { rem, rootScale } from "@/lib/root-scale";
import { titleFor } from "./nav";
import { useUI } from "./ui-store";
import { t } from "@/lib/i18n";

type Msg = {
  id: string;
  role: "user" | "assistant" | "agent";
  /** the Veriqa expert who answered (role agent) */
  author?: string | null;
  text: string;
  rating?: "up" | "down" | null;
  reason?: AssistantFeedbackReason | null;
  note?: string | null;
};

const FEEDBACK_REASONS: { id: AssistantFeedbackReason; label: string }[] = [
  { id: "inaccurate", label: "Inaccurate" },
  { id: "incomplete", label: "Incomplete" },
  { id: "wrong_action", label: "Wrong action" },
  { id: "outdated_docs", label: "Outdated docs" },
  { id: "wrong_language", label: "Wrong language" },
];

/** The API stores a rating as 1 / -1; the UI uses "up" / "down". */
const ratingOf = (feedback: number | null | undefined): Msg["rating"] => (feedback === 1 ? "up" : feedback === -1 ? "down" : null);

/** The open conversation is remembered per workspace, so a reload brings it back. */
const storageKey = (workspaceId: string) => `veriqa.assistant.conversation.${workspaceId}`;

function renderRich(text: string) {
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

function actionIcon(tool: string) {
  switch (tool) {
    case "propose_create_bug":
      return <Bug className="size-3.5" />;
    case "propose_create_test_cases":
      return <FilePlus2 className="size-3.5" />;
    case "propose_tag_test_cases":
      return <Tag className="size-3.5" />;
    case "propose_update_failure_status":
      return <AlertTriangle className="size-3.5" />;
    default:
      return <Sparkles className="size-3.5" />;
  }
}

function ActionConfirmationCard({
  action,
  busy,
  onConfirm,
  onCancel,
  onNavigate,
}: {
  action: AssistantActionItem;
  busy: "confirm" | "cancel" | null;
  onConfirm: () => void;
  onCancel: () => void;
  onNavigate: () => void;
}) {
  const p = action.preview ?? {};
  const projectName = typeof p.projectName === "string" ? p.projectName : null;
  const severity = typeof p.severity === "string" ? p.severity : null;
  const cases = Array.isArray(p.cases)
    ? (p.cases as Array<{ title?: string; priority?: string }>)
    : [];
  const addTags = Array.isArray(p.addTags) ? (p.addTags as string[]) : [];
  const removeTags = Array.isArray(p.removeTags) ? (p.removeTags as string[]) : [];
  const codes = Array.isArray(p.codes) ? (p.codes as string[]) : [];
  const resultUrl =
    action.result && typeof action.result.url === "string"
      ? action.result.url
      : null;
  const resultCode =
    action.result && typeof action.result.code === "string"
      ? action.result.code
      : null;
  const resultCodes =
    action.result && Array.isArray(action.result.codes)
      ? (action.result.codes as string[])
      : [];

  return (
    <div className="mt-2 rounded-lg border border-ai-border bg-surface p-3 text-xs shadow-xs">
      <div className="flex items-start gap-2">
        <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md bg-ai-soft text-ai">
          {actionIcon(action.tool)}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-semibold text-foreground">{action.title}</span>
            {action.status === "executed" && (
              <span className="inline-flex items-center gap-1 rounded-tag bg-pass/10 px-2 py-0.5 text-[0.625rem] font-medium text-pass">
                <Check className="size-2.5" />
                {t("Done")}
              </span>
            )}
            {action.status === "cancelled" && (
              <span className="rounded-tag bg-elevated px-2 py-0.5 text-[0.625rem] font-medium text-muted-foreground">
                {t("Cancelled")}
              </span>
            )}
            {action.status === "failed" && (
              <span className="rounded-tag bg-fail/10 px-2 py-0.5 text-[0.625rem] font-medium text-fail">
                {t("Failed")}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-muted-foreground">{action.summary}</p>
        </div>
      </div>

      <div className="mt-2.5 space-y-1.5 rounded-md bg-elevated/60 px-2.5 py-2 text-[0.6875rem] text-muted-foreground">
        {projectName && (
          <div>
            <span className="text-faint">{t("Project")}: </span>
            <span className="font-medium text-foreground">{projectName}</span>
            {severity && (
              <span className="ml-2 rounded bg-surface px-1.5 py-0.5 text-[0.625rem] font-medium uppercase text-foreground ring-1 ring-border">
                {severity}
              </span>
            )}
          </div>
        )}
        {typeof p.clusterNumber === "number" && (
          <div>
            <span className="text-faint">{t("Cluster")}: </span>
            <span className="font-mono text-foreground">#{p.clusterNumber}</span>
          </div>
        )}
        {typeof p.description === "string" && p.description && (
          <p className="line-clamp-3 text-foreground/85">{p.description}</p>
        )}
        {cases.length > 0 && (
          <ul className="space-y-1 pt-0.5">
            {cases.slice(0, 6).map((c, idx) => (
              <li key={idx} className="flex items-start gap-1.5 text-foreground">
                <span className="text-faint">{idx + 1}.</span>
                <span className="min-w-0 flex-1 truncate">{c.title}</span>
              </li>
            ))}
            {cases.length > 6 && (
              <li className="text-faint">{t("+{0} more", { 0: cases.length - 6 })}</li>
            )}
          </ul>
        )}
        {codes.length > 0 && (
          <div className="flex flex-wrap gap-1 pt-0.5">
            {codes.slice(0, 8).map((c) => (
              <span
                key={c}
                className="rounded bg-surface px-1.5 py-0.5 font-mono text-[0.625rem] text-foreground ring-1 ring-border"
              >
                {c}
              </span>
            ))}
            {codes.length > 8 && (
              <span className="text-faint">+{codes.length - 8}</span>
            )}
          </div>
        )}
        {(addTags.length > 0 || removeTags.length > 0) && (
          <div className="flex flex-wrap gap-1 pt-0.5">
            {addTags.map((tg) => (
              <span
                key={`+${tg}`}
                className="rounded bg-pass/10 px-1.5 py-0.5 text-[0.625rem] font-medium text-pass"
              >
                +{tg}
              </span>
            ))}
            {removeTags.map((tg) => (
              <span
                key={`-${tg}`}
                className="rounded bg-fail/10 px-1.5 py-0.5 text-[0.625rem] font-medium text-fail"
              >
                -{tg}
              </span>
            ))}
          </div>
        )}
      </div>

      {action.status === "failed" && action.error && (
        <p className="mt-2 rounded-md bg-fail/10 px-2.5 py-1.5 text-[0.6875rem] text-fail">
          {action.error}
        </p>
      )}

      {action.status === "pending" && (
        <div className="mt-2.5 flex items-center gap-2">
          <Button
            size="xs"
            variant="ai"
            disabled={busy !== null}
            onClick={onConfirm}
          >
            {busy === "confirm" ? (
              <Loader2 className="size-3 animate-spin" />
            ) : (
              <Check className="size-3" />
            )}
            {t("Confirm")}
          </Button>
          <Button
            size="xs"
            variant="ghost"
            disabled={busy !== null}
            onClick={onCancel}
          >
            {busy === "cancel" ? (
              <Loader2 className="size-3 animate-spin" />
            ) : (
              <X className="size-3" />
            )}
            {t("Cancel")}
          </Button>
        </div>
      )}

      {action.status === "executed" && (
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[0.6875rem]">
          <span className="font-mono text-muted-foreground">
            {resultCode
              ? resultCode
              : resultCodes.length > 0
                ? resultCodes.slice(0, 4).join(", ")
                : t("Applied")}
          </span>
          {resultUrl && (
            <Link
              href={resultUrl}
              onClick={onNavigate}
              className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
            >
              {t("Open")}
              <ExternalLink className="size-3" />
            </Link>
          )}
        </div>
      )}
    </div>
  );
}

const WIDTH_KEY = "veriqa:assistant-width";
const DEFAULT_WIDTH = 440;
const MIN_WIDTH = 360;

export function AIAssistant() {
  const { assistantOpen, closeAssistant, assistantSeed, clearSeed, openAssistant } = useUI();
  const { user, workspace } = useSession();
  const pathname = usePathname();
  const [msgs, setMsgs] = React.useState<Msg[]>([]);
  const [actions, setActions] = React.useState<AssistantActionItem[]>([]);
  const [actionBusy, setActionBusy] = React.useState<Record<string, "confirm" | "cancel">>({});
  const [reasonOpenId, setReasonOpenId] = React.useState<string | null>(null);
  const [reasonDraft, setReasonDraft] = React.useState<Record<string, string>>({});
  const [conversationId, setConversationId] = React.useState<string | undefined>(undefined);
  const [followUps, setFollowUps] = React.useState<string[]>([]);
  const [support, setSupport] = React.useState<SupportStatus | null>(null);
  const [asking, setAsking] = React.useState(false);
  const [input, setInput] = React.useState("");
  const [thinking, setThinking] = React.useState(false);
  const [view, setView] = React.useState<"chat" | "history">("chat");
  const [history, setHistory] = React.useState<AssistantConversationSummary[] | null>(null);
  const [opening, setOpening] = React.useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = React.useState<string | null>(null);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);
  const endRef = React.useRef<HTMLDivElement>(null);

  // asking costs the workspace AI budget: members only
  const canAsk = atLeast(workspace?.role, "member");

  const send = React.useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || !workspace?.id || !canAsk) return;
      const tempId = `local-${Date.now()}`;
      setView("chat");
      setMsgs((m) => [...m, { id: tempId, role: "user", text: trimmed }]);
      setInput("");
      setThinking(true);
      setFollowUps([]);
      try {
        const res = await assistantApi.chat(workspace.id, {
          message: trimmed,
          conversationId,
          pathname,
        });
        setConversationId(res.conversationId);
        localStorage.setItem(storageKey(workspace.id), res.conversationId);
        const answer = res.assistantMessage;
        setMsgs((m) => [
          ...m.map((x) => (x.id === tempId ? { id: res.userMessage.id, role: "user" as const, text: res.userMessage.content } : x)),
          ...(answer ? [{ id: answer.id, role: "assistant" as const, text: answer.content }] : []),
        ]);
        if (res.support) setSupport(res.support.status);
        if (res.proposedActions?.length) {
          setActions((prev) => [...prev, ...res.proposedActions!]);
        }
        setFollowUps(res.followUps ?? []);
      } catch (e) {
        // the AI could not answer, but a Veriqa expert was asked: stay on the conversation and wait for them
        const kept = e instanceof ApiError ? (e.details as { conversationId?: string; support?: SupportStatus }) : null;
        if (kept?.conversationId) {
          setConversationId(kept.conversationId);
          localStorage.setItem(storageKey(workspace.id), kept.conversationId);
          setSupport(kept.support ?? "waiting");
          toast.info(t("The assistant could not answer right now"), { description: t("A Veriqa expert has been asked; their answer will appear in this chat.") });
        } else toast.error(e instanceof Error ? e.message : t("Assistant request failed"));
      } finally {
        setThinking(false);
      }
    },
    [workspace?.id, conversationId, pathname, canAsk],
  );

  React.useEffect(() => {
    if (assistantOpen && assistantSeed) {
      void send(assistantSeed);
      clearSeed();
    }
  }, [assistantOpen, assistantSeed, send, clearSeed]);

  React.useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs, thinking]);

  const resetChat = () => {
    if (workspace?.id) localStorage.removeItem(storageKey(workspace.id));
    setMsgs([]);
    setActions([]);
    setConversationId(undefined);
    setFollowUps([]);
  };

  const handleAction = async (actionId: string, mode: "confirm" | "cancel") => {
    if (!workspace?.id) return;
    setActionBusy((prev) => ({ ...prev, [actionId]: mode }));
    try {
      const updated =
        mode === "confirm"
          ? await assistantApi.confirmAction(workspace.id, actionId)
          : await assistantApi.cancelAction(workspace.id, actionId);
      setActions((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      if (updated.status === "executed") {
        toast.success(t("Action completed"));
      } else if (updated.status === "cancelled") {
        toast.success(t("Action cancelled"));
      } else if (updated.status === "failed") {
        toast.error(updated.error ?? t("Action failed"));
      }
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setActionBusy((prev) => {
        const next = { ...prev };
        delete next[actionId];
        return next;
      });
    }
  };

  /** Deletes one of the caller's conversations. If it is the open one, the chat is cleared too. */
  const removeConversation = async (id: string) => {
    if (!workspace?.id) return;
    if (!(await confirmDelete(t("this conversation")))) return;
    const wsId = workspace.id;
    setDeletingId(id);
    try {
      await assistantApi.deleteConversation(wsId, id);
      setHistory((list) => (list ? list.filter((c) => c.id !== id) : list));
      if (conversationId === id) {
        localStorage.removeItem(storageKey(wsId));
        setMsgs([]);
        setConversationId(undefined);
        setFollowUps([]);
      }
      toast.success(t("Conversation deleted"));
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setDeletingId(null);
      setConfirmDeleteId(null);
    }
  };

  /** The caller's own saved conversations, newest first. */
  const openHistory = async () => {
    if (!workspace?.id) return;
    setView("history");
    setHistory(null);
    try {
      setHistory(await assistantApi.listConversations(workspace.id));
    } catch (e) {
      setHistory([]);
      toast.error(errorMessage(e));
    }
  };

  // a Veriqa expert was asked or is answering: follow the conversation so their reply shows up
  React.useEffect(() => {
    if (!assistantOpen || !workspace?.id || !conversationId || (support !== "waiting" && support !== "active")) return;
    const wsId = workspace.id;
    const timer = window.setInterval(() => {
      void assistantApi
        .getConversation(wsId, conversationId)
        .then(({ conversation, messages }) => {
          setSupport(conversation.supportStatus ?? null);
          setMsgs((prev) =>
            messages.length === prev.length
              ? prev
              : messages.map((m) => {
                  const old = prev.find((x) => x.id === m.id);
                  return old ?? { id: m.id, role: m.role, author: m.authorName ?? null, text: m.content };
                }),
          );
        })
        .catch(() => undefined);
    }, 8000);
    return () => window.clearInterval(timer);
  }, [assistantOpen, workspace?.id, conversationId, support]);

  // opened from a notification: /…?assistant=<conversation>
  React.useEffect(() => {
    if (!workspace?.id || typeof window === "undefined") return;
    const id = new URLSearchParams(window.location.search).get("assistant");
    if (!id) return;
    openAssistant();
    void openConversation(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspace?.id]);

  const askHuman = async () => {
    if (!workspace?.id || !conversationId) return;
    setAsking(true);
    try {
      const r = await assistantApi.askHuman(workspace.id, conversationId);
      setSupport(r.conversation.supportStatus ?? "waiting");
      toast.success(t("A Veriqa expert has been asked"), { description: t("Their answer will appear in this chat.") });
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setAsking(false);
    }
  };

  /** Loads a saved conversation with its messages and ratings, so the user can go on with it. */
  const openConversation = async (id: string, silent = false) => {
    if (!workspace?.id) return;
    const wsId = workspace.id;
    setOpening(id);
    try {
      const { conversation, messages, actions: convActions } = await assistantApi.getConversation(wsId, id);
      setSupport(conversation.supportStatus ?? null);
      setConversationId(id);
      localStorage.setItem(storageKey(wsId), id);
      setMsgs(
        messages.map((m) => ({
          id: m.id,
          role: m.role,
          author: m.authorName ?? null,
          text: m.content,
          rating: ratingOf(m.feedback),
          reason: m.feedbackReason ?? null,
          note: m.feedbackNote ?? null,
        })),
      );
      setReasonOpenId(null);
      setActions(convActions ?? []);
      setFollowUps([]);
      setView("chat");
    } catch (e) {
      // a remembered conversation that no longer loads (deleted, other account) is just forgotten
      if (silent) localStorage.removeItem(storageKey(wsId));
      else toast.error(errorMessage(e));
    } finally {
      setOpening(null);
    }
  };

  // after a reload: bring back the conversation that was open in this workspace
  React.useEffect(() => {
    const wsId = workspace?.id;
    if (!wsId) return;
    const saved = localStorage.getItem(storageKey(wsId));
    if (saved) void openConversation(saved, true);
    // only on workspace change; openConversation reads the current workspace itself
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspace?.id]);

  /** Pressing the chosen one again takes it back. Downvoting opens quick reason chips. */
  const rate = async (
    msg: Msg,
    choice: "up" | "down",
    detail?: { reason?: AssistantFeedbackReason | null; note?: string | null },
    silent = false,
  ) => {
    if (!workspace) return;
    const isSameWithoutDetail = !detail && msg.rating === choice;
    const next = isSameWithoutDetail ? null : choice;
    const nextReason = next === "down" ? (detail?.reason !== undefined ? detail.reason : msg.reason ?? null) : null;
    const nextNote = next === "down" ? (detail?.note !== undefined ? detail.note : msg.note ?? null) : null;
    const prev = { rating: msg.rating, reason: msg.reason, note: msg.note };
    setMsgs((all) =>
      all.map((x) =>
        x.id === msg.id
          ? { ...x, rating: next, reason: nextReason, note: nextNote }
          : x,
      ),
    );
    if (next === "down" && !detail) {
      setReasonOpenId(msg.id);
    } else if (next !== "down" && reasonOpenId === msg.id) {
      setReasonOpenId(null);
    }
    try {
      await assistantApi.feedback(
        workspace.id,
        msg.id,
        next,
        next === "down" ? { reason: nextReason, note: nextNote } : undefined,
      );
      if (detail) {
        setReasonOpenId(null);
        toast.success(t("Feedback saved"));
      } else if (next === "up" && !silent) {
        toast.success(t("Thanks for the feedback"));
      }
    } catch (e) {
      setMsgs((all) => all.map((x) => (x.id === msg.id ? { ...x, ...prev } : x)));
      toast.error(errorMessage(e));
    }
  };

  const suggestions = [
    t("Why did the latest run fail?"),
    t("Which tests are flaky right now?"),
    t("Where are our requirement coverage gaps?"),
    t("Summarize this workspace's recent quality"),
  ];

  const firstName = user?.name?.split(" ")[0] ?? "there";

  const [drawerWidth, setDrawerWidth] = React.useState(DEFAULT_WIDTH);
  const [resizing, setResizing] = React.useState(false);

  React.useEffect(() => {
    const saved = Number(localStorage.getItem(WIDTH_KEY));
    if (Number.isFinite(saved) && saved >= MIN_WIDTH) {
      setDrawerWidth(saved);
    }
  }, []);

  const startResize = (e: React.PointerEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startW = drawerWidth;
    const scale = rootScale();
    setResizing(true);
    document.body.style.userSelect = "none";
    document.body.style.cursor = "col-resize";

    const onMove = (ev: PointerEvent) => {
      const maxW = Math.max(MIN_WIDTH, Math.min(1200, Math.floor((window.innerWidth * 0.92) / scale)));
      const next = Math.min(maxW, Math.max(MIN_WIDTH, startW + (startX - ev.clientX) / scale));
      setDrawerWidth(next);
    };
    const onUp = () => {
      setResizing(false);
      document.body.style.userSelect = "";
      document.body.style.cursor = "";
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      setDrawerWidth((w) => {
        localStorage.setItem(WIDTH_KEY, String(Math.round(w)));
        return w;
      });
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  return (
    <Sheet open={assistantOpen} onOpenChange={(v) => (v ? openAssistant() : closeAssistant())}>
      <SheetContent
        className="w-full max-w-[92vw] sm:max-w-none"
        style={{ width: `min(${rem(drawerWidth)}, 92vw)` }}
      >
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label={t("Resize assistant panel")}
          title={t("Drag to resize · Double-click to reset")}
          onPointerDown={startResize}
          onDoubleClick={() => {
            setDrawerWidth(DEFAULT_WIDTH);
            localStorage.setItem(WIDTH_KEY, String(DEFAULT_WIDTH));
          }}
          className="group absolute inset-y-0 -left-1 z-20 hidden w-2.5 cursor-col-resize items-center justify-center sm:flex"
        >
          <span
            className={
              resizing
                ? "h-full w-[3px] bg-primary/60 transition-colors"
                : "h-full w-[2px] bg-transparent transition-colors group-hover:bg-primary/40"
            }
          />
        </div>
        <div className="flex items-center gap-2.5 border-b border-border px-4 py-3 pr-12">
          <span className="flex size-7 items-center justify-center rounded-md bg-ai-soft text-ai ring-1 ring-ai-border">
            <Sparkles className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <SheetTitle className="text-sm">{t("Veriqa Assistant")}</SheetTitle>
            <SheetDescription className="text-2xs">
              {t("Context:")}{" "}<span className="text-foreground">{titleFor(pathname)}</span>
              {workspace ? ` · ${workspace.name}` : ""}
            </SheetDescription>
          </div>
          <Button
            variant="ghost"
            size="icon-xs"
            aria-pressed={view === "history"}
            onClick={() => (view === "history" ? setView("chat") : void openHistory())}
            aria-label={t("Past conversations")}
          >
            <History />
          </Button>
          {msgs.length > 0 && (
            <Button variant="ghost" size="icon-xs" onClick={resetChat} aria-label={t("New chat")}>
              <RotateCcw />
            </Button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4">
          {view === "history" ? (
            <div className="space-y-1.5">
              {history === null ? (
                <p className="text-sm text-muted-foreground">{t("Loading…")}</p>
              ) : history.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t("No past conversations yet.")}</p>
              ) : (
                history.map((c) => (
                  <div key={c.id} className="flex items-center gap-1.5 rounded-md border border-border transition hover:border-border-strong hover:bg-hover">
                    <button
                      onClick={() => void openConversation(c.id)}
                      disabled={opening !== null || deletingId !== null}
                      className="flex min-w-0 flex-1 items-center justify-between gap-3 px-3 py-2 text-left text-sm disabled:opacity-60"
                    >
                      <span className="min-w-0 flex-1 truncate">{c.title || t("Untitled conversation")}</span>
                      <span className="shrink-0 text-2xs text-faint">{timeAgo(c.updatedAt)}</span>
                    </button>
                    {confirmDeleteId === c.id ? (
                      <div className="flex shrink-0 items-center gap-1 pr-2 text-2xs">
                        <Button
                          size="xs"
                          variant="ghost"
                          className="text-fail hover:text-fail"
                          disabled={deletingId !== null}
                          onClick={() => void removeConversation(c.id)}
                        >
                          {deletingId === c.id ? t("Deleting…") : t("Delete")}
                        </Button>
                        <Button size="xs" variant="ghost" disabled={deletingId !== null} onClick={() => setConfirmDeleteId(null)}>
                          {t("Cancel")}
                        </Button>
                      </div>
                    ) : (
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        className="mr-2 shrink-0 text-faint hover:text-fail"
                        disabled={deletingId !== null}
                        onClick={() => setConfirmDeleteId(c.id)}
                        aria-label={t("Delete conversation")}
                      >
                        <Trash2 />
                      </Button>
                    )}
                  </div>
                ))
              )}
            </div>
          ) : (<>
          {msgs.length === 0 && (
            <div className="flex h-full flex-col justify-end">
              <div className="mb-6">
                <div className="mb-3 flex size-10 items-center justify-center rounded-lg bg-ai-soft text-ai ring-1 ring-ai-border">
                  <Compass className="size-5" />
                </div>
                <h3 className="text-base font-semibold">{t("How can I help,")}{" "}{firstName}?</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {canAsk
                    ? t("Ask about recent failures, flaky tests, coverage, or workspace quality. Answers use live workspace data.")
                    : t("Viewers cannot ask the assistant: each question uses the workspace’s AI budget. Ask an admin for the member role.")}
                </p>
              </div>
              <div className="space-y-1.5">
                {canAsk && suggestions.map((s) => (
                  <button
                    key={s}
                    onClick={() => void send(s)}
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
                  <Avatar name={user?.name ?? "User"} size={24} className="ring-0" />
                ) : m.role === "agent" ? (
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-emerald-500/15 text-emerald-600 ring-1 ring-emerald-500/30 dark:text-emerald-300">
                    <Headset className="size-3.5" />
                  </span>
                ) : (
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-ai-soft text-ai ring-1 ring-ai-border">
                    <Sparkles className="size-3.5" />
                  </span>
                )}
                <div className={cn("max-w-[85%] text-sm", m.role === "user" ? "rounded-lg rounded-tr-sm bg-elevated px-3 py-2" : m.role === "agent" ? "rounded-lg rounded-tl-sm border border-emerald-500/25 bg-emerald-500/[0.06] px-3 py-2" : "space-y-1 pt-0.5")}>
                  {m.role === "agent" && (
                    <p className="mb-1 text-2xs font-semibold text-emerald-700 dark:text-emerald-300">{t("Veriqa expert")}{m.author ? ` · ${m.author}` : ""}</p>
                  )}
                  {m.role === "user" ? m.text : renderRich(m.text)}
                  {m.role === "assistant" &&
                    actions
                      .filter((a) => a.messageId === m.id)
                      .map((a) => (
                        <ActionConfirmationCard
                          key={a.id}
                          action={a}
                          busy={actionBusy[a.id] ?? null}
                          onConfirm={() => void handleAction(a.id, "confirm")}
                          onCancel={() => void handleAction(a.id, "cancel")}
                          onNavigate={closeAssistant}
                        />
                      ))}
                  {m.role === "assistant" && (
                    <div className="pt-2">
                      <div className="flex items-center gap-0.5 text-faint">
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          onClick={() => {
                            navigator.clipboard?.writeText(m.text);
                            toast.success(t("Copied to clipboard"));
                          }}
                          aria-label={t("Copy")}
                        >
                          <Copy />
                        </Button>
                        {(["up", "down"] as const).map((r) => (
                          <Button
                            key={r}
                            variant="ghost"
                            size="icon-xs"
                            aria-pressed={m.rating === r}
                            className={
                              m.rating === r
                                ? r === "down"
                                  ? "text-fail"
                                  : "text-primary"
                                : undefined
                            }
                            onClick={() => void rate(m, r)}
                            aria-label={r === "up" ? t("Helpful") : t("Not helpful")}
                          >
                            {r === "up" ? <ThumbsUp /> : <ThumbsDown />}
                          </Button>
                        ))}
                        {m.rating === "down" && m.reason && reasonOpenId !== m.id && (
                          <button
                            type="button"
                            onClick={() => setReasonOpenId(m.id)}
                            className="ml-1 rounded-tag bg-fail/10 px-2 py-0.5 text-[0.625rem] font-medium text-fail hover:bg-fail/15"
                          >
                            {t(FEEDBACK_REASONS.find((x) => x.id === m.reason)?.label ?? m.reason)}
                          </button>
                        )}
                      </div>
                      {m.rating === "down" && reasonOpenId === m.id && (
                        <div className="mt-2 rounded-lg border border-border bg-elevated/50 p-2.5 text-xs">
                          <div className="mb-1.5 flex items-center justify-between gap-2">
                            <span className="font-medium text-foreground">
                              {t("What went wrong?")}
                            </span>
                            <button
                              type="button"
                              onClick={() => setReasonOpenId(null)}
                              className="text-[0.6875rem] text-faint hover:text-foreground"
                            >
                              {t("Skip")}
                            </button>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {FEEDBACK_REASONS.map((opt) => (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() =>
                                  void rate(
                                    m,
                                    "down",
                                    {
                                      reason: opt.id,
                                      note: reasonDraft[m.id] ?? m.note ?? null,
                                    },
                                    true,
                                  )
                                }
                                className={cn(
                                  "rounded-tag border px-2 py-0.5 text-[0.6875rem] transition",
                                  m.reason === opt.id
                                    ? "border-fail/40 bg-fail/10 text-fail"
                                    : "border-border bg-surface text-muted-foreground hover:border-border-strong hover:text-foreground",
                                )}
                              >
                                {t(opt.label)}
                              </button>
                            ))}
                          </div>
                          <div className="mt-2 flex items-center gap-1.5">
                            <input
                              type="text"
                              value={reasonDraft[m.id] ?? m.note ?? ""}
                              onChange={(e) =>
                                setReasonDraft((d) => ({ ...d, [m.id]: e.target.value }))
                              }
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  void rate(
                                    m,
                                    "down",
                                    {
                                      reason: m.reason ?? "other",
                                      note: (reasonDraft[m.id] ?? m.note ?? "").trim() || null,
                                    },
                                    true,
                                  );
                                }
                              }}
                              maxLength={500}
                              placeholder={t("Optional note for admins…")}
                              className="h-7 flex-1 rounded-md border border-input bg-surface px-2 text-[0.6875rem] outline-none placeholder:text-faint focus:border-ring"
                            />
                            <Button
                              size="xs"
                              variant="outline"
                              onClick={() =>
                                void rate(
                                  m,
                                  "down",
                                  {
                                    reason: m.reason ?? "other",
                                    note: (reasonDraft[m.id] ?? m.note ?? "").trim() || null,
                                  },
                                  true,
                                )
                              }
                            >
                              {t("Send")}
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {followUps.length > 0 && !thinking && (
              <div className="flex flex-wrap gap-1.5 pl-8">
                {followUps.map((f) => (
                  <button
                    key={f}
                    onClick={() => void send(f)}
                    className="rounded-md border border-ai-border bg-ai-soft px-2.5 py-1 text-2xs text-ai transition hover:bg-ai/15"
                  >
                    {f}
                  </button>
                ))}
              </div>
            )}
            {thinking && (
              <div className="flex gap-2.5">
                <span className="flex size-6 items-center justify-center rounded-md bg-ai-soft text-ai ring-1 ring-ai-border">
                  <Sparkles className="size-3.5 animate-pulse" />
                </span>
                <div className="flex items-center gap-1 pt-1.5">
                  {[0, 1, 2].map((i) => (
                    <span key={i} className="size-1.5 animate-pulse-dot rounded-full bg-ai" style={{ animationDelay: `${i * 0.15}s` }} />
                  ))}
                  <span className="ml-2 text-xs text-muted-foreground">{t("Analyzing workspace data…")}</span>
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>
          </>)}
        </div>

        {canAsk && view === "chat" && <form
          onSubmit={(e) => {
            e.preventDefault();
            void send(input);
          }}
          className="border-t border-border p-3"
        >
          {support === "waiting" && (
            <p className="mb-2 flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
              <Headset className="mt-0.5 size-3.5 shrink-0" /> {t("A Veriqa expert has been asked. Their answer will appear here; you can keep chatting with the assistant meanwhile.")}
            </p>
          )}
          {support === "active" && (
            <p className="mb-2 flex items-start gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-800 dark:text-emerald-200">
              <Headset className="mt-0.5 size-3.5 shrink-0" /> {t("A Veriqa expert is answering you in this chat. The assistant is paused until they finish.")}
            </p>
          )}
          {conversationId && support !== "waiting" && support !== "active" && msgs.length > 0 && (
            <div className="mb-2 flex justify-end">
              <button type="button" disabled={asking} onClick={() => void askHuman()} className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition hover:text-primary disabled:opacity-50">
                {asking ? <Loader2 className="size-3.5 animate-spin" /> : <Headset className="size-3.5" />} {t("Not what you need? Ask a Veriqa expert")}
              </button>
            </div>
          )}
          <div className="flex items-end gap-2 rounded-lg border border-input bg-surface p-1.5 pl-3 transition focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void send(input);
                }
              }}
              rows={1}
              placeholder={t("Ask about tests, failures, coverage…")}
              className="max-h-32 min-h-7 flex-1 resize-none bg-transparent py-1 text-sm outline-none placeholder:text-faint"
            />
            <Button type="submit" size="icon-sm" variant="ai" disabled={!input.trim() || thinking || !workspace?.id} aria-label={t("Send")}>
              <ArrowUp className="size-4" />
            </Button>
          </div>
          <p className="mt-1.5 text-center text-2xs text-faint">{t("AI responses may be inaccurate. Verify against evidence before acting.")} {t("Rated answers are visible to workspace admins.")}</p>
        </form>}
      </SheetContent>
    </Sheet>
  );
}
