"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, CheckCircle2, Clock, Copy, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/controls";
import { workspacesApi, type BillingOrder, type WorkspaceBillingOverview } from "@/lib/api/workspaces.api";
import { errorMessage } from "@/lib/api/client";
import { useRealtime } from "@/lib/realtime";
import { PLAN_LABEL, useSession } from "@/lib/session";
import { t } from "@/lib/i18n";

const CHECKOUT_TTL_SECONDS = 5 * 60;

function fmtVnd(amount: number) {
  return `${amount.toLocaleString("vi-VN")} ₫`;
}

function fmtCountdown(sec: number) {
  const s = Math.max(0, Math.floor(sec));
  const m = String(Math.floor(s / 60)).padStart(2, "0");
  const r = String(s % 60).padStart(2, "0");
  return `${m}:${r}`;
}

function CopyRow({
  label,
  value,
  mono = false,
  highlight = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
  highlight?: boolean;
}) {
  const copy = () => {
    void navigator.clipboard.writeText(value);
    toast.success(t("Copied {label}", { label }));
  };
  return (
    <div className="flex items-center justify-between gap-4 py-3.5 text-base">
      <span className="text-muted-foreground">{label}</span>
      <div className="flex items-center gap-2">
        <span
          className={
            highlight
              ? "font-mono text-lg font-bold text-foreground"
              : mono
                ? "font-mono font-semibold text-foreground"
                : "font-medium text-foreground"
          }
        >
          {value}
        </span>
        <button
          type="button"
          onClick={copy}
          aria-label={t("Copy {label}", { label })}
          className="rounded-md p-1.5 text-faint transition hover:bg-hover hover:text-foreground"
        >
          <Copy className="size-4" />
        </button>
      </div>
    </div>
  );
}

export function BillingCheckout() {
  const router = useRouter();
  const params = useSearchParams();
  const orderCode = Number(params.get("order") ?? "0");
  const { workspace, refresh: refreshSession } = useSession();

  const [overview, setOverview] = React.useState<WorkspaceBillingOverview | null>(null);
  const [order, setOrder] = React.useState<BillingOrder | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [secondsLeft, setSecondsLeft] = React.useState<number>(CHECKOUT_TTL_SECONDS);
  const [expired, setExpired] = React.useState(false);
  const [simulating, setSimulating] = React.useState(false);
  const handledPaidRef = React.useRef(false);

  const handlePaid = React.useCallback(async () => {
    if (handledPaidRef.current) return;
    handledPaidRef.current = true;
    toast.success(t("Payment confirmed! Plan upgraded."));
    await refreshSession();
  }, [refreshSession]);

  const loadOverview = React.useCallback(async () => {
    if (!workspace || !orderCode) return;
    try {
      const res = await workspacesApi.billing(workspace.id);
      setOverview(res);
      const found = res.orders.find((o) => o.orderCode === orderCode) ?? null;
      if (!found) {
        setError(t("Billing order not found."));
      } else {
        setOrder(found);
        const elapsed = Math.floor((Date.now() - new Date(found.createdAt).getTime()) / 1000);
        const left = Math.max(0, CHECKOUT_TTL_SECONDS - elapsed);
        setSecondsLeft(left);
        if (found.status === "paid") {
          void handlePaid();
        } else if (found.status === "cancelled" || left === 0) {
          setExpired(true);
        }
      }
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [workspace, orderCode, handlePaid]);

  React.useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  // Real-time update when SePay webhook arrives
  useRealtime("workspace", () => {
    void loadOverview();
  });

  // Countdown tick
  React.useEffect(() => {
    if (!order || order.status !== "pending" || expired) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setExpired(true);
          if (workspace) {
            void workspacesApi.billingCancelOrder(workspace.id, order.orderCode).catch(() => {});
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [order, expired, workspace]);

  // Automatic background polling (fallback if webhook hasn't arrived yet)
  React.useEffect(() => {
    if (!workspace || !order || order.status !== "pending" || expired) return;
    if (overview?.sandboxAvailable && !overview?.billingAvailable) return;
    const id = setInterval(async () => {
      try {
        const updated = await workspacesApi.billingSyncOrder(workspace.id, order.orderCode, false);
        setOrder(updated);
        if (updated.status === "paid") {
          void handlePaid();
        }
      } catch {
        // ignore transient polling errors
      }
    }, 4000);
    return () => clearInterval(id);
  }, [workspace, order, expired, overview?.sandboxAvailable, overview?.billingAvailable, handlePaid]);

  const cancelAndBack = async () => {
    if (workspace && order && order.status === "pending") {
      try {
        await workspacesApi.billingCancelOrder(workspace.id, order.orderCode);
      } catch {
        // ignore
      }
    }
    router.push("/settings?tab=billing");
  };

  const simulatePay = async () => {
    if (!workspace || !order) return;
    setSimulating(true);
    try {
      const updated = await workspacesApi.billingSyncOrder(workspace.id, order.orderCode, true);
      setOrder(updated);
      if (updated.status === "paid") {
        void handlePaid();
      }
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setSimulating(false);
    }
  };

  if (!workspace) return null;

  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-10 sm:px-8">
      <div className="mb-6 flex items-center justify-between gap-3">
        <Button variant="ghost" size="default" onClick={() => void cancelAndBack()} className="-ml-2 text-muted-foreground">
          <ArrowLeft className="size-4" />
          {t("Back to Plan & billing")}
        </Button>
        {order?.status === "pending" && !expired && (
          <div className="flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-1.5 text-sm">
            <Clock className="size-4 text-warn" />
            <span className="text-muted-foreground">{t("Expires in")}</span>
            <span className="font-mono text-base font-semibold text-foreground">{fmtCountdown(secondsLeft)}</span>
          </div>
        )}
      </div>

      {loading ? (
        <Skeleton className="h-[480px] rounded-xl" />
      ) : error || !order ? (
        <div className="rounded-xl border border-border bg-surface p-12 text-center">
          <p className="text-base text-fail">{error || t("Billing order not found.")}</p>
          <Button asChild size="default" variant="outline" className="mt-5">
            <Link href="/settings?tab=billing">{t("Back to Plan & billing")}</Link>
          </Button>
        </div>
      ) : order.status === "paid" ? (
        <div className="mx-auto max-w-xl rounded-2xl border border-border bg-surface p-8 shadow-sm sm:p-10">
          <div className="flex flex-col items-center text-center">
            <div className="flex size-14 items-center justify-center rounded-full border border-pass/25 bg-pass/10 text-pass">
              <CheckCircle2 className="size-7" />
            </div>
            <h1 className="mt-4 text-2xl font-semibold tracking-tight">{t("Payment confirmed")}</h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              {t("Your workspace has been upgraded to {plan}.", {
                plan: t(PLAN_LABEL[order.plan] ?? order.plan),
              })}
            </p>
          </div>

          <div className="mt-7 divide-y divide-border rounded-xl border border-border bg-elevated/40 px-5 text-sm">
            <div className="flex items-center justify-between gap-4 py-3">
              <span className="text-muted-foreground">{t("Order")}</span>
              <span className="font-mono font-semibold text-foreground">#{order.orderCode}</span>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <span className="text-muted-foreground">{t("Plan")}</span>
              <span className="font-medium text-foreground">
                {t(PLAN_LABEL[order.plan] ?? order.plan)} ({t(order.cycle === "annual" ? "Annual" : "Monthly")})
              </span>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <span className="text-muted-foreground">{t("Seats")}</span>
              <span className="font-medium text-foreground">{t("{0} editors", { 0: String(order.editorsBilled) })}</span>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <span className="text-muted-foreground">{t("Amount paid")}</span>
              <span className="font-mono text-base font-bold text-pass">{fmtVnd(order.amountVnd)}</span>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <span className="text-muted-foreground">{t("Paid at")}</span>
              <span className="font-medium text-foreground">
                {new Date(order.paidAt ?? order.createdAt).toLocaleString()}
              </span>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Button asChild size="default" className="min-w-44">
              <Link href="/settings?tab=billing">{t("Back to Plan & billing")}</Link>
            </Button>
            <Button asChild size="default" variant="outline">
              <Link href="/dashboard">{t("Go to Dashboard")}</Link>
            </Button>
          </div>
        </div>
      ) : expired ? (
        <div className="rounded-xl border border-border bg-surface p-14 text-center">
          <Clock className="mx-auto size-10 text-muted-foreground" />
          <h1 className="mt-4 text-lg font-semibold">{t("Payment session expired")}</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {t("The 5-minute payment window has ended. Please create a new upgrade order.")}
          </p>
          <Button asChild size="default" className="mt-6">
            <Link href="/settings?tab=billing">{t("Back to Plan & billing")}</Link>
          </Button>
        </div>
      ) : (
        <div className="grid gap-8 lg:grid-cols-12">
          {/* QR code */}
          <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-surface p-8 lg:col-span-5">
            {order.qrCode && (
              <div className="rounded-2xl border border-border bg-white p-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={
                    order.qrCode.startsWith("http")
                      ? order.qrCode
                      : `https://api.qrserver.com/v1/create-qr-code/?size=288x288&data=${encodeURIComponent(order.qrCode)}`
                  }
                  alt="VietQR"
                  className="size-64 object-contain sm:size-72"
                />
              </div>
            )}
            <p className="mt-4 text-center text-sm text-muted-foreground">
              {t("Scan with TPBank or any banking app to pay via VietQR.")}
            </p>
            <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin text-primary" />
              <span>{t("Waiting for transfer confirmation…")}</span>
            </div>
          </div>

          {/* Transfer details */}
          <div className="flex flex-col justify-between rounded-xl border border-border bg-surface p-8 lg:col-span-7">
            <div>
              <div className="border-b border-border pb-4">
                <h1 className="text-xl font-semibold">
                  {t(PLAN_LABEL[order.plan] ?? order.plan)} ({t(order.cycle === "annual" ? "Annual" : "Monthly")})
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  {t("Order #{code}", { code: String(order.orderCode) })} · {t("{0} editors", { 0: String(order.editorsBilled) })}
                </p>
              </div>

              <div className="mt-3 divide-y divide-border">
                {overview?.bank && (
                  <>
                    <CopyRow label={t("Bank")} value={overview.bank.bankCode} />
                    <CopyRow label={t("Account number")} value={overview.bank.bankAccount} mono />
                    <CopyRow label={t("Account name")} value={overview.bank.accountName} />
                  </>
                )}
                <CopyRow label={t("Amount")} value={fmtVnd(order.amountVnd)} highlight />
                <CopyRow label={t("Transfer content")} value={`VQ${order.orderCode}`} mono highlight />
              </div>
            </div>

            <div className="mt-6 space-y-3 border-t border-border pt-5">
              <p className="text-sm text-muted-foreground">
                {t("Your plan will upgrade automatically as soon as the transfer is received.")}
              </p>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <Button variant="outline" size="default" onClick={() => void cancelAndBack()}>
                  {t("Cancel order")}
                </Button>
                {overview?.sandboxAvailable && !overview?.billingAvailable && (
                  <Button size="default" disabled={simulating} onClick={() => void simulatePay()}>
                    {simulating && <Loader2 className="animate-spin" />}
                    {t("Simulate payment (dev)")}
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
