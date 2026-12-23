"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Bot, GraduationCap, Headset, Loader2, RotateCcw, Send } from "lucide-react";
import { toast } from "sonner";
import { SUPPORT_REASON, SUPPORT_STATUS } from "@/components/admin/support-meta";
import { AdminPage, Avatar, Card, Facts, Loading, Pill, fmtAgo, fmtDate, planColor, useAdminItem } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { type SupportMessage, adminApi } from "@/lib/api/admin.api";
import { errorMessage } from "@/lib/api/client";
import { confirmAction } from "@/lib/confirm";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

function Bubble({ m, customer }: { m: SupportMessage; customer: string }) {
  const mine = m.role === "agent";
  const who = m.role === "user" ? customer : m.role === "assistant" ? t("Veriqa Assistant (AI)") : `${t("Veriqa expert")} · ${m.authorName ?? ""}`;
  return (
    <div className={cn("flex gap-3", mine && "flex-row-reverse")}>
      {m.role === "user" ? (
        <Avatar name={customer} size="sm" />
      ) : (
        <span className={cn("grid size-7 shrink-0 place-items-center rounded-full", m.role === "assistant" ? "bg-violet-50 text-violet-600 dark:bg-violet-500/15" : "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15")}>
          {m.role === "assistant" ? <Bot className="size-3.5" /> : <Headset className="size-3.5" />}
        </span>
      )}
      <div className={cn("max-w-[78%]", mine && "text-right")}>
        <p className="mb-1 text-[11px] text-muted-foreground">
          <span className="font-semibold text-foreground">{who}</span> · <span title={fmtDate(m.createdAt)}>{fmtAgo(m.createdAt)}</span>
          {m.feedback === -1 && <span className="ml-1.5 text-rose-600">· {t("rated not helpful")}</span>}
        </p>
        <div
          className={cn(
            "inline-block whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-left text-sm leading-6",
            m.role === "user" && "rounded-tl-sm bg-elevated",
            m.role === "assistant" && "rounded-tl-sm border border-border bg-surface",
            mine && "rounded-tr-sm bg-primary text-white",
          )}
        >
          {m.content}
        </div>
      </div>
    </div>
  );
}

export default function AdminSupportConversation() {
  const { id } = useParams<{ id: string }>();
  const { item: c, setItem, error, reload } = useAdminItem(() => adminApi.supportDetail(id), [id]);
  const [message, setMessage] = React.useState("");
  const [teach, setTeach] = React.useState(true);
  const [question, setQuestion] = React.useState("");
  const [busy, setBusy] = React.useState("");
  const endRef = React.useRef<HTMLDivElement>(null);

  // the customer may write while the admin is here: follow the conversation
  React.useEffect(() => {
    const timer = window.setInterval(reload, 10_000);
    return () => window.clearInterval(timer);
  }, [reload]);
  React.useEffect(() => {
    if (c && !question) setQuestion(c.question ?? "");
  }, [c, question]);
  const count = c?.messages.length ?? 0;
  React.useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [count]);

  if (error) return <AdminPage title={t("Conversation")} back={{ href: "/admin/support", label: t("Support inbox") }}><p className="text-sm text-fail">{error}</p></AdminPage>;
  if (!c) return <Loading />;

  const send = async () => {
    if (!message.trim()) return;
    setBusy("send");
    try {
      setItem(await adminApi.supportReply(c.id, { message: message.trim(), teach, question: teach ? question.trim() || undefined : undefined }));
      setMessage("");
      toast.success(teach ? t("Answer sent and taught to the assistant") : t("Answer sent"));
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy("");
    }
  };
  const handBack = async () => {
    if (!(await confirmAction({ title: t("Hand the conversation back to the AI?"), description: t("The assistant answers this customer again. You can join again any time."), confirmLabel: t("Hand back"), tone: "default" }))) return;
    setBusy("resolve");
    try {
      setItem(await adminApi.supportResolve(c.id));
      toast.success(t("The assistant answers again"));
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy("");
    }
  };
  const status = SUPPORT_STATUS[c.status];

  return (
    <AdminPage
      back={{ href: "/admin/support", label: t("Support inbox") }}
      title={c.title || c.question || t("Conversation")}
      actions={
        <>
          <Pill color={status.color}>{t(status.label)}</Pill>
          {c.status === "active" && (
            <Button size="sm" variant="secondary" disabled={!!busy} onClick={() => void handBack()}>
              {busy === "resolve" ? <Loader2 className="animate-spin" /> : <RotateCcw />} {t("Hand back to the AI")}
            </Button>
          )}
        </>
      }
    >
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Card bodyClassName="flex h-[calc(100dvh-230px)] min-h-[480px] flex-col">
          <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
            {c.messages.map((m) => (
              <Bubble key={m.id} m={m} customer={c.userName || c.userEmail} />
            ))}
            <div ref={endRef} />
          </div>
          <div className="border-t border-border bg-elevated/30 p-4">
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) void send();
              }}
              rows={3}
              maxLength={5000}
              placeholder={t("Write your answer — the customer sees it in their assistant chat (Ctrl+Enter to send)")}
              className="w-full resize-none rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm outline-none transition focus:border-primary focus:shadow-[0_0_0_4px_rgb(79_70_229/0.12)]"
            />
            <div className="mt-2.5 flex flex-wrap items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] font-medium">
                <input type="checkbox" className="size-4 accent-[var(--primary)]" checked={teach} onChange={(e) => setTeach(e.target.checked)} />
                <GraduationCap className="size-4 text-primary" /> {t("Teach the assistant this answer")}
              </label>
              <Button className="ml-auto" disabled={!message.trim() || !!busy} onClick={() => void send()}>
                {busy === "send" ? <Loader2 className="animate-spin" /> : <Send />} {c.status === "active" ? t("Send") : t("Join and send")}
              </Button>
            </div>
            {teach && (
              <input
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                maxLength={2000}
                placeholder={t("The question to remember it under")}
                aria-label={t("The question to remember it under")}
                className="mt-2 h-9 w-full rounded-lg border border-border bg-surface px-3 text-[13px] outline-none focus:border-primary"
              />
            )}
          </div>
        </Card>

        <div className="grid content-start gap-4">
          <Card title={t("Customer")}>
            <div className="flex items-center gap-3 px-5 pb-4">
              <Avatar name={c.userName || c.userEmail} size="lg" />
              <div className="min-w-0">
                <Link href={`/admin/users/${c.userId}`} className="block truncate font-semibold hover:text-primary">{c.userName}</Link>
                <p className="truncate text-sm text-muted-foreground">{c.userEmail}</p>
              </div>
            </div>
            <Facts
              single
              items={[
                [t("Workspace"), <Link key="w" href={`/admin/workspaces/${c.workspaceId}`} className="hover:text-primary">{c.workspaceName}</Link>],
                [t("Plan"), <Pill key="p" color={planColor(c.workspacePlan)}>{c.workspacePlan}</Pill>],
                [t("Why"), c.reason ? t(SUPPORT_REASON[c.reason]) : "—"],
                [t("Asked"), fmtDate(c.requestedAt)],
                [t("Expert"), c.adminName ?? "—"],
              ]}
            />
          </Card>
          <Card title={t("What they asked")}>
            <p className="px-5 pb-5 text-sm leading-6">“{c.question ?? "—"}”</p>
          </Card>
        </div>
      </div>
    </AdminPage>
  );
}
