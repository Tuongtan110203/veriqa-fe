"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Bot, Check, ExternalLink, GraduationCap, Headset, Info, Loader2, PanelRightClose, PanelRightOpen, Send } from "lucide-react";
import { toast } from "sonner";
import { supportChanged } from "@/components/admin/support-inbox";
import { SUPPORT_REASON, SUPPORT_STATUS } from "@/components/admin/support-meta";
import { Avatar, Pill, fmtAgo, fmtDate, planColor, useAdminItem } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { type SupportDetail, type SupportMessage, adminApi } from "@/lib/api/admin.api";
import { errorMessage } from "@/lib/api/client";
import { confirmAction } from "@/lib/confirm";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const day = (iso: string) => new Date(iso).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
const clock = (iso: string) => new Date(iso).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });

function Bubble({ m, customer, first }: { m: SupportMessage; customer: string; first: boolean }) {
  const agent = m.role === "agent";
  const ai = m.role === "assistant";
  return (
    <div className={cn("flex gap-2.5", agent && "flex-row-reverse", !first && "mt-1")}>
      <span className="w-7 shrink-0">
        {first &&
          (m.role === "user" ? (
            <Avatar name={customer} size="sm" />
          ) : (
            <span className={cn("grid size-7 place-items-center rounded-full", ai ? "bg-blue-100 text-blue-600 dark:bg-blue-500/15" : "bg-primary text-white")}>
              {ai ? <Bot className="size-3.5" /> : <Headset className="size-3.5" />}
            </span>
          ))}
      </span>
      <div className={cn("flex max-w-[72%] flex-col", agent ? "items-end" : "items-start")}>
        {first && (
          <p className="mb-1 px-1 text-[0.6875rem] text-muted-foreground">
            <span className="font-semibold text-foreground">{m.role === "user" ? customer : ai ? t("Veriqa Assistant (AI)") : `${t("Veriqa expert")} · ${m.authorName ?? ""}`}</span>
          </p>
        )}
        <div
          title={fmtDate(m.createdAt)}
          className={cn(
            "whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-[0.875rem] leading-6",
            m.role === "user" && "bg-elevated text-foreground",
            ai && "border border-blue-200/70 bg-blue-50/50 text-foreground dark:border-blue-500/20 dark:bg-blue-500/5",
            agent && "bg-primary text-white",
          )}
        >
          {m.content}
        </div>
        <p className="mt-0.5 px-1 text-[0.65625rem] text-faint">
          {clock(m.createdAt)}
          {m.feedback === -1 && <span className="ml-1.5 font-medium text-rose-600">· {t("rated not helpful")}</span>}
        </p>
      </div>
    </div>
  );
}

function Details({ c }: { c: SupportDetail }) {
  const rows: [string, React.ReactNode][] = [
    [t("Workspace"), <Link key="w" href={`/admin/workspaces/${c.workspaceId}`} className="font-medium hover:text-primary">{c.workspaceName}</Link>],
    [t("Plan"), <Pill key="p" color={planColor(c.workspacePlan)}>{c.workspacePlan}</Pill>],
    [t("Why"), c.reason ? t(SUPPORT_REASON[c.reason]) : "—"],
    [t("Asked"), fmtDate(c.requestedAt)],
    [t("Expert"), c.adminName ?? "—"],
    [t("Messages"), String(c.messages.length)],
  ];
  return (
    <aside className="hidden w-72 shrink-0 flex-col overflow-y-auto border-l border-border/80 bg-elevated/20 lg:flex">
      <div className="flex flex-col items-center gap-2 border-b border-border/80 px-5 py-6 text-center">
        <Avatar name={c.userName || c.userEmail} size="lg" />
        <div className="min-w-0">
          <p className="truncate font-semibold">{c.userName}</p>
          <p className="truncate text-[0.8125rem] text-muted-foreground">{c.userEmail}</p>
        </div>
        <Link href={`/admin/users/${c.userId}`} className="inline-flex items-center gap-1 text-[0.8125rem] font-medium text-primary hover:underline">
          {t("Open profile")} <ExternalLink className="size-3" />
        </Link>
      </div>
      <dl className="px-5 py-3">
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-center justify-between gap-3 border-b border-dashed border-border/80 py-2.5 text-[0.8125rem] last:border-0">
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="min-w-0 truncate text-right">{v}</dd>
          </div>
        ))}
      </dl>
      {c.question && (
        <div className="mx-4 mb-4 rounded-xl border border-border bg-surface p-3.5">
          <p className="mb-1 text-[0.6875rem] font-semibold uppercase tracking-[0.08em] text-faint">{t("What they asked")}</p>
          <p className="text-[0.8125rem] leading-5">{c.question}</p>
        </div>
      )}
    </aside>
  );
}

/** One support conversation: the chat with the customer, a box to answer (and teach), and who they are. */
export function SupportConversation({ id }: { id: string }) {
  const { item: c, setItem, error, reload } = useAdminItem(() => adminApi.supportDetail(id), [id]);
  const [message, setMessage] = React.useState("");
  const [teach, setTeach] = React.useState(true);
  const [question, setQuestion] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState("");
  const [details, setDetails] = React.useState(true);
  const scroller = React.useRef<HTMLDivElement>(null);

  // the customer may write while the admin is here: follow the conversation
  React.useEffect(() => {
    const timer = window.setInterval(reload, 8_000);
    return () => window.clearInterval(timer);
  }, [reload]);
  React.useEffect(() => {
    setQuestion(null);
    setMessage("");
  }, [id]);
  const count = c?.messages.length ?? 0;
  React.useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [count, id]);

  if (error) return <p className="p-8 text-center text-sm text-fail">{error}</p>;
  if (!c || c.id !== id)
    return (
      <div className="flex h-full items-center justify-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin text-primary" /> {t("Loading…")}
      </div>
    );

  const rememberAs = question ?? c.question ?? "";
  const send = async () => {
    if (!message.trim()) return;
    setBusy("send");
    try {
      setItem(await adminApi.supportReply(c.id, { message: message.trim(), teach, question: teach ? rememberAs.trim() || undefined : undefined }));
      setMessage("");
      toast.success(teach ? t("Answer sent and taught to the assistant") : t("Answer sent"));
      supportChanged();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy("");
    }
  };
  const handBack = async () => {
    if (!(await confirmAction({ title: t("Close this conversation?"), description: t("It leaves your list. If the customer writes again, it comes back as waiting and you are emailed."), confirmLabel: t("Close conversation"), tone: "default" }))) return;
    setBusy("resolve");
    try {
      setItem(await adminApi.supportResolve(c.id));
      toast.success(t("Conversation closed"));
      supportChanged();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy("");
    }
  };

  const status = SUPPORT_STATUS[c.status];
  const name = c.userName || c.userEmail;
  // group messages: a new day gets a divider, the same sender in a row shares one header
  const items: React.ReactNode[] = [];
  c.messages.forEach((m, i) => {
    const prev = c.messages[i - 1];
    const newDay = !prev || day(prev.createdAt) !== day(m.createdAt);
    if (newDay)
      items.push(
        <div key={`d-${m.id}`} className="my-4 flex items-center gap-3 text-[0.6875rem] font-medium text-faint">
          <span className="h-px flex-1 bg-border" /> {day(m.createdAt)} <span className="h-px flex-1 bg-border" />
        </div>,
      );
    const first = newDay || prev?.role !== m.role || new Date(m.createdAt).getTime() - new Date(prev.createdAt).getTime() > 5 * 60_000;
    items.push(
      <div key={m.id} className={cn(first && i > 0 && !newDay && "mt-4")}>
        <Bubble m={m} customer={name} first={first} />
      </div>,
    );
  });

  return (
    <div className="flex h-full">
      <div className="flex min-w-0 flex-1 flex-col">
        {/* header */}
        <header className="flex items-center gap-3 border-b border-border/80 px-4 py-3">
          <Link href="/admin/support" aria-label={t("Support inbox")} className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-elevated md:hidden">
            <ArrowLeft className="size-4" />
          </Link>
          <Avatar name={name} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold leading-5">{name}</p>
            <p className="truncate text-xs text-muted-foreground">
              {c.workspaceName} · <span className="capitalize">{c.workspacePlan}</span> · {t("asked {ago}", { ago: fmtAgo(c.requestedAt) })}
            </p>
          </div>
          <Pill color={status.color}>{t(status.label)}</Pill>
          {c.status === "active" && (
            <Button size="sm" variant="secondary" className="shrink-0" disabled={!!busy} onClick={() => void handBack()} aria-label={t("Close conversation")} title={t("Close conversation")}>
              {busy === "resolve" ? <Loader2 className="animate-spin" /> : <Check />} <span className="hidden 2xl:inline">{t("Close conversation")}</span>
            </Button>
          )}
          <button
            onClick={() => setDetails((d) => !d)}
            aria-label={details ? t("Hide details") : t("Show details")}
            title={details ? t("Hide details") : t("Show details")}
            className="hidden size-8 place-items-center rounded-lg text-muted-foreground hover:bg-elevated hover:text-foreground lg:grid"
          >
            {details ? <PanelRightClose className="size-4" /> : <PanelRightOpen className="size-4" />}
          </button>
        </header>

        {/* state */}
        {c.status !== "active" && (
          <div className={cn("flex items-start gap-2.5 border-b px-5 py-2.5 text-[0.8125rem]", c.status === "waiting" ? "border-amber-200/70 bg-amber-50/70 text-amber-900 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300" : "border-border/80 bg-elevated/40 text-muted-foreground")}>
            <Info className="mt-0.5 size-4 shrink-0" />
            {c.status === "waiting"
              ? t("{name} is waiting for a person. They see your answer in their chat and are notified; the AI no longer answers here.", { name })
              : t("This conversation is closed. Write to open it again.")}
          </div>
        )}

        {/* messages */}
        <div ref={scroller} className="flex-1 overflow-y-auto bg-background/40 px-5 py-4">
          {items}
        </div>

        {/* composer */}
        <div className="border-t border-border/80 bg-surface p-3">
          <div className="rounded-xl border border-border bg-background/60 transition focus-within:border-primary focus-within:shadow-[0_0_0_4px_rgb(79_70_229/0.12)]">
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) void send();
              }}
              rows={3}
              maxLength={5000}
              placeholder={t("Write to {name}… (Ctrl+Enter to send)", { name })}
              aria-label={t("Your answer")}
              className="block w-full resize-none bg-transparent px-3.5 pt-3 text-[0.875rem] leading-6 outline-none placeholder:text-faint"
            />
            <div className="flex flex-wrap items-center gap-2 px-2.5 pb-2.5">
              <label className={cn("inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1 text-[0.78125rem] font-medium transition-colors", teach ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-elevated")}>
                <input type="checkbox" className="sr-only" checked={teach} onChange={(e) => setTeach(e.target.checked)} />
                <GraduationCap className="size-4" /> {t("Teach the assistant this answer")}
              </label>
              <Button size="sm" className="ml-auto" disabled={!message.trim() || !!busy} onClick={() => void send()}>
                {busy === "send" ? <Loader2 className="animate-spin" /> : <Send />} {c.status === "active" ? t("Send") : t("Join and send")}
              </Button>
            </div>
          </div>
          {teach && (
            <label className="mt-2 flex items-center gap-2 px-1 text-[0.75rem] text-muted-foreground">
              <span className="shrink-0">{t("Remember it as")}</span>
              <input
                value={rememberAs}
                onChange={(e) => setQuestion(e.target.value)}
                maxLength={2000}
                placeholder={t("The question to remember it under")}
                aria-label={t("The question to remember it under")}
                className="h-8 min-w-0 flex-1 rounded-lg border border-border bg-background/60 px-2.5 text-[0.8125rem] text-foreground outline-none focus:border-primary"
              />
            </label>
          )}
        </div>
      </div>
      {details && <Details c={c} />}
    </div>
  );
}
