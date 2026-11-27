"use client";
import * as React from "react";
import { AlertTriangle, CheckCircle2, Database, Globe, History, Loader2, Mail, RefreshCw, Server, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/api/client";
import { healthApi, type ApiHealth, type HealthStatus } from "@/lib/api/endpoints";
import { LEGAL } from "@/lib/legal";
import { cn } from "@/lib/utils";

const POLL_MS = 30_000;

const TONE: Record<HealthStatus, { label: string; text: string; dot: string; banner: string; Icon: typeof CheckCircle2 }> = {
  operational: { label: "Operational", text: "text-pass", dot: "bg-pass", banner: "border-pass/30 from-pass/12", Icon: CheckCircle2 },
  degraded: { label: "Degraded", text: "text-flaky", dot: "bg-flaky", banner: "border-flaky/30 from-flaky/12", Icon: AlertTriangle },
  down: { label: "Outage", text: "text-fail", dot: "bg-fail", banner: "border-fail/30 from-fail/12", Icon: XCircle },
};
const HEADLINE: Record<HealthStatus, { title: string; sub: string }> = {
  operational: { title: "All systems operational", sub: "Everything is running normally." },
  degraded: { title: "Some systems are degraded", sub: "Veriqa works, but part of it is slower or limited." },
  down: { title: "We're having an outage", sub: "Part of Veriqa is unavailable. We're on it." },
};

function uptime(s: number) {
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${Math.max(1, m)}m`;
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
  const cards: { name: string; desc: string; Icon: typeof Globe; status: HealthStatus | null; metric?: string }[] = [
    { name: "Web app", desc: "Sign-in, screens and navigation", Icon: Globe, status: "operational", metric: "Serving this page" },
    {
      name: "API",
      desc: "Requests from the app and integrations",
      Icon: Server,
      status: health ? health.checks.api.status : error ? "down" : null,
      metric: health ? `Up ${uptime(health.uptimeS)} · v${health.version}` : error ? "Not reachable" : undefined,
    },
    {
      name: "Database",
      desc: "Projects, test cases and history",
      Icon: Database,
      status: health ? health.checks.database.status : null,
      metric: health ? (health.checks.database.latencyMs != null ? `${health.checks.database.latencyMs} ms response` : "Not responding") : error ? "Unknown" : undefined,
    },
    {
      name: "Email delivery",
      desc: "Verification codes, resets, invitations",
      Icon: Mail,
      status: health ? health.checks.email.status : null,
      metric: health ? (health.checks.email.delivery === "smtp" ? "Delivering" : "Logged, not delivered") : error ? "Unknown" : undefined,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Overall */}
      <div
        role="status"
        aria-live="polite"
        className={cn(
          "flex flex-wrap items-center gap-4 rounded-2xl border bg-gradient-to-r to-transparent p-5 sm:p-6",
          overall ? TONE[overall].banner : "border-border from-elevated",
        )}
      >
        <span className="relative flex size-12 shrink-0 items-center justify-center rounded-full bg-surface ring-1 ring-border">
          {overall ? (
            <>
              {overall === "operational" && <span className={cn("absolute inset-0 animate-ping rounded-full opacity-20", TONE[overall].dot)} />}
              {React.createElement(TONE[overall].Icon, { className: cn("size-6", TONE[overall].text) })}
            </>
          ) : (
            <Loader2 className="size-6 animate-spin text-muted-foreground" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-lg font-semibold">{overall ? HEADLINE[overall].title : "Checking Veriqa…"}</div>
          <div className="text-sm text-muted-foreground">
            {overall ? HEADLINE[overall].sub : "Asking each part of the service how it's doing."}
            {checkedAt && <span suppressHydrationWarning> · Checked {checkedAt.toLocaleTimeString()}</span>}
          </div>
        </div>
        <Button variant="secondary" size="sm" onClick={() => void check()} disabled={loading}>
          {loading ? <Loader2 className="animate-spin" /> : <RefreshCw />} Refresh
        </Button>
      </div>

      {/* Components */}
      <section aria-labelledby="components-h">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 id="components-h" className="text-base font-semibold">Components</h2>
          <span className="text-xs text-faint">Refreshes every 30 seconds</span>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2">
          {cards.map((c) => {
            const tone = c.status ? TONE[c.status] : null;
            return (
              <li key={c.name} className="rounded-xl border border-border bg-surface p-4 transition hover:border-border-strong">
                <div className="flex items-start gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border-strong bg-elevated text-muted-foreground">
                    <c.Icon className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold">{c.name}</div>
                    <div className="text-xs text-muted-foreground">{c.desc}</div>
                  </div>
                  <span
                    className={cn(
                      "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium",
                      tone ? cn(tone.text, "border-current/25 bg-current/5") : "border-border text-faint",
                    )}
                  >
                    {tone ? <span className={cn("size-1.5 rounded-full", tone.dot)} /> : <Loader2 className="size-3 animate-spin" />}
                    {tone ? tone.label : "Checking"}
                  </span>
                </div>
                <div className="mt-3 border-t border-border pt-3 text-xs text-faint">{c.metric ?? "—"}</div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* How it works + history */}
      <div className="grid gap-3 sm:grid-cols-2">
        <section className="rounded-xl border border-border bg-surface p-5">
          <h2 className="text-sm font-semibold">How these checks work</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Your browser asks the Veriqa API for its health. The API checks the database with a round-trip (slower than 500 ms
            counts as degraded) and reports whether emails are being delivered. If the API can&apos;t be reached, that&apos;s an outage.
          </p>
        </section>
        <section className="rounded-xl border border-border bg-surface p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold"><History className="size-4 text-muted-foreground" /> Incident history</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Past incidents aren&apos;t recorded yet — this page shows the live state. Seeing a problem that isn&apos;t listed?{" "}
            <a href={`mailto:${LEGAL.contactEmail}`} className="font-medium text-primary underline-offset-4 hover:underline">Tell us</a>.
          </p>
        </section>
      </div>
    </div>
  );
}
