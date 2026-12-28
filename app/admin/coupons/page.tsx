"use client";

import * as React from "react";
import { Check, Copy, Loader2, Percent, Plus, Shuffle, Tag, TicketPercent, Wallet } from "lucide-react";
import { toast } from "sonner";
import { AdminPage, Card, KpiCard, Pager, SearchBox, Table, Td, Toolbar, fmtDate, fmtVnd, useAdminList } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/controls";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input, Label, Textarea } from "@/components/ui/input";
import { type CouponRow, type NewCoupon, adminApi } from "@/lib/api/admin.api";
import { ApiError, errorMessage } from "@/lib/api/client";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const randomCode = () => {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return `VQ-${Array.from({ length: 6 }, () => abc[Math.floor(Math.random() * abc.length)]).join("")}`;
};
const discountText = (c: { percentOff: number | null; amountOffVnd: number | null }) => (c.percentOff ? `−${c.percentOff}%` : `−${fmtVnd(c.amountOffVnd ?? 0)}`);
const PLAN_NAMES: Record<string, string> = { team: "Team", business: "Business" };
/** Monthly prices of the paid plans (a year costs ten months), as in the API's plan catalog. */
const PRICES: Record<string, number> = { team: 29_000, business: 59_000 };

function Chips<T extends string>({ value, onChange, options, label }: { value: T[]; onChange: (v: T[]) => void; options: [T, string][]; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map(([v, l]) => {
        const on = value.includes(v);
        return (
          <button
            key={v}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(on ? value.filter((x) => x !== v) : [...value, v])}
            className={cn("inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-[0.8125rem] font-medium transition", on ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:border-border-strong hover:text-foreground")}
          >
            {on && <Check className="size-3.5" />} {l}
          </button>
        );
      })}
    </div>
  );
}

function NewCouponDialog({ open, onOpenChange, onCreated }: { open: boolean; onOpenChange: (o: boolean) => void; onCreated: () => void }) {
  const blank = { code: "", kind: "percent" as "percent" | "amount", value: "", plans: [] as string[], cycles: [] as string[], max: "", expires: "", note: "" };
  const [f, setF] = React.useState(blank);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [busy, setBusy] = React.useState(false);
  React.useEffect(() => {
    if (open) {
      setF({ ...blank, code: randomCode() });
      setErrors({});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = Number(f.value);
    const body: NewCoupon = {
      code: f.code.trim().toUpperCase(),
      ...(f.kind === "percent" ? { percentOff: value } : { amountOffVnd: value }),
      plans: f.plans.length ? f.plans : undefined,
      cycles: f.cycles.length ? f.cycles : undefined,
      maxRedemptions: f.max ? Number(f.max) : undefined,
      expiresAt: f.expires ? new Date(`${f.expires}T23:59:59`).toISOString() : undefined,
      note: f.note.trim() || undefined,
    };
    setBusy(true);
    try {
      await adminApi.createCoupon(body);
      toast.success(t("Code {code} created", { code: body.code }));
      onCreated();
      onOpenChange(false);
    } catch (err) {
      if (err instanceof ApiError && err.details)
        setErrors(Object.fromEntries(Object.entries(err.details).map(([k, v]) => [k, Array.isArray(v) ? String(v[0]) : String(v)])));
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  // what the code does to the real prices of the plans and billing it is for (none picked = all of them)
  const value = Number(f.value);
  const preview =
    value > 0
      ? (f.plans.length ? f.plans : ["team", "business"]).flatMap((plan) =>
          (f.cycles.length ? f.cycles : ["monthly", "annual"]).map((cycle) => {
            const price = (PRICES[plan] ?? 0) * (cycle === "annual" ? 10 : 1);
            const off = f.kind === "percent" ? Math.round((price * Math.min(100, value)) / 100) : Math.min(price, value);
            return { key: `${plan}-${cycle}`, label: `${PLAN_NAMES[plan] ?? plan} · ${cycle === "annual" ? t("Yearly") : t("Monthly")}`, from: price, to: price - off };
          }),
        )
      : [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <form onSubmit={(e) => void submit(e)}>
          <DialogHeader>
            <DialogTitle>{t("New discount code")}</DialogTitle>
            <DialogDescription>{t("Customers type it at checkout. It counts as used when the order is paid.")}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 px-6 py-4">
            <div className="grid gap-1.5">
              <Label htmlFor="c-code">{t("Code")}</Label>
              <div className="flex gap-2">
                <Input id="c-code" value={f.code} onChange={(e) => set("code", e.target.value.toUpperCase())} maxLength={32} className="font-mono font-semibold tracking-wider" aria-invalid={!!errors.code} />
                <Button type="button" variant="secondary" size="icon" onClick={() => set("code", randomCode())} aria-label={t("Random code")} title={t("Random code")}>
                  <Shuffle />
                </Button>
              </div>
              {errors.code && <p className="text-xs text-fail">{errors.code}</p>}
            </div>
            <div className="grid gap-1.5">
              <Label>{t("Discount")}</Label>
              <div className="flex gap-2">
                <div className="inline-flex rounded-lg border border-border p-0.5">
                  {(
                    [
                      ["percent", "%"],
                      ["amount", "₫"],
                    ] as const
                  ).map(([k, l]) => (
                    <button key={k} type="button" onClick={() => set("kind", k)} className={cn("h-8 w-10 rounded-md text-sm font-semibold transition", f.kind === k ? "bg-primary text-white" : "text-muted-foreground hover:text-foreground")}>
                      {l}
                    </button>
                  ))}
                </div>
                <Input type="number" required min={f.kind === "percent" ? 1 : 1000} max={f.kind === "percent" ? 100 : undefined} step={f.kind === "percent" ? 1 : 1000} value={f.value} onChange={(e) => set("value", e.target.value)} placeholder={f.kind === "percent" ? "50" : "10000"} className="w-36" />
              </div>
              {preview.length > 0 && (
                <ul className="mt-1 grid gap-1 rounded-lg bg-elevated/60 px-3 py-2 text-xs">
                  {preview.map((r) => (
                    <li key={r.key} className="flex items-center justify-between gap-3">
                      <span className="text-muted-foreground">{r.label}</span>
                      <span className="tabular">
                        <span className="text-faint line-through">{fmtVnd(r.from)}</span> → <span className={cn("font-semibold", r.to === 0 ? "text-pass" : "text-foreground")}>{r.to === 0 ? t("Free") : fmtVnd(r.to)}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label>{t("Plans")}</Label>
                <Chips label={t("Plans")} value={f.plans} onChange={(v) => set("plans", v)} options={[["team", "Team"], ["business", "Business"]]} />
                <p className="text-[0.6875rem] text-faint">{t("None picked = every paid plan")}</p>
              </div>
              <div className="grid gap-1.5">
                <Label>{t("Billing")}</Label>
                <Chips label={t("Billing")} value={f.cycles} onChange={(v) => set("cycles", v)} options={[["monthly", t("Monthly")], ["annual", t("Yearly")]]} />
                <p className="text-[0.6875rem] text-faint">{t("None picked = both")}</p>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="c-max">{t("Uses at most")}</Label>
                <Input id="c-max" type="number" min={1} value={f.max} onChange={(e) => set("max", e.target.value)} placeholder={t("No limit")} />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="c-exp">{t("Valid until")}</Label>
                <Input id="c-exp" type="date" value={f.expires} min={new Date().toLocaleDateString("en-CA")} onChange={(e) => set("expires", e.target.value)} />
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="c-note">{t("Note (only admins see it)")}</Label>
              <Textarea id="c-note" rows={2} maxLength={200} value={f.note} onChange={(e) => set("note", e.target.value)} placeholder={t("e.g. Launch week on Facebook")} />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              {t("Cancel")}
            </Button>
            <Button type="submit" disabled={busy || !f.value}>
              {busy ? <Loader2 className="animate-spin" /> : <Plus />} {t("Create code")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function AdminCoupons() {
  const list = useAdminList<CouponRow>((q) => adminApi.coupons(q));
  const [open, setOpen] = React.useState(false);
  const [busy, setBusy] = React.useState("");
  const rows = list.rows ?? [];
  const totals = {
    active: rows.filter((c) => c.active && (!c.expiresAt || new Date(c.expiresAt) > new Date())).length,
    used: rows.reduce((n, c) => n + c.redemptions, 0),
    revenue: rows.reduce((n, c) => n + c.revenueVnd, 0),
    discount: rows.reduce((n, c) => n + c.discountVnd, 0),
  };

  const toggle = async (c: CouponRow, active: boolean) => {
    setBusy(c.id);
    try {
      await adminApi.setCouponActive(c.id, active);
      toast.success(active ? t("{code} is on", { code: c.code }) : t("{code} is off: nobody can use it now", { code: c.code }));
      list.reload();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy("");
    }
  };
  const copy = (code: string) => {
    void navigator.clipboard.writeText(code);
    toast.success(t("Copied {code}", { code }));
  };

  return (
    <AdminPage
      title={t("Discount codes")}
      description={t("Codes customers type at checkout for a percentage or an amount off a paid plan. A 100 % code starts the plan without paying.")}
      actions={
        <Button onClick={() => setOpen(true)}>
          <Plus /> {t("New code")}
        </Button>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label={t("Codes on")} value={totals.active} hint={t("turned on and not expired")} icon={Tag} accent="indigo" />
        <KpiCard label={t("Times used")} value={totals.used} hint={t("paid orders with a code")} icon={TicketPercent} accent="violet" delay={40} />
        <KpiCard label={t("Paid with codes")} value={fmtVnd(totals.revenue)} hint={t("what customers paid")} icon={Wallet} accent="emerald" delay={80} />
        <KpiCard label={t("Given away")} value={fmtVnd(totals.discount)} hint={t("taken off the price")} icon={Percent} accent="amber" delay={120} />
      </div>

      <Card className="mt-4">
        <Toolbar>
          <SearchBox value={list.filters.q} onChange={(v) => list.set("q", v)} placeholder={t("Search code or note")} />
        </Toolbar>
        <Table head={[t("Code"), t("Discount"), t("For"), t("Used"), t("Paid through it"), t("Valid until"), t("On")]} loading={!list.rows} empty={list.rows?.length === 0} error={list.error}>
          {rows.map((c) => {
            const expired = !!c.expiresAt && new Date(c.expiresAt) < new Date();
            const usedUp = c.maxRedemptions !== null && c.redemptions >= c.maxRedemptions;
            const pct = c.maxRedemptions ? Math.min(100, (c.redemptions / c.maxRedemptions) * 100) : null;
            return (
              <tr key={c.id} className={cn(!c.active && "opacity-55")}>
                <Td>
                  <span className="flex items-center gap-2">
                    <span className="rounded-md border border-dashed border-primary/40 bg-primary/[0.06] px-2 py-0.5 font-mono text-[0.8125rem] font-bold tracking-wider text-primary">{c.code}</span>
                    <button onClick={() => copy(c.code)} aria-label={t("Copy {code}", { code: c.code })} className="rounded-md p-1 text-faint transition hover:bg-elevated hover:text-foreground">
                      <Copy className="size-3.5" />
                    </button>
                  </span>
                  {c.note && <span className="mt-1 block max-w-[15rem] truncate text-xs text-muted-foreground">{c.note}</span>}
                </Td>
                <Td className="font-semibold tabular">{discountText(c)}</Td>
                <Td className="text-[0.8125rem] text-muted-foreground">
                  {c.plans?.length ? c.plans.map((p) => PLAN_NAMES[p] ?? p).join(", ") : t("Every plan")}
                  <span className="block text-xs text-faint">{c.cycles?.length ? c.cycles.map((x) => (x === "annual" ? t("Yearly") : t("Monthly"))).join(", ") : t("Monthly and yearly")}</span>
                </Td>
                <Td>
                  <span className="tabular font-semibold">{c.redemptions}</span>
                  <span className="text-muted-foreground"> / {c.maxRedemptions ?? "∞"}</span>
                  {pct !== null && (
                    <span className="mt-1 block h-1.5 w-24 overflow-hidden rounded-full bg-elevated">
                      <span className={cn("block h-full rounded-full", usedUp ? "bg-rose-500" : "bg-primary")} style={{ width: `${pct}%` }} />
                    </span>
                  )}
                </Td>
                <Td className="tabular">
                  {fmtVnd(c.revenueVnd)}
                  {c.discountVnd > 0 && <span className="block text-xs text-faint">{t("{x} off", { x: fmtVnd(c.discountVnd) })}</span>}
                </Td>
                <Td className={cn("text-[0.8125rem]", expired ? "font-medium text-rose-600" : "text-muted-foreground")}>{c.expiresAt ? `${fmtDate(c.expiresAt)}${expired ? ` · ${t("expired")}` : ""}` : t("No end")}</Td>
                <Td>
                  <Switch checked={c.active} disabled={busy === c.id} onCheckedChange={(v) => void toggle(c, v)} aria-label={t("Code {code} on", { code: c.code })} />
                </Td>
              </tr>
            );
          })}
        </Table>
        <Pager page={list.page} pageSize={list.pageSize} total={list.total} more={list.more} loading={list.loading} onPage={list.setPage} onPageSize={list.setPageSize} />
      </Card>
      <NewCouponDialog open={open} onOpenChange={setOpen} onCreated={list.reload} />
    </AdminPage>
  );
}
