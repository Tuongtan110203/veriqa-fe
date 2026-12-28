"use client";

import * as React from "react";
import { Loader2, RotateCcw, Save, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";
import { Card, fmtNum } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { type LimitKey, type WorkspaceDetail, adminApi } from "@/lib/api/admin.api";
import { errorMessage } from "@/lib/api/client";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const GB = 1024 ** 3;
type Mode = "plan" | "custom" | "unlimited";
const ROWS: { key: LimitKey; label: string; unit?: string; toInput?: (n: number) => number; fromInput?: (n: number) => number }[] = [
  { key: "editors", label: "Editors" },
  { key: "projects", label: "Projects" },
  { key: "testCases", label: "Test cases" },
  { key: "aiTurnsPerMonth", label: "AI turns a month" },
  { key: "storageBytes", label: "Storage", unit: "GB", toInput: (n) => Math.round((n / GB) * 10) / 10, fromInput: (n) => Math.round(n * GB) },
];
const show = (key: LimitKey, n: number | null) => (n === null ? "∞" : key === "storageBytes" ? `${fmtNum(Math.round((n / GB) * 10) / 10)} GB` : fmtNum(n));

/** A workspace's own limits: each one the plan's, a number an admin chose, or unlimited. The product follows them. */
export function WorkspaceLimits({ w, onSaved }: { w: WorkspaceDetail; onSaved: (w: WorkspaceDetail) => void }) {
  const initial = React.useCallback(
    () =>
      Object.fromEntries(
        ROWS.map((r) => {
          const has = r.key in (w.limitOverrides ?? {});
          const v = w.limitOverrides?.[r.key];
          const mode: Mode = !has ? "plan" : v === null ? "unlimited" : "custom";
          const base = has && typeof v === "number" ? v : (w.planLimits[r.key] ?? 0);
          return [r.key, { mode, value: String(r.toInput ? r.toInput(base) : base) }];
        }),
      ) as Record<LimitKey, { mode: Mode; value: string }>,
    [w],
  );
  const [f, setF] = React.useState(initial);
  const [busy, setBusy] = React.useState(false);
  React.useEffect(() => setF(initial()), [initial]);
  const dirty = JSON.stringify(f) !== JSON.stringify(initial());
  const used: Partial<Record<LimitKey, number>> = { editors: w.editors, projects: w.activeProjects, testCases: w.testCases, aiTurnsPerMonth: w.aiJobsMonth };

  const save = async () => {
    const body: Partial<Record<LimitKey, number | null>> = {};
    for (const r of ROWS) {
      const x = f[r.key];
      if (x.mode === "unlimited") body[r.key] = null;
      if (x.mode === "custom") {
        const n = Number(x.value);
        if (!Number.isFinite(n) || n < 0) return toast.error(t("{name}: enter a number of 0 or more", { name: t(r.label) }));
        body[r.key] = r.fromInput ? r.fromInput(n) : Math.round(n);
      }
    }
    setBusy(true);
    try {
      onSaved(await adminApi.setLimits(w.id, body));
      toast.success(t("Limits saved"));
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const custom = Object.keys(w.limitOverrides ?? {}).length;
  return (
    <Card
      title={
        <span className="inline-flex items-center gap-2">
          <SlidersHorizontal className="size-4 text-primary" /> {t("Limits")}
          {custom > 0 && <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[0.6875rem] font-semibold text-primary">{t("{n} custom", { n: custom })}</span>}
        </span>
      }
      description={t("What this workspace may use. Give a customer more than their plan without changing the plan.")}
      actions={
        <div className="flex gap-2">
          {dirty && (
            <Button size="sm" variant="ghost" onClick={() => setF(initial())}>
              <RotateCcw /> {t("Undo")}
            </Button>
          )}
          <Button size="sm" disabled={!dirty || busy} onClick={() => void save()}>
            {busy ? <Loader2 className="animate-spin" /> : <Save />} {t("Save limits")}
          </Button>
        </div>
      }
    >
      <div className="overflow-x-auto border-t border-border/60">
        <table className="w-full min-w-[40rem] text-sm">
          <thead>
            <tr className="text-left text-[0.6875rem] font-semibold uppercase tracking-[0.08em] text-faint">
              <th className="px-5 py-2.5">{t("Limit")}</th>
              <th className="px-5 py-2.5">{t("In use")}</th>
              <th className="px-5 py-2.5">{t("Plan gives")}</th>
              <th className="px-5 py-2.5">{t("This workspace")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {ROWS.map((r) => {
              const x = f[r.key];
              const effective = w.limits[r.key];
              const u = used[r.key];
              const pct = u !== undefined && effective ? Math.min(100, (u / effective) * 100) : null;
              return (
                <tr key={r.key}>
                  <td className="px-5 py-3 font-medium">{t(r.label)}</td>
                  <td className="px-5 py-3">
                    {u === undefined ? (
                      <span className="text-faint">—</span>
                    ) : (
                      <span className="inline-flex items-center gap-2">
                        <span className="tabular">
                          {fmtNum(u)} <span className="text-faint">/ {show(r.key, effective)}</span>
                        </span>
                        {pct !== null && (
                          <span className="h-1.5 w-16 overflow-hidden rounded-full bg-elevated">
                            <span className={cn("block h-full rounded-full", pct >= 90 ? "bg-rose-500" : pct >= 70 ? "bg-amber-500" : "bg-primary")} style={{ width: `${pct}%` }} />
                          </span>
                        )}
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3 tabular text-muted-foreground">{show(r.key, w.planLimits[r.key])}</td>
                  <td className="px-5 py-3">
                    <span className="flex items-center gap-2">
                      <span className="inline-flex rounded-lg border border-border p-0.5">
                        {(
                          [
                            ["plan", t("Plan")],
                            ["custom", t("Custom")],
                            ["unlimited", "∞"],
                          ] as const
                        ).map(([m, l]) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setF((s) => ({ ...s, [r.key]: { ...s[r.key], mode: m } }))}
                            className={cn("h-7 rounded-md px-2.5 text-xs font-semibold transition", x.mode === m ? "bg-primary text-white" : "text-muted-foreground hover:text-foreground")}
                          >
                            {l}
                          </button>
                        ))}
                      </span>
                      {x.mode === "custom" && (
                        <label className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-background/60 px-2 focus-within:border-primary">
                          <input
                            type="number"
                            min={0}
                            step={r.unit ? 0.5 : 1}
                            value={x.value}
                            onChange={(e) => setF((s) => ({ ...s, [r.key]: { ...s[r.key], value: e.target.value } }))}
                            aria-label={t(r.label)}
                            className="w-20 bg-transparent text-right text-[0.8125rem] font-semibold tabular outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
                          />
                          {r.unit && <span className="text-xs text-faint">{r.unit}</span>}
                        </label>
                      )}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
