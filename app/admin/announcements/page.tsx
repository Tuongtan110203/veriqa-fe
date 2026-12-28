"use client";

import * as React from "react";
import { Building2, Globe2, Loader2, Megaphone, Search, Send, Square, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { AdminPage, Card, Pager, Pill, type PillColor, fmtAgo, fmtDate, useAdminList } from "@/components/admin/ui";
import { AnnouncementBanner } from "@/components/layout/announcement-banner";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { type AnnouncementRow, type AnnouncementTone, type WorkspaceRow, adminApi } from "@/lib/api/admin.api";
import { ApiError, errorMessage } from "@/lib/api/client";
import { confirmAction, confirmDelete } from "@/lib/confirm";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const stateOf = (a: AnnouncementRow): { label: string; color: PillColor } => {
  const now = Date.now();
  if (a.endsAt && new Date(a.endsAt).getTime() <= now) return { label: "Ended", color: "gray" };
  if (new Date(a.startsAt).getTime() > now) return { label: "Scheduled", color: "amber" };
  return { label: "Showing", color: "green" };
};
const localInput = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);

function WorkspacePicker({ value, onChange }: { value: WorkspaceRow | null; onChange: (w: WorkspaceRow | null) => void }) {
  const [q, setQ] = React.useState("");
  const [found, setFound] = React.useState<WorkspaceRow[]>([]);
  React.useEffect(() => {
    if (q.trim().length < 2) return setFound([]);
    const timer = window.setTimeout(() => {
      void adminApi
        .workspaces({ q: q.trim(), pageSize: 6 })
        .then((r) => setFound(r.data))
        .catch(() => undefined);
    }, 200);
    return () => window.clearTimeout(timer);
  }, [q]);
  if (value)
    return (
      <div className="flex h-9 items-center gap-2 rounded-lg border border-primary/40 bg-primary/[0.05] px-3 text-[0.8125rem]">
        <Building2 className="size-4 text-primary" />
        <span className="flex-1 truncate font-semibold">{value.name}</span>
        <button type="button" onClick={() => onChange(null)} aria-label={t("Choose another workspace")} className="rounded p-0.5 text-muted-foreground hover:text-foreground">
          <X className="size-3.5" />
        </button>
      </div>
    );
  return (
    <div className="relative">
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint" />
      <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Type a workspace name")} className="pl-9" aria-label={t("Workspace")} />
      {found.length > 0 && (
        <ul className="absolute inset-x-0 top-10 z-20 overflow-hidden rounded-xl border border-border bg-surface py-1 shadow-pop">
          {found.map((w) => (
            <li key={w.id}>
              <button type="button" onClick={() => onChange(w)} className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-[0.8125rem] hover:bg-elevated">
                <span className="truncate font-medium">{w.name}</span>
                <span className="text-xs capitalize text-faint">
                  {w.plan} · {t("{n} members", { n: w.members })}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function AdminAnnouncements() {
  const list = useAdminList<AnnouncementRow>((q) => adminApi.announcements(q));
  const blank = { title: "", body: "", tone: "info" as AnnouncementTone, linkUrl: "", linkLabel: "", audience: "all" as "all" | "one", workspace: null as WorkspaceRow | null, startsAt: "", endsAt: "" };
  const [f, setF] = React.useState(blank);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [busy, setBusy] = React.useState("");
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));

  const publish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (f.audience === "one" && !f.workspace) return toast.error(t("Choose the workspace first"));
    const who = f.audience === "all" ? t("every customer") : (f.workspace?.name ?? "");
    if (!(await confirmAction({ title: t("Show this message to {who}?", { who }), description: f.title, confirmLabel: t("Publish"), tone: "default" }))) return;
    setBusy("publish");
    setErrors({});
    try {
      await adminApi.createAnnouncement({
        title: f.title.trim(),
        body: f.body.trim() || undefined,
        tone: f.tone,
        linkUrl: f.linkUrl.trim() || undefined,
        linkLabel: f.linkLabel.trim() || undefined,
        workspaceId: f.audience === "one" ? f.workspace?.id : undefined,
        startsAt: f.startsAt ? new Date(f.startsAt).toISOString() : undefined,
        endsAt: f.endsAt ? new Date(f.endsAt).toISOString() : undefined,
      });
      toast.success(t("Published"));
      setF(blank);
      list.reload();
    } catch (err) {
      if (err instanceof ApiError && err.details)
        setErrors(Object.fromEntries(Object.entries(err.details).map(([k, v]) => [k, Array.isArray(v) ? String(v[0]) : String(v)])));
      toast.error(errorMessage(err));
    } finally {
      setBusy("");
    }
  };
  const end = async (a: AnnouncementRow) => {
    if (!(await confirmAction({ title: t("Stop showing “{title}”?", { title: a.title }), confirmLabel: t("Stop showing"), tone: "default" }))) return;
    setBusy(a.id);
    try {
      await adminApi.endAnnouncement(a.id);
      toast.success(t("No longer shown"));
      list.reload();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy("");
    }
  };
  const remove = async (a: AnnouncementRow) => {
    if (!(await confirmDelete(t("the message “{title}”", { title: a.title })))) return;
    setBusy(a.id);
    try {
      await adminApi.removeAnnouncement(a.id);
      toast.success(t("Deleted"));
      list.reload();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy("");
    }
  };

  return (
    <AdminPage title={t("Announcements")} description={t("A message in a bar at the top of Veriqa: planned maintenance, a new feature, a note for one customer.")}>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Card title={t("New message")} description={t("Customers can close it; it comes back only if you publish a new one.")}>
          <form onSubmit={(e) => void publish(e)} className="grid gap-4 border-t border-border/60 px-5 py-5">
            <div className="grid gap-1.5">
              <Label htmlFor="a-title">{t("Title")}</Label>
              <Input id="a-title" required maxLength={140} value={f.title} onChange={(e) => set("title", e.target.value)} placeholder={t("Maintenance tonight 22:00–22:30")} aria-invalid={!!errors.title} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="a-body">{t("More detail (optional)")}</Label>
              <Textarea id="a-body" rows={2} maxLength={1000} value={f.body} onChange={(e) => set("body", e.target.value)} placeholder={t("Veriqa will be unavailable for about 30 minutes.")} />
            </div>
            <div className="grid gap-1.5">
              <Label>{t("Look")}</Label>
              <div className="inline-flex w-fit rounded-lg border border-border p-0.5">
                {(
                  [
                    ["info", t("News")],
                    ["warning", t("Warning")],
                    ["success", t("Good news")],
                  ] as const
                ).map(([k, l]) => (
                  <button key={k} type="button" onClick={() => set("tone", k)} className={cn("h-8 rounded-md px-3 text-[0.8125rem] font-medium transition", f.tone === k ? "bg-primary text-white" : "text-muted-foreground hover:text-foreground")}>
                    {l}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-[1fr_11.25rem]">
              <div className="grid gap-1.5">
                <Label htmlFor="a-link">{t("Link (optional)")}</Label>
                <Input id="a-link" value={f.linkUrl} onChange={(e) => set("linkUrl", e.target.value)} placeholder="https://… / /settings?tab=billing" aria-invalid={!!errors.linkUrl} />
                {errors.linkUrl && <p className="text-xs text-fail">{t("An https:// address, or a page of Veriqa starting with /")}</p>}
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="a-label">{t("Link text")}</Label>
                <Input id="a-label" maxLength={40} disabled={!f.linkUrl} value={f.linkLabel} onChange={(e) => set("linkLabel", e.target.value)} placeholder={t("Learn more")} />
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label>{t("Who sees it")}</Label>
              <div className="grid gap-2 sm:grid-cols-2">
                {(
                  [
                    ["all", Globe2, t("Everyone"), t("Every signed-in customer")],
                    ["one", Building2, t("One workspace"), t("Only its members")],
                  ] as const
                ).map(([k, Icon, l, d]) => (
                  <button key={k} type="button" onClick={() => set("audience", k)} className={cn("flex items-center gap-3 rounded-xl border p-3 text-left transition", f.audience === k ? "border-primary bg-primary/[0.05] ring-4 ring-primary/10" : "border-border hover:border-border-strong")}>
                    <Icon className={cn("size-5", f.audience === k ? "text-primary" : "text-muted-foreground")} />
                    <span>
                      <span className="block text-[0.8125rem] font-semibold">{l}</span>
                      <span className="block text-xs text-muted-foreground">{d}</span>
                    </span>
                  </button>
                ))}
              </div>
              {f.audience === "one" && <WorkspacePicker value={f.workspace} onChange={(w) => set("workspace", w)} />}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="a-start">{t("Show from")}</Label>
                <Input id="a-start" type="datetime-local" value={f.startsAt} min={localInput(new Date())} onChange={(e) => set("startsAt", e.target.value)} />
                <p className="text-[0.6875rem] text-faint">{t("Empty = now")}</p>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="a-end">{t("Show until")}</Label>
                <Input id="a-end" type="datetime-local" value={f.endsAt} min={f.startsAt || localInput(new Date())} onChange={(e) => set("endsAt", e.target.value)} aria-invalid={!!errors.endsAt} />
                <p className="text-[0.6875rem] text-faint">{errors.endsAt ? <span className="text-fail">{errors.endsAt}</span> : t("Empty = until you stop it")}</p>
              </div>
            </div>
            <div className="flex justify-end">
              <Button type="submit" disabled={!f.title.trim() || busy === "publish"}>
                {busy === "publish" ? <Loader2 className="animate-spin" /> : <Send />} {t("Publish")}
              </Button>
            </div>
          </form>
        </Card>

        <div className="grid content-start gap-4">
          <Card title={t("Preview")} description={t("What customers see at the top of every page")}>
            <div className="border-t border-border/60 bg-[radial-gradient(var(--border)_1px,transparent_1px)] p-5 [background-size:16px_16px]">
              <div className="overflow-hidden rounded-xl border border-border bg-background shadow-sm">
                <div className="flex items-center gap-1.5 border-b border-border/70 bg-surface px-3 py-2">
                  <span className="size-2.5 rounded-full bg-rose-400/70" />
                  <span className="size-2.5 rounded-full bg-amber-400/70" />
                  <span className="size-2.5 rounded-full bg-emerald-400/70" />
                  <span className="ml-2 h-4 flex-1 rounded bg-elevated" />
                </div>
                <div className="p-3">
                  <AnnouncementBanner title={f.title || t("Your title")} body={f.body} tone={f.tone} linkUrl={f.linkUrl || null} linkLabel={f.linkLabel} onDismiss={() => undefined} />
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    {[0, 1, 2].map((i) => (
                      <div key={i} className="h-12 rounded-lg bg-elevated/70" />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </Card>

          <Card title={t("Messages")} description={t("Showing and scheduled first")}>
            {list.error ? (
              <p className="px-5 py-8 text-center text-sm text-fail">{list.error}</p>
            ) : !list.rows ? (
              <div className="grid gap-2 px-5 pb-5">{[0, 1].map((i) => <div key={i} className="h-16 animate-pulse rounded-lg bg-elevated/70" />)}</div>
            ) : list.rows.length === 0 ? (
              <div className="flex flex-col items-center gap-2 px-6 pb-10 pt-4 text-center">
                <span className="grid size-11 place-items-center rounded-2xl bg-primary/10 text-primary">
                  <Megaphone className="size-5" />
                </span>
                <p className="text-[0.8125rem] font-semibold">{t("No messages yet")}</p>
              </div>
            ) : (
              <ul className="border-t border-border/60">
                {list.rows.map((a) => {
                  const s = stateOf(a);
                  return (
                    <li key={a.id} className="flex items-start gap-3 border-b border-border/60 px-5 py-3.5 last:border-0">
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          <Pill color={s.color}>{t(s.label)}</Pill>
                          <span className="truncate text-[0.875rem] font-semibold">{a.title}</span>
                        </span>
                        <span className="mt-1 block text-xs text-muted-foreground">
                          {a.workspaceName ? t("Only {name}", { name: a.workspaceName }) : t("Everyone")} · {t("from {date}", { date: fmtDate(a.startsAt) })}
                          {a.endsAt ? ` · ${t("until {date}", { date: fmtDate(a.endsAt) })}` : ""}
                        </span>
                        <span className="block text-[0.6875rem] text-faint">
                          {a.createdBy ?? "—"} · {fmtAgo(a.createdAt)}
                        </span>
                      </span>
                      <span className="flex shrink-0 gap-1">
                        {s.label !== "Ended" && (
                          <Button size="xs" variant="secondary" disabled={busy === a.id} onClick={() => void end(a)}>
                            <Square /> {t("Stop")}
                          </Button>
                        )}
                        <Button size="icon-xs" variant="ghost" className="text-fail hover:text-fail" disabled={busy === a.id} onClick={() => void remove(a)} aria-label={t("Delete")}>
                          <Trash2 />
                        </Button>
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
            <Pager page={list.page} pageSize={list.pageSize} total={list.total} more={list.more} loading={list.loading} onPage={list.setPage} />
          </Card>
        </div>
      </div>
    </AdminPage>
  );
}
