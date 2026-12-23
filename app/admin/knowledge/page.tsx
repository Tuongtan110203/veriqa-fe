"use client";

import * as React from "react";
import Link from "next/link";
import { GraduationCap, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AdminPage, Card, Pager, Pill, SearchBox, Toolbar, fmtAgo, useAdminList } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { type KnowledgeRow, adminApi } from "@/lib/api/admin.api";
import { errorMessage } from "@/lib/api/client";
import { confirmDelete } from "@/lib/confirm";
import { t } from "@/lib/i18n";

export default function AdminKnowledge() {
  const list = useAdminList<KnowledgeRow>((q) => adminApi.knowledge(q));
  const [adding, setAdding] = React.useState(false);
  const [form, setForm] = React.useState({ question: "", answer: "" });
  const [busy, setBusy] = React.useState(false);

  const add = async () => {
    setBusy(true);
    try {
      await adminApi.teach({ question: form.question.trim(), answer: form.answer.trim() });
      toast.success(t("The assistant knows it now"));
      setForm({ question: "", answer: "" });
      setAdding(false);
      list.reload();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const remove = async (k: KnowledgeRow) => {
    if (!(await confirmDelete(t("this answer"), t("The assistant no longer uses it.")))) return;
    try {
      await adminApi.forget(k.id);
      list.reload();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  return (
    <AdminPage
      title={t("Knowledge base")}
      description={t("Answers the Veriqa team taught the assistant. It searches them together with the docs, and prefers them.")}
      actions={
        <Button onClick={() => setAdding((v) => !v)}>
          <Plus /> {t("Teach an answer")}
        </Button>
      }
    >
      {adding && (
        <Card title={t("Teach an answer")} className="mb-4" bodyClassName="grid gap-3 px-5 pb-5">
          <input value={form.question} onChange={(e) => setForm((f) => ({ ...f, question: e.target.value }))} maxLength={2000} placeholder={t("Question, as a customer would ask it")} className="h-10 rounded-xl border border-border bg-surface px-3.5 text-sm outline-none focus:border-primary" />
          <textarea value={form.answer} onChange={(e) => setForm((f) => ({ ...f, answer: e.target.value }))} maxLength={8000} rows={5} placeholder={t("The answer")} className="resize-y rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm outline-none focus:border-primary" />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setAdding(false)}>{t("Cancel")}</Button>
            <Button disabled={busy || form.question.trim().length < 3 || !form.answer.trim()} onClick={() => void add()}>
              {busy ? <Loader2 className="animate-spin" /> : <GraduationCap />} {t("Teach")}
            </Button>
          </div>
        </Card>
      )}
      <Card>
        <Toolbar>
          <SearchBox value={list.filters.q} onChange={(v) => list.set("q", v)} placeholder={t("Search questions and answers")} />
        </Toolbar>
        {list.error ? (
          <p className="px-5 py-10 text-center text-sm text-fail">{list.error}</p>
        ) : !list.rows ? (
          <div className="grid gap-2 px-5 py-4">{[0, 1, 2].map((i) => <div key={i} className="h-20 animate-pulse rounded-xl bg-elevated/70" />)}</div>
        ) : list.rows.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-5 py-16 text-center">
            <span className="grid size-12 place-items-center rounded-2xl bg-primary-soft text-primary"><GraduationCap className="size-5" /></span>
            <p className="font-semibold">{t("Nothing taught yet")}</p>
            <p className="max-w-sm text-sm text-muted-foreground">{t("Tick “Teach the assistant this answer” when you answer a customer, or teach one here.")}</p>
          </div>
        ) : (
          <ul>
            {list.rows.map((k) => (
              <li key={k.id} className="flex items-start gap-4 border-b border-border/60 px-5 py-4 last:border-0">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{k.question}</p>
                  <p className="mt-1 line-clamp-3 whitespace-pre-wrap text-sm text-muted-foreground">{k.answer}</p>
                  <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-faint">
                    <span>{k.createdBy ?? "—"} · {fmtAgo(k.createdAt)}</span>
                    {!k.indexed && <Pill color="amber">{t("Found by words only")}</Pill>}
                    {k.conversationId && <Link href={`/admin/support/${k.conversationId}`} className="text-primary hover:underline">{t("From a conversation")}</Link>}
                  </p>
                </div>
                <Button size="icon-xs" variant="ghost" aria-label={t("Delete")} className="text-fail hover:text-fail" onClick={() => void remove(k)}>
                  <Trash2 />
                </Button>
              </li>
            ))}
          </ul>
        )}
        <Pager page={list.page} pageSize={list.pageSize} total={list.total} more={list.more} loading={list.loading} onPage={list.setPage} onPageSize={list.setPageSize} />
      </Card>
    </AdminPage>
  );
}
