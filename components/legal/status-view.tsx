"use client";
import * as React from "react";
import { AlertTriangle, CheckCircle2, Loader2, RefreshCw, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/api/client";
import { healthApi, type ApiHealth, type HealthStatus } from "@/lib/api/endpoints";
import { cn } from "@/lib/utils";

const POLL_MS = 30_000;

const TONE: Record<HealthStatus, { label: string; text: string; bg: string; Icon: typeof CheckCircle2 }> = {
  operational: { label: "Operational", text: "text-pass", bg: "bg-pass/10 border-pass/25", Icon: CheckCircle2 },
  degraded: { label: "Degraded", text: "text-flaky", bg: "bg-flaky/10 border-flaky/25", Icon: AlertTriangle },
  down: { label: "Outage", text: "text-fail", bg: "bg-fail/10 border-fail/25", Icon: XCircle },
};
const HEADLINE: Record<HealthStatus, string> = {
  operational: "All systems operational",
  degraded: "Some systems are degraded",
  down: "We're having an outage",
};

function uptime(s: number) {
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m`;
}

/** Live status from GET /health, refreshed every 30 s and whenever the tab becomes visible. */
export function StatusView() {
  const [health, setHealth] = React.useState<ApiHealth | null>(null);
  const [error, setError] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const [checkedAt, setCheckedAt] = React.useState<Date | null>(null);

  const check = React.useCallback(async () => {
    setLoading(true);
    try {
      setHealth(await healthApi.get());
      setError("");
    } catch (e) {
      setHealth(null);
      setError(errorMessage(e));
    } finally {
      setCheckedAt(new Date());
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void check();
    const t = setInterval(() => document.visibilityState === "visible" && void check(), POLL_MS);
    const onVisible = () => document.visibilityState === "visible" && void check();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [check]);

  // The API didn't answer at all → everything behind it is unknown.
  const overall: HealthStatus | null = health ? health.status : error ? "down" : null;
  const rows: { name: string; desc: string; status: HealthStatus | null; detail?: string }[] = [
    { name: "Web app", desc: "Sign-in, screens and navigation", status: "operational", detail: "You're viewing it" },
    {
      name: "API",
      desc: "Requests from the web app and integrations",
      status: health ? health.checks.api.status : error ? "down" : null,
      detail: health ? `Up ${uptime(health.uptimeS)} · v${health.version}` : error || undefined,
    },
    {
      name: "Database",
      desc: "Projects, test cases and history",
      status: health ? health.checks.database.status : null,
      detail: health?.checks.database.latencyMs != null ? `${health.checks.database.latencyMs} ms response` : health ? "Not responding" : undefined,
    },
    {
      name: "Email delivery",
      desc: "Verification codes, password resets, invitations",
      status: health ? health.checks.email.status : null,
      detail: health ? (health.checks.email.delivery === "smtp" ? "Delivering" : "Emails are logged, not delivered") : undefined,
    },
  ];

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[30px] font-semibold leading-9 tracking-[-0.02em]">System status</h1>
          <p className="mt-1 text-sm text-muted-foreground">Live checks of the Veriqa service. Refreshes every 30 seconds.</p>
        </div>
        <Button variant="secondary" size="sm" onClick={() => void check()} disabled={loading}>
          {loading ? <Loader2 className="animate-spin" /> : <RefreshCw />} Refresh
        </Button>
      </div>

      <div
        role="status"
        aria-live="polite"
        className={cn("mt-6 flex items-center gap-3 rounded-lg border px-4 py-4", overall ? TONE[overall].bg : "border-border bg-surface")}
      >
        {overall ? (
          React.createElement(TONE[overall].Icon, { className: cn("size-6 shrink-0", TONE[overall].text) })
        ) : (
          <Loader2 className="size-6 shrink-0 animate-spin text-muted-foreground" />
        )}
        <div>
          <div className="text-base font-semibold">{overall ? HEADLINE[overall] : "Checking…"}</div>
          {checkedAt && (
            <div className="text-xs text-muted-foreground" suppressHydrationWarning>
              Last checked {checkedAt.toLocaleTimeString()}
            </div>
          )}
        </div>
      </div>

      <ul className="mt-6 divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface">
        {rows.map((r) => {
          const tone = r.status ? TONE[r.status] : null;
          return (
            <li key={r.name} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3.5">
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium">{r.name}</div>
                <div className="text-xs text-muted-foreground">{r.desc}</div>
              </div>
              {r.detail && <span className="text-xs text-faint">{r.detail}</span>}
              <span className={cn("inline-flex min-w-28 items-center justify-end gap-1.5 text-sm font-medium", tone ? tone.text : "text-faint")}>
                {tone ? <tone.Icon className="size-4" /> : <Loader2 className="size-4 animate-spin" />}
                {tone ? tone.label : "Checking"}
              </span>
            </li>
          );
        })}
      </ul>

      <section className="mt-10">
        <h2 className="text-lg font-semibold">Incident history</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Past incidents aren&apos;t recorded yet — this page shows the live state only. For a problem not shown here, contact
          support from the link below.
        </p>
      </section>
    </div>
  );
}
