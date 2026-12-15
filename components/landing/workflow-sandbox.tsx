"use client";
import * as React from "react";
import {
  Activity,
  Bandage,
  CheckCircle2,
  FileText,
  FlaskConical,
  PlayCircle,
  RefreshCw,
  Sparkles,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { Locale } from "@/lib/i18n";
import { getLandingCopy } from "./landing-copy";
import { TabPanelSkeleton } from "./skeletons";
import { t } from "@/lib/i18n";

const SAMPLE_ROWS = {
  cases: [
    { id: "TC-014", title: "Verify OTP step-up above 10,000,000 ₫", tag: "Functional", status: "pass" as const, label: "Active" },
    { id: "TC-015", title: "Boundary transfer at 10,000,000 ₫ skips OTP", tag: "Boundary", status: "pass" as const, label: "Active" },
    { id: "TC-016", title: "Tampered QR checksum returns QR-403", tag: "Security", status: "ai" as const, label: "AI Draft" },
    { id: "TC-017", title: "Insufficient balance shows quick top-up CTA", tag: "UI", status: "pass" as const, label: "Active" },
  ],
  executions: [
    { id: "RUN-1185", title: "PR #1185 · Checkout & VietQR E2E", tag: "main · 42s", status: "pass" as const, label: "38/38 Passed" },
    { id: "RUN-1184", title: "PR #1182 · Risk Step-Up Regression", tag: "staging · 1m 14s", status: "fail" as const, label: "4 Failed" },
    { id: "RUN-1183", title: "Nightly Smoke · CoreBank Open API", tag: "prod · 58s", status: "pass" as const, label: "24/24 Passed" },
    { id: "RUN-1182", title: "PR #1179 · Cart Voucher Expiry", tag: "develop · 39s", status: "flaky" as const, label: "1 Flaky" },
  ],
  healing: [
    { id: "HL-09", title: ".btn-pay-v2 → getByRole('button', { name: 'Pay now' })", tag: "VinaPay Wallet", status: "pass" as const, label: "98% match" },
    { id: "HL-08", title: "#otp-input-0 → getByLabel('OTP verification code')", tag: "VinaPay Wallet", status: "pass" as const, label: "96% match" },
    { id: "HL-07", title: ".voucher-apply → getByTestId('apply-voucher-btn')", tag: "ShopNow", status: "ai" as const, label: "Suggested" },
    { id: "HL-06", title: "div.card > a:nth-child(2) → getByLink('Order #1024')", tag: "ShopNow", status: "pass" as const, label: "95% match" },
  ],
  analytics: [
    { id: "AN-01", title: "Overall suite pass rate (last 14 days)", tag: "+3.4% vs prev", status: "pass" as const, label: "96.8%" },
    { id: "AN-02", title: "Mean time to root-cause diagnosis", tag: "AI assisted", status: "ai" as const, label: "1.8 min" },
    { id: "AN-03", title: "Flaky locator rate across 6 projects", tag: "−62% drop", status: "pass" as const, label: "1.9%" },
    { id: "AN-04", title: "CI minutes saved via PR impact filtering", tag: "GitHub Actions", status: "run" as const, label: "412 min" },
  ],
};

export function WorkflowSandbox({ locale }: { locale: Locale }) {
  const copy = getLandingCopy(locale).workflow;
  const [activeStep, setActiveStep] = React.useState(0);
  const [activeTab, setActiveTab] = React.useState<keyof typeof SAMPLE_ROWS>("cases");
  const [loadingTab, setLoadingTab] = React.useState(false);

  const triggerTabLoad = React.useCallback((nextTab: keyof typeof SAMPLE_ROWS) => {
    setActiveTab(nextTab);
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setLoadingTab(false);
      return;
    }
    setLoadingTab(true);
  }, []);

  React.useEffect(() => {
    if (!loadingTab) return;
    const t = window.setTimeout(() => setLoadingTab(false), 380);
    return () => window.clearTimeout(t);
  }, [loadingTab]);

  const rows = SAMPLE_ROWS[activeTab];

  return (
    <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <Badge variant="default" className="px-3 py-1">
            <FlaskConical className="size-3.5 text-primary" aria-hidden="true" />
            {copy.eyebrow}
          </Badge>
          <h2 className="mt-4 text-balance text-2xl font-bold tracking-[-0.025em] text-foreground sm:text-[34px] sm:leading-[1.18]">
            {copy.title}
          </h2>
          <p className="mt-2.5 text-sm leading-6 text-muted-foreground sm:text-base">{copy.subtitle}</p>
        </div>

        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => triggerTabLoad(activeTab)}
          className="shrink-0 self-start sm:self-end"
        >
          <RefreshCw className={cn("size-3.5", loadingTab && "animate-spin")} aria-hidden="true" />
          {copy.replaySkeleton}
        </Button>
      </div>

      {/* 3-step pipeline cards with animated flow indicator */}
      <div className="relative mt-10 grid gap-4 md:grid-cols-3">
        {copy.steps.map((s, idx) => {
          const selected = idx === activeStep;
          const tabMap: (keyof typeof SAMPLE_ROWS)[] = ["cases", "executions", "healing"];
          const StepIcon = [FileText, PlayCircle, Bandage][idx];
          return (
            <button
              key={s.step}
              type="button"
              onClick={() => {
                setActiveStep(idx);
                triggerTabLoad(tabMap[idx]);
              }}
              aria-pressed={selected}
              className={cn(
                "group relative flex flex-col items-start rounded-2xl border p-5 text-left transition-[transform,border-color,background-color,box-shadow] duration-200 ease-out hover:-translate-y-0.5",
                selected
                  ? "border-primary bg-surface shadow-[var(--shadow-pop)]"
                  : "border-border bg-surface/75 hover:border-border-strong hover:bg-surface",
              )}
            >
              <div className="flex w-full items-center justify-between">
                <span
                  className={cn(
                    "inline-flex size-9 items-center justify-center rounded-xl transition-colors",
                    selected ? "bg-primary text-primary-foreground" : "bg-elevated text-primary",
                  )}
                >
                  <StepIcon className="size-4" aria-hidden="true" />
                </span>
                <span className="font-mono text-xs font-semibold text-faint">{s.step}</span>
              </div>
              <h3 className="mt-4 text-base font-semibold text-foreground">{s.title}</h3>
              <p className="mt-1.5 text-sm leading-6 text-muted-foreground">{s.desc}</p>
            </button>
          );
        })}
      </div>

      {/* Interactive Live Workspace Preview with Skeleton transition */}
      <div className="mt-8 rounded-2xl border border-border bg-surface p-5 shadow-[var(--shadow-card)] sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label={t("Workspace modules preview")}>
            {copy.tabs.map((tab) => {
              const id = tab.id as keyof typeof SAMPLE_ROWS;
              const isActive = activeTab === id;
              const TabIcon =
                id === "cases"
                  ? FileText
                  : id === "executions"
                    ? PlayCircle
                    : id === "healing"
                      ? Bandage
                      : Activity;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => triggerTabLoad(id)}
                  className={cn(
                    "inline-flex h-9 items-center gap-2 rounded-lg px-3.5 text-xs font-medium transition-colors",
                    isActive
                      ? "bg-primary-soft text-primary ring-1 ring-primary/25"
                      : "text-muted-foreground hover:bg-hover hover:text-foreground",
                  )}
                >
                  <TabIcon className="size-3.5" aria-hidden="true" />
                  {tab.label}
                </button>
              );
            })}
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <Sparkles className="size-3.5 text-ai" aria-hidden="true" />
            VinaPay Wallet · Workspace Preview
          </span>
        </div>

        <div className="min-h-[296px]" role="tabpanel">
          {loadingTab ? (
            <TabPanelSkeleton />
          ) : (
            <div key={activeTab} className="mt-5 space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                {[
                  { label: "Total items", val: activeTab === "analytics" ? "4 KPIs" : "31 active" },
                  { label: "Coverage", val: "94.2%" },
                  { label: "Last synced", val: "Just now" },
                ].map((stat, idx) => (
                  <div
                    key={stat.label}
                    className="anim-fade-up rounded-xl border border-border bg-elevated/45 px-4 py-3"
                    style={{ animationDuration: "280ms", animationDelay: `${idx * 40}ms` }}
                  >
                    <p className="text-xs text-muted-foreground">{stat.label}</p>
                    <p className="mt-0.5 tabular text-lg font-bold text-foreground">{stat.val}</p>
                  </div>
                ))}
              </div>

              <ul className="space-y-2">
                {rows.map((row, idx) => {
                  const StatusIcon =
                    row.status === "pass"
                      ? CheckCircle2
                      : row.status === "fail"
                        ? XCircle
                        : row.status === "ai"
                          ? Sparkles
                          : PlayCircle;
                  return (
                    <li
                      key={row.id}
                      className="anim-fade-up flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border px-4 py-3 transition-colors hover:bg-hover/60"
                      style={{ animationDuration: "300ms", animationDelay: `${80 + idx * 45}ms` }}
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <span className="shrink-0 rounded-md bg-elevated px-2 py-0.5 font-mono text-2xs font-semibold text-primary">
                          {row.id}
                        </span>
                        <span className="truncate text-sm font-medium text-foreground">{row.title}</span>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <Badge variant="outline">{row.tag}</Badge>
                        <Badge variant={row.status}>
                          <StatusIcon className="size-3" aria-hidden="true" />
                          {row.label}
                        </Badge>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
