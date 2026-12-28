"use client";

import * as React from "react";
import { Bot, ChevronDown, Mail, ServerCrash, Webhook } from "lucide-react";
import { PALETTE, TrendBars } from "@/components/admin/charts";
import { AdminPage, Card, FilterSelect, Pager, SearchBox, Segmented, Toolbar, fmtAgo, fmtDate, useAdminItem, useAdminList } from "@/components/admin/ui";
import { type SystemEventKind, type SystemEventRow, adminApi } from "@/lib/api/admin.api";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const KINDS: { key: SystemEventKind; short: string; label: string; hint: string; icon: React.ComponentType<{ className?: string }>; color: string; chip: string }[] = [
  { key: "http", short: "Server", label: "Server errors", hint: "Customers saw “Something went wrong”", icon: ServerCrash, color: PALETTE[5], chip: "bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300" },
  { key: "mail", short: "Email", label: "Emails not sent", hint: "Codes, invitations, notifications", icon: Mail, color: PALETTE[4], chip: "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300" },
  { key: "webhook", short: "Webhooks", label: "Webhooks refused", hint: "SePay and GitHub calls we turned away", icon: Webhook, color: PALETTE[2], chip: "bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300" },
  { key: "job", short: "AI", label: "AI jobs failed", hint: "Generation, analysis, assistant", icon: Bot, color: PALETTE[1], chip: "bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300" },
];
const KIND = Object.fromEntries(KINDS.map((k) => [k.key, k])) as Record<SystemEventKind, (typeof KINDS)[number]>;

function EventRow({ e }: { e: SystemEventRow }) {
  const [open, setOpen] = React.useState(false);
  const k = KIND[e.kind];
  const d = e.details as { method?: string; path?: string; status?: number; to?: string; subject?: string; stack?: string; userEmail?: string; code?: string };
  const where = d.path ? `${d.method ?? ""} ${d.path}`.trim() : d.to ? `→ ${d.to}` : null;
  return (
    <li className="border-b border-border/60 last:border-0">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-start gap-3 px-5 py-3.5 text-left transition-colors hover:bg-elevated/50">
        <span className={cn("mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg", k.chip)}>
          <k.icon className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 text-[0.875rem] font-medium leading-5">{e.message}</span>
          <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
            <span>{t(k.label)}</span>
            {where && (
              <>
                <span className="text-faint">·</span>
                <span className="font-mono text-[0.71875rem]">{where}</span>
              </>
            )}
            {d.status && (
              <span className={cn("rounded px-1.5 font-mono text-[0.6875rem] font-semibold", d.status >= 500 ? "bg-rose-500/10 text-rose-600" : "bg-amber-500/10 text-amber-700")}>{d.status}</span>
            )}
            {d.userEmail && (
              <>
                <span className="text-faint">·</span>
                <span>{d.userEmail}</span>
              </>
            )}
          </span>
        </span>
        <span className="shrink-0 text-right">
          <span className="block text-xs text-muted-foreground" title={fmtDate(e.createdAt)}>
            {fmtAgo(e.createdAt)}
          </span>
          <ChevronDown className={cn("ml-auto mt-1 size-4 text-faint transition-transform", open && "rotate-180")} />
        </span>
      </button>
      {open && (
        <div className="px-5 pb-4 pl-16">
          <pre className="max-h-80 overflow-auto rounded-xl border border-border bg-elevated/50 p-3.5 font-mono text-[0.71875rem] leading-5 text-muted-foreground">{JSON.stringify(e.details, null, 2)}</pre>
        </div>
      )}
    </li>
  );
}

export default function AdminErrors() {
  const summary = useAdminItem(() => adminApi.errorSummary(), []);
  const list = useAdminList<SystemEventRow>((q) => adminApi.errors(q), { kind: "", days: "7" });
  const s = summary.item;
  const count = (kind: SystemEventKind, f: "day" | "week") => s?.totals.find((x) => x.kind === kind)?.[f] ?? 0;

  const chart = React.useMemo(() => {
    const days = Array.from({ length: 14 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - 13 + i);
      return d.toLocaleDateString("en-CA");
    });
    return days.map((day) => ({ day, ...Object.fromEntries(KINDS.map((k) => [k.key, s?.daily.find((x) => x.date === day && x.kind === k.key)?.n ?? 0])) }));
  }, [s]);
  const quiet = !!s && s.totals.every((x) => x.week === 0);

  return (
    <AdminPage title={t("System errors")} description={t("What went wrong on the server in the last 30 days: errors customers saw, emails that did not leave, webhooks turned away and AI jobs that failed.")}>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {KINDS.map((k, i) => {
          const on = list.filters.kind === k.key;
          const day = count(k.key, "day");
          return (
            <button
              key={k.key}
              onClick={() => list.set("kind", on ? "" : k.key)}
              aria-pressed={on}
              className={cn(
                "anim-fade-up rounded-2xl border bg-surface p-5 text-left shadow-[0_1px_2px_rgb(16_24_40/0.04)] transition-all hover:-translate-y-0.5 hover:shadow-[0_16px_32px_-20px_rgb(79_70_229/0.4)]",
                on ? "border-primary ring-4 ring-primary/10" : "border-border/80",
              )}
              style={{ animationDelay: `${i * 40}ms` }}
            >
              <span className="flex items-start justify-between gap-3">
                <span className="text-[0.8125rem] font-medium text-muted-foreground">{t(k.label)}</span>
                <span className={cn("grid size-9 place-items-center rounded-xl", k.chip)}>
                  <k.icon className="size-4.5" />
                </span>
              </span>
              <span className={cn("mt-1 block text-[1.875rem] font-bold leading-9 tracking-[-0.03em] tabular", day > 0 && k.key === "http" && "text-rose-600")}>{s ? day : "—"}</span>
              <span className="mt-1 block text-xs text-muted-foreground">
                {t("last 24 hours")} · {t("{n} in 7 days", { n: count(k.key, "week") })}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_26.25rem]">
        <Card title={t("Last 14 days")} description={t("Each bar is a day, coloured by kind")}>
          <div className="px-3 pb-4">
            {quiet ? (
              <div className="grid h-[15rem] place-items-center text-center">
                <div>
                  <p className="text-[0.9375rem] font-semibold text-emerald-600">{t("All quiet")}</p>
                  <p className="mt-1 text-[0.8125rem] text-muted-foreground">{t("Nothing went wrong this week.")}</p>
                </div>
              </div>
            ) : (
              <TrendBars data={chart} series={KINDS.map((k) => ({ key: k.key, label: t(k.label), color: k.color }))} />
            )}
          </div>
        </Card>
        <Card title={t("Fix these first")} description={t("The same failure, most often, in the last 7 days")}>
          {!s ? (
            <div className="grid gap-2 px-5 pb-5">{[0, 1, 2].map((i) => <div key={i} className="h-12 animate-pulse rounded-lg bg-elevated/70" />)}</div>
          ) : s.top.length === 0 ? (
            <p className="px-5 pb-6 text-[0.8125rem] text-muted-foreground">{t("Nothing repeated.")}</p>
          ) : (
            <ol className="px-3 pb-3">
              {s.top.map((x, i) => (
                <li key={i} className="flex items-start gap-3 rounded-xl px-2 py-2.5 hover:bg-elevated/50">
                  <span className="grid size-6 shrink-0 place-items-center rounded-md text-[0.6875rem] font-bold text-white" style={{ background: KIND[x.kind].color }}>
                    {x.n}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 text-[0.8125rem] leading-5">{x.message}</span>
                    <span className="text-[0.6875rem] text-faint">
                      {t(KIND[x.kind].label)} · {t("last {ago}", { ago: fmtAgo(x.last) })}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>

      <Card className="mt-4">
        <Toolbar>
          <Segmented
            label={t("Kind")}
            value={list.filters.kind as SystemEventKind | ""}
            onChange={(v) => list.set("kind", v)}
            options={[["", t("All")], ...KINDS.map((k): [SystemEventKind, string] => [k.key, t(k.short)])]}
          />
          <SearchBox value={list.filters.q} onChange={(v) => list.set("q", v)} placeholder={t("Search message, path or email")} />
          <FilterSelect label={t("Period")} value={list.filters.days} onChange={(v) => list.set("days", v)} options={[["1", t("Last 24 hours")], ["7", t("Last 7 days")], ["0", t("Last 30 days")]]} />
        </Toolbar>
        {list.error ? (
          <p className="px-5 py-10 text-center text-sm text-fail">{list.error}</p>
        ) : !list.rows ? (
          <div className="grid gap-2 p-5">{[0, 1, 2, 3].map((i) => <div key={i} className="h-12 animate-pulse rounded-lg bg-elevated/70" />)}</div>
        ) : list.rows.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-5 py-14 text-center">
            <span className="grid size-11 place-items-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15">
              <ServerCrash className="size-5" />
            </span>
            <p className="font-semibold">{t("Nothing went wrong")}</p>
            <p className="text-[0.8125rem] text-muted-foreground">{t("Errors appear here as soon as they happen.")}</p>
          </div>
        ) : (
          <ul aria-busy={list.loading} className={cn("transition-opacity", list.loading && "opacity-50")}>
            {list.rows.map((e) => (
              <EventRow key={e.id} e={e} />
            ))}
          </ul>
        )}
        <Pager page={list.page} pageSize={list.pageSize} total={list.total} more={list.more} loading={list.loading} onPage={list.setPage} onPageSize={list.setPageSize} />
      </Card>
    </AdminPage>
  );
}
