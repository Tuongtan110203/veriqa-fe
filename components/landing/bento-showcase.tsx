"use client";
import * as React from "react";
import {
  AlertTriangle,
  Bandage,
  Bot,
  CheckCircle2,
  GitBranch,
  GitPullRequest,
  PlayCircle,
  ShieldCheck,
  Sparkles,
  Users,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { Locale } from "@/lib/i18n";
import { getLandingCopy } from "./landing-copy";
import { t } from "@/lib/i18n";

export function BentoShowcase({ locale }: { locale: Locale }) {
  const copy = getLandingCopy(locale).bento;
  const [selectedCriterion, setSelectedCriterion] = React.useState(0);
  const [healMode, setHealMode] = React.useState<"broken" | "healed">("healed");

  return (
    <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <div className="mx-auto max-w-2xl text-center">
        <Badge variant="ai" className="px-3 py-1">
          <Sparkles className="size-3.5" aria-hidden="true" />
          {copy.eyebrow}
        </Badge>
        <h2 className="mt-4 text-balance text-2xl font-bold tracking-[-0.025em] text-foreground sm:text-[34px] sm:leading-[1.18]">
          {copy.title}
        </h2>
        <p className="mt-3 text-sm leading-6 text-muted-foreground sm:text-base">{copy.subtitle}</p>
      </div>

      <div className="mt-12 grid gap-4 md:grid-cols-6">
        {/* Card 1: AI Requirements -> Clickable interactive criteria */}
        <article
          className="anim-scale-in group flex flex-col justify-between rounded-2xl border border-border bg-surface p-6 transition-[transform,box-shadow,border-color] duration-200 ease-out hover:-translate-y-1 hover:border-border-strong hover:shadow-[var(--shadow-pop)] md:col-span-3"
          style={{ animationDelay: "0ms" }}
        >
          <div>
            <Badge variant="ai">{copy.cards.req.tag}</Badge>
            <h3 className="mt-3 text-lg font-semibold tracking-[-0.01em] text-foreground">
              {copy.cards.req.title}
            </h3>
            <p className="mt-1.5 text-sm text-muted-foreground">{copy.cards.req.desc}</p>
          </div>

          <div className="mt-5 space-y-2">
            {copy.cards.req.criteria.map((c, idx) => {
              const active = idx === selectedCriterion;
              return (
                <button
                  key={c.code}
                  type="button"
                  onClick={() => setSelectedCriterion(idx)}
                  aria-pressed={active}
                  className={cn(
                    "flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left text-xs transition-colors",
                    active
                      ? "border-primary/40 bg-primary-soft text-foreground"
                      : "border-border bg-elevated/50 text-muted-foreground hover:bg-hover hover:text-foreground",
                  )}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="shrink-0 rounded-md bg-surface px-1.5 py-0.5 font-mono text-2xs font-semibold text-primary ring-1 ring-border">
                      {c.code}
                    </span>
                    <span className="truncate font-medium">{c.text}</span>
                  </div>
                  <Badge variant={active ? "ai" : "outline"} className="shrink-0 tabular">
                    {c.count} cases
                  </Badge>
                </button>
              );
            })}
          </div>
        </article>

        {/* Card 2: Playwright Runner Telemetry */}
        <article
          className="anim-scale-in flex flex-col justify-between rounded-2xl border border-border bg-surface p-6 transition-[transform,box-shadow,border-color] duration-200 ease-out hover:-translate-y-1 hover:border-border-strong hover:shadow-[var(--shadow-pop)] md:col-span-3"
          style={{ animationDelay: "45ms" }}
        >
          <div>
            <Badge variant="run">
              <PlayCircle className="size-3" aria-hidden="true" />
              {copy.cards.runner.tag}
            </Badge>
            <h3 className="mt-3 text-lg font-semibold tracking-[-0.01em] text-foreground">
              {copy.cards.runner.title}
            </h3>
            <p className="mt-1.5 text-sm text-muted-foreground">{copy.cards.runner.desc}</p>
          </div>

          <div className="mt-5 space-y-3 rounded-xl border border-border bg-elevated/45 p-4">
            {[
              { label: copy.cards.runner.passed, count: 142, pct: 0.88, Icon: CheckCircle2, bar: "bg-pass", badge: "pass" as const },
              { label: copy.cards.runner.flaky, count: 11, pct: 0.24, Icon: AlertTriangle, bar: "bg-flaky", badge: "flaky" as const },
              { label: copy.cards.runner.failed, count: 4, pct: 0.12, Icon: XCircle, bar: "bg-fail", badge: "fail" as const },
            ].map((row) => (
              <div key={row.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <Badge variant={row.badge}>
                    <row.Icon className="size-3" aria-hidden="true" />
                    {row.label}
                  </Badge>
                  <span className="tabular font-mono text-xs font-semibold text-foreground">{row.count}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-border/70">
                  <div
                    className={cn("h-full origin-left rounded-full transition-transform duration-500 ease-out", row.bar)}
                    style={{ transform: `scaleX(${row.pct})` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </article>

        {/* Card 3: AI Root Cause */}
        <article
          className="anim-scale-in flex flex-col justify-between rounded-2xl border border-border bg-surface p-6 transition-[transform,box-shadow,border-color] duration-200 ease-out hover:-translate-y-1 hover:border-border-strong hover:shadow-[var(--shadow-pop)] md:col-span-2"
          style={{ animationDelay: "90ms" }}
        >
          <div>
            <Badge variant="ai">
              <Bot className="size-3" aria-hidden="true" />
              {copy.cards.rca.tag}
            </Badge>
            <h3 className="mt-3 text-base font-semibold text-foreground">{copy.cards.rca.title}</h3>
            <p className="mt-1.5 text-sm text-muted-foreground">{copy.cards.rca.desc}</p>
          </div>
          <div className="ai-dashed mt-5 rounded-xl p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-ai">Hypothesis</span>
              <Badge variant="ai">{copy.cards.rca.badge}</Badge>
            </div>
            <p className="mt-1.5 font-mono text-2xs leading-5 text-foreground">
              {copy.cards.rca.hypothesis}
            </p>
          </div>
        </article>

        {/* Card 4: Self-Healing Locator toggle */}
        <article
          className="anim-scale-in flex flex-col justify-between rounded-2xl border border-border bg-surface p-6 transition-[transform,box-shadow,border-color] duration-200 ease-out hover:-translate-y-1 hover:border-border-strong hover:shadow-[var(--shadow-pop)] md:col-span-2"
          style={{ animationDelay: "135ms" }}
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <Badge variant="pass">
                <Bandage className="size-3" aria-hidden="true" />
                {copy.cards.heal.tag}
              </Badge>
              <div className="inline-flex rounded-lg bg-elevated p-0.5 text-2xs" role="group" aria-label={t("Locator diff toggle")}>
                {(["broken", "healed"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={healMode === m}
                    onClick={() => setHealMode(m)}
                    className={cn(
                      "rounded-md px-2 py-1 font-medium transition-colors",
                      healMode === m ? "bg-surface text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {m === "broken" ? copy.cards.heal.broken : copy.cards.heal.healed}
                  </button>
                ))}
              </div>
            </div>
            <h3 className="mt-3 text-base font-semibold text-foreground">{copy.cards.heal.title}</h3>
            <p className="mt-1.5 text-sm text-muted-foreground">{copy.cards.heal.desc}</p>
          </div>

          <div
            className={cn(
              "mt-5 rounded-xl border p-3 font-mono text-2xs leading-5 transition-colors",
              healMode === "broken"
                ? "border-fail/30 bg-fail/5 text-fail"
                : "border-pass/30 bg-pass/5 text-pass",
            )}
          >
            {healMode === "broken"
              ? "page.locator('.btn-submit-v2.primary')"
              : "page.getByRole('button', { name: 'Confirm transfer' })"}
          </div>
        </article>

        {/* Card 5: GitHub CI Sync */}
        <article
          className="anim-scale-in flex flex-col justify-between rounded-2xl border border-border bg-surface p-6 transition-[transform,box-shadow,border-color] duration-200 ease-out hover:-translate-y-1 hover:border-border-strong hover:shadow-[var(--shadow-pop)] md:col-span-2"
          style={{ animationDelay: "180ms" }}
        >
          <div>
            <Badge variant="outline">
              <GitPullRequest className="size-3" aria-hidden="true" />
              {copy.cards.github.tag}
            </Badge>
            <h3 className="mt-3 text-base font-semibold text-foreground">{copy.cards.github.title}</h3>
            <p className="mt-1.5 text-sm text-muted-foreground">{copy.cards.github.desc}</p>
          </div>

          <div className="mt-5 flex items-center justify-between gap-2 rounded-xl border border-border bg-elevated/50 px-3.5 py-3 text-xs">
            <div className="flex min-w-0 items-center gap-2">
              <GitBranch className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
              <span className="truncate font-mono text-2xs font-medium text-foreground">feat/vietqr-v2</span>
            </div>
            <Badge variant="pass">
              <CheckCircle2 className="size-3" aria-hidden="true" />
              {copy.cards.github.status}
            </Badge>
          </div>
        </article>

        {/* Card 6: Wide Team & MCP */}
        <article
          className="anim-scale-in flex flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-6 transition-[transform,box-shadow,border-color] duration-200 ease-out hover:-translate-y-1 hover:border-border-strong hover:shadow-[var(--shadow-pop)] sm:flex-row sm:items-center md:col-span-6"
          style={{ animationDelay: "225ms" }}
        >
          <div className="max-w-2xl">
            <Badge variant="default">
              <Users className="size-3" aria-hidden="true" />
              {copy.cards.mcp.tag}
            </Badge>
            <h3 className="mt-3 text-lg font-semibold text-foreground">{copy.cards.mcp.title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{copy.cards.mcp.desc}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {["Owner", "Admin", "SDET", "Viewer", "MCP Token"].map((role) => (
              <span
                key={role}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-elevated px-3 py-1.5 text-xs font-medium text-foreground"
              >
                <ShieldCheck className="size-3.5 text-primary" aria-hidden="true" />
                {role}
              </span>
            ))}
          </div>
        </article>
      </div>
    </div>
  );
}
